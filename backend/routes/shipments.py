"""
Shipment Routes for LogyShip
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime
import uuid

from extensions import db
from models.shipment import Shipment, TrackingEvent
from models.truck import Truck
from models.user import User
from utils.notifications import (
    send_booking_confirmation_email, 
    send_sms_confirmation, 
    create_confirmation_message,
    send_truck_assignment_email,
    send_truck_assignment_sms,
    SENDGRID_API_KEY, SENDGRID_FROM_EMAIL,
    TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER
)
from utils.validators import validate_shipment_data
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail
from twilio.rest import Client

shipments_bp = Blueprint('shipments', __name__)


def generate_tracking_number():
    """Generate unique tracking number"""
    return f"LS{datetime.utcnow().strftime('%Y%m%d')}{uuid.uuid4().hex[:8].upper()}"


@shipments_bp.route('/', methods=['GET'])
@jwt_required()
def get_shipments():
    """Get all shipments with filters"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    # Query parameters
    status = request.args.get('status')
    shipment_type = request.args.get('type')
    priority = request.args.get('priority')
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    
    # Base query
    query = Shipment.query
    
    # Role-based filtering
    if user.role == 'customer':
        query = query.filter_by(customer_id=user_id)
    elif user.role == 'driver':
        query = query.filter_by(driver_id=user_id)
    
    # Apply filters
    if status:
        query = query.filter_by(status=status)
    if shipment_type:
        query = query.filter_by(shipment_type=shipment_type)
    if priority:
        query = query.filter_by(priority=priority)
    
    # Order by creation date
    query = query.order_by(Shipment.created_at.desc())
    
    # Paginate
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)
    shipments = pagination.items
    
    return jsonify({
        'shipments': [s.to_dict() for s in shipments],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page,
        'per_page': per_page
    }), 200


@shipments_bp.route('/<shipment_id>', methods=['GET'])
@jwt_required()
def get_shipment(shipment_id):
    """Get single shipment by ID"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    shipment = Shipment.query.get(shipment_id)
    
    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404
    
    # Check permissions
    if user.role == 'customer' and shipment.customer_id != user_id:
        return jsonify({'error': 'Access denied'}), 403
    
    return jsonify({'shipment': shipment.to_dict()}), 200


@shipments_bp.route('', methods=['POST'])
@jwt_required()
def create_shipment():
    """Create new shipment and send confirmation notifications"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    data = request.get_json(silent=True) or {}
    
    # Validation
    validation = validate_shipment_data(data, require_required=True)
    if not validation['valid']:
        return jsonify({'error': 'Validation failed', 'errors': validation['errors']}), 400
    
    # Create shipment
    tracking_number = generate_tracking_number()
    try:
        expected_arrival = datetime.fromisoformat(data['expected_arrival']) if data.get('expected_arrival') else None
        expected_departure = datetime.fromisoformat(data['expected_departure']) if data.get('expected_departure') else None
    except ValueError:
        return jsonify({'error': 'Invalid date format for expected arrival or departure'}), 400

    shipment = Shipment(
        tracking_number=tracking_number,
        shipment_type=data.get('shipment_type', 'inbound'),
        status='pending',
        origin=data['origin'],
        destination=data['destination'],
        origin_address=data.get('origin_address'),
        destination_address=data.get('destination_address'),
        cargo_type=data['cargo_type'],
        cargo_description=data.get('cargo_description'),
        weight_kg=data.get('weight_kg'),
        volume_cbm=data.get('volume_cbm'),
        packages_count=data.get('packages_count', 1),
        priority=data.get('priority', 'normal'),
        expected_arrival=expected_arrival,
        expected_departure=expected_departure,
        customer_id=data.get('customer_id', user_id),
        truck_id=data.get('truck_id'),
        customer_reference=data.get('customer_reference'),
        created_by=user_id,
        notes=data.get('notes')
    )
    
    db.session.add(shipment)
    db.session.flush() # To get ID

    initial_event = TrackingEvent(
        shipment_id=shipment.id,
        status='pending',
        location=shipment.origin,
        description='Shipment details received and entered into the system. Pending pickup or dispatch.'
    )
    db.session.add(initial_event)
    db.session.commit()
    
    # Get customer details for notifications
    customer = User.query.get(shipment.customer_id)
    
    # Prepare shipment details for notifications
    shipment_details = {
        'origin': shipment.origin,
        'destination': shipment.destination,
        'cargo_type': shipment.cargo_type,
        'weight_kg': shipment.weight_kg or 0,
        'priority': shipment.priority,
        'status': 'PENDING'
    }
    
    # Send notifications (background tasks in production)
    notification_info = {
        'confirmation_message': create_confirmation_message(tracking_number, shipment.id, shipment_details),
        'email_sent': False,
        'sms_sent': False
    }
    
    # Send email notification if customer has email
    if customer and customer.email:
        customer_name = f"{customer.first_name} {customer.last_name}".strip() or customer.email
        email_result = send_booking_confirmation_email(
            customer.email,
            customer_name,
            tracking_number,
            shipment.id,
            shipment_details
        )
        notification_info['email_sent'] = email_result
    
    # Send SMS notification if customer has phone
    if customer and customer.phone:
        sms_result = send_sms_confirmation(
            customer.phone,
            tracking_number,
            shipment.id,
            shipment.origin,
            shipment.destination
        )
        notification_info['sms_sent'] = sms_result
    
    return jsonify({
        'message': 'Shipment created successfully',
        'shipment': shipment.to_dict(),
        'tracking_number': tracking_number,
        'notifications': notification_info
    }), 201



