"""
Location Tracking Routes for LogyShip
Real-time GPS tracking, geofencing, and location alerts
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime
from extensions import db, socketio
from models.user import User
from models.truck import Truck
from models.dock import Dock
from models.shipment import Shipment
from models.location_tracking import LocationHistory, LocationAlert, Geofence, RouteOptimization
from utils.location_utils import GeoUtils, LocationTracker, RouteOptimizer

tracking_bp = Blueprint('tracking', __name__)


# ============================================================
# TRUCK LOCATION TRACKING
# ============================================================

@tracking_bp.route('/trucks/<truck_id>/location', methods=['GET'])
@jwt_required()
def get_truck_current_location(truck_id):
    """Get current location of truck"""
    truck = Truck.query.get(truck_id)
    
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    location = LocationTracker.get_current_location('truck', truck_id)
    
    return jsonify({
        'truck_id': truck_id,
        'truck_number': truck.truck_number,
        'current_location': location,
        'status': truck.status
    }), 200


@tracking_bp.route('/trucks/<truck_id>/location/history', methods=['GET'])
@jwt_required()
def get_truck_location_history(truck_id):
    """Get location history of truck"""
    truck = Truck.query.get(truck_id)
    
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    hours = request.args.get('hours', 24, type=int)
    limit = request.args.get('limit', 100, type=int)
    
    locations = LocationTracker.get_location_history('truck', truck_id, hours=hours, limit=limit)
    
    return jsonify({
        'truck_id': truck_id,
        'truck_number': truck.truck_number,
        'locations': locations,
        'total': len(locations)
    }), 200


@tracking_bp.route('/trucks/<truck_id>/location/update', methods=['POST'])
@jwt_required()
def update_truck_location(truck_id):
    """Update truck location (from GPS device)"""
    truck = Truck.query.get(truck_id)
    
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    if not truck.tracking_enabled:
        return jsonify({'error': 'Tracking disabled for this truck'}), 403
    
    data = request.get_json(silent=True) or {}
    
    # Validation
    required_fields = ['latitude', 'longitude']
    for field in required_fields:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400
    
    try:
        latitude = float(data['latitude'])
        longitude = float(data['longitude'])
    except (TypeError, ValueError):
        return jsonify({'error': 'latitude and longitude must be valid numbers'}), 400

    # Update truck current location
    truck.current_latitude = latitude
    truck.current_longitude = longitude
    truck.last_location_update = datetime.utcnow()
    truck.current_speed_kmh = data.get('speed_kmh')
    truck.current_bearing_degrees = data.get('bearing_degrees')
    
    # Emit socket event for real-time tracking updates
    socketio.emit("truck_location_update", {
        'truck_id': truck_id,
        'latitude': latitude,
        'longitude': longitude,
        'speed': data.get('speed_kmh', 0),
        'bearing': data.get('bearing_degrees'),
        'timestamp': datetime.utcnow().isoformat()
    })
    
    # Additional targeted emit to specific shipment room if attached
    shipment_id = data.get('shipment_id')
    if shipment_id:
        socketio.emit('location_update', {
            'truck_id': truck_id,
            'shipment_id': shipment_id,
            'latitude': latitude,
            'longitude': longitude,
            'speed': data.get('speed_kmh', 0),
            'bearing': data.get('bearing_degrees'),
            'timestamp': datetime.utcnow().isoformat()
        }, room=f"shipment_{shipment_id}")
    
    # Record location in history
    location = LocationTracker.record_location(
        entity_type='truck',
        entity_id=truck_id,
        latitude=latitude,
        longitude=longitude,
        accuracy_meters=data.get('accuracy_meters'),
        altitude_meters=data.get('altitude_meters'),
        speed_kmh=data.get('speed_kmh'),
        bearing_degrees=data.get('bearing_degrees'),
        gps_source=data.get('gps_source', 'gps'),
        device_id=truck.gps_device_id,
        shipment_id=data.get('shipment_id')
    )
    
    # Check geofence events
    geofence_alerts = LocationTracker.check_geofence_events(
        'truck', truck_id, latitude, longitude,
        shipment_id=data.get('shipment_id')
    )
    
    db.session.commit()
    
    return jsonify({
        'message': 'Location updated successfully',
        'truck': {
            'id': truck.id,
            'truck_number': truck.truck_number,
            'latitude': truck.current_latitude,
            'longitude': truck.current_longitude,
            'speed_kmh': truck.current_speed_kmh,
            'bearing_degrees': truck.current_bearing_degrees,
            'last_update': truck.last_location_update.isoformat()
        },
        'location_history_id': location.id,
        'alerts_triggered': len(geofence_alerts)
    }), 200


@tracking_bp.route('/trucks/<truck_id>/distance-traveled', methods=['GET'])
@jwt_required()
def get_truck_distance_traveled(truck_id):
    """Get distance traveled by truck in past N hours"""
    truck = Truck.query.get(truck_id)
    
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    hours = request.args.get('hours', 24, type=int)
    
    distance_km = LocationTracker.calculate_travel_distance('truck', truck_id, hours=hours)
    
    return jsonify({
        'truck_id': truck_id,
        'truck_number': truck.truck_number,
        'distance_km': round(distance_km, 2),
        'hours': hours
    }), 200


# ============================================================
# DOCK LOCATION TRACKING & MANAGEMENT
# ============================================================

@tracking_bp.route('/docks/<dock_id>/location', methods=['GET'])
@jwt_required()
def get_dock_location(dock_id):
    """Get dock location"""
    dock = Dock.query.get(dock_id)
    
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
    
    location = None
    if dock.latitude and dock.longitude:
        location = {
            'latitude': dock.latitude,
            'longitude': dock.longitude,
            'accuracy_meters': dock.location_accuracy_meters,
            'updated_at': dock.location_updated_at.isoformat() if dock.location_updated_at else None
        }
    
    return jsonify({
        'dock_id': dock_id,
        'dock_number': dock.dock_number,
        'location': location,
        'status': dock.status
    }), 200


@tracking_bp.route('/docks/<dock_id>/location', methods=['PUT'])
@jwt_required()
def update_dock_location(dock_id):
    """Update dock location"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    dock = Dock.query.get(dock_id)
    
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
    
    data = request.get_json(silent=True) or {}
    
    if 'latitude' not in data or 'longitude' not in data:
        return jsonify({'error': 'latitude and longitude are required'}), 400
    
    try:
        dock.latitude = float(data['latitude'])
        dock.longitude = float(data['longitude'])
    except (TypeError, ValueError):
        return jsonify({'error': 'latitude and longitude must be valid numbers'}), 400

    dock.location_accuracy_meters = data.get('accuracy_meters')
    dock.location_updated_at = datetime.utcnow()
    
    db.session.commit()
    
    return jsonify({
        'message': 'Dock location updated successfully',
        'dock': {
            'id': dock.id,
            'dock_number': dock.dock_number,
            'latitude': dock.latitude,
            'longitude': dock.longitude,
            'zone': dock.zone
        }
    }), 200


