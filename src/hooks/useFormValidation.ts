/**
 * Custom React hook for form validation
 * Provides validation for shipment, user, and truck forms
 */

import { useState } from 'react';
import {
  validateShipmentData,
  validateUserData,
  validateTruckData,
  type ValidationErrors,
  validateFloat,
  validateInteger,
  validateText,
} from '@/utils/validators';

export interface FormValidationState {
  errors: ValidationErrors;
  isValid: boolean;
  validateForm: (formData: Record<string, unknown>, formType: 'shipment' | 'user' | 'truck') => boolean;
  clearErrors: () => void;
  setFieldError: (fieldName: string, error: string) => void;
  clearFieldError: (fieldName: string) => void;
  validateField: (fieldName: string, value: unknown, fieldType: string) => boolean;
}

export const useFormValidation = (): FormValidationState => {
  const [errors, setErrors] = useState<ValidationErrors>({});

  const validateForm = (formData: Record<string, unknown>, formType: 'shipment' | 'user' | 'truck'): boolean => {
    let result: { valid: boolean; errors: ValidationErrors };

    switch (formType) {
      case 'shipment': {
        result = validateShipmentData(formData);
        break;
      }
      case 'user': {
        result = validateUserData(formData, true);
        break;
      }
      case 'truck': {
        result = validateTruckData(formData);
        break;
      }
      default: {
        result = { valid: true, errors: {} };
      }
    }

    setErrors(result.errors);
    return result.valid;
  };

  const clearErrors = () => {
    setErrors({});
  };

  const setFieldError = (fieldName: string, error: string) => {
    setErrors((prev) => ({
      ...prev,
      [fieldName]: error,
    }));
  };

  const clearFieldError = (fieldName: string) => {
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors[fieldName];
      return newErrors;
    });
  };

  const validateField = (fieldName: string, value: unknown, fieldType: string): boolean => {
    let isValid = true;
    let error = '';

    switch (fieldType) {
      case 'weight':
      case 'volume':
      case 'price':
      case 'float': {
        const floatResult = validateFloat(value, fieldName, true, 0, 999999999.99, 2);
        isValid = floatResult.isValid;
        error = floatResult.error;
        break;
      }

      case 'quantity':
      case 'integer': {
        const intResult = validateInteger(value, fieldName, true, 1);
        isValid = intResult.isValid;
        error = intResult.error;
        break;
      }

      case 'text': {
        const textResult = validateText(typeof value === 'string' ? value : String(value), fieldName, true, 1, 1000);
        isValid = textResult.isValid;
        error = textResult.error;
        break;
      }

      default: {
        isValid = true;
      }
    }

    if (!isValid) {
      setFieldError(fieldName, error);
    } else {
      clearFieldError(fieldName);
    }

    return isValid;
  };

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
    validateForm,
    clearErrors,
    setFieldError,
    clearFieldError,
    validateField,
  };
};

export default useFormValidation;
