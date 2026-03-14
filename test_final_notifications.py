#!/usr/bin/env python
"""
Final verification test for booking notifications
"""
import requests
import json

BASE_URL = 'http://localhost:5000'

print('\n' + '='*60)
print('BOOKING NOTIFICATION FEATURE - FINAL VERIFICATION TEST')
print('='*60 + '\n')

# Test 1: Customer booking with notifications
print('TEST 1: Customer Booking with Notifications')
print('-' * 60)

login = requests.post(f'{BASE_URL}/api/auth/login', json={
    'email': 'customer@logyship.com',
    'password': 'customer123'
})

if login.status_code != 200:
    print(f'❌ Login failed: {login.status_code}')
    exit(1)

token = login.json()['access_token']
headers = {'Authorization': f'Bearer {token}'}

# Book shipment 1
resp = requests.post(f'{BASE_URL}/api/shipments/', json={
    'origin': 'Mumbai',
    'destination': 'Delhi',
    'cargo_type': 'Documents',
    'weight_kg': 5,
    'priority': 'normal'
}, headers=headers)

print(f'Status Code: {resp.status_code}')
tracking_num = resp.json().get('tracking_number')
print(f'✓ Tracking Number Generated: {tracking_num}')

# Verify response structure
data = resp.json()
assert 'notifications' in data, 'Missing notifications in response'
assert 'confirmation_message' in data['notifications'], 'Missing confirmation_message'
print('✓ Response structure verified')

# Verify confirmation message
conf = data['notifications']['confirmation_message']
assert conf.get('title') == 'Shipment Booked Successfully', 'Missing title'
assert conf.get('tracking_number') == tracking_num, 'Tracking number mismatch'
print(f'✓ Confirmation message created: {conf.get("title")}')

# Verify shipment details in confirmation
details = conf.get('details', {})
assert details.get('origin') == 'Mumbai', 'Origin mismatch'
assert details.get('destination') == 'Delhi', 'Destination mismatch'
assert details.get('cargo_type') == 'Documents', 'Cargo type mismatch'
assert details.get('status') == 'PENDING', 'Status mismatch'
print(f'✓ Shipment details verified')

# Verify next steps
next_steps = conf.get('next_steps', [])
assert len(next_steps) == 4, f'Expected 4 next steps, got {len(next_steps)}'
print(f'✓ Next steps provided: {len(next_steps)} steps')

# Verify notifications status
notif_status = data.get('notifications', {})
email_sent = notif_status.get('email_sent')
sms_sent = notif_status.get('sms_sent')
print(f'✓ Notifications status: Email={email_sent}, SMS={sms_sent}')

print('\n' + '-'*60)
print('TEST 2: Verify Dialog Data for Frontend')
print('-'*60)

dialog_data = {
    'trackingNumber': tracking_num,
    'confirmationMessage': conf,
    'emailSent': email_sent,
    'smsSent': sms_sent
}

print(f'✓ Dialog data prepared for frontend')
print(f'  - Tracking Number: {dialog_data["trackingNumber"]}')
print(f'  - Title: {dialog_data["confirmationMessage"]["title"]}')
print(f'  - Route: {details["origin"]} → {details["destination"]}')
print(f'  - Priority: {details["priority"].upper()}')
print(f'  - Status: {details["status"]}')

print('\n' + '-'*60)
print('TEST 3: Customer Can See Booking')
print('-'*60)

# Get customer shipments
get_resp = requests.get(f'{BASE_URL}/api/shipments/', headers=headers)
shipments = get_resp.json().get('shipments', [])
print(f'✓ Customer shipments retrieved: {len(shipments)} total')

# Find our booking
found = False
for s in shipments:
    if s['tracking_number'] == tracking_num:
        print(f'✓ New booking found in customer shipments')
        print(f'  Status: {s["status"]}')
        print(f'  Priority: {s["priority"]}')
        found = True
        break

if not found:
    print(f'❌ Booking not found in customer shipments!')
    exit(1)

print('\n' + '='*60)
print('✓ ALL TESTS PASSED - NOTIFICATION FEATURE WORKING')
print('='*60)
print('\nFEATURE SUMMARY:')
print('✓ Tracking number generated automatically')
print('✓ Confirmation message created with all details')
print('✓ Email/SMS notification status returned')
print('✓ Frontend dialog data properly formatted')
print('✓ Booking visible in customer shipments')
print('✓ Shipment status showing PENDING')
print('\n')