# ============================================================
# GEOFENCE MANAGEMENT
# ============================================================

@tracking_bp.route('/geofences', methods=['GET'])
@jwt_required()
def get_geofences():
    """Get all active geofences"""
    zone_type = request.args.get('type')
    
    query = Geofence.query.filter_by(is_active=True)
    
    if zone_type:
        query = query.filter_by(zone_type=zone_type)
    
    geofences = query.all()
    
    return jsonify({
        'geofences': [g.to_dict() for g in geofences],
        'total': len(geofences)
    }), 200


@tracking_bp.route('/geofences', methods=['POST'])
@jwt_required()
def create_geofence():
    """Create new geofence"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    data = request.get_json(silent=True) or {}
    
    required_fields = ['name', 'latitude', 'longitude', 'radius_meters']
    for field in required_fields:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400
    
    try:
        latitude = float(data['latitude'])
        longitude = float(data['longitude'])
        radius_meters = float(data['radius_meters'])
    except (TypeError, ValueError):
        return jsonify({'error': 'latitude, longitude and radius_meters must be valid numbers'}), 400

    geofence = Geofence(
        name=data['name'],
        description=data.get('description'),
        latitude=latitude,
        longitude=longitude,
        radius_meters=radius_meters,
        zone_type=data.get('zone_type', 'general'),
        dock_id=data.get('dock_id'),
        send_alert_on_entry=data.get('send_alert_on_entry', True),
        send_alert_on_exit=data.get('send_alert_on_exit', True),
        is_active=True
    )
    
    db.session.add(geofence)
    db.session.commit()
    
    return jsonify({
        'message': 'Geofence created successfully',
        'geofence': geofence.to_dict()
    }), 201


@tracking_bp.route('/geofences/<geofence_id>', methods=['DELETE'])
@jwt_required()
def delete_geofence(geofence_id):
    """Delete geofence"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    geofence = Geofence.query.get(geofence_id)
    
    if not geofence:
        return jsonify({'error': 'Geofence not found'}), 404
    
    geofence.is_active = False
    db.session.commit()
    
    return jsonify({'message': 'Geofence deleted successfully'}), 200


# ============================================================
# LOCATION ALERTS
# ============================================================

@tracking_bp.route('/alerts', methods=['GET'])
@jwt_required()
def get_location_alerts():
    """Get location alerts"""
    status = request.args.get('status', 'active')
    alert_type = request.args.get('type')
    limit = request.args.get('limit', 50, type=int)
    
    query = LocationAlert.query
    
    if status:
        query = query.filter_by(status=status)
    if alert_type:
        query = query.filter_by(alert_type=alert_type)
    
    alerts = query.order_by(LocationAlert.triggered_at.desc()).limit(limit).all()
    
    return jsonify({
        'alerts': [a.to_dict() for a in alerts],
        'total': len(alerts)
    }), 200


@tracking_bp.route('/alerts/<alert_id>/acknowledge', methods=['POST'])
@jwt_required()
def acknowledge_alert(alert_id):
    """Acknowledge a location alert"""
    alert = LocationAlert.query.get(alert_id)
    
    if not alert:
        return jsonify({'error': 'Alert not found'}), 404
    
    alert.acknowledge()
    db.session.commit()
    
    return jsonify({
        'message': 'Alert acknowledged',
        'alert': alert.to_dict()
    }), 200


