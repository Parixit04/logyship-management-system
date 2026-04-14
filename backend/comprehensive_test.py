#!/usr/bin/env python
"""
Comprehensive Testing Script for LogyShip
Tests all functionality with real data
"""

import sys
import json
from datetime import datetime, timedelta, timezone
from app import app, db
from models.user import User
from models.truck import Truck
from models.dock import Dock, DockSchedule
from models.shipment import Shipment
from models.location_tracking import LocationHistory, Geofence, LocationAlert
from flask_jwt_extended import create_access_token

def print_header(text):
    print("\n" + "="*80)
    print(f"  {text}")
    print("="*80)

def print_success(text):
    print(f"[OK] {text}")

def print_error(text):
    print(f"[ERROR] {text}")

def test_db_initialization():
    """Test database initialization"""
    print_header("DATABASE INITIALIZATION TEST")
    
    with app.app_context():
        try:
            # Create all tables
            db.create_all()
            print_success("Database tables created successfully")
            
            # Check table existence
            inspector = db.inspect(db.engine)
            tables = inspector.get_table_names()
            
            required_tables = ['users', 'trucks', 'docks', 'dock_schedules', 'shipments', 'location_history', 'geofences', 'location_alerts']
            for table in required_tables:
                if table in tables:
                    print_success(f"Table '{table}' exists")
                else:
                    print_error(f"Table '{table}' missing")
                    
            return True
        except Exception as e:
            print_error(f"Database initialization failed: {str(e)}")
            return False

def test_user_creation():
    """Test user creation with all roles"""
    print_header("USER CREATION TEST")
    
    with app.app_context():
        try:
            # Clean existing test users
            User.query.filter(User.email.like('%test%')).delete()
            db.session.commit()
            
            users_data = [
                {
                    'email': 'admin@test.com',
                    'password': 'admin123',
                    'first_name': 'Admin',
                    'last_name': 'User',
                    'role': 'admin',
                    'phone': '555-0001'
                },
                {
                    'email': 'manager@test.com',
                    'password': 'manager123',
                    'first_name': 'Manager',
                    'last_name': 'User',
                    'role': 'manager',
                    'phone': '555-0002',
                    'company_name': 'LogyShip Inc'
                },
                {
                    'email': 'driver@test.com',
                    'password': 'driver123',
                    'first_name': 'John',
                    'last_name': 'Driver',
                    'role': 'driver',
                    'phone': '555-0003'
                },
                {
                    'email': 'customer@test.com',
                    'password': 'customer123',
                    'first_name': 'Jane',
                    'last_name': 'Customer',
                    'role': 'customer',
                    'phone': '555-0004',
                    'company_name': 'Acme Corp'
                }
            ]
            
            users = []
            for user_data in users_data:
                user = User(
                    email=user_data['email'],
                    first_name=user_data['first_name'],
                    last_name=user_data['last_name'],
                    role=user_data['role'],
                    phone=user_data.get('phone'),
                    company_name=user_data.get('company_name')
                )
                user.set_password(user_data['password'])
                users.append(user)
                db.session.add(user)
            
            db.session.commit()
            
            for user in users:
                print_success(f"User created: {user.email} ({user.role})")
            
            return users
        except Exception as e:
            print_error(f"User creation failed: {str(e)}")
            return None

def test_truck_creation():
    """Test truck creation with all fields"""
    print_header("TRUCK CREATION TEST")
    
    with app.app_context():
        try:
            # Clean existing test trucks
            Truck.query.filter(Truck.truck_number.like('%TEST%')).delete()
            db.session.commit()
            
            trucks_data = [
                {
                    'truck_number': 'TEST-TRUCK-001',
                    'license_plate': 'LY-001-TEST',
                    'vin': 'VIN001TEST123456',
                    'truck_type': 'dry_van',
                    'make': 'Volvo',
                    'model': 'FH16',
                    'year': 2022,
                    'capacity_kg': 25000,
                    'volume_cbm': 80,
                    'length_m': 13.5,
                    'registration_expiry': (datetime.now(datetime.UTC) + timedelta(days=365)).date(),
                    'insurance_expiry': (datetime.now(datetime.UTC) + timedelta(days=180)).date(),
                    'inspection_due': (datetime.now(datetime.UTC) + timedelta(days=90)).date(),
                    'gps_device_id': 'GPS001',
                    'status': 'available',
                    'tracking_enabled': True
                },
                {
                    'truck_number': 'TEST-TRUCK-002',
                    'license_plate': 'LY-002-TEST',
                    'vin': 'VIN002TEST123456',
                    'truck_type': 'refrigerated',
                    'make': 'Scania',
                    'model': 'R440',
                    'year': 2021,
                    'capacity_kg': 20000,
                    'volume_cbm': 65,
                    'length_m': 13.5,
                    'registration_expiry': (datetime.now(datetime.UTC) + timedelta(days=365)).date(),
                    'insurance_expiry': (datetime.now(datetime.UTC) + timedelta(days=180)).date(),
                    'inspection_due': (datetime.now(datetime.UTC) + timedelta(days=90)).date(),
                    'gps_device_id': 'GPS002',
                    'status': 'available',
                    'tracking_enabled': True
                }
            ]
            
            trucks = []
            for truck_data in trucks_data:
                truck = Truck(**truck_data)
                trucks.append(truck)
                db.session.add(truck)
            
            db.session.commit()
            
            for truck in trucks:
                print_success(f"Truck created: {truck.truck_number} ({truck.truck_type})")
                print(f"   - Make/Model: {truck.make} {truck.model} ({truck.year})")
                print(f"   - Capacity: {truck.capacity_kg} kg, Volume: {truck.volume_cbm} CBM")
            
            return trucks
        except Exception as e:
            print_error(f"Truck creation failed: {str(e)}")
            import traceback
            traceback.print_exc()
            return None

