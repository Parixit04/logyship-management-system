"""
User Management Routes for LogyShip
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from extensions import db
from models.user import User

users_bp = Blueprint('users', __name__)


@users_bp.route('/', methods=['GET'])
@jwt_required()
def get_users():
    """Get all users (admin/manager only)"""
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    
    if not current_user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    role = request.args.get('role')
    is_active = request.args.get('is_active')
    
    query = User.query
    
    if role:
        query = query.filter_by(role=role)
    if is_active is not None:
        query = query.filter_by(is_active=is_active.lower() == 'true')
    
    users = query.all()
    
    return jsonify({
        'users': [user.to_dict() for user in users]
    }), 200


@users_bp.route('/<user_id>', methods=['GET'])
@jwt_required()
def get_user(user_id):
    """Get single user (admin/manager only)"""
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    
    # Users can view their own profile
    if current_user_id != user_id and not current_user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    return jsonify({'user': user.to_dict()}), 200


@users_bp.route('/<user_id>', methods=['PUT'])
@jwt_required()
def update_user(user_id):
    """Update user (admin only)"""
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    
    if not current_user.is_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    data = request.get_json(silent=True) or {}
    
    # Update fields
    updatable_fields = [
        'first_name', 'last_name', 'phone', 'role',
        'company_name', 'company_id', 'is_active', 'is_verified'
    ]
    
    for field in updatable_fields:
        if field in data:
            setattr(user, field, data[field])
    
    db.session.commit()
    
    return jsonify({
        'message': 'User updated successfully',
        'user': user.to_dict()
    }), 200


@users_bp.route('/<user_id>', methods=['DELETE'])
@jwt_required()
def delete_user(user_id):
    """Delete user (admin only)"""
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    
    if not current_user.is_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    # Prevent self-deletion
    if current_user_id == user_id:
        return jsonify({'error': 'Cannot delete your own account'}), 400
    
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    db.session.delete(user)
    db.session.commit()
    
    return jsonify({'message': 'User deleted successfully'}), 200


@users_bp.route('/drivers', methods=['GET'])
@jwt_required()
def get_drivers():
    """Get all drivers"""
    drivers = User.query.filter_by(role='driver', is_active=True).all()
    
    return jsonify({
        'drivers': [driver.to_dict() for driver in drivers]
    }), 200


@users_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_user_stats():
    """Get user statistics (admin/manager only)"""
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    
    if not current_user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    total_users = User.query.count()
    total_customers = User.query.filter_by(role='customer').count()
    total_drivers = User.query.filter_by(role='driver').count()
    total_managers = User.query.filter_by(role='manager').count()
    total_admins = User.query.filter_by(role='admin').count()
    active_users = User.query.filter_by(is_active=True).count()
    
    return jsonify({
        'total_users': total_users,
        'total_customers': total_customers,
        'total_drivers': total_drivers,
        'total_managers': total_managers,
        'total_admins': total_admins,
        'active_users': active_users
    }), 200
