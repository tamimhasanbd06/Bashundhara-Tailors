/**
 * Keeps optional server-issued session bearer token strictly in JS memory
 * (never written to localStorage/sessionStorage). Primary session travels via
 * HttpOnly server cookie on every same-origin API call.
 */
let memoryToken: string | null = null;

export function setInMemoryAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getInMemoryAuthToken(): string | null {
  return memoryToken;
}

export function buildAuthHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  return headers;
}
