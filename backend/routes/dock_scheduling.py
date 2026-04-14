"""
Dock Scheduling Routes for LogyShip
Manages dock slots, resource allocation, and shipment scheduling
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta

from extensions import db
from models.user import User
from models.dock import Dock, DockSchedule
from models.shipment_enhanced import DockSlotBooking, DockResource

dock_scheduling_bp = Blueprint('dock_scheduling', __name__)


@dock_scheduling_bp.route('/docks', methods=['GET'])
@jwt_required()
def list_docks():
    """Get all docks with real-time status"""
    docks = Dock.query.filter_by(is_active=True).all()
    
    dock_list = []
    for dock in docks:
        # Get current schedule
        now = datetime.utcnow()
        current_schedule = DockSchedule.query.filter(
            DockSchedule.dock_id == dock.id,
            DockSchedule.scheduled_time <= now,
            DockSchedule.scheduled_time + timedelta(hours=1) >= now
        ).first()
        
        # Get active bookings
        active_bookings = db.session.query(DockSlotBooking).join(DockSchedule).filter(
            DockSchedule.dock_id == dock.id,
            DockSlotBooking.status == 'in_progress'
        ).count()
        
        # Get available slots for next 24 hours
        available_slots = DockSchedule.query.filter(
            DockSchedule.dock_id == dock.id,
            DockSchedule.scheduled_time >= now,
            DockSchedule.scheduled_time <= now + timedelta(days=1),
            DockSchedule.available_slots > 0
        ).count()
        
        dock_list.append({
            'id': dock.id,
            'name': dock.name,
            'location': dock.location,
            'capacity': dock.capacity,
            'current_status': 'active' if current_schedule else 'idle',
            'active_shipments': active_bookings,
            'available_slots_24h': available_slots,
            'loading_bays': dock.loading_bays,
            'unloading_bays': dock.unloading_bays
        })
    
    return jsonify({'docks': dock_list}), 200


@dock_scheduling_bp.route('/docks/<dock_id>/schedule', methods=['GET'])
@jwt_required()
def get_dock_schedule(dock_id):
    """Get dock schedule for next 7 days"""
    dock = Dock.query.get(dock_id)
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
    
    now = datetime.utcnow()
    schedules = DockSchedule.query.filter(
        DockSchedule.dock_id == dock_id,
        DockSchedule.scheduled_time >= now,
        DockSchedule.scheduled_time <= now + timedelta(days=7)
    ).order_by(DockSchedule.scheduled_time).all()
    
    schedule_list = []
    for schedule in schedules:
        # Get bookings for this slot
        bookings = DockSlotBooking.query.filter_by(schedule_id=schedule.id).count()
        
        schedule_list.append({
            'id': schedule.id,
            'date': schedule.scheduled_time.date().isoformat(),
            'time': schedule.scheduled_time.time().isoformat(),
            'slot_duration': f"{schedule.slot_duration_mins} mins",
            'available_slots': schedule.available_slots,
            'booked_slots': bookings,
            'truck_type': schedule.truck_type,
            'service_type': schedule.service_type
        })
    
    return jsonify({'schedules': schedule_list}), 200


@dock_scheduling_bp.route('/docks/<dock_id>/book-slot', methods=['POST'])
@jwt_required()
def book_dock_slot(dock_id):
    """
    Book a dock slot for a shipment
    
    Request:
    {
      "schedule_id": "schedule_uuid",
      "shipment_id": "shipment_uuid",
      "truck_id": "truck_uuid",
      "booking_type": "LOADING",
      "estimated_duration_mins": 30
    }
    """
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    data = request.get_json(silent=True) or {}
    
    # Verify dock exists
    dock = Dock.query.get(dock_id)
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
    
    # Verify schedule exists and has availability
    schedule = DockSchedule.query.get(data.get('schedule_id'))
    if not schedule or schedule.dock_id != dock_id:
        return jsonify({'error': 'Schedule not found'}), 404
    
    if schedule.available_slots <= 0:
        return jsonify({'error': 'No available slots in this schedule'}), 400
    
    # Check for duplicate booking
    existing = DockSlotBooking.query.filter_by(
        schedule_id=schedule.id,
        shipment_id=data.get('shipment_id'),
        status='booked'
    ).first()
    
    if existing:
        return jsonify({'error': 'Shipment already has a booking for this slot'}), 400
    
    # Create booking
    booking = DockSlotBooking(
        schedule_id=schedule.id,
        shipment_id=data.get('shipment_id'),
        truck_id=data.get('truck_id'),
        booking_type=data.get('booking_type', 'LOADING'),
        estimated_duration_mins=data.get('estimated_duration_mins', 30),
        status='booked'
    )
    
    # Reduce available slots
    schedule.available_slots -= 1
    
    db.session.add(booking)
    db.session.commit()
    
    return jsonify({
        'message': 'Slot booked successfully',
        'booking_id': booking.id,
        'scheduled_time': schedule.scheduled_time.isoformat(),
        'slot_duration': f"{schedule.slot_duration_mins} minutes"
    }), 201


@dock_scheduling_bp.route('/docks/<dock_id>/resources', methods=['GET'])
@jwt_required()
def get_dock_resources(dock_id):
    """Get available resources at dock"""
    dock = Dock.query.get(dock_id)
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
    
    resources = DockResource.query.filter_by(dock_id=dock_id).all()
    
    trucks = [r for r in resources if r.resource_type == 'TRUCK']
    staff = [r for r in resources if r.resource_type == 'STAFF']
    
    return jsonify({
        'dock_id': dock_id,
        'trucks': [{
            'id': t.id,
            'truck_id': t.truck_id,
            'driver': t.driver_id,
            'status': t.availability_status,
            'shift': f"{t.shift_start.isoformat()}-{t.shift_end.isoformat()}"
        } for t in trucks],
        'staff': [{
            'id': s.id,
            'name': s.staff_name,
            'role': s.staff_role,
            'status': s.availability_status,
            'shift': f"{s.shift_start.isoformat()}-{s.shift_end.isoformat()}"
        } for s in staff]
    }), 200


@dock_scheduling_bp.route('/docks/<dock_id>/schedule', methods=['POST'])
@jwt_required()
def create_dock_schedule(dock_id):
    """
    Create dock schedule slot (Manager only)
    
    Request:
    {
      "scheduled_time": "2026-02-24T10:00:00",
      "slot_duration_mins": 60,
      "available_slots": 3,
      "truck_type": "MCV",
      "service_type": "EXPRESS"
    }
    """
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Only managers can create schedules'}), 403
    
    dock = Dock.query.get(dock_id)
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
    
    data = request.get_json(silent=True) or {}

    if not data.get('scheduled_time'):
        return jsonify({'error': 'scheduled_time is required'}), 400

    try:
        scheduled_time = datetime.fromisoformat(data.get('scheduled_time'))
    except ValueError:
        return jsonify({'error': 'Invalid scheduled_time format, use ISO 8601'}), 400

    schedule = DockSchedule(
        dock_id=dock_id,
        scheduled_time=scheduled_time,
        slot_duration_mins=data.get('slot_duration_mins', 60),
        available_slots=data.get('available_slots', 1),
        truck_type=data.get('truck_type'),
        service_type=data.get('service_type')
    )
    
    db.session.add(schedule)
    db.session.commit()
    
    return jsonify({
        'message': 'Schedule created',
        'schedule_id': schedule.id
    }), 201


@dock_scheduling_bp.route('/bookings/<booking_id>/start', methods=['POST'])
@jwt_required()
def start_dock_operation(booking_id):
    """Mark dock operation as started"""
    booking = DockSlotBooking.query.get(booking_id)
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404
    
    booking.status = 'in_progress'
    booking.actual_start_time = datetime.utcnow()
    
    db.session.commit()
    
    return jsonify({'message': 'Dock operation started'}), 200


@dock_scheduling_bp.route('/bookings/<booking_id>/complete', methods=['POST'])
@jwt_required()
def complete_dock_operation(booking_id):
    """Mark dock operation as completed"""
    booking = DockSlotBooking.query.get(booking_id)
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404
    
    booking.status = 'completed'
    booking.actual_end_time = datetime.utcnow()
    
    db.session.commit()
    
    return jsonify({
        'message': 'Dock operation completed',
        'duration_mins': (booking.actual_end_time - booking.actual_start_time).total_seconds() / 60
    }), 200


@dock_scheduling_bp.route('/bookings/<booking_id>/cancel', methods=['POST'])
@jwt_required()
def cancel_dock_booking(booking_id):
    """Cancel a dock slot booking"""
    booking = DockSlotBooking.query.get(booking_id)
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404
    
    if booking.status == 'completed':
        return jsonify({'error': 'Cannot cancel completed booking'}), 400
    
    # Free up the slot
    schedule = DockSchedule.query.get(booking.schedule_id)
    schedule.available_slots += 1
    
    booking.status = 'cancelled'
    
    db.session.commit()
    
    return jsonify({'message': 'Booking cancelled, slot freed'}), 200


@dock_scheduling_bp.route('/analytics/dock-utilization', methods=['GET'])
@jwt_required()
def dock_utilization_analytics():
    """Analytics: Dock utilization rates"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Only managers can view analytics'}), 403
    
    docks = Dock.query.filter_by(is_active=True).all()
    
    analytics = []
    for dock in docks:
        # Get last 30 days data
        past_30_days = datetime.utcnow() - timedelta(days=30)
        
        total_slots = db.session.query(DockSchedule).filter(
            DockSchedule.dock_id == dock.id,
            DockSchedule.scheduled_time >= past_30_days
        ).count()
        
        booked_slots = db.session.query(DockSlotBooking).join(DockSchedule).filter(
            DockSchedule.dock_id == dock.id,
            DockSchedule.scheduled_time >= past_30_days,
            DockSlotBooking.status.in_(['booked', 'in_progress', 'completed'])
        ).count()
        
        utilization = (booked_slots / total_slots * 100) if total_slots > 0 else 0
        
        analytics.append({
            'dock_name': dock.name,
            'total_slots_30d': total_slots,
            'booked_slots_30d': booked_slots,
            'utilization_percent': round(utilization, 2),
            'avg_operation_time_mins': 45  # Example
        })
    
    return jsonify({'dock_analytics': analytics}), 200
