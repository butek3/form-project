// import { ref } from "vue";
// import { FormValidationSchema, ValidatorOptions } from "@/composables/validation/types";
//
//
// export const useValidation = <T>(form: T, validationRules: FormValidationSchema): ValidatorOptions => {
//   const errors: string[] = [];
//   const isDirty = ref<boolean>(false);
//   const isValid = ref<boolean>(false);
//
//   const validationFields = {};
//
//   return {
//     validationFields,
//     errors,
//     isDirty,
//     isValid,
//   }
// }

import { ref, watch } from "vue";
import { FormValidationSchema, ValidationFields, ValidatorState } from "@/composables/validation/types";


export const useValidation = <T>(form: T, validationRules: FormValidationSchema): ValidatorState => {
  const errors = ref<string[]>([]);
  const isDirty = ref<boolean>(false);
  const isValid = ref<boolean>(false);

  const validationFields: ValidationFields = {};

  Object.keys(validationRules).forEach(fieldName => {
    validationFields[fieldName] = {
      isValid: false,
      errors: [],
      isDirty: false
    };
  });

  const validateField = (fieldName: string): boolean => {
    const fieldRules = validationRules[fieldName];
    const fieldValue = form[fieldName];
    const fieldState = validationFields[fieldName];

    if (!fieldRules || !fieldState) return true;

    fieldState.errors = [];

    // Проверяем все правила для поля
    for (const rule of fieldRules) {
      if (!rule.validator(fieldValue)) {
        fieldState.errors.push(rule.message);
      }
    }

    fieldState.isValid = fieldState.errors.length === 0;

    updateGlobalErrors();
    updateValidity();

    return fieldState.isValid;
  };

  const validateForm = (): boolean => {
    let allValid = true;

    Object.keys(validationRules).forEach(fieldName => {
      const isValid = validateField(fieldName);
      if (!isValid) allValid = false;
    });

    isValid.value = allValid;

    return allValid;
  };

  const updateGlobalErrors = (): void => {
    const allErrors: string[] = [];

    Object.values(validationFields).forEach(field => {
      if (field.errors && field.errors.length > 0) {
        allErrors.push(...field.errors);
      }
    });

    errors.value = allErrors;
  };

  const updateValidity = (): void => {
    const fields = Object.values(validationFields);

    isValid.value = fields.length > 0 && fields.every(field => field.isValid === true);
  };

  const resetValidation = (): void => {
    Object.values(validationFields).forEach(field => {
      field.isValid = true;
      field.errors = [];
      field.isDirty = false;
    });

    errors.value = [];
    isDirty.value = false;
    isValid.value = false;
  };

  const updateDirtyState = (): void => {
    const fields = Object.values(validationFields);

    isDirty.value = fields.some(field => field.isDirty === true);
  };

  watch(
    () => ({ ...form }),
    (newValues) => {
      Object.keys(newValues).forEach(fieldName => {
        if (validationFields[fieldName]) {
          validationFields[fieldName].isDirty = true;
        }
      });

      updateDirtyState();

      Object.keys(newValues).forEach(fieldName => {
        if (validationFields[fieldName]?.isDirty) {
          validateField(fieldName);
        }
      });
    },
    { deep: true }
  );

  validateForm();

  return {
    validationFields,
    errors,
    isDirty,
    isValid,
  }
}