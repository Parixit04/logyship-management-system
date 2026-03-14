#!/usr/bin/env python
"""Test role-based authorization"""

import requests
from datetime import datetime, timedelta

BASE_URL = 'http://localhost:5000/api'

print("="*60)
print("ROLE-BASED AUTHORIZATION TESTS")
print("="*60)

try:
    # Test 1: Admin login
    r = requests.post(f'{BASE_URL}/auth/login', json={'email': 'admin@logyship.com', 'password': 'admin123'}, timeout=5)
    admin_token = r.json().get('access_token')
    print(f"[1] Admin Login: {'PASS' if admin_token else 'FAIL'}")

    # Test 2: Customer login
    r = requests.post(f'{BASE_URL}/auth/login', json={'email': 'customer@logyship.com', 'password': 'customer123'}, timeout=5)
    customer_token = r.json().get('access_token')
    customer_id = r.json()['user']['id']
    print(f"[2] Customer Login: {'PASS' if customer_token else 'FAIL'}")

    # Test 3: Customer books shipment
    data = {
        'origin': 'NYC',
        'destination': 'LA',
        'cargo_type': 'Electronics',
        'priority': 'high',
        'expected_arrival': (datetime.now() + timedelta(days=5)).isoformat(),
        'weight_kg': 20
    }
    r = requests.post(f'{BASE_URL}/shipments', json=data, headers={'Authorization': f'Bearer {customer_token}'}, timeout=5)
    result = 'PASS' if r.status_code == 201 else 'FAIL'
    print(f"[3] Customer Books Shipment (expect 201): {result} - Got {r.status_code}")

    # Test 4: Customer cannot create trucks
    truck_data = {
        'truck_number': 'TEST1',
        'license_plate': 'TST1',
        'make': 'Volvo',
        'model': 'FH',
        'year': 2024,
        'capacity_tons': 10
    }
    r = requests.post(f'{BASE_URL}/trucks', json=truck_data, headers={'Authorization': f'Bearer {customer_token}'}, timeout=5)
    result = 'PASS' if r.status_code == 403 else 'FAIL'
    print(f"[4] Customer Truck Block (expect 403): {result} - Got {r.status_code}")

    # Test 5: Manager login and create truck
    r = requests.post(f'{BASE_URL}/auth/login', json={'email': 'manager@logyship.com', 'password': 'manager123'}, timeout=5)
    manager_token = r.json().get('access_token')
    
    truck_data['truck_number'] = 'TRUCK2'
    truck_data['license_plate'] = 'TST2'
    r = requests.post(f'{BASE_URL}/trucks', json=truck_data, headers={'Authorization': f'Bearer {manager_token}'}, timeout=5)
    result = 'PASS' if r.status_code == 201 else 'FAIL'
    print(f"[5] Manager Creates Truck (expect 201): {result} - Got {r.status_code}")

    # Test 6: Driver login
    r = requests.post(f'{BASE_URL}/auth/login', json={'email': 'driver@logyship.com', 'password': 'driver123'}, timeout=5)
    driver_token = r.json().get('access_token')
    print(f"[6] Driver Login: {'PASS' if driver_token else 'FAIL'}")

    # Test 7: Customer can view their shipments
    r = requests.get(f'{BASE_URL}/shipments', headers={'Authorization': f'Bearer {customer_token}'}, timeout=5)
    result = 'PASS' if r.status_code == 200 else 'FAIL'
    print(f"[7] Customer View Shipments (expect 200): {result} - Got {r.status_code}")

    # Test 8: Manager can view all shipments
    r = requests.get(f'{BASE_URL}/shipments', headers={'Authorization': f'Bearer {manager_token}'}, timeout=5)
    result = 'PASS' if r.status_code == 200 else 'FAIL'
    print(f"[8] Manager View All Shipments (expect 200): {result} - Got {r.status_code}")

    print("="*60)
    print("All tests completed successfully!")
    print("="*60)

except Exception as e:
    print(f"ERROR: {e}")
    import traceback
    traceback.print_exc()
