"""
LogyShip - Logistics Management Portal
Main Flask Application Entry Point
"""

from flask import Flask, jsonify
from werkzeug.exceptions import BadRequest
from extensions import db, jwt, migrate, socketio
from flask_cors import CORS
from dotenv import load_dotenv
import os

# Load environment variables
load_dotenv(override=True)

# Initialize Flask app
app = Flask(__name__)

# Configuration
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'logyship-dev-secret-key')
basedir = os.path.abspath(os.path.dirname(__file__))
# Default to the instance DB inside the backend folder to ensure the running
# server uses the same seeded database file (`backend/instance/logyship.db`).
default_db_path = os.path.join(basedir, 'instance', 'logyship.db')
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', f"sqlite:///{default_db_path}")
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'logyship-jwt-secret')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = 86400  # 24 hours

# Initialize extensions
db.init_app(app)
jwt.init_app(app)
migrate.init_app(app, db)
CORS_ORIGINS = os.getenv('CORS_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000')
cors_origins = [origin.strip() for origin in CORS_ORIGINS.split(',') if origin.strip()]
CORS(app, resources={r"/api/*": {"origins": cors_origins}}, supports_credentials=True, allow_headers=["Content-Type", "Authorization", "Accept", "X-Requested-With"], methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
socketio.init_app(app)
from models.dock import Dock, DockSchedule
from models.truck import Truck
from models.location_tracking import LocationHistory, Geofence, LocationAlert, RouteOptimization
from models.shipment_enhanced import ShipmentService, RateCard
from models.shipment import TrackingEvent
from models.inquiry import Inquiry
from models.partner import PartnerRegistration
from models.warehouse import Warehouse

# Import routes
from routes.auth import auth_bp
from routes.shipments import shipments_bp
from routes.docks import docks_bp
from routes.trucks import trucks_bp
from routes.analytics import analytics_bp
from routes.users import users_bp
from routes.tracking import tracking_bp
from routes.pickup_scheduling import pickup_scheduling_bp
from routes.delivery import delivery_bp
from routes.rate_calculator import rate_calculator_bp
from routes.inquiries import inquiries_bp
from routes.partners import partners_bp
from routes.warehouses import warehouses_bp

# Register blueprints
app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(shipments_bp, url_prefix='/api/shipments')
app.register_blueprint(docks_bp, url_prefix='/api/docks')
app.register_blueprint(trucks_bp, url_prefix='/api/trucks')
app.register_blueprint(analytics_bp, url_prefix='/api/analytics')
app.register_blueprint(users_bp, url_prefix='/api/users')
app.register_blueprint(tracking_bp, url_prefix='/api/tracking')
app.register_blueprint(pickup_scheduling_bp, url_prefix='/api/pickup')
app.register_blueprint(delivery_bp, url_prefix='/api/delivery')
app.register_blueprint(rate_calculator_bp, url_prefix='/api/rate')
app.register_blueprint(inquiries_bp, url_prefix='/api/inquiries')
app.register_blueprint(partners_bp, url_prefix='/api/partners')
app.register_blueprint(warehouses_bp, url_prefix='/api/warehouses')


@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'LogyShip API',
        'version': '1.0.0'
    }), 200


@app.route('/api', methods=['GET'])
def api_info():
    """API information endpoint"""
    return jsonify({
        'name': 'LogyShip Logistics Management API',
        'version': '1.0.0',
        'features': {
            'tracking': 'Real-time GPS location tracking for trucks and docks',
            'geofencing': 'Automated geofence alerts and zone management',
            'route_optimization': 'Smart route planning and deviation detection',
            'location_alerts': 'Instant notifications for location events',
            'pickup_scheduling': 'Door-step pickup scheduling and management',
            'dock_scheduling': 'Dock slot booking and resource management'
        },
        'endpoints': {
            'auth': '/api/auth',
            'shipments': '/api/shipments',
            'docks': '/api/docks',
            'trucks': '/api/trucks',
            'tracking': '/api/tracking',
            'pickup': '/api/pickup (NEW)',
            'analytics': '/api/analytics',
            'users': '/api/users'
        }
    }), 200


# Error handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint not found'}), 404


@app.errorhandler(BadRequest)
def bad_request(error):
    return jsonify({'error': 'Invalid request payload', 'message': str(error)}), 400


@app.errorhandler(500)
def internal_error(error):
    db.session.rollback()
    return jsonify({'error': 'Internal server error'}), 500


# Create database tables
with app.app_context():
    db.create_all()
    print("Database tables created successfully!")


if __name__ == '__main__':
    with app.app_context():
        # Ensure the warehouses table (and any new ones) get created natively
        db.create_all()
        
    port = int(os.getenv('PORT', 5000))
    socketio.run(app, host='0.0.0.0', port=port, debug=True, allow_unsafe_werkzeug=True)
