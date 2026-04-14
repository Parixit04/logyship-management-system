/**
 * Validation utilities for LogyShip Frontend
 * Provides functions for validating text and numeric inputs
 */

export interface ValidationResult {
  isValid: boolean;
  error: string;
}

export interface ValidationErrors {
  [key: string]: string;
}

// ===============================
// TEXT VALIDATORS
// ===============================

export const validateEmail = (email: string, required: boolean = true): ValidationResult => {
  if (!email) {
    if (required) {
      return { isValid: false, error: 'Email is required' };
    }
    return { isValid: true, error: '' };
  }

  email = email.trim();
  const pattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  if (email.length > 254) {
    return { isValid: false, error: 'Email is too long (max 254 characters)' };
  }

  if (!pattern.test(email)) {
    return { isValid: false, error: 'Invalid email format' };
  }

  return { isValid: true, error: '' };
};

export const validateName = (
  name: string,
  fieldName: string = 'Name',
  required: boolean = true,
  minLength: number = 2,
  maxLength: number = 100
): ValidationResult => {
  if (!name) {
    if (required) {
      return { isValid: false, error: `${fieldName} is required` };
    }
    return { isValid: true, error: '' };
  }

  name = name.trim();

  if (name.length < minLength) {
    return { isValid: false, error: `${fieldName} must be at least ${minLength} characters` };
  }

  if (name.length > maxLength) {
    return { isValid: false, error: `${fieldName} cannot exceed ${maxLength} characters` };
  }

  // Allow alphanumeric, spaces, hyphens, and apostrophes
  if (!/^[a-zA-Z0-9\s\-']+$/.test(name)) {
    return { isValid: false, error: `${fieldName} contains invalid characters` };
  }

  return { isValid: true, error: '' };
};

export const validatePhone = (phone: string, required: boolean = true): ValidationResult => {
  if (!phone) {
    if (required) {
      return { isValid: false, error: 'Phone number is required' };
    }
    return { isValid: true, error: '' };
  }

  phone = phone.trim();

  if (phone.length < 7 || phone.length > 20) {
    return { isValid: false, error: 'Phone number must be between 7 and 20 characters' };
  }

  // Remove common formatting characters
  const digits = phone.replace(/[\s\-().]/g, '');

  if (!/^\d+$/.test(digits)) {
    return { isValid: false, error: 'Phone number can only contain digits and formatting characters' };
  }

  if (digits.length < 7) {
    return { isValid: false, error: 'Phone number must contain at least 7 digits' };
  }

  return { isValid: true, error: '' };
};

export const validateText = (
  text: string,
  fieldName: string = 'Text',
  required: boolean = true,
  minLength: number = 1,
  maxLength: number = 5000
): ValidationResult => {
  if (!text) {
    if (required) {
      return { isValid: false, error: `${fieldName} is required` };
    }
    return { isValid: true, error: '' };
  }

  text = text.trim();

  if (text.length < minLength) {
    return { isValid: false, error: `${fieldName} must be at least ${minLength} characters` };
  }

  if (text.length > maxLength) {
    return { isValid: false, error: `${fieldName} cannot exceed ${maxLength} characters` };
  }

  // Check for valid characters (letters, numbers, common punctuation)
  if (!/^[a-zA-Z0-9\s\-'".,!?()/#&:;@]+$/.test(text)) {
    return { isValid: false, error: `${fieldName} contains invalid characters` };
  }

  return { isValid: true, error: '' };
};

export const validatePassword = (password: string, minLength: number = 8): ValidationResult => {
  if (!password) {
    return { isValid: false, error: 'Password is required' };
  }

  if (password.length < minLength) {
    return { isValid: false, error: `Password must be at least ${minLength} characters` };
  }

  if (password.length > 128) {
    return { isValid: false, error: 'Password is too long (max 128 characters)' };
  }

  if (!/[a-z]/.test(password)) {
    return { isValid: false, error: 'Password must contain at least one lowercase letter' };
  }

  if (!/[A-Z]/.test(password)) {
    return { isValid: false, error: 'Password must contain at least one uppercase letter' };
  }

  if (!/\d/.test(password)) {
    return { isValid: false, error: 'Password must contain at least one digit' };
  }

  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    return { isValid: false, error: 'Password must contain at least one special character' };
  }

  return { isValid: true, error: '' };
};

export const validateAlphanumeric = (
  value: string,
  fieldName: string = 'Value',
  required: boolean = true,
  maxLength: number = 100
): ValidationResult => {
  if (!value) {
    if (required) {
      return { isValid: false, error: `${fieldName} is required` };
    }
    return { isValid: true, error: '' };
  }

  value = value.trim().toUpperCase();

  if (value.length > maxLength) {
    return { isValid: false, error: `${fieldName} cannot exceed ${maxLength} characters` };
  }

  if (!/^[A-Z0-9\-_]+$/.test(value)) {
    return { isValid: false, error: `${fieldName} can only contain letters, numbers, hyphens, and underscores` };
  }

  return { isValid: true, error: '' };
};

export const validateUrl = (url: string, required: boolean = true): ValidationResult => {
  if (!url) {
    if (required) {
      return { isValid: false, error: 'URL is required' };
    }
    return { isValid: true, error: '' };
  }

  url = url.trim();
  const pattern = /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)$/;

  if (!pattern.test(url)) {
    return { isValid: false, error: 'Invalid URL format' };
  }

  return { isValid: true, error: '' };
};

