from datetime import datetime
import uuid

from extensions import db

class PartnerRegistration(db.Model):
    """Delivery Partner Registration model"""
    
    __tablename__ = 'partner_registrations'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # Personal Info
    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    email = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    
    # Company & Fleet
    company_name = db.Column(db.String(100), nullable=False)
    fleet_size = db.Column(db.Integer, nullable=False)
    operating_cities = db.Column(db.String(255), nullable=False)
    vehicle_types = db.Column(db.String(255), nullable=True)
    
    # Status
    status = db.Column(db.String(20), default='pending') # pending, approved, rejected
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'first_name': self.first_name,
            'last_name': self.last_name,
            'full_name': f"{self.first_name} {self.last_name}",
            'email': self.email,
            'phone': self.phone,
            'company_name': self.company_name,
            'fleet_size': self.fleet_size,
            'operating_cities': self.operating_cities,
            'vehicle_types': self.vehicle_types,
            'status': self.status,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

    def __repr__(self):
        return f"<PartnerRegistration {self.company_name} - {self.status}>"
