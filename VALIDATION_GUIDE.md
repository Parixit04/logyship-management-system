# Text and Number Validation Implementation Guide

## Overview
Comprehensive text and number validation has been implemented across the LogyShip project to ensure data integrity and improve user experience.

## Backend Validation (`backend/utils/validators.py`)

### Text Validators

#### 1. `validate_email(email: str, required: bool = True)`
- **Purpose**: Validates email format
- **Rules**:
  - Email pattern: `^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$`
  - Maximum length: 254 characters
  - Required by default
- **Usage**: User registration, login validation

#### 2. `validate_name(name: str, field_name: str, required: bool, min_length: int = 2, max_length: int = 100)`
- **Purpose**: Validates name fields (first_name, last_name, company_name)
- **Rules**:
  - Allow: alphanumeric, spaces, hyphens, apostrophes, periods
  - Default min length: 2 characters
  - Default max length: 100 characters
- **Usage**: Profile fields, company names

#### 3. `validate_phone(phone: str, required: bool = True)`
- **Purpose**: Validates phone numbers
- **Rules**:
  - Length: 7-20 characters
  - Allow formatting: spaces, hyphens, parentheses, dots, plus sign
  - Minimum 7 digits required
- **Usage**: Contact information, emergency contacts

#### 4. `validate_text(text: str, field_name: str, required: bool, min_length: int = 1, max_length: int = 5000)`
- **Purpose**: Validates general text fields
- **Rules**:
  - Allow: letters, numbers, punctuation (.,!?), special characters (/@#-&)
  - Customizable min/max length
  - Default max: 5000 characters
- **Usage**: Descriptions, notes, cargo descriptions, addresses

#### 5. `validate_password(password: str, min_length: int = 8)`
- **Purpose**: Validates password strength
- **Requirements**:
  - Minimum 8 characters (configurable)
  - Maximum 128 characters
  - Must contain lowercase letter
  - Must contain uppercase letter
  - Must contain digit
  - Must contain special character: `!@#$%^&*(),.?":{}|<>`
- **Usage**: Password creation and update

#### 6. `validate_alphanumeric(value: str, field_name: str, required: bool, max_length: int = 100)`
- **Purpose**: Validates alphanumeric fields
- **Rules**:
  - Allow: A-Z (converted to uppercase), 0-9, hyphens, underscores
  - Customizable max length
- **Usage**: Truck numbers, license plates, tracking numbers, reference codes

#### 7. `validate_url(url: str, required: bool = True)`
- **Purpose**: Validates URL format
- **Rules**:
  - Must start with http:// or https://
  - Valid domain structure required

### Numeric Validators

#### 1. `validate_integer(value: Any, field_name: str, required: bool, min_value: int = None, max_value: int = None)`
- **Purpose**: Validates integer values
- **Rules**:
  - No decimal points allowed
  - Optional min/max bounds
  - Customizable range validation
- **Usage**: Years, counts, page numbers

#### 2. `validate_float(value: Any, field_name: str, required: bool, min_value: float = None, max_value: float = None, decimal_places: int = None)`
- **Purpose**: Validates floating-point numbers
- **Rules**:
  - Cannot be negative
  - Optional min/max bounds
  - Optional decimal place restriction
- **Usage**: Weight, volume, prices

#### 3. `validate_percentage(value: Any, field_name: str = "Percentage", required: bool = True)`
- **Purpose**: Validates percentage values (0-100)
- **Usage**: Discount rates, completion percentages

#### 4. `validate_coordinates(latitude: Any, longitude: Any)`
- **Purpose**: Validates GPS coordinates
- **Rules**:
  - Latitude: -90 to 90
  - Longitude: -180 to 180
- **Usage**: Location tracking, geofencing

#### 5. `validate_weight(weight: Any, field_name: str = "Weight (kg)", required: bool = True)`
- **Purpose**: Validates weight in kilograms
- **Rules**:
  - Range: 0 to 1,000,000 kg
  - Max 2 decimal places
- **Usage**: Shipment weight, truck capacity

#### 6. `validate_volume(volume: Any, field_name: str = "Volume (cbm)", required: bool = True)`
- **Purpose**: Validates volume in cubic meters
- **Rules**:
  - Range: 0 to 1,000,000 cbm
  - Max 2 decimal places
- **Usage**: Cargo volume, truck capacity

#### 7. `validate_quantity(quantity: Any, field_name: str = "Quantity", required: bool = True)`
- **Purpose**: Validates positive integer quantities
- **Rules**:
  - Minimum: 1
  - Must be positive integer
- **Usage**: Package count, item quantities

#### 8. `validate_price(price: Any, field_name: str = "Price", required: bool = True)`
- **Purpose**: Validates currency values
- **Rules**:
  - Range: 0 to 999,999,999.99
  - Max 2 decimal places
- **Usage**: Shipment costs, rates

### Composite Validators

#### 1. `validate_shipment_data(data: dict)`
- **Returns**: `{'valid': bool, 'errors': dict}`
- **Validates**:
  - Required fields: tracking_number, origin, destination, cargo_type
  - Text fields: origin, destination, cargo_description
  - Numeric fields: weight_kg, volume_cbm, packages_count

#### 2. `validate_user_data(data: dict, is_registration: bool = False)`
- **Returns**: `{'valid': bool, 'errors': dict}`
- **Validates**:
  - Required fields: email, first_name, last_name (+ password if registration)
  - Email format
  - Name fields
  - Phone (if provided)
  - Password strength (if registration)
  - Company name (if provided)

#### 3. `validate_truck_data(data: dict)`
- **Returns**: `{'valid': bool, 'errors': dict}`
- **Validates**:
  - Required fields: truck_number, license_plate
  - Alphanumeric fields: truck_number, license_plate, vin
  - Numeric fields: capacity_kg, volume_cbm
  - GPS coordinates (if provided)

## Frontend Validation (`src/utils/validators.ts`)

### Features
- TypeScript-based validation mirroring backend rules
- Returns `ValidationResult` interface with `isValid: boolean` and `error: string`
- All backend validators replicated in frontend
- Provides real-time validation for user forms
- Error message consistency with backend

### Key Functions
Same validation functions as backend with TypeScript types:
- `validateEmail(email: string, required: boolean)`
- `validateName(name: string, fieldName: string, ...)`
- `validatePhone(phone: string, required: boolean)`
- `validateText(text: string, fieldName: string, ...)`
- `validatePassword(password: string, minLength: number)`
- `validateInteger(value: any, fieldName: string, ...)`
- `validateFloat(value: any, fieldName: string, ...)`
- `validateWeight(weight: any, fieldName: string, ...)`
- `validateVolume(volume: any, fieldName: string, ...)`
- `validateQuantity(quantity: any, fieldName: string, ...)`
- `validatePrice(price: any, fieldName: string, ...)`
- `validateCoordinates(latitude: any, longitude: any)`

### Composite Validators
- `validateShipmentData(data: any)`
- `validateUserData(data: any, isRegistration: boolean)`
- `validateTruckData(data: any)`

## Implementation in Routes

### Authentication Routes (`backend/routes/auth.py`)

#### `/register` (POST)
- Validates using `validate_user_data(data, is_registration=True)`
- Returns 400 with detailed errors if validation fails
- Trims input fields before saving

#### `/login` (POST)
- Validates email format before attempting login
- Returns 400 for invalid email format
- Maintains security while providing validation feedback

#### `/me` (PUT)
- Validates name fields (first_name, last_name)
- Validates phone format
- Validates company name
- Validates new password if provided
- Returns detailed error messages

#### `/change-password` (POST)
- Validates new password strength
- Returns detailed password requirements if validation fails

### Shipment Routes (`backend/routes/shipments.py`)

#### `/shipments` (POST)
- Uses `validate_shipment_data(data)`
- Validates all shipment fields with comprehensive error reporting
- Validates optional fields: customer_reference, notes
- Trims and cleans input data before saving

## Implementation in Frontend Components

### LoginPage (`src/pages/LoginPage.tsx`)
- Real-time email validation
- Password requirement validation
- Error display with inline feedback
- Form state management with validation errors

### RegisterPage (`src/pages/RegisterPage.tsx`)
- Multi-step form with validation on each step
- Step 1: First name, last name, company name
- Step 2: Email, password, terms agreement
- Composite validation using `validateUserData`
- Error display and field clearing on input

### ShipmentsPage (`src/pages/ShipmentsPage.tsx`)
- Uses `validateShipmentData` on form submission
- Validates origin, destination, cargo type
- Numeric validation for weight and packages
- Shows validation errors before API call
- Improves user experience with client-side validation

## Custom React Hook

### `useFormValidation()` (`src/hooks/useFormValidation.ts`)

Provides reusable form validation state management:

```typescript
const {
  errors,           // ValidationErrors object
  isValid,          // boolean
  validateForm,     // (data, formType) => boolean
  clearErrors,      // () => void
  setFieldError,    // (fieldName, error) => void
  clearFieldError,  // (fieldName) => void
  validateField,    // (fieldName, value, fieldType) => boolean
} = useFormValidation();
```

**Form Types Supported**:
- `'shipment'` - Uses `validateShipmentData`
- `'user'` - Uses `validateUserData`
- `'truck'` - Uses `validateTruckData`

## Error Handling

### Backend Error Response Format
```json
{
  "error": "Validation failed",
  "errors": {
    "field_name": "Error message",
    "another_field": "Another error message"
  }
}
```

### Frontend Error Display
- Errors shown in red below input fields
- Error state managed in component state
- Errors cleared on field change
- Comprehensive error reporting to user

## Validation in Core Flows

### User Registration Flow
1. Client validates form fields
2. Submit to backend if valid
3. Backend validates again (defense in depth)
4. Returns 400 with detailed errors if invalid
5. Display errors to user
6. User corrects and resubmits

### Shipment Creation Flow
1. Client validates shipment data
2. Shows validation errors inline
3. Only submit when valid
4. Backend validates again
5. Returns error response if invalid
6. User sees detailed error messages

### Profile Update Flow
1. Client validates changed fields
2. Only changed fields sent to backend
3. Backend validates all relevant fields
4. Returns validation errors if any
5. Display errors to user

## Best Practices

### For Backend
1. Always validate on both client and server
2. Return detailed error messages with field names
3. Trim and clean input data
4. Use consistent error response format
5. Log validation failures for security auditing

### For Frontend
1. Validate on form submit
2. Clear errors on field change
3. Show real-time validation for password strength
4. Disable submit button for invalid forms (optional)
5. Use error messages to guide user corrections

### For Developers
1. Use composite validators for forms with many fields
2. Leverage custom hook for consistent validation
3. Keep frontend and backend validators in sync
4. Test validation with edge cases
5. Document custom validation requirements

## Testing Validation

### Unit Testing Backend
```python
from utils.validators import validate_email, validate_shipment_data

# Valid email
assert validate_email("user@example.com")[0] == True

# Invalid email
assert validate_email("invalid.email")[0] == False

# Valid shipment
valid_result = validate_shipment_data({
    'tracking_number': 'LS123456',
    'origin': 'Mumbai',
    'destination': 'Delhi',
    'cargo_type': 'Electronics'
})
assert valid_result['valid'] == True
```

### Unit Testing Frontend
```typescript
import { validateEmail, validateShipmentData } from '@/utils/validators';

test('validateEmail returns error for invalid email', () => {
  const result = validateEmail('invalid@');
  expect(result.isValid).toBe(false);
  expect(result.error).toBeTruthy();
});

test('validateShipmentData returns valid result', () => {
  const result = validateShipmentData({
    tracking_number: 'LS123456',
    origin: 'Mumbai',
    destination: 'Delhi',
    cargo_type: 'Electronics'
  });
  expect(result.valid).toBe(true);
});
```

## Future Enhancements

1. Add file upload validation (file type, size)
2. Add custom validation rules per field
3. Add async validation (e.g., check if email exists)
4. Add conditional field validation
5. Add internationalization for error messages
6. Add tooltip explanations for validation rules
7. Add real-time validation indicators
8. Add validation analytics tracking

## Summary

This comprehensive validation system provides:
- **Consistent validation** across frontend and backend
- **User-friendly error messages** with clear guidance
- **Security** through defense-in-depth validation
- **Data integrity** through strict type checking
- **Developer-friendly API** with reusable functions
- **Extensibility** for future validation needs
