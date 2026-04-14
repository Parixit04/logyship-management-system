"""
Comprehensive Integration Tests for LogyShip New Features
Tests Pickup Scheduling, Dock Slot Booking, and Shipment Booking
"""

import unittest
import json
from datetime import datetime, timedelta
from app import app, db
from models.user import User
from models.shipment_enhanced import PickupRequest, DockSlotBooking


class NewFeaturesIntegrationTest(unittest.TestCase):
    """Integration tests for new LogyShip features"""

    def setUp(self):
        """Set up test client and database"""
        self.app = app
        self.app.config['TESTING'] = True
        self.app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
        self.client = self.app.test_client()

        with self.app.app_context():
            db.drop_all()
            db.create_all()
            self._create_test_users()
            self._create_test_docks()

    def tearDown(self):
        """Clean up after tests"""
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def _create_test_users(self):
        """Create test users with different roles"""
        users = [
            User(
                email='customer@test.com',
                first_name='John',
                last_name='Customer',
                phone='9876543210',
                role='customer'
            ),
            User(
                email='driver@test.com',
                first_name='Mike',
                last_name='Driver',
                phone='9876543211',
                role='driver'
            ),
            User(
                email='manager@test.com',
                first_name='Jane',
                last_name='Manager',
                phone='9876543212',
                role='manager'
            ),
        ]
        for user in users:
            user.set_password('password')
            db.session.add(user)
        db.session.commit()

    def _create_test_docks(self):
        """Create test dock data"""
        from models.dock import Dock
        
        dock = Dock(
            dock_number='TEST-DOCK-NEW-FEAT',
            name='Dock A',
            capacity_kg=50000,
            dock_type='standard',
            latitude=28.6139,
            longitude=77.2090,
            zone='A',
            location_notes='Test New Delhi Logistics Street'
        )
        db.session.add(dock)
        db.session.commit()

    def _get_auth_token(self, email):
        """Get auth token for user"""
        from flask_jwt_extended import create_access_token
        
        with self.app.app_context():
            user = User.query.filter_by(email=email).first()
            if user:
                return create_access_token(identity=user.id)
        return None

    def _get_headers(self, token):
        """Get headers with auth token"""
        return {
            'Authorization': f'Bearer {token}',
            'Content-Type': 'application/json'
        }

    # ====== PICKUP SCHEDULING TESTS ======

    def test_request_pickup_success(self):
        """Test successful pickup request"""
        token = self._get_auth_token('customer@test.com')
        
        data = {
            'pickup_address': '456 Main Street, Apt 5',
            'pickup_city': 'New Delhi',
            'pickup_state': 'Delhi',
            'pickup_pincode': '110001',
            'requested_date': (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d'),
            'requested_time_slot': 'MORNING'
        }

        response = self.client.post(
            '/api/pickup/request-pickup',
            headers=self._get_headers(token),
            json=data
        )

        self.assertEqual(response.status_code, 201)
        result = response.get_json()
        self.assertEqual(result['status'], 'pending')
        self.assertIn('pickup_id', result)

    def test_request_pickup_missing_fields(self):
        """Test pickup request with missing fields"""
        token = self._get_auth_token('customer@test.com')
        
        data = {
            'pickup_address': '456 Main Street',
            'pickup_city': 'New Delhi'
            # Missing state and pincode
        }

        response = self.client.post(
            '/api/pickup/request-pickup',
            headers=self._get_headers(token),
            json=data
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('error', response.get_json())

    def test_request_pickup_past_date(self):
        """Test pickup request with past date"""
        token = self._get_auth_token('customer@test.com')
        
        data = {
            'pickup_address': '456 Main Street, Apt 5',
            'pickup_city': 'New Delhi',
            'pickup_state': 'Delhi',
            'pickup_pincode': '110001',
            'requested_date': (datetime.now() - timedelta(days=1)).strftime('%Y-%m-%d'),
            'requested_time_slot': 'MORNING'
        }

        response = self.client.post(
            '/api/pickup/request-pickup',
            headers=self._get_headers(token),
            json=data
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('future', response.get_json().get('error', '').lower())

    def test_get_my_pickups(self):
        """Test retrieving customer's pickups"""
        token = self._get_auth_token('customer@test.com')
        
        # Create a pickup first
        data = {
            'pickup_address': '456 Main Street, Apt 5',
            'pickup_city': 'New Delhi',
            'pickup_state': 'Delhi',
            'pickup_pincode': '110001',
            'requested_date': (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d'),
            'requested_time_slot': 'MORNING'
        }
        self.client.post(
            '/api/pickup/request-pickup',
            headers=self._get_headers(token),
            json=data
        )

        # Get pickups
        response = self.client.get(
            '/api/pickup/my-pickups',
            headers=self._get_headers(token)
        )

        self.assertEqual(response.status_code, 200)
        result = response.get_json()
        self.assertIn('pickups', result)
        self.assertGreater(len(result['pickups']), 0)

    def test_get_pending_pickups_driver(self):
        """Test driver viewing pending pickups"""
        customer_token = self._get_auth_token('customer@test.com')
        driver_token = self._get_auth_token('driver@test.com')
        
        # Customer creates pickup
        data = {
            'pickup_address': '456 Main Street, Apt 5',
            'pickup_city': 'New Delhi',
            'pickup_state': 'Delhi',
            'pickup_pincode': '110001',
            'requested_date': (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d'),
            'requested_time_slot': 'MORNING'
        }
        self.client.post(
            '/api/pickup/request-pickup',
            headers=self._get_headers(customer_token),
            json=data
        )

        # Driver views pending
        response = self.client.get(
            '/api/pickup/pending-pickups',
            headers=self._get_headers(driver_token)
        )

        self.assertEqual(response.status_code, 200)
        result = response.get_json()
        self.assertIn('pending_pickups', result)

    def test_cancel_pickup_as_customer(self):
        """Test customer cancelling their own pickup"""
        token = self._get_auth_token('customer@test.com')
        
        # Create pickup
        data = {
            'pickup_address': '456 Main Street, Apt 5',
            'pickup_city': 'New Delhi',
            'pickup_state': 'Delhi',
            'pickup_pincode': '110001',
            'requested_date': (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d'),
            'requested_time_slot': 'MORNING'
        }
        create_response = self.client.post(
            '/api/pickup/request-pickup',
            headers=self._get_headers(token),
            json=data
        )
        pickup_id = create_response.get_json()['pickup_id']

        # Cancel pickup
        response = self.client.post(
            f'/api/pickup/pickups/{pickup_id}/cancel',
            headers=self._get_headers(token)
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()['message'], 'Pickup cancelled')

    # ====== DOCK SLOT BOOKING TESTS ======

    def test_get_available_slots(self):
        """Test retrieving available dock slots"""
        token = self._get_auth_token('customer@test.com')
        
        response = self.client.get(
            f'/api/docks/available-slots?date={datetime.now().strftime("%Y-%m-%d")}',
            headers=self._get_headers(token)
        )

        self.assertEqual(response.status_code, 200)
        result = response.get_json()
        self.assertIn('available_slots', result)

    def test_available_slots_missing_date(self):
        """Test available slots without date parameter"""
        token = self._get_auth_token('customer@test.com')
        
        response = self.client.get(
            '/api/docks/available-slots',
            headers=self._get_headers(token)
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('error', response.get_json())

    def test_book_dock_slot_success(self):
        """Test successful dock slot booking"""
        from models.dock import Dock
        
        token = self._get_auth_token('customer@test.com')
        
        # Get dock
        with self.app.app_context():
            dock = Dock.query.filter_by(name='Dock A').first()
            dock_id = dock.id
        
        data = {
            'dock_id': dock_id,
            'booking_date': (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d'),
            'booking_time': '14:00',
            'booking_type': 'LOADING',
            'estimated_duration_mins': 60
        }

        response = self.client.post(
            '/api/docks/book-slot',
            headers=self._get_headers(token),
            json=data
        )

        self.assertEqual(response.status_code, 201)
        result = response.get_json()
        self.assertEqual(result['status'], 'booked')
        self.assertIn('booking_id', result)

    def test_book_overlapping_slot(self):
        """Test booking overlapping slot fails"""
        from models.dock import Dock
        
        token = self._get_auth_token('customer@test.com')
        
        with self.app.app_context():
            dock = Dock.query.filter_by(name='Dock A').first()
            dock_id = dock.id
        
        booking_date = (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d')
        
        # First booking
        data1 = {
            'dock_id': dock_id,
            'booking_date': booking_date,
            'booking_time': '14:00',
            'booking_type': 'LOADING',
            'estimated_duration_mins': 60
        }
        self.client.post(
            '/api/docks/book-slot',
            headers=self._get_headers(token),
            json=data1
        )

        # Overlapping booking
        data2 = {
            'dock_id': dock_id,
            'booking_date': booking_date,
            'booking_time': '14:30',
            'booking_type': 'LOADING',
            'estimated_duration_mins': 60
        }
        response = self.client.post(
            '/api/docks/book-slot',
            headers=self._get_headers(token),
            json=data2
        )

        self.assertEqual(response.status_code, 409)
        self.assertIn('already booked', response.get_json().get('error', ''))

    def test_get_my_bookings(self):
        """Test retrieving user's dock bookings"""
        token = self._get_auth_token('customer@test.com')
        
        response = self.client.get(
            '/api/docks/my-bookings',
            headers=self._get_headers(token)
        )

        self.assertEqual(response.status_code, 200)
        result = response.get_json()
        self.assertIn('bookings', result)

    def test_cancel_booking(self):
        """Test cancelling a dock booking"""
        from models.dock import Dock
        
        token = self._get_auth_token('customer@test.com')
        
        with self.app.app_context():
            dock = Dock.query.filter_by(name='Dock A').first()
            dock_id = dock.id
        
        # Create booking
        data = {
            'dock_id': dock_id,
            'booking_date': (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d'),
            'booking_time': '14:00',
            'booking_type': 'LOADING',
            'estimated_duration_mins': 60
        }
        create_response = self.client.post(
            '/api/docks/book-slot',
            headers=self._get_headers(token),
            json=data
        )
        booking_id = create_response.get_json()['booking_id']

        # Cancel booking
        response = self.client.post(
            f'/api/docks/bookings/{booking_id}/cancel',
            headers=self._get_headers(token)
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()['message'], 'Booking cancelled')

    # ====== AUTHENTICATION TESTS ======

    def test_unauthorized_access(self):
        """Test that endpoints require authentication"""
        response = self.client.get('/api/pickup/my-pickups')
        self.assertEqual(response.status_code, 401)

    def test_only_customers_can_request_pickup(self):
        """Test that only customers can request pickups"""
        token = self._get_auth_token('driver@test.com')
        
        data = {
            'pickup_address': '456 Main Street, Apt 5',
            'pickup_city': 'New Delhi',
            'pickup_state': 'Delhi',
            'pickup_pincode': '110001',
            'requested_date': (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d'),
            'requested_time_slot': 'MORNING'
        }

        response = self.client.post(
            '/api/pickup/request-pickup',
            headers=self._get_headers(token),
            json=data
        )

        self.assertEqual(response.status_code, 403)

    def test_invalid_json_payload_returns_400(self):
        """Test invalid JSON payload returns a 400 response"""
        token = self._get_auth_token('customer@test.com')
        response = self.client.post(
            '/api/pickup/request-pickup',
            headers={
                'Authorization': f'Bearer {token}',
                'Content-Type': 'application/json'
            },
            data='{"pickup_address": "456 Main Street", "pickup_city": "New Delhi",'
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('error', response.get_json())

    def test_rate_calculator_invalid_weight_returns_400(self):
        """Ensure invalid weight input is rejected by rate calculator"""
        response = self.client.post(
            '/api/rate/calculate',
            json={
                'service': 'EXPRESS',
                'weight_kg': 'invalid',
                'origin_pincode': '110001',
                'destination_pincode': '560001'
            }
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('error', response.get_json())

    def test_create_shipment_rejects_numeric_origin(self):
        """Shipment create should reject numeric-only origin and invalid text fields"""
        token = self._get_auth_token('customer@test.com')
        data = {
            'origin': '123456',
            'destination': 'Mumbai',
            'cargo_type': 'EXPRESS',
            'weight_kg': 15.5,
            'volume_cbm': 1.2,
            'packages_count': 1,
            'origin_address': '100 Main Rd',
            'destination_address': 'Mehrauli, Delhi',
        }

        response = self.client.post(
            '/api/shipments',
            headers=self._get_headers(token),
            json=data
        )

        self.assertEqual(response.status_code, 400)
        result = response.get_json()
        self.assertIn('error', result)
        self.assertIn('errors', result)
        self.assertIn('origin', result['errors'])

    def test_create_shipment_with_valid_fields_returns_201(self):
        """Shipment create should accept valid origin/destination and cargo type"""
        token = self._get_auth_token('customer@test.com')
        data = {
            'origin': 'New Delhi',
            'destination': 'Mumbai',
            'cargo_type': 'EXPRESS',
            'weight_kg': 15.5,
            'volume_cbm': 1.2,
            'packages_count': 1,
            'origin_address': '123 Sector 17, New Delhi',
            'destination_address': '456 Marine Drive, Mumbai',
        }

        response = self.client.post(
            '/api/shipments',
            headers=self._get_headers(token),
            json=data
        )

        self.assertEqual(response.status_code, 201)
        self.assertIn('shipment', response.get_json())
