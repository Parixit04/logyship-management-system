"""
Location Tracking Models for LogyShip
Handles real-time GPS tracking for trucks and docks
"""

from datetime import datetime
import uuid
from extensions import db


class LocationHistory(db.Model):
    """Stores historical location data for trucks and docks"""
    
    __tablename__ = 'location_history'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # Entity being tracked
    entity_type = db.Column(db.String(20), nullable=False)  # 'truck' or 'dock'
    entity_id = db.Column(db.String(36), nullable=False, index=True)
    
    # Location data
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    accuracy_meters = db.Column(db.Float, nullable=True)
    
    # GPS satellite data
    altitude_meters = db.Column(db.Float, nullable=True)
    speed_kmh = db.Column(db.Float, nullable=True)
    bearing_degrees = db.Column(db.Float, nullable=True)
    
    # Metadata
    gps_source = db.Column(db.String(30), default='gps')  # 'gps', 'network', 'wifi', 'manual'
    device_id = db.Column(db.String(50), nullable=True)
    
    # Tracking context
    shipment_id = db.Column(db.String(36), db.ForeignKey('shipments.id'), nullable=True)
    
    # Timestamp
    recorded_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        """Convert location history to dictionary"""
        return {
            'id': self.id,
            'entity_type': self.entity_type,
            'entity_id': self.entity_id,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'accuracy_meters': self.accuracy_meters,
            'altitude_meters': self.altitude_meters,
            'speed_kmh': self.speed_kmh,
            'bearing_degrees': self.bearing_degrees,
            'gps_source': self.gps_source,
            'device_id': self.device_id,
            'shipment_id': self.shipment_id,
            'recorded_at': self.recorded_at.isoformat() if self.recorded_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f"<LocationHistory {self.entity_type}:{self.entity_id} at {self.recorded_at}>"


class Geofence(db.Model):
    """Geofence zones for alerts and automation"""
    
    __tablename__ = 'geofences'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # Geofence info
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, nullable=True)
    
    # Location and radius
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    radius_meters = db.Column(db.Float, default=500)  # Default 500m radius
    
    # Type of geofence
    zone_type = db.Column(db.String(30), default='general')  # 'general', 'dock', 'warehouse', 'delivery', 'danger'
    
    # Associated entities
    dock_id = db.Column(db.String(36), db.ForeignKey('docks.id'), nullable=True)
    
    # Alert settings
    send_alert_on_entry = db.Column(db.Boolean, default=True)
    send_alert_on_exit = db.Column(db.Boolean, default=True)
    
    # Status
    is_active = db.Column(db.Boolean, default=True)
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        """Convert geofence to dictionary"""
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'radius_meters': self.radius_meters,
            'zone_type': self.zone_type,
            'dock_id': self.dock_id,
            'send_alert_on_entry': self.send_alert_on_entry,
            'send_alert_on_exit': self.send_alert_on_exit,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f"<Geofence {self.name}>"


class LocationAlert(db.Model):
    """Location-based alerts for tracking events"""
    
    __tablename__ = 'location_alerts'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # Alert info
    alert_type = db.Column(db.String(30), nullable=False)  # 'geofence_entry', 'geofence_exit', 'speed_violation', 'off_route', 'arrival', 'departure'
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=True)
    
    # Entity and shipment
    entity_type = db.Column(db.String(20), nullable=False)  # 'truck' or 'dock'
    entity_id = db.Column(db.String(36), nullable=False)
    shipment_id = db.Column(db.String(36), db.ForeignKey('shipments.id'), nullable=True)
    
    # Location data
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    
    # Alert status
    severity = db.Column(db.String(20), default='info')  # 'info', 'warning', 'critical'
    status = db.Column(db.String(20), default='active')  # 'active', 'acknowledged', 'resolved'
    
    # Timestamps
    triggered_at = db.Column(db.DateTime, default=datetime.utcnow)
    acknowledged_at = db.Column(db.DateTime, nullable=True)
    resolved_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        """Convert alert to dictionary"""
        return {
            'id': self.id,
            'alert_type': self.alert_type,
            'title': self.title,
            'description': self.description,
            'entity_type': self.entity_type,
            'entity_id': self.entity_id,
            'shipment_id': self.shipment_id,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'severity': self.severity,
            'status': self.status,
            'triggered_at': self.triggered_at.isoformat() if self.triggered_at else None,
            'acknowledged_at': self.acknowledged_at.isoformat() if self.acknowledged_at else None,
            'resolved_at': self.resolved_at.isoformat() if self.resolved_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def acknowledge(self):
        """Mark alert as acknowledged"""
        self.status = 'acknowledged'
        self.acknowledged_at = datetime.utcnow()
    
    def resolve(self):
        """Mark alert as resolved"""
        self.status = 'resolved'
        self.resolved_at = datetime.utcnow()
    
    def __repr__(self):
        return f"<LocationAlert {self.alert_type}:{self.entity_type}:{self.entity_id}>"


class RouteOptimization(db.Model):
    """Stores optimized routes and waypoints for shipments"""
    
    __tablename__ = 'route_optimizations'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # Route info
    shipment_id = db.Column(db.String(36), db.ForeignKey('shipments.id'), nullable=False, index=True)
    truck_id = db.Column(db.String(36), db.ForeignKey('trucks.id'), nullable=False)
    
    # Route metadata
    total_distance_km = db.Column(db.Float, nullable=True)
    estimated_duration_minutes = db.Column(db.Integer, nullable=True)
    waypoints = db.Column(db.JSON, nullable=True)  # Array of lat/lng waypoints
    
    # Route statistics
    actual_distance_km = db.Column(db.Float, nullable=True)
    actual_duration_minutes = db.Column(db.Integer, nullable=True)
    
    # Status
    status = db.Column(db.String(20), default='planned')  # 'planned', 'in_progress', 'completed', 'cancelled'
    
    # Timestamps
    planned_start = db.Column(db.DateTime, nullable=True)
    actual_start = db.Column(db.DateTime, nullable=True)
    planned_end = db.Column(db.DateTime, nullable=True)
    actual_end = db.Column(db.DateTime, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        """Convert route to dictionary"""
        return {
            'id': self.id,
            'shipment_id': self.shipment_id,
            'truck_id': self.truck_id,
            'total_distance_km': self.total_distance_km,
            'estimated_duration_minutes': self.estimated_duration_minutes,
            'waypoints': self.waypoints,
            'actual_distance_km': self.actual_distance_km,
            'actual_duration_minutes': self.actual_duration_minutes,
            'status': self.status,
            'planned_start': self.planned_start.isoformat() if self.planned_start else None,
            'actual_start': self.actual_start.isoformat() if self.actual_start else None,
            'planned_end': self.planned_end.isoformat() if self.planned_end else None,
            'actual_end': self.actual_end.isoformat() if self.actual_end else None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f"<RouteOptimization {self.shipment_id}>"
