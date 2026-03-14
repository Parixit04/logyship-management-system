"""
Seed Data Script for LogyShip
Populates the database with sample data for testing
"""

from app import app
from extensions import db
from models.user import User
from models.shipment import Shipment
from models.dock import Dock, DockSchedule
from models.truck import Truck
from datetime import datetime, timedelta
import uuid


def seed_users():
    """Create sample users"""
    users = [
        {
            'email': 'admin@logyship.com',
            'password': 'admin123',
            'first_name': 'Admin',
            'last_name': 'User',
            'role': 'admin',
            'company_name': 'LogyShip Inc.',
        },
        {
            'email': 'manager@logyship.com',
            'password': 'manager123',
            'first_name': 'Manager',
            'last_name': 'User',
            'role': 'manager',
            'company_name': 'LogyShip Inc.',
        },
        {
            'email': 'customer@logyship.com',
            'password': 'customer123',
            'first_name': 'Customer',
            'last_name': 'User',
            'role': 'customer',
            'company_name': 'Acme Corp',
        },
        {
            'email': 'driver@logyship.com',
            'password': 'driver123',
            'first_name': 'Driver',
            'last_name': 'User',
            'role': 'driver',
            'phone': '+1-555-0123',
        },
        {
            'email': 'john.smith@acmecorp.com',
            'password': 'password123',
            'first_name': 'John',
            'last_name': 'Smith',
            'role': 'customer',
            'company_name': 'Acme Corporation',
        },
    ]

    created_users = []
    for user_data in users:
        # Check if user exists
        existing = User.query.filter_by(email=user_data['email']).first()
        if not existing:
            user = User(
                email=user_data['email'],
                first_name=user_data['first_name'],
                last_name=user_data['last_name'],
                role=user_data['role'],
                company_name=user_data.get('company_name'),
                phone=user_data.get('phone'),
                is_active=True,
                is_verified=True,
            )
            user.set_password(user_data['password'])
            db.session.add(user)
            created_users.append(user)
    
    db.session.commit()
    print(f"Created {len(created_users)} users")
    return created_users


def seed_docks():
    """Create sample docks"""
    docks = [
        {'dock_number': 'A-01', 'name': 'Dock A1', 'zone': 'A', 'dock_type': 'standard'},
        {'dock_number': 'A-02', 'name': 'Dock A2', 'zone': 'A', 'dock_type': 'standard'},
        {'dock_number': 'A-03', 'name': 'Dock A3', 'zone': 'A', 'dock_type': 'refrigerated', 'has_refrigeration': True},
        {'dock_number': 'B-01', 'name': 'Dock B1', 'zone': 'B', 'dock_type': 'oversized', 'length_m': 20},
        {'dock_number': 'B-02', 'name': 'Dock B2', 'zone': 'B', 'dock_type': 'standard'},
        {'dock_number': 'B-03', 'name': 'Dock B3', 'zone': 'B', 'dock_type': 'hazmat', 'has_hazmat_certification': True},
        {'dock_number': 'C-01', 'name': 'Dock C1', 'zone': 'C', 'dock_type': 'standard'},
        {'dock_number': 'C-02', 'name': 'Dock C2', 'zone': 'C', 'dock_type': 'standard'},
    ]

    created_docks = []
    for dock_data in docks:
        existing = Dock.query.filter_by(dock_number=dock_data['dock_number']).first()
        if not existing:
            dock = Dock(
                dock_number=dock_data['dock_number'],
                name=dock_data['name'],
                zone=dock_data['zone'],
                dock_type=dock_data['dock_type'],
                has_refrigeration=dock_data.get('has_refrigeration', False),
                has_hazmat_certification=dock_data.get('has_hazmat_certification', False),
                length_m=dock_data.get('length_m', 15),
                status='available',
            )
            db.session.add(dock)
            created_docks.append(dock)
    
    db.session.commit()
    print(f"Created {len(created_docks)} docks")
    return created_docks


def seed_trucks():
    """Create sample trucks"""
    trucks = [
        {'truck_number': 'TRK-001', 'license_plate': 'ABC-1234', 'truck_type': 'dry_van', 'make': 'Freightliner', 'model': 'Cascadia', 'year': 2022},
        {'truck_number': 'TRK-002', 'license_plate': 'DEF-5678', 'truck_type': 'refrigerated', 'make': 'Peterbilt', 'model': '579', 'year': 2021},
        {'truck_number': 'TRK-003', 'license_plate': 'GHI-9012', 'truck_type': 'flatbed', 'make': 'Kenworth', 'model': 'T680', 'year': 2023},
        {'truck_number': 'TRK-004', 'license_plate': 'JKL-3456', 'truck_type': 'dry_van', 'make': 'Volvo', 'model': 'VNL', 'year': 2022},
        {'truck_number': 'TRK-005', 'license_plate': 'MNO-7890', 'truck_type': 'refrigerated', 'make': 'Freightliner', 'model': 'Cascadia', 'year': 2023},
    ]

    created_trucks = []
    for truck_data in trucks:
        existing = Truck.query.filter_by(truck_number=truck_data['truck_number']).first()
        if not existing:
            truck = Truck(
                truck_number=truck_data['truck_number'],
                license_plate=truck_data['license_plate'],
                truck_type=truck_data['truck_type'],
                make=truck_data['make'],
                model=truck_data['model'],
                year=truck_data['year'],
                status='available',
            )
            db.session.add(truck)
            created_trucks.append(truck)
    
    db.session.commit()
    print(f"Created {len(created_trucks)} trucks")
    return created_trucks