@shipments_bp.route('/<shipment_id>', methods=['PUT'])
@jwt_required()
def update_shipment(shipment_id):
    """Update shipment"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    shipment = Shipment.query.get(shipment_id)
    
    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404
    
    # Check permissions
    if user.role == 'customer' and shipment.customer_id != user_id:
        return jsonify({'error': 'Access denied'}), 403
    
    data = request.get_json(silent=True) or {}
    
    # Validation for editable shipment fields
    validation = validate_shipment_data(data, require_required=False)
    if not validation['valid']:
        return jsonify({'error': 'Validation failed', 'errors': validation['errors']}), 400
    
    # Update fields
    updatable_fields = [
        'origin', 'destination', 'origin_address', 'destination_address',
        'cargo_type', 'cargo_description', 'weight_kg', 'volume_cbm',
        'packages_count', 'priority', 'customer_reference', 'notes'
    ]
    
    for field in updatable_fields:
        if field in data:
            setattr(shipment, field, data[field])
    
    # Update dates
    try:
        if data.get('expected_arrival'):
            shipment.expected_arrival = datetime.fromisoformat(data['expected_arrival'])
        if data.get('expected_departure'):
            shipment.expected_departure = datetime.fromisoformat(data['expected_departure'])
    except ValueError:
        return jsonify({'error': 'Invalid date format for expected arrival or departure'}), 400
    
    # Update status (manager/admin only)
    if data.get('status') and user.is_manager():
        shipment.update_status(data['status'], data.get('delay_reason'))
    
    # Assign truck and driver (manager/admin only)
    if user.is_manager():
        if 'truck_id' in data:
            shipment.truck_id = data['truck_id']
        if 'driver_id' in data:
            shipment.driver_id = data['driver_id']
        if 'dock_id' in data:
            shipment.dock_id = data['dock_id']
    
    db.session.commit()
    
    return jsonify({
        'message': 'Shipment updated successfully',
        'shipment': shipment.to_dict()
    }), 200


@shipments_bp.route('/<shipment_id>/assign_truck', methods=['POST'])
@jwt_required()
def assign_truck(shipment_id):
    """Assign a truck to a shipment and notify customer"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Manager or Admin access required'}), 403
        
    shipment = Shipment.query.get(shipment_id)
    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404
        
    data = request.get_json(silent=True) or {}
    truck_id = data.get('truck_id')
    
    if not truck_id:
        return jsonify({'error': 'truck_id is required'}), 400
        
    truck = Truck.query.get(truck_id)
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
        
    # Update shipment and add event
    shipment.truck_id = truck.id
    truck.status = 'in_use'
    
    event = TrackingEvent(
        shipment_id=shipment.id,
        status=shipment.status,
        location=shipment.origin,
        description=f"Truck {truck.truck_number} has been assigned for dispatch."
    )
    db.session.add(event)
    db.session.commit()
    
    # Send Notifications
    customer = User.query.get(shipment.customer_id)
    if customer:
        customer_name = f"{customer.first_name} {customer.last_name}".strip() or customer.email
        
        # Resolve Driver info if assigned to the truck natively
        driver_name = "Assigned / Available Soon"
        if truck.driver_id:
            driver = User.query.get(truck.driver_id)
            if driver:
                driver_name = f"{driver.first_name} {driver.last_name} ({driver.phone})"
                
        truck_details = {
            'truck_number': truck.truck_number,
            'make': truck.make,
            'model': truck.model,
            'license_plate': truck.license_plate,
            'driver_name': driver_name
        }
        
        if customer.email:
            send_truck_assignment_email(
                customer.email, 
                customer_name, 
                shipment.tracking_number, 
                shipment.id,
                truck_details
            )
            
        if customer.phone:
            send_truck_assignment_sms(
                customer.phone,
                shipment.tracking_number,
                shipment.id,
                truck.truck_number
            )
            
    return jsonify({
        'message': 'Truck assigned successfully',
        'shipment': shipment.to_dict()
    }), 200


