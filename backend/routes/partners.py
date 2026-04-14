from flask import Blueprint, request, jsonify
from extensions import db
from models.partner import PartnerRegistration
from models.user import User
from models.truck import Truck
from flask_jwt_extended import jwt_required, get_jwt_identity
from utils.notifications import send_driver_approval_sms, send_driver_rejection_sms
import random
import string

partners_bp = Blueprint('partners', __name__)

@partners_bp.route('/', methods=['POST'])
def register_partner():
    """Submit a new partner registration form"""
    data = request.get_json(silent=True) or {}
    
    required_fields = ['firstName', 'lastName', 'email', 'phone', 'companyName', 'fleetSize', 'operatingCities']
    for field in required_fields:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400
            
    try:
        fleet_size = int(data['fleetSize'])
    except ValueError:
        return jsonify({'error': 'fleetSize must be a number'}), 400

    new_registration = PartnerRegistration(
        first_name=data['firstName'],
        last_name=data['lastName'],
        email=data['email'],
        phone=data['phone'],
        company_name=data['companyName'],
        fleet_size=fleet_size,
        operating_cities=data['operatingCities'],
        vehicle_types=data.get('vehicleTypes', '')
    )
    
    db.session.add(new_registration)
    db.session.commit()
    
    return jsonify({
        'message': 'Registration submitted successfully',
        'registration_id': new_registration.id
    }), 201


@partners_bp.route('/', methods=['GET'])
@jwt_required()
def get_registrations():
    """Get all partner registrations (Admin only)"""
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)
    
    if not user or not user.is_manager():
        return jsonify({'error': 'Unauthorized access'}), 403
        
    status_filter = request.args.get('status')
    query = PartnerRegistration.query
    
    if status_filter:
        query = query.filter_by(status=status_filter)
        
    registrations = query.order_by(PartnerRegistration.created_at.desc()).all()
    
    return jsonify({
        'registrations': [r.to_dict() for r in registrations]
    }), 200


@partners_bp.route('/<registration_id>/approve', methods=['POST'])
@jwt_required()
def approve_registration(registration_id):
    """Approve a partner registration and convert to user/trucks (Admin only)"""
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)
    
    if not user or not user.is_manager():
        return jsonify({'error': 'Unauthorized access'}), 403
        
    registration = PartnerRegistration.query.get_or_404(registration_id)
    
    if registration.status != 'pending':
        return jsonify({'error': f'Registration is already {registration.status}'}), 400
        
    # Check if a user with this email already exists
    existing_user = User.query.filter_by(email=registration.email).first()
    
    new_user = None
    if not existing_user:
        # Create a new Driver user
        new_user = User(
            email=registration.email,
            first_name=registration.first_name,
            last_name=registration.last_name,
            phone=registration.phone,
            role='driver',
            company_name=registration.company_name
        )
        # Generate a random password and set it, typically would email this to the user
        new_user.set_password('Partner@2026')
        db.session.add(new_user)
        db.session.flush() # flush to get the id
        driver_id = new_user.id
    else:
        driver_id = existing_user.id
        
    # Determine the truck type from the vehicle_types string loosely
    vt_lower = (registration.vehicle_types or '').lower()
    t_type = 'dry_van'
    if 'flat' in vt_lower:
         t_type = 'flatbed'
    elif 'ref' in vt_lower or 'cold' in vt_lower:
         t_type = 'refrigerated'
         
    # Generate mock trucks based on fleet size (cap at 5 for demo purposes to avoid overwhelming DB)
    num_trucks_to_create = min(registration.fleet_size, 5)
    
    for i in range(num_trucks_to_create):
        # generate a random truck number and license plate to avoid IntegrityError (unique=True)
        random_suffix = ''.join(random.choices(string.ascii_uppercase + string.digits, k=4))
        truck_number = f"TRK-{registration.company_name[:3].upper()}-{str(i+1).zfill(3)}-{random_suffix}"
        
        random_lp_letters = ''.join(random.choices(string.ascii_uppercase, k=2))
        license_plate = f"TN-{random.randint(10, 99)}-{random_lp_letters}-{random.randint(1000, 9999)}"
        
        # Just incase it exists
        if not Truck.query.filter_by(license_plate=license_plate).first() and not Truck.query.filter_by(truck_number=truck_number).first():
             truck = Truck(
                 truck_number=truck_number,
                 license_plate=license_plate,
                 truck_type=t_type,
                 make="Tata",
                 driver_id=driver_id
             )
             db.session.add(truck)
             
    registration.status = 'approved'
    db.session.commit()

    # Send Notification to Driver
    if registration.phone:
        send_driver_approval_sms(registration.phone, registration.first_name)
    
    return jsonify({
        'message': 'Partner approved, user account and trucks created successfully',
        'user_created': new_user is not None
    }), 200

@partners_bp.route('/<registration_id>/reject', methods=['POST'])
@jwt_required()
def reject_registration(registration_id):
    """Reject a partner registration (Admin only)"""
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)
    
    if not user or not user.is_manager():
        return jsonify({'error': 'Unauthorized access'}), 403
        
    registration = PartnerRegistration.query.get_or_404(registration_id)
    
    if registration.status != 'pending':
        return jsonify({'error': f'Registration is already {registration.status}'}), 400
        
    registration.status = 'rejected'
    db.session.commit()
    
    # Send Notification to Driver
    if registration.phone:
        send_driver_rejection_sms(registration.phone, registration.first_name)
    
    return jsonify({'message': 'Registration rejected successfully'}), 200
