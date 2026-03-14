from utils.notifications import send_booking_confirmation_email
import os
from dotenv import load_dotenv

load_dotenv(override=True)

def run():
    print(f"SMTP Server: {os.getenv('SMTP_SERVER')}")
    print(f"Sender: {os.getenv('SENDER_EMAIL')}")
    try:
        res = send_booking_confirmation_email(
            "gorom626@gmail.com",
            "Gorom User",
            "LS-TEST-123",
            "TEST-1",
            {'origin': 'A', 'destination': 'B', 'cargo_type': 'C', 'weight_kg': 10, 'priority': 'NORMAL'}
        )
        print("Result:", res)
    except Exception as e:
        print("Error:", e)

if __name__ == '__main__':
    run()