// ===============================
// NUMERIC VALIDATORS
// ===============================

export const validateInteger = (
  value: unknown,
  fieldName: string = 'Number',
  required: boolean = true,
  minValue?: number,
  maxValue?: number
): ValidationResult => {
  if (value === undefined || value === null || value === '') {
    if (required) {
      return { isValid: false, error: `${fieldName} is required` };
    }
    return { isValid: true, error: '' };
  }

  const num = parseInt(String(value), 10);

  if (isNaN(num)) {
    return { isValid: false, error: `${fieldName} must be a whole number` };
  }

  if (minValue !== undefined && num < minValue) {
    return { isValid: false, error: `${fieldName} must be at least ${minValue}` };
  }

  if (maxValue !== undefined && num > maxValue) {
    return { isValid: false, error: `${fieldName} cannot exceed ${maxValue}` };
  }

  return { isValid: true, error: '' };
};

export const validateFloat = (
  value: unknown,
  fieldName: string = 'Number',
  required: boolean = true,
  minValue?: number,
  maxValue?: number,
  decimalPlaces?: number
): ValidationResult => {
  if (value === undefined || value === null || value === '') {
    if (required) {
      return { isValid: false, error: `${fieldName} is required` };
    }
    return { isValid: true, error: '' };
  }

  const num = parseFloat(String(value));

  if (isNaN(num)) {
    return { isValid: false, error: `${fieldName} must be a valid number` };
  }

  if (num < 0) {
    return { isValid: false, error: `${fieldName} cannot be negative` };
  }

  if (minValue !== undefined && num < minValue) {
    return { isValid: false, error: `${fieldName} must be at least ${minValue}` };
  }

  if (maxValue !== undefined && num > maxValue) {
    return { isValid: false, error: `${fieldName} cannot exceed ${maxValue}` };
  }

  if (decimalPlaces !== undefined) {
    const decimalStr = String(num).split('.');
    if (decimalStr[1] && decimalStr[1].length > decimalPlaces) {
      return { isValid: false, error: `${fieldName} cannot have more than ${decimalPlaces} decimal places` };
    }
  }

  return { isValid: true, error: '' };
};

export const validatePercentage = (
  value: unknown,
  fieldName: string = 'Percentage',
  required: boolean = true
): ValidationResult => {
  return validateFloat(value, fieldName, required, 0, 100);
};

export const validateCoordinates = (
  latitude: unknown,
  longitude: unknown
): ValidationResult => {
  try {
    const lat = parseFloat(String(latitude));
    const lon = parseFloat(String(longitude));

    if (isNaN(lat) || isNaN(lon)) {
      return { isValid: false, error: 'Coordinates must be valid numbers' };
    }

    if (lat < -90 || lat > 90) {
      return { isValid: false, error: 'Latitude must be between -90 and 90' };
    }

    if (lon < -180 || lon > 180) {
      return { isValid: false, error: 'Longitude must be between -180 and 180' };
    }

    return { isValid: true, error: '' };
  } catch {
    return { isValid: false, error: 'Invalid coordinate format' };
  }
};

export const validateWeight = (
  weight: unknown,
  fieldName: string = 'Weight (kg)',
  required: boolean = true
): ValidationResult => {
  return validateFloat(weight, fieldName, required, 0, 1000000, 2);
};

export const validateVolume = (
  volume: unknown,
  fieldName: string = 'Volume (cbm)',
  required: boolean = true
): ValidationResult => {
  return validateFloat(volume, fieldName, required, 0, 1000000, 2);
};

export const validateQuantity = (
  quantity: unknown,
  fieldName: string = 'Quantity',
  required: boolean = true
): ValidationResult => {
  return validateInteger(quantity, fieldName, required, 1);
};

export const validatePrice = (
  price: unknown,
  fieldName: string = 'Price',
  required: boolean = true
): ValidationResult => {
  return validateFloat(price, fieldName, required, 0, 999999999.99, 2);
};

// ===============================
// COMPOSITE VALIDATORS
// ===============================

