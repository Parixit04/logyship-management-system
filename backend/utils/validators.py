"""
Validation utilities for LogyShip
Provides functions for validating text and numeric inputs
"""

import re
from typing import Tuple, Any


class ValidationError(Exception):
    """Custom exception for validation errors"""
    pass


# ===============================
# TEXT VALIDATORS
# ===============================

def validate_email(email: str, required: bool = True) -> Tuple[bool, str]:
    """
    Validate email format
    Returns: (is_valid, error_message)
    """
    if not email:
        if required:
            return False, "Email is required"
        return True, ""
    
    email = email.strip()
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    
    if len(email) > 254:
        return False, "Email is too long (max 254 characters)"
    
    if not re.match(pattern, email):
        return False, "Invalid email format"
    
    return True, ""


def validate_name(name: str, field_name: str = "Name", required: bool = True, min_length: int = 2, max_length: int = 100) -> Tuple[bool, str]:
    """
    Validate name fields (first_name, last_name, company_name, etc.)
    Returns: (is_valid, error_message)
    """
    if not name:
        if required:
            return False, f"{field_name} is required"
        return True, ""
    
    name = name.strip()
    
    if len(name) < min_length:
        return False, f"{field_name} must be at least {min_length} characters"
    
    if len(name) > max_length:
        return False, f"{field_name} cannot exceed {max_length} characters"
    
    if name.isdigit():
        return False, f"{field_name} cannot be only numbers"
    
    # Allow alphanumeric, spaces, hyphens, and apostrophes
    if not re.match(r"^[a-zA-Z0-9\s\-'\.]+$", name):
        return False, f"{field_name} contains invalid characters"
    
    return True, ""


def validate_phone(phone: str, required: bool = True) -> Tuple[bool, str]:
    """
    Validate phone number
    Accepts formats: +1234567890, (123) 456-7890, 123-456-7890, 1234567890
    Returns: (is_valid, error_message)
    """
    if not phone:
        if required:
            return False, "Phone number is required"
        return True, ""
    
    phone = phone.strip()
    
    if len(phone) < 7 or len(phone) > 20:
        return False, "Phone number must be between 7 and 20 characters"
    
    # Remove common formatting characters
    digits = re.sub(r'[\s\-\(\)\.+]', '', phone)
    
    if not digits.isdigit():
        return False, "Phone number can only contain digits and formatting characters"
    
    if len(digits) < 7:
        return False, "Phone number must contain at least 7 digits"
    
    return True, ""


def validate_text(text: str, field_name: str = "Text", required: bool = True, min_length: int = 1, max_length: int = 5000, allow_numeric_only: bool = True) -> Tuple[bool, str]:
    """
    Validate general text fields (description, notes, addresses, etc.)
    Returns: (is_valid, error_message)
    """
    if not text:
        if required:
            return False, f"{field_name} is required"
        return True, ""
    
    text = text.strip()
    
    if len(text) < min_length:
        return False, f"{field_name} must be at least {min_length} characters"
    
    if len(text) > max_length:
        return False, f"{field_name} cannot exceed {max_length} characters"
    
    if not allow_numeric_only and text.isdigit():
        return False, f"{field_name} cannot be only numbers"
    
    # Check for valid characters (letters, numbers, common punctuation)
    if not re.match(r"^[a-zA-Z0-9\s\-'\".,!?()\/&#:;@\.]+$", text):
        return False, f"{field_name} contains invalid characters"
    
    return True, ""


def validate_password(password: str, min_length: int = 8) -> Tuple[bool, str]:
    """
    Validate password strength
    Requirements:
    - Minimum length (default 8)
    - At least one uppercase letter
    - At least one lowercase letter
    - At least one digit
    - At least one special character
    Returns: (is_valid, error_message)
    """
    if not password:
        return False, "Password is required"
    
    if len(password) < min_length:
        return False, f"Password must be at least {min_length} characters"
    
    if len(password) > 128:
        return False, "Password is too long (max 128 characters)"
    
    if not re.search(r'[a-z]', password):
        return False, "Password must contain at least one lowercase letter"
    
    if not re.search(r'[A-Z]', password):
        return False, "Password must contain at least one uppercase letter"
    
    if not re.search(r'\d', password):
        return False, "Password must contain at least one digit"
    
    if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
        return False, "Password must contain at least one special character"
    
    return True, ""


def validate_alphanumeric(value: str, field_name: str = "Value", required: bool = True, max_length: int = 100) -> Tuple[bool, str]:
    """
    Validate alphanumeric fields (product codes, reference numbers, etc.)
    Returns: (is_valid, error_message)
    """
    if not value:
        if required:
            return False, f"{field_name} is required"
        return True, ""
    
    value = value.strip().upper()
    
    if len(value) > max_length:
        return False, f"{field_name} cannot exceed {max_length} characters"
    
    if not re.match(r'^[A-Z0-9\-_]+$', value):
        return False, f"{field_name} can only contain letters, numbers, hyphens, and underscores"
    
    return True, ""


