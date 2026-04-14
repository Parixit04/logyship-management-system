"""
Dock and DockSchedule Routes for LogyShip
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta, time

from extensions import db
from models.dock import Dock, DockSchedule
from models.user import User
from utils.notifications import send_dock_booking_email, send_dock_booking_sms

docks_bp = Blueprint('docks', __name__)


@docks_bp.route('/', methods=['GET'])
@jwt_required()
def get_docks():
    """Get all docks"""
    status = request.args.get('status')
    zone = request.args.get('zone')
    dock_type = request.args.get('type')
    
    query = Dock.query
    
    if status:
        query = query.filter_by(status=status)
    if zone:
        query = query.filter_by(zone=zone)
    if dock_type:
        query = query.filter_by(dock_type=dock_type)
    
    docks = query.all()
    
    return jsonify({
        'docks': [dock.to_dict() for dock in docks]
    }), 200


@docks_bp.route('/<dock_id>', methods=['GET'])
@jwt_required()
def get_dock(dock_id):
    """Get single dock"""
    dock = Dock.query.get(dock_id)
    
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
    
    return jsonify({'dock': dock.to_dict()}), 200


@docks_bp.route('', methods=['POST'])
@jwt_required()
def create_dock():
    """Create new dock (admin/manager/driver only)"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if user.role not in ['admin', 'manager', 'driver']:
        return jsonify({'error': 'Admin, manager, or driver access required'}), 403
    
    data = request.get_json(silent=True) or {}
    
    # Validation
    if not data.get('dock_number') or not data.get('name'):
        return jsonify({'error': 'Dock number and name are required'}), 400
    
    # Check if dock number exists
    if Dock.query.filter_by(dock_number=data['dock_number']).first():
        return jsonify({'error': 'Dock number already exists'}), 409
    
    dock = Dock(
        dock_number=data['dock_number'],
        name=data['name'],
        dock_type=data.get('dock_type', 'standard'),
        capacity_kg=data.get('capacity_kg', 50000),
        length_m=data.get('length_m', 15),
        width_m=data.get('width_m', 4),
        has_dock_leveler=data.get('has_dock_leveler', True),
        has_refrigeration=data.get('has_refrigeration', False),
        has_hazmat_certification=data.get('has_hazmat_certification', False),
        latitude=data.get('latitude'),
        longitude=data.get('longitude'),
        location_accuracy_meters=data.get('location_accuracy_meters'),
        location_updated_at=datetime.utcnow() if data.get('latitude') else None,
        zone=data.get('zone', 'A'),
        location_notes=data.get('location_notes')
    )
    
    db.session.add(dock)
    db.session.commit()
    
    return jsonify({
        'message': 'Dock created successfully',
        'dock': dock.to_dict()
    }), 201


