import { ValidationRule, ValidatorFn } from "@/composables/validation/types";

const isValueExist: ValidatorFn<string | number | any[]> = (value) => {
  if (Array.isArray(value)) return !!value.length;

  if (typeof value === 'string') return !!value.length;

  return Number.isFinite(value);
};

const isEmail: ValidatorFn<string> = (value) => {
  const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  return regex.test(value)
};

const isPassword: ValidatorFn<string> = (value) => {
  const regex = /[!@#$%^&*(),.?":{}|<>]/;

  return regex.test(value)
};

const createValidator = <T>( validator: ValidatorFn<T>, message: string ): ValidationRule<T> => {
  return {
    validator,
    message
  }
}

export const required = createValidator(isValueExist, 'Данное поле обязательное');
export const email = createValidator(isEmail, 'Некорректный email адрес');
export const password = createValidator(isPassword, 'Пароль должен содержать хотя бы один специальный символ');