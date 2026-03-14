from app import app
from models.user import User
from flask_jwt_extended import create_access_token
import requests

with app.app_context():
    user = User.query.first()
    token = create_access_token(identity=user.id)

base_url = "http://localhost:5000/api"
headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
payload = {
    "origin": "Mumbai",
    "destination": "Delhi",
    "origin_address": "Test, State - 123456",
    "destination_address": "Test, State - 123456",
    "cargo_type": "Electronics",
    "weight_kg": 10,
    "packages_count": 1
}

res = requests.post(f"{base_url}/shipments", json=payload, headers=headers)
print("Status:", res.status_code)
print("Response:", res.text)
