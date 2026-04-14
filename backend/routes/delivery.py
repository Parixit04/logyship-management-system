"""
Delivery Routes for LogyShip
Handles delivery attempts, proof of delivery, and delivery confirmations
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta
import base64
from functools import wraps

from extensions import db
from models.user import User
from models.shipment import Shipment
from models.delivery import (
    DeliveryAttempt,
    ProofOfDelivery,
    DeliveryFeedback,
    DeliveryException,
    DeliveryRoute,
    DeliverySlot
)

delivery_bp = Blueprint('delivery', __name__)


def driver_required(f):
    """Decorator to ensure only drivers can access"""
    @wraps(f)
    @jwt_required()
    def decorated_function(*args, **kwargs):
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        if user.role != 'driver':
            return jsonify({'error': 'Only drivers can access this endpoint'}), 403
        return f(*args, **kwargs)
    return decorated_function


@delivery_bp.route('/delivery-attempts/<shipment_id>', methods=['GET'])
@jwt_required()
def get_delivery_attempts(shipment_id):
    """Get delivery attempts for a shipment"""
    shipment = Shipment.query.get(shipment_id)
    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404

    attempts = DeliveryAttempt.query.filter_by(shipment_id=shipment_id).all()

    return jsonify({
        'shipment_id': shipment_id,
        'attempts': [{
            'id': a.id,
            'attempt_number': a.attempt_number,
            'attempted_at': a.attempted_at.isoformat(),
            'status': a.status,
            'failure_reason': a.failure_reason,
            'rescheduled_date': a.rescheduled_date.isoformat() if a.rescheduled_date else None
        } for a in attempts]
    }), 200


@delivery_bp.route('/delivery-attempts', methods=['POST'])
@driver_required
def create_delivery_attempt():
    """
    Record a delivery attempt
    
    Request:
    {
      "shipment_id": "uuid",
      "status": "SUCCESS|FAILED|RESCHEDULED",
      "failure_reason": "optional",
      "latitude": 28.5355,
      "longitude": 77.3910,
      "rescheduled_date": "2026-02-26 (optional)"
    }
    """
    driver_id = get_jwt_identity()
    data = request.get_json(silent=True) or {}

    required_fields = ['shipment_id', 'status', 'latitude', 'longitude']
    for field in required_fields:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400

    shipment = Shipment.query.get(data.get('shipment_id'))
    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404

    # Get attempt number
    last_attempt = DeliveryAttempt.query.filter_by(
        shipment_id=shipment.id
    ).order_by(DeliveryAttempt.attempt_number.desc()).first()
    
    attempt_number = (last_attempt.attempt_number + 1) if last_attempt else 1

    attempt = DeliveryAttempt(
        shipment_id=shipment.id,
        driver_id=driver_id,
        attempt_number=attempt_number,
        status=data.get('status', 'FAILED'),
        failure_reason=data.get('failure_reason'),
        latitude=data.get('latitude'),
        longitude=data.get('longitude')
    )

    if data.get('rescheduled_date'):
        try:
            attempt.rescheduled_date = datetime.fromisoformat(data['rescheduled_date'])
        except ValueError:
            return jsonify({'error': 'Invalid rescheduled_date format, use YYYY-MM-DD'}), 400

    db.session.add(attempt)

    # Update shipment status if successful
    if data.get('status') == 'SUCCESS':
        shipment.delivery_status = 'delivered'

    db.session.commit()

    return jsonify({
        'message': 'Delivery attempt recorded',
        'attempt_id': attempt.id,
        'attempt_number': attempt_number
    }), 201


@delivery_bp.route('/proof-of-delivery', methods=['POST'])
@driver_required
def upload_proof_of_delivery():
    """
    Upload proof of delivery with signature and photos
    
    Request (multipart/form-data):
    - shipment_id: UUID
    - delivery_attempt_id: UUID
    - recipient_name: string
    - recipient_signature: base64 or image file
    - delivery_photo: image file (optional)
    - package_condition: string
    - otp_code: string (optional)
    """
    driver_id = get_jwt_identity()
    
    shipment_id = request.form.get('shipment_id')
    attempt_id = request.form.get('delivery_attempt_id')
    recipient_name = request.form.get('recipient_name')
    package_condition = request.form.get('package_condition', 'INTACT')

    # Validate
    shipment = Shipment.query.get(shipment_id)
    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404

    attempt = DeliveryAttempt.query.get(attempt_id)
    if not attempt or attempt.shipment_id != shipment_id:
        return jsonify({'error': 'Invalid delivery attempt'}), 400

    # Create POD record
    pod = ProofOfDelivery(
        shipment_id=shipment_id,
        delivery_attempt_id=attempt_id,
        recipient_name=recipient_name,
        package_condition=package_condition
    )

    # Handle signature image
    if 'recipient_signature' in request.files:
        signature_file = request.files['recipient_signature']
        # In production, upload to cloud storage
        pod.recipient_signature = f'/uploads/signatures/{shipment_id}-{attempt_id}.png'

    # Handle delivery photo
    if 'delivery_photo' in request.files:
        photo_file = request.files['delivery_photo']
        # In production, upload to cloud storage
        pod.delivery_photo_url = f'/uploads/delivery/{shipment_id}-{attempt_id}.jpg'

    db.session.add(pod)
    
    # Update attempt status
    attempt.status = 'SUCCESS'
    shipment.delivery_status = 'delivered'

    db.session.commit()

    return jsonify({
        'message': 'Proof of delivery recorded',
        'pod_id': pod.id,
        'shipment_id': shipment_id
    }), 201


@delivery_bp.route('/delivery-feedback', methods=['POST'])
@jwt_required()
def submit_delivery_feedback():
    """
    Submit feedback after delivery
    
    Request:
    {
      "shipment_id": "uuid",
      "driver_id": "uuid",
      "delivery_timeliness_rating": 5,
      "driver_behavior_rating": 5,
      "package_condition_rating": 5,
      "overall_experience_rating": 5,
      "comments": "Great service!",
      "would_recommend": true
    }
    """
    customer_id = get_jwt_identity()
    user = User.query.get(customer_id)
    
    if user.role != 'customer':
        return jsonify({'error': 'Only customers can submit feedback'}), 403

    data = request.get_json(silent=True) or {}

    if not data.get('shipment_id'):
        return jsonify({'error': 'shipment_id is required'}), 400

    shipment = Shipment.query.get(data.get('shipment_id'))
    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404

    # Check if feedback already exists
    existing = DeliveryFeedback.query.filter_by(
        shipment_id=shipment.id,
        customer_id=customer_id
    ).first()

    if existing:
        return jsonify({'error': 'Feedback already submitted for this shipment'}), 409

    feedback = DeliveryFeedback(
        shipment_id=shipment.id,
        customer_id=customer_id,
        driver_id=data.get('driver_id'),
        delivery_timeliness_rating=data.get('delivery_timeliness_rating', 5),
        driver_behavior_rating=data.get('driver_behavior_rating', 5),
        package_condition_rating=data.get('package_condition_rating', 5),
        overall_experience_rating=data.get('overall_experience_rating', 5),
        comments=data.get('comments'),
        would_recommend=data.get('would_recommend', True)
    )

    db.session.add(feedback)
    db.session.commit()

    return jsonify({
        'message': 'Feedback submitted successfully',
        'feedback_id': feedback.id
    }), 201


@delivery_bp.route('/delivery-feedback/<shipment_id>', methods=['GET'])
@jwt_required()
def get_delivery_feedback(shipment_id):
    """Get delivery feedback for a shipment"""
    feedback = DeliveryFeedback.query.filter_by(shipment_id=shipment_id).first()

    if not feedback:
        return jsonify({'feedback': None}), 200

    return jsonify({
        'feedback': {
            'id': feedback.id,
            'delivery_timeliness_rating': feedback.delivery_timeliness_rating,
            'driver_behavior_rating': feedback.driver_behavior_rating,
            'package_condition_rating': feedback.package_condition_rating,
            'overall_experience_rating': feedback.overall_experience_rating,
            'comments': feedback.comments,
            'would_recommend': feedback.would_recommend,
            'submitted_at': feedback.created_at.isoformat()
        }
    }), 200


@delivery_bp.route('/delivery-exceptions', methods=['POST'])
@jwt_required()
def report_delivery_exception():
    """
    Report a delivery exception
    
    Request:
    {
      "shipment_id": "uuid",
      "exception_type": "DAMAGED_IN_TRANSIT|OUT_OF_DELIVERY_AREA|LOST|WEATHER_DELAY",
      "description": "Package was damaged during transit",
      "severity": "HIGH"
    }
    """
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    data = request.get_json(silent=True) or {}
    shipment = Shipment.query.get(data.get('shipment_id'))

    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404

    exception = DeliveryException(
        shipment_id=shipment.id,
        exception_type=data.get('exception_type'),
        description=data.get('description'),
        severity=data.get('severity', 'MEDIUM'),
        action_taken_by=user_id if user.role in ['manager', 'admin'] else None
    )

    db.session.add(exception)
    db.session.commit()

    return jsonify({
        'message': 'Exception reported',
        'exception_id': exception.id
    }), 201


@delivery_bp.route('/delivery-routes/today', methods=['GET'])
@driver_required
def get_todays_delivery_route():
    """Get today's delivery route for driver"""
    driver_id = get_jwt_identity()
    today = datetime.now().date()

    route = DeliveryRoute.query.filter_by(
        driver_id=driver_id,
        route_date=today
    ).first()

    if not route:
        return jsonify({'route': None}), 200

    return jsonify({
        'route': {
            'id': route.id,
            'route_name': route.route_name,
            'total_distance_km': route.total_distance_km,
            'estimated_delivery_count': route.estimated_delivery_count,
            'estimated_completion_time_mins': route.estimated_completion_time_mins,
            'status': route.status,
            'started_at': route.started_at.isoformat() if route.started_at else None
        }
    }), 200


@delivery_bp.route('/delivery-slots', methods=['POST'])
@jwt_required()
def set_delivery_preferences():
    """
    Set delivery time slot preferences
    
    Request:
    {
      "shipment_id": "uuid",
      "preferred_date": "2026-02-25",
      "slot_type": "MORNING|AFTERNOON|EVENING",
      "is_flexible": true,
      "contact_via": "SMS|WHATSAPP|EMAIL"
    }
    """
    customer_id = get_jwt_identity()
    user = User.query.get(customer_id)

    if user.role != 'customer':
        return jsonify({'error': 'Only customers can set preferences'}), 403

    data = request.get_json(silent=True) or {}
    shipment = Shipment.query.get(data.get('shipment_id'))

    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404

    slot = DeliverySlot(
        shipment_id=shipment.id,
        customer_id=customer_id,
        preferred_date=datetime.strptime(data.get('preferred_date'), '%Y-%m-%d').date(),
        slot_type=data.get('slot_type', 'MORNING'),
        is_flexible=data.get('is_flexible', False),
        contact_via=data.get('contact_via', 'SMS')
    )

    db.session.add(slot)
    db.session.commit()

    return jsonify({
        'message': 'Delivery preferences saved',
        'slot_id': slot.id
    }), 201
