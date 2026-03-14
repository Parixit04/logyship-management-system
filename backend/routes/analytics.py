"""
Analytics Routes for LogyShip
Provides real-time statistics and dashboard data
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta
from sqlalchemy import func

from extensions import db
from models.shipment import Shipment
from models.dock import Dock, DockSchedule
from models.truck import Truck
from models.user import User

analytics_bp = Blueprint('analytics', __name__)


@analytics_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def get_dashboard_data():
    """Get main dashboard analytics"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    # Base queries
    shipment_query = Shipment.query
    if user.role == 'customer':
        shipment_query = shipment_query.filter_by(customer_id=user_id)
    
    # Shipment counts
    total_shipments = shipment_query.count()
    pending_shipments = shipment_query.filter_by(status='pending').count()
    in_transit = shipment_query.filter_by(status='in_transit').count()
    at_dock = shipment_query.filter_by(status='at_dock').count()
    completed_today = shipment_query.filter(
        Shipment.status == 'completed',
        Shipment.actual_departure >= datetime.utcnow().replace(hour=0, minute=0, second=0)
    ).count()
    delayed_shipments = shipment_query.filter_by(status='delayed').count()
    
    # Dock statistics
    total_docks = Dock.query.count()
    available_docks = Dock.query.filter_by(status='available').count()
    occupied_docks = Dock.query.filter_by(status='occupied').count()
    dock_utilization = round((occupied_docks / total_docks * 100), 2) if total_docks > 0 else 0
    
    # Truck statistics
    total_trucks = Truck.query.count()
    available_trucks = Truck.query.filter_by(status='available').count()
    in_use_trucks = Truck.query.filter_by(status='in_use').count()
    maintenance_trucks = Truck.query.filter_by(status='maintenance').count()
    
    # Today's schedules
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0)
    today_end = today_start + timedelta(days=1)
    today_schedules = DockSchedule.query.filter(
        DockSchedule.start_time >= today_start,
        DockSchedule.start_time < today_end
    ).count()
    
    # Average wait time - calculate from completed schedules
    completed_schedules = DockSchedule.query.filter_by(status='completed').filter(
        DockSchedule.actual_duration_minutes.isnot(None)
    ).all()
    
    avg_wait_time = 0
    if completed_schedules:
        avg_wait_time = round(sum(s.actual_duration_minutes or 0 for s in completed_schedules) / len(completed_schedules), 2)
    
    # On-time delivery rate
    completed_shipments = shipment_query.filter_by(status='completed').all()
    on_time_count = 0
    for shipment in completed_shipments:
        if shipment.expected_arrival and shipment.actual_arrival:
            if shipment.actual_arrival <= shipment.expected_arrival:
                on_time_count += 1
    
    on_time_rate = round((on_time_count / len(completed_shipments) * 100), 2) if completed_shipments else 0
    
    return jsonify({
        'shipments': {
            'total': total_shipments,
            'pending': pending_shipments,
            'in_transit': in_transit,
            'at_dock': at_dock,
            'completed_today': completed_today,
            'delayed': delayed_shipments
        },
        'docks': {
            'total': total_docks,
            'available': available_docks,
            'occupied': occupied_docks,
            'utilization': dock_utilization
        },
        'trucks': {
            'total': total_trucks,
            'available': available_trucks,
            'in_use': in_use_trucks,
            'maintenance': maintenance_trucks
        },
        'today_schedules': today_schedules,
        'avg_wait_time_minutes': avg_wait_time,
        'on_time_delivery_rate': on_time_rate,
        'updated_at': datetime.utcnow().isoformat()
    }), 200


