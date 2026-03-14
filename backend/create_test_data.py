import sys
import os
sys.path.append(os.path.abspath('f:/logyyship/app/backend'))

from extensions import db
from models.user import User
from models.warehouse import Warehouse
from models.shipment import Shipment
from models.truck import Truck
from app import app
import uuid
from datetime import datetime

with app.app_context():
    # 1. Ensure driver exists
    driver = User.query.filter_by(email="driver@test.com").first()
    if not driver:
        driver = User(
            email="driver@test.com",
            first_name="Test",
            last_name="Driver",
            role="driver",
            is_active=True
        )
        driver.set_password("password123")
        db.session.add(driver)
        db.session.commit()
    
    # 2. Ensure truck exists
    truck = Truck.query.filter_by(driver_id=driver.id).first()
    if not truck:
        truck = Truck(
            truck_number="TRK-999333",
            license_plate="TES 999",
            truck_type="dry_van",
            capacity_kg=5000,
            driver_id=driver.id,
            status="in_use"
        )
        db.session.add(truck)
        db.session.commit()

    # 3. Ensure an approved warehouse exists
    warehouse = Warehouse.query.filter_by(name="Central Distribution Alpha").first()
    if not warehouse:
        warehouse = Warehouse(
            name="Central Distribution Alpha",
            location="Chicago, IL",
            capacity_sqft=100000,
            status="approved"
        )
        db.session.add(warehouse)
        db.session.commit()

    # 4. Ensure a shipment exists
    shipment = Shipment.query.filter_by(driver_id=driver.id).first()
    if not shipment:
        customer = User.query.filter_by(role="customer").first()
        admin = User.query.filter_by(role="admin").first() or driver
        shipment = Shipment(
            tracking_number=f"LS20260313{uuid.uuid4().hex[:8].upper()}",
            origin="New York, NY",
            destination="Los Angeles, CA",
            cargo_type="Electronics",
            status="in_transit",
            driver_id=driver.id,
            truck_id=truck.id,
            customer_id=customer.id if customer else driver.id,
            created_by=admin.id
        )
        db.session.add(shipment)
        db.session.commit()

    print(f"Test Data Ready! Tracking Number: {shipment.tracking_number}, Warehouse: {warehouse.name}, Driver: {driver.email}")