@docks_bp.route('/<dock_id>', methods=['PUT'])
@jwt_required()
def update_dock(dock_id):
    """Update dock (admin/manager only)"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user.is_manager():
        return jsonify({'error': 'Manager access required'}), 403
    
    dock = Dock.query.get(dock_id)
    
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
    
    data = request.get_json(silent=True) or {}
    
    # Update fields
    updatable_fields = [
        'name', 'dock_type', 'capacity_kg', 'length_m', 'width_m',
        'status', 'has_dock_leveler', 'has_refrigeration',
        'has_hazmat_certification', 'zone', 'location_notes',
        'latitude', 'longitude', 'location_accuracy_meters'
    ]
    
    for field in updatable_fields:
        if field in data:
            setattr(dock, field, data[field])
    
    # Update location timestamp if any location field changed
    if any(field in data for field in ['latitude', 'longitude', 'location_accuracy_meters']):
        dock.location_updated_at = datetime.utcnow()
    
    db.session.commit()
    
    return jsonify({
        'message': 'Dock updated successfully',
        'dock': dock.to_dict()
    }), 200


@docks_bp.route('/<dock_id>/availability', methods=['GET'])
@jwt_required()
def check_availability(dock_id):
    """Check dock availability for time range"""
    dock = Dock.query.get(dock_id)
    
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
    
    start_time_str = request.args.get('start_time')
    end_time_str = request.args.get('end_time')
    
    if not start_time_str or not end_time_str:
        return jsonify({'error': 'start_time and end_time are required'}), 400
    
    try:
        start_time = datetime.fromisoformat(start_time_str)
        end_time = datetime.fromisoformat(end_time_str)
    except ValueError:
        return jsonify({'error': 'Invalid datetime format'}), 400
    
    is_available = dock.is_available(start_time, end_time)
    
    return jsonify({
        'dock_id': dock_id,
        'start_time': start_time_str,
        'end_time': end_time_str,
        'is_available': is_available
    }), 200


@docks_bp.route('/<dock_id>/utilization', methods=['GET'])
@jwt_required()
def get_utilization(dock_id):
    """Get dock utilization stats"""
    dock = Dock.query.get(dock_id)
    
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
    
    days = request.args.get('days', 7, type=int)
    utilization = dock.get_utilization(days)
    
    return jsonify({
        'dock_id': dock_id,
        'utilization_percentage': utilization,
        'period_days': days
    }), 200


# Dock Schedule Routes

@docks_bp.route('/schedules', methods=['GET'])
@jwt_required()
def get_schedules():
    """Get all dock schedules"""
    dock_id = request.args.get('dock_id')
    date_str = request.args.get('date')
    status = request.args.get('status')
    
    query = DockSchedule.query
    
    if dock_id:
        query = query.filter_by(dock_id=dock_id)
    if status:
        query = query.filter_by(status=status)
    if date_str:
        try:
            date = datetime.fromisoformat(date_str)
            next_day = date + timedelta(days=1)
            query = query.filter(
                DockSchedule.start_time >= date,
                DockSchedule.start_time < next_day
            )
        except ValueError:
            return jsonify({'error': 'Invalid date format'}), 400
    
    # Order by start time
    query = query.order_by(DockSchedule.start_time)
    
    schedules = query.all()
    
    return jsonify({
        'schedules': [s.to_dict() for s in schedules]
    }), 200


@docks_bp.route('/schedules', methods=['POST'])
@jwt_required()
def create_schedule():
    """Create new dock schedule"""
    user_id = get_jwt_identity()
    
    data = request.get_json(silent=True) or {}
    
    # Validation
    required_fields = ['dock_id', 'start_time', 'end_time']
    for field in required_fields:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400
    
    dock = Dock.query.get(data['dock_id'])
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
    
    try:
        start_time = datetime.fromisoformat(data['start_time'])
        end_time = datetime.fromisoformat(data['end_time'])
    except ValueError:
        return jsonify({'error': 'Invalid datetime format'}), 400
    
    # Check availability
    if not dock.is_available(start_time, end_time):
        return jsonify({'error': 'Dock is not available for this time slot'}), 409
    
    schedule = DockSchedule(
        dock_id=data['dock_id'],
        shipment_id=data.get('shipment_id'),
        truck_id=data.get('truck_id'),
        scheduled_by=user_id,
        start_time=start_time,
        end_time=end_time,
        activity_type=data.get('activity_type', 'loading'),
        expected_duration_minutes=data.get('expected_duration_minutes', 60),
        notes=data.get('notes')
    )
    
    dock.status = 'reserved'
    
    db.session.add(schedule)
    db.session.commit()
    
    # Send Booking Notifications
    user = User.query.get(user_id)
    if user:
        customer_name = f"{user.first_name} {user.last_name}".strip() or user.email
        schedule_details = {
            'dock_number': dock.dock_number,
            'activity_type': schedule.activity_type,
            'start_time': schedule.start_time.strftime('%Y-%m-%d %H:%M UTC'),
            'end_time': schedule.end_time.strftime('%Y-%m-%d %H:%M UTC')
        }
        
        # Email Notification
        if user.email:
            send_dock_booking_email(
                user.email,
                customer_name,
                schedule.id,
                schedule_details
            )
            
        # SMS Notification
        if user.phone:
            send_dock_booking_sms(
                user.phone,
                schedule.id,
                dock.dock_number,
                schedule_details['start_time']
            )
    
    return jsonify({
        'message': 'Schedule created successfully',
        'schedule': schedule.to_dict()
    }), 201


@docks_bp.route('/schedules/<schedule_id>', methods=['GET'])
@jwt_required()
def get_schedule(schedule_id):
    """Get single schedule"""
    schedule = DockSchedule.query.get(schedule_id)
    
    if not schedule:
        return jsonify({'error': 'Schedule not found'}), 404
    
    return jsonify({'schedule': schedule.to_dict()}), 200


@docks_bp.route('/schedules/<schedule_id>/checkin', methods=['POST'])
@jwt_required()
def check_in(schedule_id):
    """Check in for scheduled slot"""
    schedule = DockSchedule.query.get(schedule_id)
    
    if not schedule:
        return jsonify({'error': 'Schedule not found'}), 404
    
    schedule.check_in()
    
    # Update dock status
    dock = Dock.query.get(schedule.dock_id)
    if dock:
        dock.status = 'occupied'
    
    db.session.commit()
    
    return jsonify({
        'message': 'Checked in successfully',
        'schedule': schedule.to_dict()
    }), 200


@docks_bp.route('/schedules/<schedule_id>/checkout', methods=['POST'])
@jwt_required()
def check_out(schedule_id):
    """Check out from scheduled slot"""
    schedule = DockSchedule.query.get(schedule_id)
    
    if not schedule:
        return jsonify({'error': 'Schedule not found'}), 404
    
    schedule.check_out()
    
    # Update dock status
    dock = Dock.query.get(schedule.dock_id)
    if dock:
        dock.status = 'available'
    
    db.session.commit()
    
    return jsonify({
        'message': 'Checked out successfully',
        'schedule': schedule.to_dict()
    }), 200


@docks_bp.route('/schedules/<schedule_id>/cancel', methods=['POST'])
@jwt_required()
def cancel_schedule(schedule_id):
    """Cancel schedule"""
    schedule = DockSchedule.query.get(schedule_id)
    
    if not schedule:
        return jsonify({'error': 'Schedule not found'}), 404
    
    data = request.get_json(silent=True) or {} or {}
    schedule.cancel(data.get('reason'))
    
    db.session.commit()
    
    return jsonify({
        'message': 'Schedule cancelled successfully',
        'schedule': schedule.to_dict()
    }), 200


@docks_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_dock_stats():
    """Get dock statistics"""
    total_docks = Dock.query.count()
    available_docks = Dock.query.filter_by(status='available').count()
    occupied_docks = Dock.query.filter_by(status='occupied').count()
    maintenance_docks = Dock.query.filter_by(status='maintenance').count()
    
    today = datetime.utcnow().date()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    
    today_schedules = DockSchedule.query.filter(
        DockSchedule.start_time >= today_start,
        DockSchedule.start_time <= today_end
    ).count()
    
    return jsonify({
        'total_docks': total_docks,
        'available_docks': available_docks,
        'occupied_docks': occupied_docks,
        'maintenance_docks': maintenance_docks,
        'today_schedules': today_schedules
    }), 200

@docks_bp.route('/<dock_id>', methods=['DELETE'])
@jwt_required()
def delete_dock(dock_id):
    """Delete dock (admin/manager/driver only)"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if user.role not in ['admin', 'manager', 'driver']:
        return jsonify({'error': 'Admin, manager, or driver access required'}), 403
    
    dock = Dock.query.get(dock_id)
    
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
        
    db.session.delete(dock)
    db.session.commit()
    
    return jsonify({'message': 'Dock deleted successfully'}), 200

