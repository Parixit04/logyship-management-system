from flask import Blueprint, request, jsonify
from extensions import db
from models.inquiry import Inquiry
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.user import User

inquiries_bp = Blueprint('inquiries', __name__)

@inquiries_bp.route('/', methods=['POST'])
def create_inquiry():
    data = request.get_json(silent=True) or {}
    
    required_fields = ['name', 'email', 'message', 'page_source']
    for field in required_fields:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400
            
    new_inquiry = Inquiry(
        page_source=data['page_source'],
        name=data['name'],
        email=data['email'],
        phone=data.get('phone', ''),
        message=data['message']
    )
    
    db.session.add(new_inquiry)
    db.session.commit()
    
    return jsonify({
        'message': 'Inquiry submitted successfully',
        'inquiry_id': new_inquiry.id
    }), 201

@inquiries_bp.route('/', methods=['GET'])
@jwt_required()
def get_inquiries():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user.is_manager():
        return jsonify({'error': 'Manager or Admin access required'}), 403
        
    inquiries = Inquiry.query.order_by(Inquiry.created_at.desc()).all()
    return jsonify({
        'inquiries': [{
            'id': i.id,
            'page_source': i.page_source,
            'name': i.name,
            'email': i.email,
            'phone': i.phone,
            'message': i.message,
            'is_resolved': i.is_resolved,
            'created_at': i.created_at.isoformat()
        } for i in inquiries]
    }), 200

@inquiries_bp.route('/<int:inquiry_id>/resolve', methods=['PATCH'])
@jwt_required()
def resolve_inquiry(inquiry_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user.is_manager():
        return jsonify({'error': 'Manager or Admin access required'}), 403
        
    inquiry = Inquiry.query.get_or_404(inquiry_id)
    inquiry.is_resolved = True
    db.session.commit()
    
    return jsonify({'message': 'Inquiry marked as resolved'}), 200
