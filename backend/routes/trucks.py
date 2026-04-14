"""
Truck Routes for LogyShip
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime

from extensions import db
from models.truck import Truck
from models.user import User
from utils.notifications import send_driver_truck_assignment_sms, send_truck_creation_email

trucks_bp = Blueprint('trucks', __name__)


@trucks_bp.route('/', methods=['GET'])
@jwt_required()
def get_trucks():
    """Get all trucks"""
    status = request.args.get('status')
    truck_type = request.args.get('type')
    
    query = Truck.query
    
    if status:
        query = query.filter_by(status=status)
    if truck_type:
        query = query.filter_by(truck_type=truck_type)
    
    trucks = query.all()
    
    return jsonify({
        'trucks': [truck.to_dict() for truck in trucks]
    }), 200


@trucks_bp.route('/<truck_id>', methods=['GET'])
@jwt_required()
def get_truck(truck_id):
    """Get single truck"""
    truck = Truck.query.get(truck_id)
    
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    return jsonify({'truck': truck.to_dict()}), 200


@trucks_bp.route('', methods=['POST'])
@jwt_required()
def create_truck():
    """Create new truck (admin/manager/driver only)"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if user.role not in ['admin', 'manager', 'driver']:
        return jsonify({'error': 'Admin, manager, or driver access required'}), 403
    
    data = request.get_json(silent=True) or {}
    
    # Validation
    required_fields = ['truck_number', 'license_plate']
    for field in required_fields:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400
    
    # Check if truck number or license plate exists
    if Truck.query.filter_by(truck_number=data['truck_number']).first():
        return jsonify({'error': 'Truck number already exists'}), 409
    if Truck.query.filter_by(license_plate=data['license_plate']).first():
        return jsonify({'error': 'License plate already exists'}), 409
    
    try:
        registration_expiry = datetime.fromisoformat(data['registration_expiry']).date() if data.get('registration_expiry') else None
        insurance_expiry = datetime.fromisoformat(data['insurance_expiry']).date() if data.get('insurance_expiry') else None
        inspection_due = datetime.fromisoformat(data['inspection_due']).date() if data.get('inspection_due') else None
    except ValueError:
        return jsonify({'error': 'Invalid date format on expiration or inspection fields'}), 400

    truck = Truck(
        truck_number=data['truck_number'],
        license_plate=data['license_plate'],
        vin=data.get('vin'),
        truck_type=data.get('truck_type', 'dry_van'),
        make=data.get('make'),
        model=data.get('model'),
        year=data.get('year'),
        capacity_kg=data.get('capacity_kg', 25000),
        volume_cbm=data.get('volume_cbm', 80),
        length_m=data.get('length_m', 13.5),
        gps_device_id=data.get('gps_device_id'),
        status=data.get('status', 'available'),
        registration_expiry=registration_expiry,
        insurance_expiry=insurance_expiry,
        inspection_due=inspection_due,
        tracking_enabled=data.get('tracking_enabled', True),
        mileage_km=data.get('mileage_km', 0)
    )
    
    db.session.add(truck)
    db.session.commit()
    
    # Notify admin/manager via email
    if user.email:
        admin_name = f"{user.first_name} {user.last_name}".strip() or user.email
        send_truck_creation_email(user.email, admin_name, truck.to_dict())
    
    return jsonify({
        'message': 'Truck created successfully',
        'truck': truck.to_dict()
    }), 201


@trucks_bp.route('/<truck_id>', methods=['PUT'])
@jwt_required()
def update_truck(truck_id):
    """Update truck (admin/manager only)"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    truck = Truck.query.get(truck_id)
    
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    data = request.get_json(silent=True) or {}
    
    # Update fields
    updatable_fields = [
        'truck_type', 'make', 'model', 'year', 'capacity_kg',
        'volume_cbm', 'length_m', 'status', 'driver_id',
        'registration_expiry', 'insurance_expiry', 'inspection_due',
        'gps_device_id'
    ]
    
    for field in updatable_fields:
        if field in data:
            setattr(truck, field, data[field])
    
    db.session.commit()
    
    return jsonify({
        'message': 'Truck updated successfully',
        'truck': truck.to_dict()
    }), 200


@trucks_bp.route('/<truck_id>/location', methods=['PUT'])
@jwt_required()
def update_location(truck_id):
    """Update truck location"""
    truck = Truck.query.get(truck_id)
    
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    data = request.get_json(silent=True) or {}
    
    if 'latitude' not in data or 'longitude' not in data:
        return jsonify({'error': 'latitude and longitude are required'}), 400
    
    truck.update_location(data['latitude'], data['longitude'])
    db.session.commit()
    
    return jsonify({
        'message': 'Location updated successfully',
        'truck': truck.to_dict()
    }), 200


@trucks_bp.route('/<truck_id>/assign-driver', methods=['POST'])
@jwt_required()
def assign_driver(truck_id):
    """Assign driver to truck"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    truck = Truck.query.get(truck_id)
    
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    data = request.get_json(silent=True) or {}
    driver_id = data.get('driver_id')
    
    if not driver_id:
        return jsonify({'error': 'driver_id is required'}), 400
    
    driver = User.query.get(driver_id)
    if not driver or driver.role != 'driver':
        return jsonify({'error': 'Invalid driver'}), 400
    
    truck.driver_id = driver_id
    db.session.commit()
    
    if driver.phone:
        make_model = f"{truck.make or ''} {truck.model or ''}".strip() or "Standard Truck"
        send_driver_truck_assignment_sms(
            driver.phone, 
            truck.truck_number, 
            make_model
        )
    
    return jsonify({
        'message': 'Driver assigned successfully',
        'truck': truck.to_dict()
    }), 200


