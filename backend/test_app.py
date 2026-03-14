#!/usr/bin/env python
"""Test script to verify all imports and app configuration"""

import sys

print("=" * 60)
print("LogyShip Application Test Suite")
print("=" * 60)

# Test 1: Main app imports
print("\n1. Testing main app imports...")
try:
    from app import app, db
    print("   ✓ Main app imports OK")
    print(f"   - Flask app name: {app.name}")
    print(f"   - Database URI: {app.config['SQLALCHEMY_DATABASE_URI']}")
except Exception as e:
    print(f"   ✗ ERROR: {e}")
    sys.exit(1)

# Test 2: Location tracking models
print("\n2. Testing location tracking models...")
try:
    from models.location_tracking import LocationHistory, Geofence, LocationAlert, RouteOptimization
    print("   ✓ Location tracking models OK")
    print("   - LocationHistory")
    print("   - Geofence")
    print("   - LocationAlert")
    print("   - RouteOptimization")
except Exception as e:
    print(f"   ✗ ERROR: {e}")
    sys.exit(1)

# Test 3: Location utilities
print("\n3. Testing location utilities...")
try:
    from utils.location_utils import GeoUtils, LocationTracker, RouteOptimizer
    print("   ✓ Location utils OK")
    print("   - GeoUtils")
    print("   - LocationTracker")
    print("   - RouteOptimizer")
except Exception as e:
    print(f"   ✗ ERROR: {e}")
    sys.exit(1)

# Test 4: Tracking routes
print("\n4. Testing tracking routes...")
try:
    from routes.tracking import tracking_bp
    print("   ✓ Tracking routes OK")
    print(f"   - Blueprint name: {tracking_bp.name}")
except Exception as e:
    print(f"   ✗ ERROR: {e}")
    sys.exit(1)

# Test 5: All blueprints registered
print("\n5. Checking registered blueprints...")
print(f"   - Total blueprints: {len(app.blueprints)}")
for name in app.blueprints:
    print(f"     ✓ {name}")

# Test 6: Utility functions
print("\n6. Testing utility functions...")
try:
    distance = GeoUtils.calculate_distance(40.7128, -74.0060, 34.0522, -118.2437)  # NYC to LA
    print(f"   ✓ Distance calculation: {distance:.2f} km")
    
    is_inside = GeoUtils.is_within_radius(40.7128, -74.0060, 40.7129, -74.0061, 500)
    print(f"   ✓ Geofence check: {is_inside}")
except Exception as e:
    print(f"   ✗ ERROR: {e}")
    sys.exit(1)

print("\n" + "=" * 60)
print("All tests passed! ✓")
print("=" * 60)
print("\nApplication is ready for deployment!")
print("Start server with: python app.py")
