import sys
import os
from datetime import datetime

# Add app directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import app
from extensions import db
from models.user import User
from models.truck import Truck
from models.shipment import Shipment, TrackingEvent
from werkzeug.security import generate_password_hash
import uuid

with app.app_context():
    # 1. Create or Find Driver
    driver_phone = '7096066787'
    driver = User.query.filter_by(phone=driver_phone).first()
    if not driver:
        driver = User(
            email='testdriver123@logyship.com',
            phone=driver_phone,
            first_name='Test',
            last_name='Driver',
            role='driver',
            password_hash=generate_password_hash('password123')
        )
        db.session.add(driver)
        db.session.commit()
        print(f"Created driver with phone {driver_phone}")
    else:
        print(f"Driver already exists with phone {driver_phone}")

    # Ensure driver has 'driver' role
    if driver.role != 'driver':
        driver.role = 'driver'
        db.session.commit()

    # Create an admin user for the created_by field if none exists
    admin = User.query.filter_by(role='admin').first()
    if not admin:
        admin = User(
            email='system_admin_test@logyship.com',
            phone='1234567890',
            first_name='System',
            last_name='Admin',
            role='admin',
            password_hash=generate_password_hash('password123')
        )
        db.session.add(admin)
        db.session.commit()

    # 2. Create or Find Truck
    truck = Truck.query.filter_by(driver_id=driver.id).first()
    if not truck:
        truck = Truck(
            truck_number=f"TRK-{uuid.uuid4().hex[:4].upper()}",
            license_plate=f"GJ-01-{uuid.uuid4().hex[:4].upper()}",
            status='in_use',
            driver_id=driver.id
        )
        db.session.add(truck)
        db.session.commit()
        print(f"Created truck {truck.truck_number}")
    else:
        truck.status = 'in_use'
        db.session.commit()
        print(f"Using existing truck {truck.truck_number}")

    # 3. Create Shipment from Ahmedabad to Surat
    # Cancel old active shipments for this driver to ensure this is the latest active one
    old_shipments = Shipment.query.filter(
        Shipment.driver_id == driver.id,
        Shipment.status.in_(['pending', 'in_transit', 'loading', 'at_dock'])
    ).all()
    for s in old_shipments:
        s.status = 'completed'
    db.session.commit()

    tracking_num = f"LS{datetime.utcnow().strftime('%Y%m%d')}{uuid.uuid4().hex[:8].upper()}"
    shipment = Shipment(
        tracking_number=tracking_num,
        shipment_type='outbound',
        status='in_transit',  # Needs to be active to be tracked
        origin='Ahmedabad, Gujarat',
        destination='Surat, Gujarat',
        cargo_type='Textiles',
        priority='urgent',
        customer_id=admin.id,  # Assume admin is customer for test
        created_by=admin.id,
        driver_id=driver.id,
        truck_id=truck.id
    )
    
    db.session.add(shipment)
    db.session.flush()

    # Add initial events
    event1 = TrackingEvent(
        shipment_id=shipment.id,
        status='pending',
        location='Ahmedabad',
        description='Shipment booked'
    )
    event2 = TrackingEvent(
        shipment_id=shipment.id,
        status='in_transit',
        location='Ahmedabad',
        description='Driver departed from Ahmedabad to Surat'
    )
    db.session.add_all([event1, event2])
    db.session.commit()

    print(f"Successfully created Shipment: {tracking_num} from Ahmedabad to Surat")
    print("Testing phone resolution from backend models...")
    
    # Optional debug print
    print("Ready for Browser Testing.")
