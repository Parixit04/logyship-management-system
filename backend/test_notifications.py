import os
import sys

# Ensure backend directory is in path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from dotenv import load_dotenv
load_dotenv()

from utils.notifications import (
    send_booking_confirmation_email,
    send_sms_confirmation,
    send_driver_approval_sms
)

def test_email():
    print("Testing send_booking_confirmation_email...")
    result = send_booking_confirmation_email(
        customer_email="test@example.com",
        customer_name="Test User",
        tracking_number="TRK-123456",
        booking_id="BK-7890",
        shipment_details={
            "origin": "New York",
            "destination": "Los Angeles",
            "cargo_type": "Electronics",
            "weight_kg": 500,
            "priority": "high"
        }
    )
    print(f"Email Result: {result}\n")

def test_sms():
    print("Testing send_sms_confirmation...")
    result = send_sms_confirmation(
        phone_number="+15551234567",
        tracking_number="TRK-123456",
        booking_id="BK-7890",
        origin="New York",
        destination="Los Angeles"
    )
    print(f"SMS Result: {result}\n")

    print("Testing send_driver_approval_sms...")
    result_driver = send_driver_approval_sms(
        phone_number="+15551234567",
        name="Driver Dan"
    )
    print(f"Driver SMS Result: {result_driver}\n")

if __name__ == "__main__":
    print("=== Testing Notifications ===")
    test_email()
    test_sms()
    print("=== Tests Complete ===")
