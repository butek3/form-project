import { reactive, watch, toRefs } from 'vue';

export function useFormValidation<T extends Record<string, any>>(
  initialData: T,
  validationSchema: Record<string, any>
) {
  const formData = reactive<T>({ ...initialData });
  const formState = reactive({
    isValid: false,
    isDirty: false,
    isPending: false,
    fields: {} as Record<string, any>
  });

  // Инициализация состояний полей
  Object.keys(validationSchema).forEach(fieldName => {
    formState.fields[fieldName] = {
      isValid: true,
      isDirty: false,
      isTouched: false,
      errors: [],
      isPending: false
    };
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
    if (fieldSchema.required && !fieldValue) {
      fieldState.errors.push(fieldSchema.label ? `${fieldSchema.label} является обязательным полем` : 'Поле обязательно для заполнения');
      fieldState.isValid = false;
      fieldState.isPending = false;
      updateFormValidity();
      return false;
    }

    // Проверка правил валидации (только если поле не пустое)
    if (fieldValue && fieldSchema.rules?.length) {
      for (const rule of fieldSchema.rules) {
        const isValid = await rule.validator(fieldValue, formData);
        if (!isValid) {
          fieldState.errors.push(rule.message);
        }
      }
    }

    fieldState.isValid = fieldState.errors.length === 0;
    fieldState.isPending = false;
    updateFormValidity();
    return fieldState.isValid;
  };

  // Валидация всей формы
  const validateForm = async (): Promise<boolean> => {
    formState.isPending = true;

    const results = await Promise.all(
      Object.keys(validationSchema).map(fieldName => validateField(fieldName))
    );

    formState.isPending = false;
    return results.every(result => result);
  };

  // Обновление общей валидности формы
  const updateFormValidity = (): void => {
    formState.isValid = Object.values(formState.fields)
      .every(field => field.isValid);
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

  // Следим за изменениями данных формы
  Object.keys(validationSchema).forEach(fieldName => {
    watch(
      () => formData[fieldName as keyof T],
      (newValue, oldValue) => {
        // Обновляем состояние dirty
        formState.isDirty = Object.keys(formData).some(
          key => formData[key as keyof T] !== initialData[key]
        );

        // Валидируем только измененное поле, если оно было touched
        const fieldState = formState.fields[fieldName];
        if (fieldState?.isTouched && newValue !== oldValue) {
          validateField(fieldName);
        }
      }
    );
  });

  return {
    formData,
    formState,
    validateField,
    validateForm,
    resetValidation,
    resetForm,
    ...toRefs(formState)
  };
}