# ==========================================
# New Features: Dock Slot Booking Endpoints
# ==========================================

@docks_bp.route('/available-slots', methods=['GET'])
@jwt_required()
def get_available_slots():
    """Get available dock slots for a specific date"""
    date_str = request.args.get('date')
    dock_id = request.args.get('dock_id')
    booking_type = request.args.get('booking_type', 'LOADING')
    
    if not date_str:
        return jsonify({'error': 'date parameter is required (YYYY-MM-DD)'}), 400
        
    try:
        query_date = datetime.strptime(date_str, '%Y-%m-%d').date()
    except ValueError:
        return jsonify({'error': 'Invalid date format, use YYYY-MM-DD'}), 400
        
    docks_query = Dock.query.filter_by(status='available')
    if dock_id:
        docks_query = docks_query.filter_by(id=dock_id)
    
    docks = docks_query.all()
    available_slots = []
    
    # Generate hourly slots from 6 AM to 10 PM (operating hours)
    for dock in docks:
        start_hour = dock.operating_hours_start.hour if dock.operating_hours_start else 6
        end_hour = dock.operating_hours_end.hour if dock.operating_hours_end else 22
        
        for hour in range(start_hour, end_hour):
            slot_time = datetime.combine(query_date, time(hour, 0))
            
            # Skip past slots for today
            if slot_time <= datetime.utcnow():
                continue
                
            slot_end = slot_time + timedelta(hours=1)
            
            if dock.is_available(slot_time, slot_end):
                available_slots.append({
                    "dock_id": dock.id,
                    "dock_name": dock.name,
                    "dock_city": getattr(dock, "city", "Unknown"), 
                    "slot_time": slot_time.isoformat(),
                    "booking_type": booking_type
                })
                
    return jsonify({"available_slots": available_slots}), 200


