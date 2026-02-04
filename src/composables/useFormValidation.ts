import { ref, reactive, computed, watch, toRefs } from 'vue';
import type { FormValidationSchema, FormState, FieldState } from '@/types/validation';

export function useFormValidation<T extends Record<string, any>>(
  initialData: T,
  validationSchema: FormValidationSchema
) {
  const formData = reactive<T>({ ...initialData });
  const formState = reactive<FormState>({
    isValid: false,
    isDirty: false,
    isPending: false,
    fields: {}
  });

  // Инициализация состояний полей
  Object.keys(validationSchema).forEach(fieldName => {
    formState.fields[fieldName] = reactive<FieldState>({
      isValid: true,
      isDirty: false,
      isTouched: false,
      errors: [],
      isPending: false
    });
  });

  // Валидация одного поля
  const validateField = async (fieldName: string): Promise<boolean> => {
    const fieldSchema = validationSchema[fieldName];
    const fieldValue = formData[fieldName as keyof T];
    const fieldState = formState.fields[fieldName];

    if (!fieldSchema || !fieldState) return true;

    fieldState.isPending = true;
    fieldState.errors = [];

    // Проверка на обязательность
    if (fieldSchema.required && (fieldValue === undefined || fieldValue === null || fieldValue === '')) {
      fieldState.errors.push(fieldSchema.label ? `${fieldSchema.label} является обязательным полем` : 'Поле обязательно для заполнения');
      fieldState.isValid = false;
      fieldState.isPending = false;
      return false;
    }

    // Проверка правил валидации
    if (fieldSchema.rules && fieldSchema.rules.length > 0) {
      for (const rule of fieldSchema.rules) {
        try {
          const isValid = await rule.validator(fieldValue, formData);
          if (!isValid) {
            fieldState.errors.push(rule.message);
          }
        } catch (error) {
          fieldState.errors.push('Ошибка валидации');
        }
      }
    }

    fieldState.isValid = fieldState.errors.length === 0;
    fieldState.isPending = false;
    return fieldState.isValid;
  };

  // Валидация всей формы
  const validateForm = async (): Promise<boolean> => {
    formState.isPending = true;

    const results = await Promise.all(
      Object.keys(validationSchema).map(fieldName => validateField(fieldName))
    );

    formState.isValid = results.every(result => result);
    formState.isPending = false;

    return formState.isValid;
  };

  // Сброс валидации
  const resetValidation = (): void => {
    Object.values(formState.fields).forEach(fieldState => {
      fieldState.isValid = true;
      fieldState.isDirty = false;
      fieldState.isTouched = false;
      fieldState.errors = [];
      fieldState.isPending = false;
    });
    formState.isValid = false;
    formState.isDirty = false;
    formState.isPending = false;
  };

  // Сброс формы
  const resetForm = (): void => {
    Object.keys(formData).forEach(key => {
      formData[key as keyof T] = initialData[key];
    });
    resetValidation();
  };

  // Обновление состояния поля
  const updateFieldState = (fieldName: string, updates: Partial<FieldState>): void => {
    const fieldState = formState.fields[fieldName];
    if (fieldState) {
      Object.assign(fieldState, updates);
    }
  };

  // Следим за изменениями данных формы
  watch(
    () => ({ ...formData }),
    (newData, oldData) => {
      formState.isDirty = Object.keys(newData).some(
        key => newData[key] !== initialData[key]
      );

      // Автоматическая валидация при изменении
      Object.keys(newData).forEach(key => {
        const fieldState = formState.fields[key];
        if (fieldState?.isTouched) {
          validateField(key);
        }
      });
    },
    { deep: true }
  );

  // Обновляем общую валидность формы
  watch(
    () => Object.values(formState.fields).map(f => f.isValid),
    (validityArray) => {
      formState.isValid = validityArray.every(isValid => isValid);
    }
  );

  return {
    formData,
    formState,
    validateField,
    validateForm,
    resetValidation,
    resetForm,
    updateFieldState,
    ...toRefs(formState)
  };
}