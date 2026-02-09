export interface ValidationError {
  [key: string]: string;
}

export const validateRequired = (value: any, fieldName: string): string | null => {
  if (value === null || value === undefined || value === '') {
    return `${fieldName} is required`;
  }
  return null;
};

export const validateNumber = (value: any, fieldName: string): string | null => {
  if (isNaN(Number(value))) {
    return `${fieldName} must be a number`;
  }
  return null;
};

export const validatePositiveNumber = (value: any, fieldName: string): string | null => {
  const num = Number(value);
  if (isNaN(num) || num <= 0) {
    return `${fieldName} must be a positive number`;
  }
  return null;
};

export const validateNonNegativeNumber = (value: any, fieldName: string): string | null => {
  const num = Number(value);
  if (isNaN(num) || num < 0) {
    return `${fieldName} must be a non-negative number`;
  }
  return null;
};

export const validateMinLength = (value: string, minLength: number, fieldName: string): string | null => {
  if (value.length < minLength) {
    return `${fieldName} must be at least ${minLength} characters`;
  }
  return null;
};

export const validatePhone = (value: string, fieldName: string): string | null => {
  const phoneRegex = /^\d{10}$/;
  if (!phoneRegex.test(value)) {
    return `${fieldName} must be a 10-digit number`;
  }
  return null;
};

export const validateDate = (value: string, fieldName: string): string | null => {
  const date = new Date(value);
  if (isNaN(date.getTime())) {
    return `${fieldName} must be a valid date`;
  }
  return null;
};

export const validateDateAfter = (value: string, compareDate: string, fieldName: string, compareFieldName: string): string | null => {
  const date1 = new Date(value);
  const date2 = new Date(compareDate);
  
  if (date1 <= date2) {
    return `${fieldName} must be after ${compareFieldName}`;
  }
  return null;
};

export const validateMax = (value: number, max: number, fieldName: string): string | null => {
  if (value > max) {
    return `${fieldName} cannot exceed ${max}`;
  }
  return null;
};

export const validateNotEqual = (value: any, compareValue: any, fieldName: string, compareFieldName: string): string | null => {
  if (value === compareValue) {
    return `${fieldName} must be different from ${compareFieldName}`;
  }
  return null;
};
