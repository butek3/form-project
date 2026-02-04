import { ref, reactive, computed } from 'vue';
import type { Ref } from 'vue';
import type { RequestConfig, ApiResponse, UseApiOptions } from '@/types/api';

export function useApi<T = any>(
  defaultConfig?: Partial<RequestConfig>,
  options?: UseApiOptions<T>
) {
  const data: Ref<T | null> = ref(options?.initialData ?? null);
  const error: Ref<Error | null> = ref(null);
  const isLoading = ref(false);
  const isSuccess = ref(false);
  const isError = ref(false);
  const response = reactive<ApiResponse<T>>({
    data: null,
    status: 0,
    statusText: '',
    headers: {}
  });

  const execute = async (
    config: RequestConfig,
    executionOptions?: UseApiOptions<T>
  ): Promise<ApiResponse<T>> => {
    const mergedConfig = { ...defaultConfig, ...config };
    const mergedOptions = { ...options, ...executionOptions };

    isLoading.value = true;
    isSuccess.value = false;
    isError.value = false;
    error.value = null;

    try {
      // Параметры запроса
      let url = mergedConfig.url;
      if (mergedConfig.params) {
        const params = new URLSearchParams(mergedConfig.params).toString();
        url += `?${params}`;
      }

      // Конфигурация запроса
      const requestConfig: RequestInit = {
        method: mergedConfig.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...mergedConfig.headers
        }
      };

      if (mergedConfig.body) {
        requestConfig.body = JSON.stringify(mergedConfig.body);
      }

      // Таймаут
      const controller = new AbortController();
      requestConfig.signal = controller.signal;

      const timeoutId = mergedConfig.timeout
        ? setTimeout(() => controller.abort(), mergedConfig.timeout)
        : null;

      // Выполнение запроса
      const fetchResponse = await fetch(url, requestConfig);

      if (timeoutId) clearTimeout(timeoutId);

      // Обработка ответа
      response.status = fetchResponse.status;
      response.statusText = fetchResponse.statusText;
      response.headers = Object.fromEntries(fetchResponse.headers.entries());

      let responseData: T;
      switch (mergedConfig.responseType || 'json') {
        case 'text':
          responseData = await fetchResponse.text() as T;
          break;
        case 'blob':
          responseData = await fetchResponse.blob() as T;
          break;
        case 'arraybuffer':
          responseData = await fetchResponse.arrayBuffer() as T;
          break;
        default:
          responseData = await fetchResponse.json() as T;
      }

      // Проверка статуса ответа
      if (!fetchResponse.ok) {
        throw new Error(`HTTP ${fetchResponse.status}: ${fetchResponse.statusText}`);
      }

      // Сохранение данных
      data.value = responseData;
      response.data = responseData;
      isSuccess.value = true;

      // Коллбэк при успехе
      mergedOptions.onSuccess?.(responseData);

      return response;
    } catch (err) {
      error.value = err instanceof Error ? err : new Error(String(err));
      isError.value = true;
      data.value = null;
      response.data = null;

      // Коллбэк при ошибке
      mergedOptions.onError?.(error.value);

      throw err;
    } finally {
      isLoading.value = false;

      // Коллбэк завершения
      mergedOptions.onFinally?.();
    }
  };

  // Сброс состояния
  const reset = (): void => {
    data.value = options?.initialData ?? null;
    error.value = null;
    isLoading.value = false;
    isSuccess.value = false;
    isError.value = false;
    Object.assign(response, {
      data: null,
      status: 0,
      statusText: '',
      headers: {}
    });
  };

  // Сокращенные методы для разных HTTP методов
  const get = (url: string, config?: Partial<RequestConfig>, execOptions?: UseApiOptions<T>) =>
    execute({ url, method: 'GET', ...config }, execOptions);

  const post = (url: string, body?: any, config?: Partial<RequestConfig>, execOptions?: UseApiOptions<T>) =>
    execute({ url, method: 'POST', body, ...config }, execOptions);

  const put = (url: string, body?: any, config?: Partial<RequestConfig>, execOptions?: UseApiOptions<T>) =>
    execute({ url, method: 'PUT', body, ...config }, execOptions);

  const patch = (url: string, body?: any, config?: Partial<RequestConfig>, execOptions?: UseApiOptions<T>) =>
    execute({ url, method: 'PATCH', body, ...config }, execOptions);

  const del = (url: string, config?: Partial<RequestConfig>, execOptions?: UseApiOptions<T>) =>
    execute({ url, method: 'DELETE', ...config }, execOptions);

  // Вычисляемые свойства
  const status = computed(() => response.status);
  const hasData = computed(() => data.value !== null);
  const isIdle = computed(() => !isLoading.value && !isSuccess.value && !isError.value);

  return {
    // Данные
    data,
    error,
    response,

    // Состояния
    isLoading,
    isSuccess,
    isError,
    isIdle,
    status,
    hasData,

    // Методы
    execute,
    get,
    post,
    put,
    patch,
    delete: del,
    reset
  };
}