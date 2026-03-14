# """
# User Model for LogyShip
# Supports role-based access control
# """

# from flask_sqlalchemy import SQLAlchemy
# from werkzeug.security import generate_password_hash, check_password_hash
# from datetime import datetime
# import uuid

# # Import db from app
# from extensions import db


# class User(db.Model):
#     """User model with role-based access control"""
    
#     __tablename__ = 'users'
    
#     id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
#     email = db.Column(db.String(120), unique=True, nullable=False, index=True)
#     password_hash = db.Column(db.String(256), nullable=False)
#     first_name = db.Column(db.String(50), nullable=False)
#     last_name = db.Column(db.String(50), nullable=False)
#     phone = db.Column(db.String(20), nullable=True)
    
#     # Role-based access: 'admin', 'manager', 'customer', 'driver'
#     role = db.Column(db.String(20), default='customer', nullable=False)
    
#     # Account status
#     is_active = db.Column(db.Boolean, default=True)
#     is_verified = db.Column(db.Boolean, default=False)
    
#     # Company information
#     company_name = db.Column(db.String(100), nullable=True)
#     company_id = db.Column(db.String(50), nullable=True)
    
#     # Timestamps
#     created_at = db.Column(db.DateTime, default=datetime.utcnow)
#     updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
#     last_login = db.Column(db.DateTime, nullable=True)
    
#     # Relationships
#     shipments = db.relationship('Shipment', backref='created_by_user', lazy='dynamic')
#     dock_schedules = db.relationship('DockSchedule', backref='scheduled_by_user', lazy='dynamic')
    
#     def set_password(self, password):
#         """Hash and set password"""
#         self.password_hash = generate_password_hash(password, method='pbkdf2:sha256')
    
#     def check_password(self, password):
#         """Check password against hash"""
#         return check_password_hash(self.password_hash, password)
    
#     def to_dict(self):
#         """Convert user to dictionary"""
#         return {
#             'id': self.id,
#             'email': self.email,
#             'first_name': self.first_name,
#             'last_name': self.last_name,
#             'full_name': f"{self.first_name} {self.last_name}",
#             'phone': self.phone,
#             'role': self.role,
#             'is_active': self.is_active,
#             'is_verified': self.is_verified,
#             'company_name': self.company_name,
#             'company_id': self.company_id,
#             'created_at': self.created_at.isoformat() if self.created_at else None,
#             'last_login': self.last_login.isoformat() if self.last_login else None
#         }
    
#     def has_role(self, role):
#         """Check if user has specific role"""
#         return self.role == role
    
#     def is_admin(self):
#         """Check if user is admin"""
#         return self.role == 'admin'
    
#     def is_manager(self):
#         """Check if user is manager or admin"""
#         return self.role in ['manager', 'admin']
    
#     def __repr__(self):
#         return f"<User {self.email} - {self.role}>"


"""
User Model for LogyShip
Supports role-based access control
"""

from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import uuid

from extensions import db


class User(db.Model):
    """User model with role-based access control"""

    __tablename__ = "users"

    # ======================
    # Core fields
    # ======================
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)

    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    phone = db.Column(db.String(20), nullable=True)

    # Roles: admin, manager, customer, driver
    role = db.Column(db.String(20), default="customer", nullable=False)

    # Account status
    is_active = db.Column(db.Boolean, default=True)
    is_verified = db.Column(db.Boolean, default=False)

    # Company info (for customers / managers)
    company_name = db.Column(db.String(100), nullable=True)
    company_id = db.Column(db.String(50), nullable=True)

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_login = db.Column(db.DateTime, nullable=True)

    # ======================
    # Relationships (EXPLICIT — NO AMBIGUITY)
    # ======================

    # Shipments CREATED by this user (admin / manager)
    created_shipments = db.relationship(
        "Shipment",
        foreign_keys="Shipment.created_by",
        back_populates="creator",
        lazy="dynamic"
    )

    # Shipments where this user is the CUSTOMER
    customer_shipments = db.relationship(
        "Shipment",
        foreign_keys="Shipment.customer_id",
        back_populates="customer",
        lazy="dynamic"
    )

    # Shipments where this user is the DRIVER
    driven_shipments = db.relationship(
        "Shipment",
        foreign_keys="Shipment.driver_id",
        back_populates="driver",
        lazy="dynamic"
    )

    # Dock schedules created by this user
    dock_schedules = db.relationship(
        "DockSchedule",
        foreign_keys="DockSchedule.scheduled_by",
        back_populates="scheduler",
        lazy="dynamic"
    )

    # ======================
    # Auth helpers
    # ======================
    def set_password(self, password: str):
        self.password_hash = generate_password_hash(password, method="pbkdf2:sha256")

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    # ======================
    # Role helpers
    # ======================
    def has_role(self, role: str) -> bool:
        return self.role == role

    def is_admin(self) -> bool:
        return self.role == "admin"

    def is_manager(self) -> bool:
        return self.role in ("manager", "admin")

    # ======================
    # Serialization
    # ======================
    def to_dict(self):
        return {
            "id": self.id,
            "email": self.email,
            "first_name": self.first_name,
            "last_name": self.last_name,
            "full_name": f"{self.first_name} {self.last_name}",
            "phone": self.phone,
            "role": self.role,
            "is_active": self.is_active,
            "is_verified": self.is_verified,
            "company_name": self.company_name,
            "company_id": self.company_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "last_login": self.last_login.isoformat() if self.last_login else None,
        }

    def __repr__(self):
        return f"<User {self.email} ({self.role})>"