@shipments_bp.route('/<shipment_id>/status', methods=['PATCH'])
@jwt_required()
def update_status(shipment_id):
    """Update shipment status"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    shipment = Shipment.query.get(shipment_id)
    
    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404
    
    data = request.get_json(silent=True) or {}
    new_status = data.get('status')
    
    if not new_status:
        return jsonify({'error': 'Status is required'}), 400
    
    # Allow drivers to update their assigned shipments
    if user.role == 'driver' and shipment.driver_id != user_id:
        return jsonify({'error': 'Access denied'}), 403
    
    shipment.update_status(
        new_status, 
        reason=data.get('delay_reason'),
        location=data.get('location'),
        description=data.get('description')
    )
    db.session.commit()
    
    # Check if 'in_transit' and notify customer with tracking link
    if new_status == 'in_transit':
        try:
            customer = User.query.get(shipment.customer_id)
            if customer:
                tracking_link = f"http://localhost:5173/track?id={shipment.tracking_number}"
                
                # Compose SMS
                if customer.phone:
                    sms_body = f"LogyShip update: Your shipment #{shipment.tracking_number} is on the move! Track your driver live here: {tracking_link}"
                    if TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_PHONE_NUMBER:
                        client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
                        client.messages.create(body=sms_body.strip(), from_=TWILIO_PHONE_NUMBER, to=customer.phone)
                        print(f"✓ Tracking SMS sent to {customer.phone}")
                
                # Compose Email
                if customer.email:
                    email_html = f"<h3>LogyShip Update</h3><p>Your shipment <b>#{shipment.tracking_number}</b> is on the move!</p><p><a href='{tracking_link}'>Track your driver live here</a></p>"
                    email_text = f"LogyShip update: Your shipment #{shipment.tracking_number} is on the move! Track your driver live here: {tracking_link}"
                    if SENDGRID_API_KEY:
                        msg = Mail(from_email=SENDGRID_FROM_EMAIL, to_emails=customer.email, subject=f"Your LogyShip Delivery is In Transit", html_content=email_html, plain_text_content=email_text)
                        sg = SendGridAPIClient(SENDGRID_API_KEY)
                        sg.send(msg)
                        print(f"✓ Tracking Email sent to {customer.email}")
        except Exception as e:
            print(f"✗ Failed to send tracking notifications: {str(e)}")
    
    return jsonify({
        'message': 'Status updated successfully',
        'shipment': shipment.to_dict()
    }), 200


@shipments_bp.route('/<shipment_id>', methods=['DELETE'])
@jwt_required()
def delete_shipment(shipment_id):
    """Delete shipment (admin only)"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    shipment = Shipment.query.get(shipment_id)
    
    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404
    
    db.session.delete(shipment)
    db.session.commit()
    
    return jsonify({'message': 'Shipment deleted successfully'}), 200