export const validateShipmentData = (data: Record<string, unknown>): { valid: boolean; errors: ValidationErrors } => {
  const errors: ValidationErrors = {};

  // Required fields
  const required = ['tracking_number', 'origin', 'destination', 'cargo_type'];
  for (const field of required) {
    if (!data[field]) {
      errors[field] = `${field} is required`;
    }
  }

  // Text field validations
  if (data.origin) {
    const result = validateText(String(data.origin), 'Origin', true, 1, 200);
    if (!result.isValid) {
      errors.origin = result.error;
    }
  }

  if (data.destination) {
    const result = validateText(String(data.destination), 'Destination', true, 1, 200);
    if (!result.isValid) {
      errors.destination = result.error;
    }
  }

  if (data.cargo_type) {
    const result = validateText(String(data.cargo_type), 'Cargo Type', true, 2, 50);
    if (!result.isValid) {
      errors.cargo_type = result.error;
    }
  }

  if (data.cargo_description) {
    const result = validateText(String(data.cargo_description), 'Cargo Description', false, 1, 1000);
    if (!result.isValid) {
      errors.cargo_description = result.error;
    }
  }

  // Numeric field validations
  if (data.weight_kg) {
    const result = validateWeight(data.weight_kg);
    if (!result.isValid) {
      errors.weight_kg = result.error;
    }
  }

  if (data.volume_cbm) {
    const result = validateVolume(data.volume_cbm);
    if (!result.isValid) {
      errors.volume_cbm = result.error;
    }
  }

  if (data.packages_count) {
    const result = validateQuantity(data.packages_count, 'Package Count');
    if (!result.isValid) {
      errors.packages_count = result.error;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
};

export const validateUserData = (
  data: Record<string, unknown>,
  isRegistration: boolean = false
): { valid: boolean; errors: ValidationErrors } => {
  const errors: ValidationErrors = {};

  // Required fields
  const required = ['email', 'first_name', 'last_name'];
  if (isRegistration) {
    required.push('password');
  }

  for (const field of required) {
    if (!data[field]) {
      errors[field] = `${field} is required`;
    }
  }

  // Email validation
  if (data.email) {
    const result = validateEmail(String(data.email));
    if (!result.isValid) {
      errors.email = result.error;
    }
  }

  // Name validations
  if (data.first_name) {
    const result = validateName(String(data.first_name), 'First Name', true, 2, 50);
    if (!result.isValid) {
      errors.first_name = result.error;
    }
  }

  if (data.last_name) {
    const result = validateName(String(data.last_name), 'Last Name', true, 2, 50);
    if (!result.isValid) {
      errors.last_name = result.error;
    }
  }

  // Phone validation
  if (data.phone) {
    const result = validatePhone(String(data.phone), false);
    if (!result.isValid) {
      errors.phone = result.error;
    }
  }

  // Password validation (registration only)
  if (isRegistration && data.password) {
    const result = validatePassword(String(data.password));
    if (!result.isValid) {
      errors.password = result.error;
    }
  }

  // Company name validation
  if (data.company_name) {
    const result = validateName(String(data.company_name), 'Company Name', false, 2, 100);
    if (!result.isValid) {
      errors.company_name = result.error;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
};

export const validateTruckData = (data: Record<string, unknown>): { valid: boolean; errors: ValidationErrors } => {
  const errors: ValidationErrors = {};

  // Required fields
  const required = ['truck_number', 'license_plate'];
  for (const field of required) {
    if (!data[field]) {
      errors[field] = `${field} is required`;
    }
  }

  // Truck number validation
  if (data.truck_number) {
    const result = validateAlphanumeric(String(data.truck_number), 'Truck Number', true, 30);
    if (!result.isValid) {
      errors.truck_number = result.error;
    }
  }

  // License plate validation
  if (data.license_plate) {
    const result = validateAlphanumeric(String(data.license_plate), 'License Plate', true, 20);
    if (!result.isValid) {
      errors.license_plate = result.error;
    }
  }

  // VIN validation
  if (data.vin) {
    const result = validateAlphanumeric(String(data.vin), 'VIN', false, 17);
    if (!result.isValid) {
      errors.vin = result.error;
    }
  }

  // Capacity validation
  if (data.capacity_kg) {
    const result = validateWeight(data.capacity_kg, 'Capacity');
    if (!result.isValid) {
      errors.capacity_kg = result.error;
    }
  }

  // Volume validation
  if (data.volume_cbm) {
    const result = validateVolume(data.volume_cbm);
    if (!result.isValid) {
      errors.volume_cbm = result.error;
    }
  }

  // Coordinates validation
  if (data.current_latitude && data.current_longitude) {
    const result = validateCoordinates(data.current_latitude, data.current_longitude);
    if (!result.isValid) {
      errors.coordinates = result.error;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
};
