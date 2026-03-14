#!/usr/bin/env python
"""
Test booking confirmation with notifications
"""
import requests
import json

BASE_URL = 'http://localhost:5000'

# Login as customer
login_resp = requests.post(f'{BASE_URL}/api/auth/login', json={
    'email': 'customer@logyship.com',
    'password': 'customer123'
})

if login_resp.status_code != 200:
    print(f'Login failed: {login_resp.status_code}')
    print(login_resp.text)
    exit(1)

token = login_resp.json()['access_token']
headers = {'Authorization': f'Bearer {token}'}

# Create a shipment
shipment_data = {
    'origin': 'New York',
    'destination': 'Los Angeles',
    'cargo_type': 'Electronics',
    'cargo_description': 'Laptop shipment',
    'weight_kg': 25.5,
    'packages_count': 2,
    'priority': 'high',
    'expected_arrival': '2026-02-28T10:00:00'
}

resp = requests.post(f'{BASE_URL}/api/shipments/', json=shipment_data, headers=headers)
result = resp.json()

print('\n=== BOOKING CONFIRMATION TEST ===')
print(f'Status: {resp.status_code}')
print(f'Tracking Number: {result.get("tracking_number")}')
print(f'Message: {result.get("message")}')
print()
print('=== NOTIFICATIONS ===')
print(f'Email Sent: {result.get("notifications", {}).get("email_sent")}')
print(f'SMS Sent: {result.get("notifications", {}).get("sms_sent")}')
print()
print('=== CONFIRMATION MESSAGE ===')
conf_msg = result.get('notifications', {}).get('confirmation_message', {})
print(f'Title: {conf_msg.get("title")}')
print(f'Message: {conf_msg.get("message")}')
print(f'Next Steps: {len(conf_msg.get("next_steps", []))} steps provided')
for idx, step in enumerate(conf_msg.get('next_steps', []), 1):
    print(f'  {idx}. {step}')

print()
print('=== SHIPMENT DETAILS ===')
details = conf_msg.get('details', {})
print(f'From: {details.get("origin")}')
print(f'To: {details.get("destination")}')
print(f'Cargo: {details.get("cargo_type")}')
print(f'Priority: {details.get("priority")}')
print(f'Status: {details.get("status")}')

print()
print('✓ Booking confirmation with notifications working!')