def validate_url(url: str, required: bool = True) -> Tuple[bool, str]:
    """
    Validate URL format
    Returns: (is_valid, error_message)
    """
    if not url:
        if required:
            return False, "URL is required"
        return True, ""
    
    url = url.strip()
    pattern = r'^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&\/\/=]*)$'
    
    if not re.match(pattern, url):
        return False, "Invalid URL format"
    
    return True, ""


# ===============================
# NUMERIC VALIDATORS
# ===============================

def validate_integer(value: Any, field_name: str = "Number", required: bool = True, min_value: int = None, max_value: int = None) -> Tuple[bool, str]:
    """
    Validate integer values
    Returns: (is_valid, error_message)
    """
    if value is None or value == '':
        if required:
            return False, f"{field_name} is required"
        return True, ""
    
    try:
        num = int(value)
    except (ValueError, TypeError):
        return False, f"{field_name} must be a whole number"
    
    if min_value is not None and num < min_value:
        return False, f"{field_name} must be at least {min_value}"
    
    if max_value is not None and num > max_value:
        return False, f"{field_name} cannot exceed {max_value}"
    
    return True, ""


def validate_float(value: Any, field_name: str = "Number", required: bool = True, min_value: float = None, max_value: float = None, decimal_places: int = None) -> Tuple[bool, str]:
    """
    Validate floating-point values
    Returns: (is_valid, error_message)
    """
    if value is None or value == '':
        if required:
            return False, f"{field_name} is required"
        return True, ""
    
    try:
        num = float(value)
    except (ValueError, TypeError):
        return False, f"{field_name} must be a valid number"
    
    if num < 0:
        return False, f"{field_name} cannot be negative"
    
    if min_value is not None and num < min_value:
        return False, f"{field_name} must be at least {min_value}"
    
    if max_value is not None and num > max_value:
        return False, f"{field_name} cannot exceed {max_value}"
    
    if decimal_places is not None:
        # Check if number has more decimal places than allowed
        decimal_str = str(num).split('.')
        if len(decimal_str) > 1 and len(decimal_str[1]) > decimal_places:
            return False, f"{field_name} cannot have more than {decimal_places} decimal places"
    
    return True, ""


def validate_percentage(value: Any, field_name: str = "Percentage", required: bool = True) -> Tuple[bool, str]:
    """
    Validate percentage (0-100)
    Returns: (is_valid, error_message)
    """
    is_valid, error = validate_float(value, field_name, required, min_value=0, max_value=100)
    return is_valid, error


def validate_coordinates(latitude: Any, longitude: Any) -> Tuple[bool, str]:
    """
    Validate GPS coordinates
    Latitude: -90 to 90
    Longitude: -180 to 180
    Returns: (is_valid, error_message)
    """
    try:
        lat = float(latitude)
        lon = float(longitude)
    except (ValueError, TypeError):
        return False, "Coordinates must be valid numbers"
    
    if lat < -90 or lat > 90:
        return False, "Latitude must be between -90 and 90"
    
    if lon < -180 or lon > 180:
        return False, "Longitude must be between -180 and 180"
    
    return True, ""


def validate_weight(weight: Any, field_name: str = "Weight (kg)", required: bool = True) -> Tuple[bool, str]:
    """
    Validate weight in kilograms
    Returns: (is_valid, error_message)
    """
    is_valid, error = validate_float(weight, field_name, required, min_value=0, max_value=1000000, decimal_places=2)
    return is_valid, error


def validate_volume(volume: Any, field_name: str = "Volume (cbm)", required: bool = True) -> Tuple[bool, str]:
    """
    Validate volume in cubic meters
    Returns: (is_valid, error_message)
    """
    is_valid, error = validate_float(volume, field_name, required, min_value=0, max_value=1000000, decimal_places=2)
    return is_valid, error


def validate_quantity(quantity: Any, field_name: str = "Quantity", required: bool = True) -> Tuple[bool, str]:
    """
    Validate item quantity (positive integer)
    Returns: (is_valid, error_message)
    """
    is_valid, error = validate_integer(quantity, field_name, required, min_value=1)
    return is_valid, error


def validate_price(price: Any, field_name: str = "Price", required: bool = True) -> Tuple[bool, str]:
    """
    Validate price/currency values
    Returns: (is_valid, error_message)
    """
    is_valid, error = validate_float(price, field_name, required, min_value=0, max_value=999999999.99, decimal_places=2)
    return is_valid, error


# ===============================
# COMPOSITE VALIDATORS
# ===============================

