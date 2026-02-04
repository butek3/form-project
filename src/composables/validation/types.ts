import { Ref } from "vue";

export type ValidatorFn<T> = (value: T) => boolean;

export type ValidationRule<T> = {
  validator: ValidatorFn<T>;
  message: string;
};

export type FieldState = {
  isValid: boolean;
  errors: string[];
  isDirty: boolean;
}

export type ValidationFields = Record<string, FieldState>

export type ValidatorState = {
  errors: Ref<string[]>,
  isDirty: Ref<boolean>,
  isValid: Ref<boolean>,
  validationFields: ValidationFields,
}

export type FormValidationSchema = Record<string, ValidationRule<any>[]>