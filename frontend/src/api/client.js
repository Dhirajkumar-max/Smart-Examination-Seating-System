import { getBaseUrl, REQUEST_TIMEOUT_MS } from '@/api/config';
const TOKEN_KEY = 'sesams.accessToken';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'ERROR', url = '', detail = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    /** NO_BASE_URL | NOT_CONFIGURED | NETWORK | TIMEOUT | HTTP_ERROR */
    this.code = code;
    this.url = url;
    this.detail = detail;
  }
}

export function isConfigured() {
  return !!getBaseUrl();
}

export function buildQuery(query) {
  if (!query) return '';
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null && item !== '') params.append(key, String(item));
      });
      return;
    }
    params.append(key, String(value));
  });
  return params.toString();
}

export function buildUrl(path, query) {
  const base = getBaseUrl();
  const full = `${base}${path.startsWith('/') ? path : `/${path}`}`;
  const qs = buildQuery(query);
  return qs ? `${full}?${qs}` : full;
}

export function absoluteUrl(path, query) {
  return buildUrl(path, query);
}

function extractMessage(data, status) {
  if (data && typeof data === 'object') {
    if (typeof data.detail === 'string' && data.detail.trim()) return data.detail;
    if (Array.isArray(data.detail) && data.detail.length) {
      return data.detail
        .map((entry) => entry?.msg || (typeof entry === 'string' ? entry : JSON.stringify(entry)))
        .join(' · ');
    }
    if (typeof data.message === 'string' && data.message.trim()) return data.message;
    if (typeof data.error === 'string' && data.error.trim()) return data.error;
  }
  if (typeof data === 'string' && data.trim() && data.length < 300) return data.trim();
  return `The backend returned HTTP ${status}.`;
}

/**
 * Single entry point for every backend call:
 * resolves the base URL, applies a timeout, parses JSON and normalises errors.
 */
export async function request(path, { method = 'GET', query, body, formData } = {}) {
  if (!isConfigured()) {
    throw new ApiError('No backend URL has been configured yet.', { code: 'NO_BASE_URL', url: path });
  }

  const url = buildUrl(path, query);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const headers = { Accept: 'application/json' };

  const token = sessionStorage.getItem(TOKEN_KEY);
  if (token && path !== '/auth/login') {
    headers.Authorization = `Bearer ${token}`;
  }

  let payload;

  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: payload,
      signal: controller.signal,
      mode: 'cors',
    });

    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (!response.ok) {
      throw new ApiError(extractMessage(data, response.status), {
        status: response.status,
        code: 'HTTP_ERROR',
        url,
        detail: data,
      });
    }
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error?.name === 'AbortError') {
      throw new ApiError('The backend did not respond in time.', { code: 'TIMEOUT', url });
    }
    throw new ApiError(`Could not reach the backend at ${getBaseUrl()}.`, {
      code: 'NETWORK',
      url,
      detail: error?.message,
    });
  } finally {
    clearTimeout(timer);
  }
}