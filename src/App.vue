<template>
  <form @submit.prevent="handleSubmit">
    <!-- Email поле -->
    <div :class="{ 'has-error': !formState.fields.email.isValid }">
      <label>Email</label>
      <input
        v-model="formData.email"
        @blur="formState.fields.email.isTouched = true"
        @input="validateField('email')"
        type="email"
      />
      <div v-if="formState.fields.email.errors.length" class="error-messages">
        <p v-for="error in formState.fields.email.errors" :key="error">
          {{ error }}
        </p>
      </div>
    </div>

    <!-- Пароль -->
    <div :class="{ 'has-error': !formState.fields.password.isValid }">
      <label>Пароль</label>
      <input
        v-model="formData.password"
        @blur="formState.fields.password.isTouched = true"
        @input="validateField('password')"
        type="password"
      />
      <div v-if="formState.fields.password.errors.length" class="error-messages">
        <p v-for="error in formState.fields.password.errors" :key="error">
          {{ error }}
        </p>
      </div>
    </div>

    <!-- Кнопка отправки -->
    <button
      type="submit"
      :disabled="isLoading || !formState.isValid"
    >
      <span v-if="isLoading">Отправка...</span>
      <span v-else>Отправить</span>
    </button>

    <!-- Сообщения об ошибке/успехе API -->
    <div v-if="apiError" class="api-error">
      {{ apiError.message }}
    </div>
    <div v-if="isSuccess" class="api-success">
      Форма успешно отправлена!
    </div>
  </form>
</template>

<script setup lang="ts">
import { useFormValidation } from '@/composables/useFormValidation';
import { useApi } from '@/composables/useApi';

// Настройка валидации
const validationSchema = {
  email: {
    label: 'Email',
    required: true,
    rules: [
      {
        validator: (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        message: 'Введите корректный email'
      }
    ]
  },
  password: {
    label: 'Пароль',
    required: true,
    rules: [
      {
        validator: (value: string) => value.length >= 8,
        message: 'Пароль должен содержать минимум 8 символов'
      }
    ]
  }
};

const initialData = {
  email: '',
  password: ''
};

const {
  formData,
  formState,
  validateField,
  validateForm
} = useFormValidation(initialData, validationSchema);

// Настройка API
const {
  execute: submitForm,
  isLoading,
  error: apiError,
  isSuccess,
  reset: resetApi
} = useApi();

const handleSubmit = async () => {
  const isValid = await validateForm();

  if (!isValid) return;

  try {
    await submitForm({
      url: '/api/register',
      method: 'POST',
      body: formData
    });
  } catch (err) {
    // Ошибка уже обработана в useApi
  }
};
</script>

<style scoped>
.has-error input {
  border-color: #f56565;
}

.error-messages {
  color: #f56565;
  font-size: 0.875rem;
}

.api-error {
  color: #f56565;
  padding: 1rem;
  background-color: #fed7d7;
  border-radius: 0.375rem;
  margin-top: 1rem;
}

.api-success {
  color: #38a169;
  padding: 1rem;
  background-color: #c6f6d5;
  border-radius: 0.375rem;
  margin-top: 1rem;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>