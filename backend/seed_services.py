from app import app
from extensions import db
from models.shipment_enhanced import ShipmentService

with app.app_context():
    # Only seed if empty
    if ShipmentService.query.count() == 0:
        services = [
            ShipmentService(name='EXPRESS', description='Express Parcel', base_rate=100.0, minimum_charge=500.0, transit_days_min=1, transit_days_max=3),
            ShipmentService(name='PTL', description='Partial Truckload', base_rate=50.0, minimum_charge=2000.0, transit_days_min=3, transit_days_max=7),
            ShipmentService(name='FTL', description='Full Truckload', base_rate=30.0, minimum_charge=10000.0, transit_days_min=2, transit_days_max=5)
        ]
        for s in services:
            db.session.add(s)
        db.session.commit()
        print("Seeded services")
    else:
        print("Services already exist")