def validate_shipment_data(data: dict, require_required: bool = False) -> dict:
    """
    Validate complete shipment data
    Returns: {'valid': bool, 'errors': dict}
    """
    errors = {}
    
    # Required fields for creation
    required = ['origin', 'destination', 'cargo_type']
    if require_required:
        for field in required:
            if not data.get(field):
                errors[field] = f"{field} is required"
    
    # Text field validations
    if data.get('origin'):
        valid, msg = validate_text(data['origin'], 'Origin', min_length=2, max_length=200, allow_numeric_only=False)
        if not valid:
            errors['origin'] = msg
    
    if data.get('destination'):
        valid, msg = validate_text(data['destination'], 'Destination', min_length=2, max_length=200, allow_numeric_only=False)
        if not valid:
            errors['destination'] = msg
    
    if data.get('origin_address'):
        valid, msg = validate_text(data['origin_address'], 'Origin Address', required=False, min_length=5, max_length=400, allow_numeric_only=False)
        if not valid:
            errors['origin_address'] = msg
    
    if data.get('destination_address'):
        valid, msg = validate_text(data['destination_address'], 'Destination Address', required=False, min_length=5, max_length=400, allow_numeric_only=False)
        if not valid:
            errors['destination_address'] = msg
    
    if data.get('cargo_type'):
        valid, msg = validate_text(
            data['cargo_type'],
            'Cargo Type',
            min_length=2,
            max_length=50,
            allow_numeric_only=False
        )
        if not valid:
            errors['cargo_type'] = msg
    
    if data.get('cargo_description'):
        valid, msg = validate_text(data['cargo_description'], 'Cargo Description', required=False, min_length=2, max_length=1000)
        if not valid:
            errors['cargo_description'] = msg
    
    if data.get('customer_reference'):
        valid, msg = validate_text(data['customer_reference'], 'Customer Reference', required=False, min_length=2, max_length=200, allow_numeric_only=False)
        if not valid:
            errors['customer_reference'] = msg
    
    if data.get('notes'):
        valid, msg = validate_text(data['notes'], 'Notes', required=False, min_length=2, max_length=1000)
        if not valid:
            errors['notes'] = msg
    
    # Numeric field validations
    if data.get('weight_kg') is not None:
        valid, msg = validate_weight(data['weight_kg'])
        if not valid:
            errors['weight_kg'] = msg
    
    if data.get('volume_cbm') is not None:
        valid, msg = validate_volume(data['volume_cbm'])
        if not valid:
            errors['volume_cbm'] = msg
    
    if data.get('packages_count') is not None:
        valid, msg = validate_quantity(data['packages_count'], 'Package Count')
        if not valid:
            errors['packages_count'] = msg
    
    return {
        'valid': len(errors) == 0,
        'errors': errors
    }


def validate_user_data(data: dict, is_registration: bool = False) -> dict:
    """
    Validate user data
    Returns: {'valid': bool, 'errors': dict}
    """
    errors = {}
    
    # Required fields
    required = ['email', 'first_name', 'last_name']
    if is_registration:
        required.append('password')
    
    for field in required:
        if not data.get(field):
            errors[field] = f"{field} is required"
    
    # Email validation
    if data.get('email'):
        valid, msg = validate_email(data['email'])
        if not valid:
            errors['email'] = msg
    
    # Name validations
    if data.get('first_name'):
        valid, msg = validate_name(data['first_name'], 'First Name', max_length=50)
        if not valid:
            errors['first_name'] = msg
    
    if data.get('last_name'):
        valid, msg = validate_name(data['last_name'], 'Last Name', max_length=50)
        if not valid:
            errors['last_name'] = msg
    
    # Phone validation
    if data.get('phone'):
        valid, msg = validate_phone(data['phone'], required=False)
        if not valid:
            errors['phone'] = msg
    
    # Password validation (registration only)
    if is_registration and data.get('password'):
        valid, msg = validate_password(data['password'])
        if not valid:
            errors['password'] = msg
    
    # Company name validation
    if data.get('company_name'):
        valid, msg = validate_name(data['company_name'], 'Company Name', required=False, max_length=100)
        if not valid:
            errors['company_name'] = msg
    
    return {
        'valid': len(errors) == 0,
        'errors': errors
    }


def validate_truck_data(data: dict) -> dict:
    """
    Validate truck data
    Returns: {'valid': bool, 'errors': dict}
    """
    errors = {}
    
    # Required fields
    required = ['truck_number', 'license_plate']
    for field in required:
        if not data.get(field):
            errors[field] = f"{field} is required"
    
    # Truck number validation
    if data.get('truck_number'):
        valid, msg = validate_alphanumeric(data['truck_number'], 'Truck Number', max_length=30)
        if not valid:
            errors['truck_number'] = msg
    
    # License plate validation
    if data.get('license_plate'):
        valid, msg = validate_alphanumeric(data['license_plate'], 'License Plate', max_length=20)
        if not valid:
            errors['license_plate'] = msg
    
    # VIN validation
    if data.get('vin'):
        valid, msg = validate_alphanumeric(data['vin'], 'VIN', required=False, max_length=17)
        if not valid:
            errors['vin'] = msg
    
    # Capacity validation
    if data.get('capacity_kg'):
        valid, msg = validate_weight(data['capacity_kg'], 'Capacity')
        if not valid:
            errors['capacity_kg'] = msg
    
    # Volume validation
    if data.get('volume_cbm'):
        valid, msg = validate_volume(data['volume_cbm'])
        if not valid:
            errors['volume_cbm'] = msg
    
    # Coordinates validation
    if data.get('current_latitude') and data.get('current_longitude'):
        valid, msg = validate_coordinates(data['current_latitude'], data['current_longitude'])
        if not valid:
            errors['coordinates'] = msg
    
    return {
        'valid': len(errors) == 0,
        'errors': errors
    }