@analytics_bp.route('/shipments/trend', methods=['GET'])
@jwt_required()
def get_shipment_trend():
    """Get shipment trend for the last 7 days"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    days = request.args.get('days', 7, type=int)
    
    trend_data = []
    for i in range(days - 1, -1, -1):
        date = datetime.utcnow().date() - timedelta(days=i)
        date_start = datetime.combine(date, datetime.min.time())
        date_end = datetime.combine(date, datetime.max.time())
        
        query = Shipment.query.filter(
            Shipment.created_at >= date_start,
            Shipment.created_at <= date_end
        )
        
        if user.role == 'customer':
            query = query.filter_by(customer_id=user_id)
        
        count = query.count()
        
        trend_data.append({
            'date': date.isoformat(),
            'count': count
        })
    
    return jsonify({
        'trend': trend_data,
        'days': days
    }), 200


@analytics_bp.route('/shipments/by-status', methods=['GET'])
@jwt_required()
def get_shipments_by_status():
    """Get shipment distribution by status"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    query = Shipment.query
    if user.role == 'customer':
        query = query.filter_by(customer_id=user_id)
    
    status_counts = db.session.query(
        Shipment.status,
        func.count(Shipment.id)
    ).group_by(Shipment.status).all()
    
    result = [
        {'status': status, 'count': count}
        for status, count in status_counts
    ]
    
    return jsonify({'distribution': result}), 200


@analytics_bp.route('/docks/utilization', methods=['GET'])
@jwt_required()
def get_dock_utilization():
    """Get dock utilization by zone"""
    docks = Dock.query.all()
    
    utilization_data = []
    for dock in docks:
        utilization = dock.get_utilization(days=7)
        utilization_data.append({
            'dock_id': dock.id,
            'dock_number': dock.dock_number,
            'zone': dock.zone,
            'utilization_percentage': utilization
        })
    
    return jsonify({
        'utilization': utilization_data,
        'average': round(sum(d['utilization_percentage'] for d in utilization_data) / len(utilization_data), 2) if utilization_data else 0
    }), 200


@analytics_bp.route('/performance', methods=['GET'])
@jwt_required()
def get_performance_metrics():
    """Get key performance metrics"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    # On-time delivery rate
    query = Shipment.query.filter_by(status='completed')
    if user.role == 'customer':
        query = query.filter_by(customer_id=user_id)
    
    completed_shipments = query.all()
    
    on_time_count = 0
    for shipment in completed_shipments:
        if shipment.expected_arrival and shipment.actual_arrival:
            if shipment.actual_arrival <= shipment.expected_arrival:
                on_time_count += 1
    
    on_time_rate = round((on_time_count / len(completed_shipments) * 100), 2) if completed_shipments else 0
    
    # Average loading time
    schedules = DockSchedule.query.filter_by(status='completed').all()
    avg_loading_time = 0
    if schedules:
        total_time = sum(s.actual_duration_minutes or 0 for s in schedules)
        avg_loading_time = round(total_time / len(schedules), 2)
    
    # Dock efficiency
    total_docks = Dock.query.count()
    active_docks = Dock.query.filter(Dock.status.in_(['available', 'occupied'])).count()
    dock_efficiency = round((active_docks / total_docks * 100), 2) if total_docks > 0 else 0
    
    return jsonify({
        'on_time_delivery_rate': on_time_rate,
        'average_loading_time_minutes': avg_loading_time,
        'dock_efficiency': dock_efficiency,
        'total_completed': len(completed_shipments)
    }), 200


@analytics_bp.route('/realtime', methods=['GET'])
@jwt_required()
def get_realtime_data():
    """Get real-time operational data"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    # Current active shipments
    query = Shipment.query.filter(Shipment.status.in_(['in_transit', 'at_dock', 'loading']))
    if user.role == 'customer':
        query = query.filter_by(customer_id=user_id)
    
    active_shipments = query.count()
    
    # Trucks currently at dock
    trucks_at_dock = Truck.query.filter_by(status='in_use').count()
    
    # Current queue (waiting trucks)
    waiting_trucks = Shipment.query.filter_by(status='pending').count()
    
    # Today's completed
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0)
    completed_today = Shipment.query.filter(
        Shipment.status == 'completed',
        Shipment.actual_departure >= today_start
    ).count()
    
    return jsonify({
        'active_shipments': active_shipments,
        'trucks_at_dock': trucks_at_dock,
        'waiting_trucks': waiting_trucks,
        'completed_today': completed_today,
        'timestamp': datetime.utcnow().isoformat()
    }), 200
