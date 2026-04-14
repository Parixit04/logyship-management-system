"""
Authentication Routes for LogyShip
"""

from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from datetime import datetime
import re

from extensions import db
from models.user import User

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/register', methods=['POST'])
def register():
    """Register a new user"""
    data = request.get_json(silent=True) or {}
    
    # Validation
    required_fields = ['email', 'password', 'first_name', 'last_name']
    for field in required_fields:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400
    
    # Email validation
    email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    if not re.match(email_pattern, data['email']):
        return jsonify({'error': 'Invalid email format'}), 400
    
    # Password validation
    if len(data['password']) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400
    
    # Check if user exists
    if User.query.filter_by(email=data['email'].lower()).first():
        return jsonify({'error': 'Email already registered'}), 409
    
    # Create new user
    user = User(
        email=data['email'].lower(),
        first_name=data['first_name'],
        last_name=data['last_name'],
        phone=data.get('phone'),
        role=data.get('role', 'customer'),
        company_name=data.get('company_name'),
        company_id=data.get('company_id')
    )
    user.set_password(data['password'])
    
    db.session.add(user)
    db.session.commit()
    
    # Generate token
    access_token = create_access_token(identity=user.id)
    
    return jsonify({
        'message': 'User registered successfully',
        'user': user.to_dict(),
        'access_token': access_token
    }), 201


@auth_bp.route("/login", methods=["POST"])

def login():
    """Login user"""
    # Accept JSON or form-encoded payloads. Use silent JSON parsing to avoid 415 errors.
    if request.is_json:
        data = request.get_json(silent=True) or {}
    else:
        # fallback to form data or query params when clients send form-encoded requests
        data = request.form.to_dict() or request.args.to_dict() or (request.get_json(silent=True) or {})
        current_app.logger.info(f"Login request with Content-Type={request.content_type}")

    # Validation
    if not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Email and password are required'}), 400

    # Normalize email and find user
    email = data.get('email', '').strip().lower()
    user = User.query.filter_by(email=email).first()

    # Log failed attempts (non-sensitive) to help debugging
    if not user:
        current_app.logger.warning(f"Failed login attempt - user not found: {email}")
        return jsonify({'error': 'Invalid email or password'}), 401

    if not user.check_password(data['password']):
        current_app.logger.warning(f"Failed login attempt - wrong password for: {email}")
        return jsonify({'error': 'Invalid email or password'}), 401

    if not user.is_active:
        current_app.logger.warning(f"Failed login attempt - inactive account: {email}")
        return jsonify({'error': 'Account is deactivated'}), 403
        
    # Allow all recognized roles to log in
    if user.role not in ['admin', 'manager', 'customer', 'driver']:
        current_app.logger.warning(f"Failed login attempt - unknown role ({user.role}): {email}")
        return jsonify({'error': 'Unauthorized role type.'}), 403
    
    # Update last login
    user.last_login = datetime.utcnow()
    db.session.commit()
    
    # Generate token
    access_token = create_access_token(identity=user.id)
    
    return jsonify({
        'message': 'Login successful',
        'user': user.to_dict(),
        'access_token': access_token
    }), 200


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """Get current logged-in user"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    return jsonify({'user': user.to_dict()}), 200


@auth_bp.route('/me', methods=['PUT'])
@jwt_required()
def update_profile():
    """Update user profile"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    data = request.get_json(silent=True) or {}
    
    # Update allowed fields
    allowed_fields = ['first_name', 'last_name', 'phone', 'company_name']
    for field in allowed_fields:
        if field in data:
            setattr(user, field, data[field])
    
    # Update password if provided
    if data.get('password'):
        if len(data['password']) < 6:
            return jsonify({'error': 'Password must be at least 6 characters'}), 400
        user.set_password(data['password'])
    
    db.session.commit()
    
    return jsonify({
        'message': 'Profile updated successfully',
        'user': user.to_dict()
    }), 200


@auth_bp.route('/change-password', methods=['POST'])
@jwt_required()
def change_password():
    """Change user password"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    data = request.get_json(silent=True) or {}
    
    if not data.get('current_password') or not data.get('new_password'):
        return jsonify({'error': 'Current password and new password are required'}), 400
    
    if not user.check_password(data['current_password']):
        return jsonify({'error': 'Current password is incorrect'}), 401
    
    if len(data['new_password']) < 6:
        return jsonify({'error': 'New password must be at least 6 characters'}), 400
    
    user.set_password(data['new_password'])
    db.session.commit()
    
    return jsonify({'message': 'Password changed successfully'}), 200


@auth_bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    """Logout user (client should remove token)"""
    return jsonify({'message': 'Logout successful'}), 200
