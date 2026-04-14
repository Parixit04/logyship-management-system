"""
Pickup Scheduling Routes for LogyShip
Manages door-step pickup scheduling
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta

from extensions import db
from models.user import User
from models.shipment_enhanced import PickupRequest

pickup_scheduling_bp = Blueprint('pickup_scheduling', __name__)


@pickup_scheduling_bp.route('/request-pickup', methods=['POST'])
@jwt_required()
def request_pickup():
    """
    Request door-step pickup (Customers)
    
    Request:
    {
      "pickup_address": "123 Main St, Apartment 4B",
      "pickup_city": "New Delhi",
      "pickup_state": "Delhi",
      "pickup_pincode": "110001",
      "requested_date": "2026-02-25",
      "requested_time_slot": "MORNING",
      "shipment_id": "shipment_uuid"
    }
    """
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if user.role != 'customer':
        return jsonify({'error': 'Only customers can request pickups'}), 403
    
    data = request.get_json(silent=True) or {}
    
    # Validate required fields
    required = ['pickup_address', 'pickup_city', 'pickup_state', 'pickup_pincode', 'requested_date']
    for field in required:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400

    requested_date_str = data.get('requested_date')
    try:
        requested_date = datetime.strptime(requested_date_str, '%Y-%m-%d')
    except (TypeError, ValueError):
        return jsonify({'error': 'Invalid requested_date format, use YYYY-MM-DD'}), 400

    time_slot = data.get('requested_time_slot', 'MORNING')  # MORNING, AFTERNOON, EVENING
    
    # Set time based on slot
    if time_slot == 'MORNING':
        requested_datetime = requested_date.replace(hour=9, minute=0)
    elif time_slot == 'AFTERNOON':
        requested_datetime = requested_date.replace(hour=13, minute=0)
    else:  # EVENING
        requested_datetime = requested_date.replace(hour=17, minute=0)
    
    # Check if requested time is in future
    if requested_datetime < datetime.utcnow():
        return jsonify({'error': 'Pickup time must be in future'}), 400
    
    # Create pickup request
    pickup = PickupRequest(
        customer_id=user_id,
        shipment_id=data.get('shipment_id'),
        pickup_address=data['pickup_address'],
        pickup_city=data['pickup_city'],
        pickup_state=data['pickup_state'],
        pickup_pincode=data['pickup_pincode'],
        requested_date=requested_datetime,
        requested_time_slot=time_slot,
        status='pending'
    )
    
    db.session.add(pickup)
    db.session.commit()
    
    return jsonify({
        'message': 'Pickup request created',
        'pickup_id': pickup.id,
        'scheduled_time': requested_datetime.isoformat(),
        'status': 'pending'
    }), 201


@pickup_scheduling_bp.route('/my-pickups', methods=['GET'])
@jwt_required()
def get_my_pickups():
    """Get customer's pickup requests"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if user.role != 'customer':
        return jsonify({'error': 'Only customers can view pickups'}), 403
    
    pickups = PickupRequest.query.filter_by(customer_id=user_id).order_by(
        PickupRequest.requested_date.desc()
    ).all()
    
    return jsonify({
        'pickups': [{
            'id': p.id,
            'address': p.pickup_address,
            'city': p.pickup_city,
            'pincode': p.pickup_pincode,
            'scheduled_time': p.requested_date.isoformat(),
            'time_slot': p.requested_time_slot,
            'status': p.status,
            'shipment_id': p.shipment_id,
            'driver': p.driver_id if p.status == 'confirmed' else None
        } for p in pickups]
    }), 200


@pickup_scheduling_bp.route('/pending-pickups', methods=['GET'])
@jwt_required()
def get_pending_pickups():
    """Get pending pickups for driver assignment (Manager/Driver)"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if user.role not in ['manager', 'admin', 'driver']:
        return jsonify({'error': 'Not authorized'}), 403
    
    # Get pending pickups for next 24 hours
    now = datetime.utcnow()
    tomorrow = now + timedelta(days=1)
    
    pickups = PickupRequest.query.filter(
        PickupRequest.status == 'pending',
        PickupRequest.requested_date >= now,
        PickupRequest.requested_date <= tomorrow
    ).order_by(PickupRequest.requested_date).all()
    
    return jsonify({
        'pending_pickups': [{
            'id': p.id,
            'customer': f"{User.query.get(p.customer_id).first_name}",
            'address': p.pickup_address,
            'city': p.pickup_city,
            'pincode': p.pickup_pincode,
            'phone': User.query.get(p.customer_id).phone,
            'scheduled_time': p.requested_date.isoformat(),
            'time_slot': p.requested_time_slot,
            'shipment_id': p.shipment_id
        } for p in pickups]
    }), 200


@pickup_scheduling_bp.route('/pickups/<pickup_id>/accept', methods=['POST'])
@jwt_required()
def accept_pickup(pickup_id):
    """Driver accepts a pickup request"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if user.role != 'driver':
        return jsonify({'error': 'Only drivers can accept pickups'}), 403
    
    pickup = PickupRequest.query.get(pickup_id)
    if not pickup:
        return jsonify({'error': 'Pickup request not found'}), 404
    
    if pickup.status != 'pending':
        return jsonify({'error': 'Pickup is not pending'}), 400
    
    # Assign to driver and confirm
    pickup.driver_id = user_id
    pickup.status = 'confirmed'
    
    db.session.commit()
    
    return jsonify({
        'message': 'Pickup accepted',
        'pickup_id': pickup.id,
        'customer_address': pickup.pickup_address,
        'scheduled_time': pickup.requested_date.isoformat()
    }), 200


@pickup_scheduling_bp.route('/pickups/<pickup_id>/complete', methods=['POST'])
@jwt_required()
def complete_pickup(pickup_id):
    """Mark pickup as completed"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if user.role != 'driver':
        return jsonify({'error': 'Only drivers can complete pickups'}), 403
    
    pickup = PickupRequest.query.get(pickup_id)
    if not pickup:
        return jsonify({'error': 'Pickup request not found'}), 404
    
    if pickup.status != 'confirmed':
        return jsonify({'error': 'Pickup is not confirmed'}), 400
    
    pickup.status = 'completed'
    
    db.session.commit()
    
    return jsonify({
        'message': 'Pickup completed',
        'pickup_id': pickup.id
    }), 200


@pickup_scheduling_bp.route('/pickups/<pickup_id>/cancel', methods=['POST'])
@jwt_required()
def cancel_pickup(pickup_id):
    """Cancel pickup request"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    pickup = PickupRequest.query.get(pickup_id)
    if not pickup:
        return jsonify({'error': 'Pickup request not found'}), 404
    
    # Customers can only cancel their own, managers/admins can cancel any
    if user.role == 'customer' and pickup.customer_id != user_id:
        return jsonify({'error': 'Cannot cancel other customer pickups'}), 403
    
    if pickup.status == 'completed':
        return jsonify({'error': 'Cannot cancel completed pickup'}), 400
    
    pickup.status = 'cancelled'
    
    db.session.commit()
    
    return jsonify({'message': 'Pickup cancelled'}), 200