@docks_bp.route('/book-slot', methods=['POST'])
@jwt_required()
def book_slot():
    """Book a dock slot"""
    user_id = get_jwt_identity()
    data = request.get_json(silent=True) or {}
    
    required_fields = ['dock_id', 'booking_date', 'booking_time', 'booking_type']
    if not all(k in data for k in required_fields):
        return jsonify({'error': 'Missing required fields'}), 400
        
    dock = Dock.query.get(data['dock_id'])
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
        
    try:
        booking_date = datetime.strptime(data['booking_date'], '%Y-%m-%d').date()
        booking_time = datetime.strptime(data['booking_time'], '%H:%M').time()
        start_time = datetime.combine(booking_date, booking_time)
        
        duration_mins = int(data.get('estimated_duration_mins', 60))
        end_time = start_time + timedelta(minutes=duration_mins)
    except ValueError:
        return jsonify({'error': 'Invalid date or time format'}), 400
        
    if not dock.is_available(start_time, end_time):
        return jsonify({'error': 'Time slot is already booked'}), 409
        
    schedule = DockSchedule(
        dock_id=dock.id,
        scheduled_by=user_id,
        start_time=start_time,
        end_time=end_time,
        activity_type=data['booking_type'],
        expected_duration_minutes=duration_mins,
        truck_id=data.get('truck_id'),
        shipment_id=data.get('shipment_id')
    )
    
    dock.status = 'reserved'
    
    db.session.add(schedule)
    db.session.commit()
    
    # Send email notification
    user = User.query.get(user_id)
    if user and user.email:
        customer_name = f"{user.first_name} {user.last_name}".strip() or user.email
        schedule_details = {
            'dock_number': dock.name,
            'activity_type': data['booking_type'],
            'start_time': start_time.isoformat(),
            'end_time': end_time.isoformat()
        }
        send_dock_booking_email(user.email, customer_name, schedule.id, schedule_details)
        
    
    return jsonify({
        "message": "Dock slot booked successfully",
        "booking_id": schedule.id,
        "dock_name": dock.name,
        "booking_datetime": start_time.isoformat(),
        "duration_mins": duration_mins,
        "status": "booked"
    }), 201