@tracking_bp.route('/alerts/<alert_id>/resolve', methods=['POST'])
@jwt_required()
def resolve_alert(alert_id):
    """Resolve a location alert"""
    alert = LocationAlert.query.get(alert_id)
    
    if not alert:
        return jsonify({'error': 'Alert not found'}), 404
    
    alert.resolve()
    db.session.commit()
    
    return jsonify({
        'message': 'Alert resolved',
        'alert': alert.to_dict()
    }), 200


# ============================================================
# ROUTE OPTIMIZATION
# ============================================================

@tracking_bp.route('/routes', methods=['POST'])
@jwt_required()
def create_route():
    """Create optimized route for shipment"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    data = request.get_json(silent=True) or {}
    
    required_fields = ['shipment_id', 'truck_id']
    for field in required_fields:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400
    
    # Verify shipment and truck exist
    shipment = Shipment.query.get(data['shipment_id'])
    truck = Truck.query.get(data['truck_id'])
    
    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404
    if not truck:
        return jsonify({'error': 'Truck not found'}), 404
    
    try:
        planned_start = datetime.fromisoformat(data['planned_start']) if data.get('planned_start') else None
        planned_end = datetime.fromisoformat(data['planned_end']) if data.get('planned_end') else None
    except ValueError:
        return jsonify({'error': 'planned_start and planned_end must be valid ISO datetimes'}), 400

    route = RouteOptimizer.create_route(
        shipment_id=data['shipment_id'],
        truck_id=data['truck_id'],
        waypoints=data.get('waypoints'),
        estimated_duration_minutes=data.get('estimated_duration_minutes'),
        planned_start=planned_start,
        planned_end=planned_end
    )
    
    db.session.commit()
    
    return jsonify({
        'message': 'Route created successfully',
        'route': route.to_dict()
    }), 201


@tracking_bp.route('/routes/<route_id>', methods=['GET'])
@jwt_required()
def get_route(route_id):
    """Get route details"""
    route = RouteOptimization.query.get(route_id)
    
    if not route:
        return jsonify({'error': 'Route not found'}), 404
    
    return jsonify({'route': route.to_dict()}), 200


@tracking_bp.route('/routes/<route_id>/check-deviation', methods=['POST'])
@jwt_required()
def check_route_deviation(route_id):
    """Check if truck is deviating from planned route"""
    route = RouteOptimization.query.get(route_id)
    
    if not route:
        return jsonify({'error': 'Route not found'}), 404
    
    data = request.get_json(silent=True) or {}
    
    if 'latitude' not in data or 'longitude' not in data:
        return jsonify({'error': 'latitude and longitude are required'}), 400
    
    max_deviation = data.get('max_deviation_meters', 2000)
    try:
        latitude = float(data['latitude'])
        longitude = float(data['longitude'])
    except (TypeError, ValueError):
        return jsonify({'error': 'latitude and longitude must be valid numbers'}), 400

    is_deviated = RouteOptimizer.check_route_deviation(
        route_id,
        latitude,
        longitude,
        max_deviation
    )
    
    if is_deviated:
        alert = LocationTracker.create_location_alert(
            alert_type='off_route',
            title='Truck off route',
            entity_type='truck',
            entity_id=route.truck_id,
            description=f'Truck deviated more than {max_deviation}m from planned route',
            latitude=data['latitude'],
            longitude=data['longitude'],
            severity='warning',
            shipment_id=route.shipment_id
        )
        db.session.commit()
    
    return jsonify({
        'route_id': route_id,
        'is_deviated': is_deviated,
        'max_deviation_meters': max_deviation,
        'alert_triggered': is_deviated
    }), 200


# ============================================================
# DISTANCE & ANALYTICS
# ============================================================

@tracking_bp.route('/distance/calculate', methods=['POST'])
@jwt_required()
def calculate_distance():
    """Calculate distance between two points"""
    data = request.get_json(silent=True) or {}
    
    required_fields = ['lat1', 'lon1', 'lat2', 'lon2']
    for field in required_fields:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400
    
    distance_km = GeoUtils.calculate_distance(
        float(data['lat1']),
        float(data['lon1']),
        float(data['lat2']),
        float(data['lon2'])
    )
    
    return jsonify({
        'distance_km': round(distance_km, 2),
        'distance_meters': round(distance_km * 1000, 2),
        'distance_miles': round(distance_km * 0.621371, 2)
    }), 200

# ============================================================
# WEBSOCKET HANDLERS
# ============================================================

from flask_socketio import join_room, leave_room

@socketio.on('join_tracking')
def handle_join_tracking(data):
    """Client joins a room to track a specific shipment or all trucks"""
    room = data.get('room')
    if room:
        join_room(room)
        # Emit confirmation to the specific user that joined
        socketio.emit('joined', {'room': room}, to=request.sid)

@socketio.on('leave_tracking')
def handle_leave_tracking(data):
    """Client leaves a room"""
    room = data.get('room')
    if room:
        leave_room(room)