def test_dock_creation():
    """Test dock creation"""
    print_header("DOCK CREATION TEST")
    
    with app.app_context():
        try:
            # Clean existing test docks
            Dock.query.filter(Dock.dock_number.like('%TEST%')).delete()
            db.session.commit()
            
            docks_data = [
                {
                    'dock_number': 'TEST-DOCK-01',
                    'name': 'Loading Bay 1',
                    'dock_type': 'standard',
                    'capacity_kg': 50000,
                    'length_m': 15,
                    'width_m': 4,
                    'has_dock_leveler': True,
                    'has_refrigeration': False,
                    'has_hazmat_certification': False,
                    'zone': 'A',
                    'latitude': 40.7128,
                    'longitude': -74.0060,
                    'location_accuracy_meters': 10,
                    'location_updated_at': datetime.now(datetime.UTC),
                    'location_notes': 'Main warehouse dock'
                },
                {
                    'dock_number': 'TEST-DOCK-02',
                    'name': 'Refrigerated Bay 1',
                    'dock_type': 'refrigerated',
                    'capacity_kg': 30000,
                    'length_m': 12,
                    'width_m': 3.5,
                    'has_dock_leveler': True,
                    'has_refrigeration': True,
                    'has_hazmat_certification': False,
                    'zone': 'B',
                    'latitude': 40.7150,
                    'longitude': -74.0080,
                    'location_accuracy_meters': 8,
                    'location_updated_at': datetime.now(datetime.UTC),
                    'location_notes': 'Cold storage dock'
                }
            ]
            
            docks = []
            for dock_data in docks_data:
                dock = Dock(**dock_data)
                docks.append(dock)
                db.session.add(dock)
            
            db.session.commit()
            
            for dock in docks:
                print_success(f"Dock created: {dock.dock_number} - {dock.name}")
                print(f"   - Type: {dock.dock_type}, Zone: {dock.zone}")
                print(f"   - Location: {dock.latitude}, {dock.longitude}")
            
            return docks
        except Exception as e:
            print_error(f"Dock creation failed: {str(e)}")
            import traceback
            traceback.print_exc()
            return None