@trucks_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_truck_stats():
    """Get truck statistics"""
    total_trucks = Truck.query.count()
    available_trucks = Truck.query.filter_by(status='available').count()
    in_use_trucks = Truck.query.filter_by(status='in_use').count()
    maintenance_trucks = Truck.query.filter_by(status='maintenance').count()
    out_of_service = Truck.query.filter_by(status='out_of_service').count()
    
    return jsonify({
        'total_trucks': total_trucks,
        'available_trucks': available_trucks,
        'in_use_trucks': in_use_trucks,
        'maintenance_trucks': maintenance_trucks,
        'out_of_service': out_of_service
    }), 200


@trucks_bp.route('/<truck_id>/maintenance', methods=['POST'])
@jwt_required()
def schedule_maintenance(truck_id):
    """Schedule maintenance for truck"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    truck = Truck.query.get(truck_id)
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    data = request.get_json(silent=True) or {}
    
    if not data.get('next_maintenance_due'):
        return jsonify({'error': 'next_maintenance_due is required'}), 400
    
    try:
        truck.next_maintenance_due = datetime.fromisoformat(data['next_maintenance_due'])
        truck.last_maintenance = datetime.utcnow()
        truck.status = 'maintenance'
        db.session.commit()
        
        return jsonify({
            'message': 'Maintenance scheduled successfully',
            'truck': truck.to_dict()
        }), 200
    except ValueError:
        return jsonify({'error': 'Invalid datetime format'}), 400


@trucks_bp.route('/<truck_id>/mileage', methods=['PUT'])
@jwt_required()
def update_mileage(truck_id):
    """Update truck mileage"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    truck = Truck.query.get(truck_id)
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    data = request.get_json(silent=True) or {}
    
    if 'mileage_km' not in data:
        return jsonify({'error': 'mileage_km is required'}), 400
    
    truck.mileage_km = data.get('mileage_km')
    db.session.commit()
    
    return jsonify({
        'message': 'Mileage updated successfully',
        'truck': truck.to_dict()
    }), 200


@trucks_bp.route('/<truck_id>/status', methods=['PUT'])
@jwt_required()
def update_truck_status(truck_id):
    """Update truck operational status"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    truck = Truck.query.get(truck_id)
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    data = request.get_json(silent=True) or {}
    new_status = data.get('status')
    
    valid_statuses = ['available', 'in_use', 'maintenance', 'out_of_service']
    if new_status not in valid_statuses:
        return jsonify({'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'}), 400
    
    truck.status = new_status
    db.session.commit()
    
    return jsonify({
        'message': 'Truck status updated successfully',
        'truck': truck.to_dict()
    }), 200


@trucks_bp.route('/<truck_id>/tracking', methods=['PUT'])
@jwt_required()
def update_tracking(truck_id):
    """Enable/disable tracking for truck"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    truck = Truck.query.get(truck_id)
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    data = request.get_json(silent=True) or {}
    
    if 'tracking_enabled' not in data:
        return jsonify({'error': 'tracking_enabled is required'}), 400
    
    truck.tracking_enabled = data.get('tracking_enabled')
    db.session.commit()
    
    return jsonify({
        'message': 'Tracking updated successfully',
        'truck': truck.to_dict()
    }), 200


@trucks_bp.route('/<truck_id>/location/update', methods=['POST'])
@jwt_required()
def update_truck_location(truck_id):
    """Update truck location with speed and bearing"""
    truck = Truck.query.get(truck_id)
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    if not truck.tracking_enabled:
        return jsonify({'error': 'Tracking is disabled for this truck'}), 403
    
    data = request.get_json(silent=True) or {}
    
    required_fields = ['latitude', 'longitude']
    for field in required_fields:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400
    
    truck.current_latitude = data.get('latitude')
    truck.current_longitude = data.get('longitude')
    truck.current_speed_kmh = data.get('speed_kmh')
    truck.current_bearing_degrees = data.get('bearing_degrees')
    truck.last_location_update = datetime.utcnow()
    
    db.session.commit()
    
    return jsonify({
        'message': 'Location updated successfully',
        'truck': truck.to_dict()
    }), 200

@trucks_bp.route('/<truck_id>', methods=['DELETE'])
@jwt_required()
def delete_truck(truck_id):
    """Delete truck (admin/manager/driver only)"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if user.role not in ['admin', 'manager', 'driver']:
        return jsonify({'error': 'Admin, manager, or driver access required'}), 403
    
    truck = Truck.query.get(truck_id)
    
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
        
    db.session.delete(truck)
    db.session.commit()
    
    return jsonify({'message': 'Truck deleted successfully'}), 200