@docks_bp.route('/my-bookings', methods=['GET'])
@jwt_required()
def get_my_bookings():
    """Retrieve existing dock bookings for the current user"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    schedules = DockSchedule.query.filter_by(scheduled_by=user_id).order_by(DockSchedule.start_time).all()
    
    bookings = []
    for s in schedules:
        bookings.append({
            "id": s.id,
            "dock_name": getattr(s.dock, 'name', 'Unknown'),
            "booking_date": s.start_time.strftime('%Y-%m-%d'),
            "booking_time": s.start_time.strftime('%H:%M'),
            "booking_type": s.activity_type,
            "duration": s.expected_duration_minutes,
            "truck_id": s.truck_id,
            "status": s.status if s.status != "scheduled" else "booked"
        })
        
    return jsonify({"bookings": bookings}), 200


@docks_bp.route('/bookings/<booking_id>/start', methods=['POST'])
@jwt_required()
def start_booking(booking_id):
    """Start a booking (Manager/Admin/Dock Operator)"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if user.role not in ['admin', 'manager', 'operator']:
        return jsonify({'error': 'Admin or Manager access required'}), 403
        
    schedule = DockSchedule.query.get(booking_id)
    if not schedule:
        return jsonify({'error': 'Booking not found'}), 404
        
    schedule.check_in()
    db.session.commit()
    
    return jsonify({
        "message": "Booking started",
        "booking_id": schedule.id
    }), 200


@docks_bp.route('/bookings/<booking_id>/complete', methods=['POST'])
@jwt_required()
def complete_booking(booking_id):
    """Complete a booking (Manager/Admin/Dock Operator)"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if user.role not in ['admin', 'manager', 'operator']:
        return jsonify({'error': 'Admin or Manager access required'}), 403
        
    schedule = DockSchedule.query.get(booking_id)
    if not schedule:
        return jsonify({'error': 'Booking not found'}), 404
        
    schedule.check_out()
    db.session.commit()
    
    return jsonify({
        "message": "Booking completed",
        "booking_id": schedule.id
    }), 200


@docks_bp.route('/bookings/<booking_id>/cancel', methods=['POST'])
@jwt_required()
def user_cancel_booking(booking_id):
    """Cancel a booking"""
    user_id = get_jwt_identity()
    schedule = DockSchedule.query.get(booking_id)
    
    if not schedule:
        return jsonify({'error': 'Booking not found'}), 404
        
    user = User.query.get(user_id)
    if schedule.scheduled_by != user_id and user.role not in ['admin', 'manager']:
        return jsonify({'error': 'Not authorized to cancel this booking'}), 403
        
    schedule.cancel()
    db.session.commit()
    
    return jsonify({"message": "Booking cancelled"}), 200


@docks_bp.route('/dock-schedule/<dock_id>', methods=['GET'])
@jwt_required()
def get_single_dock_schedule(dock_id):
    """Get schedule for a particular dock based on from-to dates"""
    dock = Dock.query.get(dock_id)
    if not dock:
        return jsonify({'error': 'Dock not found'}), 404
        
    from_date_str = request.args.get('from')
    to_date_str = request.args.get('to')
    
    if not from_date_str or not to_date_str:
        return jsonify({'error': 'from and to parameters are required'}), 400
        
    try:
        from_date = datetime.strptime(from_date_str, '%Y-%m-%d')
        to_date = datetime.strptime(to_date_str, '%Y-%m-%d') + timedelta(days=1)
    except ValueError:
        return jsonify({'error': 'Invalid date format, use YYYY-MM-DD'}), 400
        
    schedules = DockSchedule.query.filter(
        DockSchedule.dock_id == dock_id,
        DockSchedule.start_time >= from_date,
        DockSchedule.start_time < to_date
    ).all()
    
    bookings = []
    for s in schedules:
        bookings.append({
            "id": s.id,
            "shipment_id": s.shipment_id,
            "truck_id": s.truck_id,
            "booking_type": s.activity_type,
            "start_time": s.start_time.isoformat(),
            "end_time": s.end_time.isoformat() if s.end_time else None,
            "duration_mins": s.expected_duration_minutes,
            "status": s.status if s.status != "scheduled" else "booked"
        })
        
    return jsonify({
        "dock": {
            "id": dock.id,
            "name": dock.name,
            "city": getattr(dock, "city", "Unknown"),
            "address": getattr(dock, "address", "Unknown")
        },
        "bookings": bookings
    }), 200
