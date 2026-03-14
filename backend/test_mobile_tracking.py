import requests

# Set base url
base_url = "http://localhost:5000/api/shipments"

# 1. First, we need to know what phone numbers exist in the database.
# In a real test, you would query users or create one.
# For quick verification, we'll try sending some dummy phone numbers

test_numbers = ["+919876543210", "1234567890", "9876543210"]

print("Testing tracking by mobile number...")
for number in test_numbers:
    url = f"{base_url}/track/{number}"
    response = requests.get(url)
    if response.status_code == 200:
        print(f"Success for number {number}:")
        print(response.json().get('tracking_number'))
    else:
        print(f"Failed for number {number} - {response.status_code}")
