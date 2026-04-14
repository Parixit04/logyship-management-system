from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.warehouse import Warehouse
from models.user import User

warehouses_bp = Blueprint('warehouses', __name__)

@warehouses_bp.route('/', methods=['GET'])
@jwt_required()
def get_warehouses():
    """Get all warehouses, supporting status filter"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    # Typical query access
    query = Warehouse.query
    
    status_filter = request.args.get('status')
    if status_filter:
        query = query.filter_by(status=status_filter)
        
    warehouses = query.order_by(Warehouse.created_at.desc()).all()
    
    return jsonify({
        'warehouses': [w.to_dict() for w in warehouses]
    }), 200

@warehouses_bp.route('/<warehouse_id>', methods=['GET'])
@jwt_required()
def get_warehouse(warehouse_id):
    """Get a single warehouse by ID"""
    warehouse = Warehouse.query.get_or_404(warehouse_id)
    return jsonify({'warehouse': warehouse.to_dict()}), 200

@warehouses_bp.route('/', methods=['POST'])
@jwt_required()
def create_warehouse():
    """Create a new warehouse (defaults to pending approval)"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    data = request.get_json(silent=True) or {}
    required = ['name', 'location', 'capacity_sqft']
    for req in required:
        if not data.get(req):
            return jsonify({'error': f'{req} is required'}), 400
            
    # Typically only admins/managers can create it and have it auto-approved, 
    # but we will default to 'pending' if it's a partner portal feature. We'll let
    # managers auto-approve it if they create it directly.
    status = 'approved' if user.is_manager() else 'pending'

    try:
        capacity_sqft = float(data['capacity_sqft'])
    except (TypeError, ValueError):
        return jsonify({'error': 'capacity_sqft must be a valid number'}), 400

    warehouse = Warehouse(
        name=data['name'],
        location=data['location'],
        capacity_sqft=capacity_sqft,
        manager_id=data.get('manager_id', user_id),
        status=status,
        contact_phone=data.get('contact_phone'),
        contact_email=data.get('contact_email'),
        operating_hours=data.get('operating_hours')
    )
    
    db.session.add(warehouse)
    db.session.commit()
    
    return jsonify({
        'message': 'Warehouse created successfully',
        'warehouse': warehouse.to_dict()
    }), 201

@warehouses_bp.route('/<warehouse_id>/approve', methods=['POST'])
@jwt_required()
def approve_warehouse(warehouse_id):
    """Approve a pending warehouse request"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Manager access required to approve warehouses'}), 403
        
    warehouse = Warehouse.query.get_or_404(warehouse_id)
    
    if warehouse.status != 'pending':
        return jsonify({'error': f'Warehouse is already {warehouse.status}'}), 400
        
    warehouse.status = 'approved'
    db.session.commit()
    
    return jsonify({
        'message': 'Warehouse approved successfully',
        'warehouse': warehouse.to_dict()
    }), 200

@warehouses_bp.route('/<warehouse_id>', methods=['DELETE'])
@jwt_required()
def delete_warehouse(warehouse_id):
    """Delete or reject a warehouse"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_admin():
        return jsonify({'error': 'Admin access required to delete warehouses'}), 403
        
    warehouse = Warehouse.query.get_or_404(warehouse_id)
    db.session.delete(warehouse)
    db.session.commit()
    
    return jsonify({'message': 'Warehouse deleted successfully'}), 200