def seed_shipments():
    """Create sample shipments"""
    admin = User.query.filter_by(email='admin@logyship.com').first()
    customer = User.query.filter_by(email='customer@logyship.com').first()
    
    if not admin or not customer:
        print("Required users not found")
        return []

    shipments = [
        {
            'tracking_number': 'LS20240115001',
            'shipment_type': 'inbound',
            'status': 'in_transit',
            'origin': 'New York, NY',
            'destination': 'Boston, MA',
            'cargo_type': 'Electronics',
            'cargo_description': 'Consumer electronics shipment',
            'weight_kg': 5000,
            'packages_count': 50,
            'priority': 'high',
            'expected_arrival': datetime.utcnow() + timedelta(days=1),
            'created_by': admin.id,
            'customer_id': customer.id,
        },
        {
            'tracking_number': 'LS20240115002',
            'shipment_type': 'inbound',
            'status': 'at_dock',
            'origin': 'Los Angeles, CA',
            'destination': 'San Diego, CA',
            'cargo_type': 'Automotive Parts',
            'cargo_description': 'Auto parts and accessories',
            'weight_kg': 8000,
            'packages_count': 120,
            'priority': 'normal',
            'expected_arrival': datetime.utcnow(),
            'actual_arrival': datetime.utcnow(),
            'created_by': admin.id,
            'customer_id': customer.id,
        },
        {
            'tracking_number': 'LS20240115003',
            'shipment_type': 'outbound',
            'status': 'pending',
            'origin': 'Chicago, IL',
            'destination': 'Detroit, MI',
            'cargo_type': 'Food Products',
            'cargo_description': 'Perishable food items',
            'weight_kg': 3000,
            'packages_count': 80,
            'priority': 'urgent',
            'expected_arrival': datetime.utcnow() + timedelta(days=2),
            'created_by': admin.id,
            'customer_id': customer.id,
        },
        {
            'tracking_number': 'LS20240115004',
            'shipment_type': 'inbound',
            'status': 'completed',
            'origin': 'Houston, TX',
            'destination': 'Dallas, TX',
            'cargo_type': 'Machinery',
            'cargo_description': 'Industrial machinery parts',
            'weight_kg': 15000,
            'packages_count': 25,
            'priority': 'normal',
            'expected_arrival': datetime.utcnow() - timedelta(days=1),
            'actual_arrival': datetime.utcnow() - timedelta(days=1),
            'expected_departure': datetime.utcnow() - timedelta(hours=12),
            'actual_departure': datetime.utcnow() - timedelta(hours=12),
            'created_by': admin.id,
            'customer_id': customer.id,
        },
        {
            'tracking_number': 'LS20240115005',
            'shipment_type': 'inbound',
            'status': 'delayed',
            'origin': 'Miami, FL',
            'destination': 'Atlanta, GA',
            'cargo_type': 'Pharmaceuticals',
            'cargo_description': 'Medical supplies',
            'weight_kg': 2000,
            'packages_count': 40,
            'priority': 'high',
            'expected_arrival': datetime.utcnow() - timedelta(hours=2),
            'delay_reason': 'Traffic congestion on I-95',
            'created_by': admin.id,
            'customer_id': customer.id,
        },
    ]

    created_shipments = []
    for shipment_data in shipments:
        existing = Shipment.query.filter_by(tracking_number=shipment_data['tracking_number']).first()
        if not existing:
            shipment = Shipment(**shipment_data)
            db.session.add(shipment)
            created_shipments.append(shipment)
    
    db.session.commit()
    print(f"Created {len(created_shipments)} shipments")
    return created_shipments


def seed_schedules():
    """Create sample dock schedules"""
    admin = User.query.filter_by(email='admin@logyship.com').first()
    dock = Dock.query.filter_by(dock_number='A-01').first()
    truck = Truck.query.filter_by(truck_number='TRK-001').first()
    
    if not all([admin, dock, truck]):
        print("Required entities not found for schedules")
        return []

    now = datetime.utcnow()
    schedules = [
        {
            'dock_id': dock.id,
            'truck_id': truck.id,
            'scheduled_by': admin.id,
            'start_time': now.replace(hour=9, minute=0, second=0),
            'end_time': now.replace(hour=10, minute=0, second=0),
            'activity_type': 'loading',
            'status': 'completed',
            'checked_in_at': now.replace(hour=9, minute=5, second=0),
            'checked_out_at': now.replace(hour=9, minute=45, second=0),
            'actual_duration_minutes': 40,
        },
        {
            'dock_id': dock.id,
            'scheduled_by': admin.id,
            'start_time': now.replace(hour=14, minute=0, second=0),
            'end_time': now.replace(hour=15, minute=0, second=0),
            'activity_type': 'unloading',
            'status': 'scheduled',
            'expected_duration_minutes': 60,
        },
    ]

    created_schedules = []
    for schedule_data in schedules:
        schedule = DockSchedule(**schedule_data)
        db.session.add(schedule)
        created_schedules.append(schedule)
    
    db.session.commit()
    print(f"Created {len(created_schedules)} schedules")
    return created_schedules


def main():
    """Main seed function"""
    with app.app_context():
        print("Starting database seeding...")
        print("-" * 40)
        
        # Create all tables
        db.create_all()
        print("Database tables created")
        print("-" * 40)
        
        # Seed data
        seed_users()
        print("-" * 40)
        
        seed_docks()
        print("-" * 40)
        
        seed_trucks()
        print("-" * 40)
        
        seed_shipments()
        print("-" * 40)
        
        seed_schedules()
        print("-" * 40)
        
        print("Database seeding completed!")


if __name__ == '__main__':
    main()