@shipments_bp.route('/track/<identifier>', methods=['GET'])
def track_shipment(identifier):
    """Public tracking endpoint (no auth required)"""
    # Try finding by explicit tracking number
    shipment = Shipment.query.filter_by(tracking_number=identifier).first()
    
    # Try finding by driver or customer phone number
    if not shipment:
        user_match = User.query.filter_by(phone=identifier).first()
        if user_match:
            if user_match.role == 'driver':
                # Get the most recent active shipment for this driver
                shipment = Shipment.query.filter(
                    Shipment.driver_id == user_match.id,
                    Shipment.status.in_(['in_transit', 'loading', 'at_dock', 'pending'])
                ).order_by(Shipment.updated_at.desc()).first()
            else:
                # Customer - get their most recent active shipment
                shipment = Shipment.query.filter(
                    Shipment.customer_id == user_match.id,
                    Shipment.status.notin_(['completed', 'cancelled'])
                ).order_by(Shipment.created_at.desc()).first()
    
    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404
        
    current_location = None
    if shipment.truck_id:
        from models.truck import Truck
        truck = Truck.query.get(shipment.truck_id)
        if truck and truck.current_latitude and truck.current_longitude:
            current_location = {
                'lat': truck.current_latitude,
                'lng': truck.current_longitude,
                'address': f"Truck #{truck.truck_number}"
            }
            
    # Fallback to predefined cities if no live GPS data exists yet
    if not current_location and shipment.status != 'pending':
        city_coords = {
            'mumbai': {'lat': 19.0760, 'lng': 72.8777},
            'delhi': {'lat': 28.7041, 'lng': 77.1025},
            'bangalore': {'lat': 12.9716, 'lng': 77.5946},
            'bengaluru': {'lat': 12.9716, 'lng': 77.5946},
            'hyderabad': {'lat': 17.3850, 'lng': 78.4867},
            'chennai': {'lat': 13.0827, 'lng': 80.2707},
            'kolkata': {'lat': 22.5726, 'lng': 88.3639},
            'pune': {'lat': 18.5204, 'lng': 73.8567},
            'ahmedabad': {'lat': 23.0225, 'lng': 72.5714},
            'surat': {'lat': 21.1702, 'lng': 72.8311},
            'jaipur': {'lat': 26.9124, 'lng': 75.7873}
        }
        origin_lower = shipment.origin.lower()
        for city, coords in city_coords.items():
            if city in origin_lower:
                current_location = {
                    'lat': coords['lat'],
                    'lng': coords['lng'],
                    'address': f"Departed from {shipment.origin}"
                }
                break

    # Return detailed information for public tracking including events
    return jsonify({
        'id': shipment.id,
        'tracking_number': shipment.tracking_number,
        'status': shipment.status,
        'origin': shipment.origin,
        'destination': shipment.destination,
        'cargo_type': shipment.cargo_type,
        'expected_arrival': shipment.expected_arrival.isoformat() if shipment.expected_arrival else None,
        'actual_arrival': shipment.actual_arrival.isoformat() if shipment.actual_arrival else None,
        'expected_departure': shipment.expected_departure.isoformat() if shipment.expected_departure else None,
        'actual_departure': shipment.actual_departure.isoformat() if shipment.actual_departure else None,
        'events': [event.to_dict() for event in shipment.events.all()],
        'current_location': current_location
    }), 200


@shipments_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_shipment_stats():
    """Get shipment statistics"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    # Base query
    query = Shipment.query
    
    # Role-based filtering
    if user.role == 'customer':
        query = query.filter_by(customer_id=user_id)
    
    # Count by status
    stats = {
        'total': query.count(),
        'pending': query.filter_by(status='pending').count(),
        'in_transit': query.filter_by(status='in_transit').count(),
        'at_dock': query.filter_by(status='at_dock').count(),
        'loading': query.filter_by(status='loading').count(),
        'completed': query.filter_by(status='completed').count(),
        'delayed': query.filter_by(status='delayed').count(),
        'cancelled': query.filter_by(status='cancelled').count()
    }
    
    return jsonify({'stats': stats}), 200
