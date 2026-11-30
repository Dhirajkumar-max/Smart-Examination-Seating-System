/**
 * Central configuration for the external FastAPI + MySQL backend.
 * No other file in the frontend hard-codes a URL, a parameter name or a secret.
 */

const STORAGE_KEY = 'sesams.apiBaseUrl';
const FORCE_LIVE_KEY = 'sesams.forceLive';

/**
 * Assumptions about the backend contract, kept in ONE place.
 * If your FastAPI signatures differ, adjust them here only.
 */
export const CONTRACT = {
  /** Set to a path like '/auth/login' once your backend exposes an auth route.
   *  While empty, the login screen reports "integration pending" instead of faking a session. */
  authLoginPath: '/auth/login',
  /** Query parameter for GET /exams/{exam_id}/student-seat */
  enrollmentParam: 'enrollment_number',
  /** Multipart field name for POST /students/import */
  importFileField: 'file',
};

export const REQUEST_TIMEOUT_MS = 15000;

export function envBaseUrl() {
  return (import.meta.env.VITE_API_BASE_URL || '').trim();
}

export function storedBaseUrl() {
  try {
    return (localStorage.getItem(STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

/** Runtime override first (useful for the hosted preview), then the build-time env var. */
export function getBaseUrl() {
  return (storedBaseUrl() || envBaseUrl()).replace(/\/+$/, '');
}

export function saveBaseUrl(url) {
  const clean = (url || '').trim().replace(/\/+$/, '');
  try {
    if (clean) localStorage.setItem(STORAGE_KEY, clean);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable — the env var still applies */
  }
  return clean;
}

export function getForceLive() {
  try {
    return localStorage.getItem(FORCE_LIVE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveForceLive(on) {
  try {
    if (on) localStorage.setItem(FORCE_LIVE_KEY, '1');
    else localStorage.removeItem(FORCE_LIVE_KEY);
  } catch {
    /* ignore */
  }
}