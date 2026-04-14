"""
Rate Calculator Route for LogyShip
Calculates shipment pricing based on service, weight, distance, zone
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta

from extensions import db
from models.user import User
from models.shipment_enhanced import ShipmentService, RateCard

rate_calculator_bp = Blueprint('rate_calculator', __name__)


def calculate_distance(origin_pincode, destination_pincode):
    """
    Calculate distance between two locations
    In production, use Google Maps API or similar
    """
    try:
        origin = int(str(origin_pincode)[:2])
        dest = int(str(destination_pincode)[:2])
        # Simple simulation: distance based on difference in first two digits of Indian pincodes
        distance = abs(origin - dest) * 50 + 50 
        return max(50, distance)  # Minimum 50km
    except (ValueError, TypeError):
        return 500  # Default fallback if parsing fails


def get_applicable_rate_card(customer_id, service_name, weight_kg, origin_pincode, destination_pincode):
    """
    Find the best matching rate card for the shipment
    """
    # Get service
    service = ShipmentService.query.filter_by(name=service_name, is_active=True).first()
    if not service:
        return None, f"Service {service_name} not found"
    
    # Check if customer has custom rate card
    rate_card = RateCard.query.filter(
        RateCard.customer_id == customer_id,
        RateCard.service_id == service.id,
        RateCard.weight_from <= weight_kg,
        RateCard.weight_to >= weight_kg,
        RateCard.is_active == True,
        RateCard.effective_from <= datetime.utcnow(),
        RateCard.effective_to >= datetime.utcnow()
    ).first()
    
    return service, rate_card


@rate_calculator_bp.route('/calculate', methods=['POST'])
def calculate_rate():
    """
    Calculate shipment rate
    
    Request:
    {
      "service": "EXPRESS",
      "weight_kg": 5.5,
      "origin_pincode": "110001",
      "destination_pincode": "560001",
      "num_packages": 1,
      "declared_value": 1000
    }
    """
    user_id = get_jwt_identity() if request.headers.get('Authorization') else None
    user = User.query.get(user_id) if user_id else None
    
    data = request.get_json(silent=True) or {}
    
    # Validate required fields
    required = ['service', 'weight_kg', 'origin_pincode', 'destination_pincode']
    for field in required:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400
    
    # Handle unauthenticated estimates
    customer_id = None
    if user:
        customer_id = user_id if user.role == 'customer' else data.get('customer_id')

    try:
        weight_value = float(data['weight_kg'])
    except (TypeError, ValueError):
        return jsonify({'error': 'weight_kg must be a valid number'}), 400

    service, rate_card = get_applicable_rate_card(
        customer_id,
        data['service'].upper(),
        weight_value,
        data['origin_pincode'],
        data['destination_pincode']
    )
    
    if not service:
        return jsonify({'error': rate_card}), 404
    
    weight = weight_value
    num_packages = data.get('num_packages', 1)
    
    # Calculate base rate
    if rate_card:
        # Use custom rate card
        base_rate = rate_card.rate_per_kg * weight
        minimum = rate_card.minimum_charge
    else:
        # Use service default rate
        base_rate = service.base_rate * weight
        minimum = service.minimum_charge
    
    # Apply minimum charge
    shipping_charge = max(base_rate, minimum)
    
    # Additional charges
    fuel_surcharge = shipping_charge * 0.05  # 5% fuel surcharge
    handling_charge = 50 * num_packages  # Per package handling
    
    # Taxes
    subtotal = shipping_charge + fuel_surcharge + handling_charge
    gst = subtotal * 0.18  # 18% GST
    
    total = subtotal + gst
    
    # Estimate delivery time
    distance = calculate_distance(data['origin_pincode'], data['destination_pincode'])
    if service.name == 'EXPRESS':
        transit_days = 2
    elif service.name == 'PTL':
        transit_days = 3
    else:
        transit_days = 5
    
    estimated_delivery = datetime.utcnow() + timedelta(days=transit_days)
    
    return jsonify({
        'service': service.name,
        'weight_kg': weight,
        'distance_km': distance,
        'transit_days': transit_days,
        'estimated_delivery': estimated_delivery.isoformat(),
        'breakdown': {
            'shipping_charge': round(shipping_charge, 2),
            'fuel_surcharge': round(fuel_surcharge, 2),
            'handling_charge': round(handling_charge, 2),
            'subtotal': round(subtotal, 2),
            'gst_18': round(gst, 2),
            'total': round(total, 2)
        },
        'using_custom_rates': bool(rate_card)
    }), 200


@rate_calculator_bp.route('/services', methods=['GET'])
def list_services():
    """Get all available services"""
    services = ShipmentService.query.filter_by(is_active=True).all()
    return jsonify({
        'services': [{
            'id': s.id,
            'name': s.name,
            'description': s.description,
            'base_rate': s.base_rate,
            'minimum_charge': s.minimum_charge,
            'transit_days': f"{s.transit_days_min}-{s.transit_days_max}",
        } for s in services]
    }), 200


@rate_calculator_bp.route('/rate-cards', methods=['GET'])
@jwt_required()
def get_rate_cards():
    """Get customer's custom rate cards"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Only managers can view rate cards'}), 403
    
    customer_id = request.args.get('customer_id', user_id)
    
    rate_cards = RateCard.query.filter_by(customer_id=customer_id, is_active=True).all()
    
    return jsonify({
        'rate_cards': [{
            'id': rc.id,
            'service': rc.service_id,
            'weight_range': f"{rc.weight_from}-{rc.weight_to}kg",
            'rate_per_kg': rc.rate_per_kg,
            'minimum_charge': rc.minimum_charge,
            'zone': rc.zone,
            'effective_from': rc.effective_from.isoformat(),
            'effective_to': rc.effective_to.isoformat(),
        } for rc in rate_cards]
    }), 200


@rate_calculator_bp.route('/rate-cards', methods=['POST'])
@jwt_required()
def create_rate_card():
    """Create custom rate card (Admin/Manager only)"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Only managers can create rate cards'}), 403
    
    data = request.get_json(silent=True) or {}
    
    # Validate service exists
    service = ShipmentService.query.get(data.get('service_id'))
    if not service:
        return jsonify({'error': 'Service not found'}), 404
    
    try:
        effective_from = datetime.fromisoformat(data.get('effective_from'))
        effective_to = datetime.fromisoformat(data.get('effective_to'))
    except (TypeError, ValueError):
        return jsonify({'error': 'effective_from and effective_to must be valid ISO dates'}), 400

    rate_card = RateCard(
        customer_id=data.get('customer_id'),
        service_id=data.get('service_id'),
        weight_from=data.get('weight_from'),
        weight_to=data.get('weight_to'),
        rate_per_kg=data.get('rate_per_kg'),
        minimum_charge=data.get('minimum_charge'),
        zone=data.get('zone', 'NATIONAL'),
        effective_from=effective_from,
        effective_to=effective_to
    )
    
    db.session.add(rate_card)
    db.session.commit()
    
    return jsonify({
        'message': 'Rate card created',
        'rate_card_id': rate_card.id
    }), 201
