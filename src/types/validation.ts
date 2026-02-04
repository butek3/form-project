export type ValidationRule<T = any> = {
  validator: (value: T, formData?: Record<string, any>) => boolean | Promise<boolean>;
  message: string;
};

export type FieldValidation<T = any> = {
  rules: ValidationRule<T>[];
  required?: boolean;
  label?: string;
};

export type FormValidationSchema = Record<string, FieldValidation>;

export type FieldState = {
  isValid: boolean;
  isDirty: boolean;
  isTouched: boolean;
  errors: string[];
  isPending: boolean;
};

export type FormState = {
  isValid: boolean;
  isDirty: boolean;
  isPending: boolean;
  fields: Record<string, FieldState>;
};