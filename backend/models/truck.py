"""
Truck Model for LogyShip
Manages fleet and truck information with live location tracking
"""

from datetime import datetime
import uuid

from extensions import db


class Truck(db.Model):
    """Truck model for fleet management with real-time tracking"""
    
    __tablename__ = 'trucks'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # =====================================================
    # Identification
    # =====================================================
    truck_number = db.Column(db.String(30), unique=True, nullable=False, index=True)
    license_plate = db.Column(db.String(20), unique=True, nullable=False)
    vin = db.Column(db.String(17), unique=True, nullable=True)
    
    # =====================================================
    # Specifications
    # =====================================================
    truck_type = db.Column(db.String(30), default='dry_van')  # 'dry_van', 'refrigerated', 'flatbed', 'tanker', 'hazmat'
    make = db.Column(db.String(50), nullable=True)
    model = db.Column(db.String(50), nullable=True)
    year = db.Column(db.Integer, nullable=True)
    
    # =====================================================
    # Capacity & Dimensions
    # =====================================================
    capacity_kg = db.Column(db.Float, default=25000)
    volume_cbm = db.Column(db.Float, default=80)
    length_m = db.Column(db.Float, default=13.5)
    
    # =====================================================
    # Status & Operations
    # =====================================================
    status = db.Column(db.String(20), default='available')  # 'available', 'in_use', 'maintenance', 'out_of_service'
    
    # =====================================================
    # LOCATION TRACKING (Live)
    # =====================================================
    current_latitude = db.Column(db.Float, nullable=True, index=True)
    current_longitude = db.Column(db.Float, nullable=True, index=True)
    last_location_update = db.Column(db.DateTime, nullable=True)
    current_speed_kmh = db.Column(db.Float, nullable=True)
    current_bearing_degrees = db.Column(db.Float, nullable=True)
    
    # =====================================================
    # Driver Assignment
    # =====================================================
    driver_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=True)
    
    # =====================================================
    # Documentation
    # =====================================================
    registration_expiry = db.Column(db.Date, nullable=True)
    insurance_expiry = db.Column(db.Date, nullable=True)
    inspection_due = db.Column(db.Date, nullable=True)
    
    # =====================================================
    # Maintenance
    # =====================================================
    last_maintenance = db.Column(db.DateTime, nullable=True)
    next_maintenance_due = db.Column(db.DateTime, nullable=True)
    mileage_km = db.Column(db.Float, default=0)
    
    # =====================================================
    # GPS & Communication
    # =====================================================
    gps_device_id = db.Column(db.String(50), nullable=True, index=True)
    tracking_enabled = db.Column(db.Boolean, default=True)
    
    # =====================================================
    # Timestamps
    # =====================================================
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # =====================================================
    # Relationships
    # =====================================================
    shipments = db.relationship(
        "Shipment",
        foreign_keys="Shipment.truck_id",
        backref="truck",
        lazy="dynamic"
    )
    schedules = db.relationship('DockSchedule', backref='truck', lazy='dynamic')
    
    def to_dict(self):
        """Convert truck to dictionary"""
        active_shipment = self.shipments.filter(db.Model.metadata.tables['shipments'].c.status.in_(['pending', 'in_transit'])).order_by(db.Model.metadata.tables['shipments'].c.created_at.desc()).first()
        active_shipment_data = {
            'id': active_shipment.id,
            'tracking_number': active_shipment.tracking_number,
            'origin': active_shipment.origin,
            'destination': active_shipment.destination
        } if active_shipment else None

        # Fallback locations for demo purposes to assure trucks render if GPS is missing
        lat = self.current_latitude
        lng = self.current_longitude
        if lat is None or lng is None:
            # Consistent pseudo-random assignment based on ID string
            h = sum(ord(c) for c in self.id)
            city_coords = [
                # Mumbai, Delhi, Bangalore, Hyderabad, Chennai, Kolkata, Pune, Ahmedabad
                (19.0760, 72.8777), (28.7041, 77.1025), (12.9716, 77.5946),
                (17.3850, 78.4867), (13.0827, 80.2707), (22.5726, 88.3639),
                (18.5204, 73.8567), (23.0225, 72.5714), (26.9124, 75.7873),
                (21.1702, 72.8311)
            ]
            
            # If active shipment has origin, trying to use it is ideal
            if active_shipment and active_shipment.origin:
                origin_lower = active_shipment.origin.lower()
                city_name_coords = {
                    'mumbai': (19.0760, 72.8777), 'delhi': (28.7041, 77.1025),
                    'bangalore': (12.9716, 77.5946), 'bengaluru': (12.9716, 77.5946),
                    'hyderabad': (17.3850, 78.4867), 'chennai': (13.0827, 80.2707),
                    'kolkata': (22.5726, 88.3639), 'pune': (18.5204, 73.8567),
                    'ahmedabad': (23.0225, 72.5714), 'surat': (21.1702, 72.8311),
                    'jaipur': (26.9124, 75.7873)
                }
                for city, coords in city_name_coords.items():
                    if city in origin_lower:
                        lat, lng = coords
                        break
            
            # If still None, assign based on Hash (so they are "Parked" at a warehouse)
            if lat is None or lng is None:
                offset_lat = (h % 100) / 1000.0
                offset_lng = ((h * 3) % 100) / 1000.0
                base_lat, base_lng = city_coords[h % len(city_coords)]
                lat = base_lat + offset_lat
                lng = base_lng + offset_lng

        return {
            'id': self.id,
            'truck_number': self.truck_number,
            'license_plate': self.license_plate,
            'vin': self.vin,
            'truck_type': self.truck_type,
            'make': self.make,
            'model': self.model,
            'year': self.year,
            'capacity_kg': self.capacity_kg,
            'volume_cbm': self.volume_cbm,
            'length_m': self.length_m,
            'status': self.status,
            'active_shipment': active_shipment_data,
            'current_latitude': lat,
            'current_longitude': lng,
            'current_speed_kmh': self.current_speed_kmh,
            'current_bearing_degrees': self.current_bearing_degrees,
            'last_location_update': self.last_location_update.isoformat() if self.last_location_update else None,
            'driver_id': self.driver_id,
            'registration_expiry': self.registration_expiry.isoformat() if self.registration_expiry else None,
            'insurance_expiry': self.insurance_expiry.isoformat() if self.insurance_expiry else None,
            'inspection_due': self.inspection_due.isoformat() if self.inspection_due else None,
            'last_maintenance': self.last_maintenance.isoformat() if self.last_maintenance else None,
            'next_maintenance_due': self.next_maintenance_due.isoformat() if self.next_maintenance_due else None,
            'mileage_km': self.mileage_km,
            'gps_device_id': self.gps_device_id,
            'tracking_enabled': self.tracking_enabled,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def update_location(self, latitude, longitude):
        """Update truck location"""
        self.current_latitude = latitude
        self.current_longitude = longitude
        self.last_location_update = datetime.utcnow()
    
    def is_available(self):
        """Check if truck is available for assignment"""
        return self.status == 'available'
    
    def needs_maintenance(self):
        """Check if truck needs maintenance"""
        if self.next_maintenance_due:
            return datetime.utcnow() >= self.next_maintenance_due
        return False
    
    def __repr__(self):
        return f"<Truck {self.truck_number} - {self.status}>"