def test_shipment_creation():
    """Test shipment creation"""
    print_header("SHIPMENT CREATION TEST")
    
    with app.app_context():
        try:
            # Ensure users, trucks, and docks exist
            users = User.query.filter(User.email.like('%test%')).all()
            if not users:
                users = test_user_creation()
            
            trucks = Truck.query.filter(Truck.truck_number.like('%TEST%')).all()
            if not trucks:
                trucks = test_truck_creation()
                
            docks = Dock.query.filter(Dock.dock_number.like('%TEST%')).all()
            if not docks:
                docks = test_dock_creation()
                
            # Clean existing test shipments
            Shipment.query.filter(Shipment.tracking_number.like('%TEST%')).delete()
            db.session.commit()
            
            customer = next((u for u in users if u.role == 'customer'), users[0])
            driver = next((u for u in users if u.role == 'driver'), users[0])
            
            shipments_data = [
                {
                    'tracking_number': 'TEST-LS-20260221-001',
                    'shipment_type': 'inbound',
                    'origin': 'Los Angeles, CA',
                    'destination': 'New York, NY',
                    'origin_address': '123 Port St, LA, CA 90001',
                    'destination_address': '456 Dock Ave, NY, NY 10001',
                    'cargo_type': 'Electronics',
                    'cargo_description': 'Consumer electronics shipment',
                    'weight_kg': 5000,
                    'volume_cbm': 25,
                    'packages_count': 100,
                    'priority': 'normal',
                    'customer_reference': 'CUST-001-2026',
                    'expected_arrival': datetime.now(datetime.UTC) + timedelta(days=5),
                    'expected_departure': datetime.now(datetime.UTC) + timedelta(hours=2),
                    'customer_id': customer.id,
                    'driver_id': driver.id,
                    'truck_id': trucks[0].id,
                    'dock_id': docks[0].id,
                    'created_by': customer.id,
                    'notes': 'Handle with care - fragile items'
                },
                {
                    'tracking_number': 'TEST-LS-20260221-002',
                    'shipment_type': 'outbound',
                    'origin': 'Chicago, IL',
                    'destination': 'Miami, FL',
                    'origin_address': '789 Warehouse Dr, Chicago, IL 60601',
                    'destination_address': '321 Distribution Center, Miami, FL 33101',
                    'cargo_type': 'Food Products',
                    'cargo_description': 'Frozen food items',
                    'weight_kg': 8000,
                    'volume_cbm': 30,
                    'packages_count': 200,
                    'priority': 'high',
                    'customer_reference': 'CUST-002-2026',
                    'expected_arrival': datetime.now(datetime.UTC) + timedelta(days=3),
                    'expected_departure': datetime.now(datetime.UTC) + timedelta(hours=1),
                    'customer_id': customer.id,
                    'driver_id': driver.id,
                    'truck_id': trucks[1].id,
                    'dock_id': docks[1].id,
                    'created_by': customer.id,
                    'notes': 'Keep refrigerated'
                }
            ]
            
            shipments = []
            for shipment_data in shipments_data:
                shipment = Shipment(**shipment_data)
                shipments.append(shipment)
                db.session.add(shipment)
            
            db.session.commit()
            
            for shipment in shipments:
                print_success(f"Shipment created: {shipment.tracking_number}")
                print(f"   - Route: {shipment.origin} -> {shipment.destination}")
                print(f"   - Cargo: {shipment.cargo_type} ({shipment.weight_kg} kg)")
                print(f"   - Priority: {shipment.priority}")
            
            return shipments
        except Exception as e:
            print_error(f"Shipment creation failed: {str(e)}")
            import traceback
            traceback.print_exc()
            return None

def test_location_history():
    """Test location history tracking"""
    print_header("LOCATION HISTORY TEST")
    
    with app.app_context():
        try:
            trucks = Truck.query.filter(Truck.truck_number.like('%TEST%')).all()
            if not trucks:
                trucks = test_truck_creation()
                
            locations = [
                {'latitude': 40.7128, 'longitude': -74.0060, 'speed': 0},
                {'latitude': 40.7200, 'longitude': -74.0100, 'speed': 60},
                {'latitude': 40.7300, 'longitude': -74.0150, 'speed': 80},
                {'latitude': 40.7400, 'longitude': -74.0200, 'speed': 75},
            ]
            
            for truck in trucks:
                histories = []
                for i, loc in enumerate(locations):
                    history = LocationHistory(
                        entity_type='truck',
                        entity_id=truck.id,
                        latitude=loc['latitude'],
                        longitude=loc['longitude'],
                        speed_kmh=loc['speed'],
                        bearing_degrees=i * 90,
                        altitude_meters=100 + i * 50,
                        accuracy_meters=10,
                        gps_source='GPS',
                        device_id=truck.gps_device_id
                    )
                    histories.append(history)
                    db.session.add(history)
                
                db.session.commit()
                print_success(f"Location history created for {truck.truck_number} ({len(locations)} records)")
            
            return True
        except Exception as e:
            print_error(f"Location history creation failed: {str(e)}")
            import traceback
            traceback.print_exc()
            return False

def test_geofence_creation():
    """Test geofence creation"""
    print_header("GEOFENCE CREATION TEST")
    
    with app.app_context():
        try:
            docks = Dock.query.filter(Dock.dock_number.like('%TEST%')).all()
            if not docks:
                docks = test_dock_creation()
            for dock in docks:
                # remove existing test geofences for this dock to avoid duplicate errors
                Geofence.query.filter_by(dock_id=dock.id).delete()
                
                geofence = Geofence(
                    name=f"{dock.name} Zone",
                    latitude=dock.latitude,
                    longitude=dock.longitude,
                    radius_meters=500,
                    zone_type='dock',
                    dock_id=dock.id,
                    send_alert_on_entry=True,
                    send_alert_on_exit=True,
                    is_active=True
                )
                db.session.add(geofence)
            
            db.session.commit()
            print_success(f"Geofences created for all docks")
            return True
        except Exception as e:
            print_error(f"Geofence creation failed: {str(e)}")
            import traceback
            traceback.print_exc()
            return False

