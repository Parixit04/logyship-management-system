"""
Location Tracking Utilities for LogyShip
Geofencing, distance calculations, and tracking helpers
"""

import math
from datetime import datetime, timedelta
from extensions import db
from models.location_tracking import LocationHistory, Geofence, LocationAlert, RouteOptimization


class GeoUtils:
    """Geographic utility functions"""
    
    EARTH_RADIUS_KM = 6371  # Earth's radius in kilometers
    
    @staticmethod
    def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """
        Calculate distance between two points using Haversine formula
        Returns distance in kilometers
        """
        if not all([lat1, lon1, lat2, lon2]):
            return 0
        
        lat1_rad = math.radians(lat1)
        lon1_rad = math.radians(lon1)
        lat2_rad = math.radians(lat2)
        lon2_rad = math.radians(lon2)
        
        dlat = lat2_rad - lat1_rad
        dlon = lon2_rad - lon1_rad
        
        a = math.sin(dlat / 2) ** 2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlon / 2) ** 2
        c = 2 * math.asin(math.sqrt(a))
        
        return GeoUtils.EARTH_RADIUS_KM * c
    
    @staticmethod
    def is_within_radius(
        center_lat: float, 
        center_lon: float, 
        point_lat: float, 
        point_lon: float, 
        radius_meters: float
    ) -> bool:
        """Check if point is within radius (in meters) of center"""
        distance_km = GeoUtils.calculate_distance(center_lat, center_lon, point_lat, point_lon)
        distance_meters = distance_km * 1000
        return distance_meters <= radius_meters
    
    @staticmethod
    def calculate_bearing(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """Calculate bearing (direction) from point 1 to point 2"""
        if not all([lat1, lon1, lat2, lon2]):
            return 0
        
        lat1_rad = math.radians(lat1)
        lon1_rad = math.radians(lon1)
        lat2_rad = math.radians(lat2)
        lon2_rad = math.radians(lon2)
        
        dlon = lon2_rad - lon1_rad
        x = math.sin(dlon) * math.cos(lat2_rad)
        y = math.cos(lat1_rad) * math.sin(lat2_rad) - math.sin(lat1_rad) * math.cos(lat2_rad) * math.cos(dlon)
        
        bearing = math.atan2(x, y)
        bearing_degrees = (math.degrees(bearing) + 360) % 360
        
        return bearing_degrees


class LocationTracker:
    """Location tracking operations"""
    
    @staticmethod
    def record_location(
        entity_type: str,
        entity_id: str,
        latitude: float,
        longitude: float,
        **kwargs
    ) -> LocationHistory:
        """Record a location update for truck or dock"""
        location = LocationHistory(
            entity_type=entity_type,
            entity_id=entity_id,
            latitude=latitude,
            longitude=longitude,
            accuracy_meters=kwargs.get('accuracy_meters'),
            altitude_meters=kwargs.get('altitude_meters'),
            speed_kmh=kwargs.get('speed_kmh'),
            bearing_degrees=kwargs.get('bearing_degrees'),
            gps_source=kwargs.get('gps_source', 'gps'),
            device_id=kwargs.get('device_id'),
            shipment_id=kwargs.get('shipment_id')
        )
        db.session.add(location)
        db.session.flush()  # Flush to get the ID
        return location
    
    @staticmethod
    def get_location_history(
        entity_type: str,
        entity_id: str,
        hours: int = 24,
        limit: int = 100
    ) -> list:
        """Get location history for entity in past N hours"""
        since = datetime.utcnow() - timedelta(hours=hours)
        
        locations = LocationHistory.query.filter(
            LocationHistory.entity_type == entity_type,
            LocationHistory.entity_id == entity_id,
            LocationHistory.recorded_at >= since
        ).order_by(LocationHistory.recorded_at.desc()).limit(limit).all()
        
        return [loc.to_dict() for loc in locations]
    
    @staticmethod
    def get_current_location(entity_type: str, entity_id: str) -> dict:
        """Get most recent location for entity"""
        location = LocationHistory.query.filter(
            LocationHistory.entity_type == entity_type,
            LocationHistory.entity_id == entity_id
        ).order_by(LocationHistory.recorded_at.desc()).first()
        
        return location.to_dict() if location else None
    
    @staticmethod
    def calculate_travel_distance(
        entity_type: str,
        entity_id: str,
        hours: int = 24
    ) -> float:
        """Calculate total distance traveled in past N hours"""
        since = datetime.utcnow() - timedelta(hours=hours)
        
        locations = LocationHistory.query.filter(
            LocationHistory.entity_type == entity_type,
            LocationHistory.entity_id == entity_id,
            LocationHistory.recorded_at >= since
        ).order_by(LocationHistory.recorded_at.asc()).all()
        
        if len(locations) < 2:
            return 0
        
        total_distance = 0
        for i in range(len(locations) - 1):
            current = locations[i]
            next_loc = locations[i + 1]
            distance = GeoUtils.calculate_distance(
                current.latitude, current.longitude,
                next_loc.latitude, next_loc.longitude
            )
            total_distance += distance
        
        return total_distance
    
    @staticmethod
    def check_geofence_events(
        entity_type: str,
        entity_id: str,
        latitude: float,
        longitude: float,
        shipment_id: str = None
    ) -> list:
        """Check if location triggers any geofence events"""
        alerts = []
        active_geofences = Geofence.query.filter_by(is_active=True).all()
        
        for geofence in active_geofences:
            is_inside = GeoUtils.is_within_radius(
                geofence.latitude,
                geofence.longitude,
                latitude,
                longitude,
                geofence.radius_meters
            )
            
            # Get last location to check if it was outside
            last_location = LocationHistory.query.filter(
                LocationHistory.entity_type == entity_type,
                LocationHistory.entity_id == entity_id,
                LocationHistory.recorded_at < datetime.utcnow()
            ).order_by(LocationHistory.recorded_at.desc()).offset(1).first()
            
            if last_location:
                was_inside = GeoUtils.is_within_radius(
                    geofence.latitude,
                    geofence.longitude,
                    last_location.latitude,
                    last_location.longitude,
                    geofence.radius_meters
                )
                
                # Entry event
                if is_inside and not was_inside and geofence.send_alert_on_entry:
                    alert = LocationAlert(
                        alert_type='geofence_entry',
                        title=f'Entered {geofence.name}',
                        description=f'{entity_type.capitalize()} entered geofence: {geofence.name}',
                        entity_type=entity_type,
                        entity_id=entity_id,
                        shipment_id=shipment_id,
                        latitude=latitude,
                        longitude=longitude,
                        severity='info'
                    )
                    db.session.add(alert)
                    alerts.append(alert)
                
                # Exit event
                elif not is_inside and was_inside and geofence.send_alert_on_exit:
                    alert = LocationAlert(
                        alert_type='geofence_exit',
                        title=f'Exited {geofence.name}',
                        description=f'{entity_type.capitalize()} exited geofence: {geofence.name}',
                        entity_type=entity_type,
                        entity_id=entity_id,
                        shipment_id=shipment_id,
                        latitude=latitude,
                        longitude=longitude,
                        severity='info'
                    )
                    db.session.add(alert)
                    alerts.append(alert)
        
        return alerts
    
    @staticmethod
    def create_location_alert(
        alert_type: str,
        title: str,
        entity_type: str,
        entity_id: str,
        **kwargs
    ) -> LocationAlert:
        """Create a location-based alert"""
        alert = LocationAlert(
            alert_type=alert_type,
            title=title,
            description=kwargs.get('description'),
            entity_type=entity_type,
            entity_id=entity_id,
            shipment_id=kwargs.get('shipment_id'),
            latitude=kwargs.get('latitude'),
            longitude=kwargs.get('longitude'),
            severity=kwargs.get('severity', 'info'),
            status='active'
        )
        db.session.add(alert)
        db.session.flush()
        return alert


class RouteOptimizer:
    """Route optimization and management"""
    
    @staticmethod
    def create_route(
        shipment_id: str,
        truck_id: str,
        waypoints: list = None,
        **kwargs
    ) -> RouteOptimization:
        """Create a new optimized route"""
        total_distance = 0
        if waypoints and len(waypoints) > 1:
            for i in range(len(waypoints) - 1):
                current = waypoints[i]
                next_point = waypoints[i + 1]
                dist = GeoUtils.calculate_distance(
                    current['lat'], current['lon'],
                    next_point['lat'], next_point['lon']
                )
                total_distance += dist
        
        route = RouteOptimization(
            shipment_id=shipment_id,
            truck_id=truck_id,
            total_distance_km=total_distance,
            estimated_duration_minutes=kwargs.get('estimated_duration_minutes'),
            waypoints=waypoints,
            status='planned',
            planned_start=kwargs.get('planned_start'),
            planned_end=kwargs.get('planned_end')
        )
        db.session.add(route)
        db.session.flush()
        return route
    
    @staticmethod
    def update_route_progress(
        route_id: str,
        actual_distance_km: float = None,
        actual_duration_minutes: int = None,
        status: str = None
    ) -> RouteOptimization:
        """Update route progress"""
        route = RouteOptimization.query.get(route_id)
        if not route:
            return None
        
        if actual_distance_km is not None:
            route.actual_distance_km = actual_distance_km
        if actual_duration_minutes is not None:
            route.actual_duration_minutes = actual_duration_minutes
        if status:
            route.status = status
            if status == 'in_progress' and not route.actual_start:
                route.actual_start = datetime.utcnow()
            elif status == 'completed':
                route.actual_end = datetime.utcnow()
        
        db.session.flush()
        return route
    
    @staticmethod
    def check_route_deviation(
        route_id: str,
        current_lat: float,
        current_lon: float,
        max_deviation_meters: float = 2000
    ) -> bool:
        """Check if current position deviates from planned route"""
        route = RouteOptimization.query.get(route_id)
        if not route or not route.waypoints:
            return False
        
        # Calculate distance to nearest waypoint
        min_distance = float('inf')
        for waypoint in route.waypoints:
            distance_km = GeoUtils.calculate_distance(
                current_lat, current_lon,
                waypoint['lat'], waypoint['lon']
            )
            distance_meters = distance_km * 1000
            if distance_meters < min_distance:
                min_distance = distance_meters
        
        return min_distance > max_deviation_meters
