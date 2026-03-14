import os
from dotenv import load_dotenv

# Load environment variables manually to ensure fresh credentials
load_dotenv(override=True)

from utils.notifications import send_booking_confirmation_email

def send_test_draft():
    # Sample data for the draft
    customer_email = "gorom626@gmail.com"
    customer_name = "Gorom User"
    tracking_number = "LS2026TESTA0E1A0"
    booking_id = "TEST-BOOKING-9988776655"
    shipment_details = {
        'origin': 'Seattle, WA',
        'destination': 'Portland, OR',
        'cargo_type': 'Electronics',
        'weight_kg': 150,
        'priority': 'normal'
    }
    
    print("Preparing to send LogyShip Booking Confirmation Draft...")
    print(f"Server: {os.getenv('SMTP_SERVER')}")
    print(f"Sender: {os.getenv('SENDER_EMAIL')}")
    
    result = send_booking_confirmation_email(
        customer_email, 
        customer_name, 
        tracking_number, 
        booking_id, 
        shipment_details
    )
    
    if result:
        print("Draft confirmation email successfully sent to your inbox!")
    else:
        print("Failed to send draft.")

if __name__ == "__main__":
    send_test_draft()