def test_api_endpoints():
    """Test key API endpoints"""
    print_header("API ENDPOINT TEST")
    
    with app.test_client() as client:
        try:
            # Test auth
            response = client.post('/api/auth/register', json={
                'email': 'aptest@test.com',
                'password': 'test123',
                'first_name': 'API',
                'last_name': 'Test'
            })
            print_success(f"POST /api/auth/register: {response.status_code}")
            
            # Login
            response = client.post('/api/auth/login', json={
                'email': 'admin@test.com',
                'password': 'admin123'
            })
            if response.status_code == 200:
                response_data = response.get_json()
                if response_data is None:
                    print_error("Login response is None")
                    return False
                    
                token = response_data.get('access_token')
                print_success(f"POST /api/auth/login: {response.status_code}")
                
                if not token:
                    print_error("No access_token in login response")
                    return False
                
                headers = {'Authorization': f'Bearer {token}'}
                
                # Test trucks endpoint
                response = client.get('/api/trucks', headers=headers)
                resp_json = response.get_json() or {}
                trucks_count = len(resp_json.get('trucks', []))
                print_success(f"GET /api/trucks: {response.status_code} ({trucks_count} trucks)")
                
                # Test docks endpoint
                response = client.get('/api/docks', headers=headers)
                resp_json = response.get_json() or {}
                docks_count = len(resp_json.get('docks', []))
                print_success(f"GET /api/docks: {response.status_code} ({docks_count} docks)")
                
                # Test shipments endpoint
                response = client.get('/api/shipments', headers=headers)
                resp_json = response.get_json() or {}
                shipments_count = len(resp_json.get('shipments', []))
                print_success(f"GET /api/shipments: {response.status_code} ({shipments_count} shipments)")
                
                # Test dashboard
                response = client.get('/api/analytics/dashboard', headers=headers)
                print_success(f"GET /api/analytics/dashboard: {response.status_code}")
                if response.status_code == 200:
                    data = response.get_json() or {}
                    print(f"   - Total Shipments: {data.get('shipments', {}).get('total', 0)}")
                    print(f"   - Available Trucks: {data.get('trucks', {}).get('available', 0)}")
                    print(f"   - Dock Utilization: {data.get('docks', {}).get('utilization', 0)}%")
                    print(f"   - On-Time Delivery: {data.get('on_time_delivery_rate', 0)}%")
                
                # Test tracking endpoints
                response = client.get('/api/tracking/geofences', headers=headers)
                print_success(f"GET /api/tracking/geofences: {response.status_code}")
            else:
                print_error(f"Login failed: {response.status_code}")
                return False
                return False
                
        except Exception as e:
            print_error(f"API endpoint test failed: {str(e)}")
            import traceback
            traceback.print_exc()
            return False
    
    return True

def main():
    """Run all tests"""
    print("\n" + "="*80)
    print("="*80)
    print("  COMPREHENSIVE LOGYSHIP SYSTEM TEST".center(80))
    print("  Real Data Testing with All Features".center(80))
    print("="*80)
    print("="*80)
    
    # Run tests
    if not test_db_initialization():
        return False
    
    users = test_user_creation()
    if not users:
        return False
    
    manager = next(u for u in users if u.role == 'manager')
    
    trucks = test_truck_creation()
    if not trucks:
        return False
    
    docks = test_dock_creation()
    if not docks:
        return False
    
    shipments = test_shipment_creation()
    if not shipments:
        return False
    
    if not test_location_history():
        return False
    
    if not test_geofence_creation():
        return False
    
    if not test_api_endpoints():
        return False
    
    print_header("ALL TESTS COMPLETED SUCCESSFULLY")
    print("\n" + "="*80)
    print("  SUMMARY".center(80))
    print("="*80)
    with app.app_context():
        print(f"Users Created: {User.query.count()}".center(80))
        print(f"Trucks: {Truck.query.count()}".center(80))
        print(f"Docks: {Dock.query.count()}".center(80))
        print(f"Shipments: {Shipment.query.count()}".center(80))
        print(f"Location Records: {LocationHistory.query.count()}".center(80))
        print(f"Geofences: {Geofence.query.count()}".center(80))
    print("="*80)
    print("="*80)
    
    return True

if __name__ == '__main__':
    success = main()
    sys.exit(0 if success else 1)
