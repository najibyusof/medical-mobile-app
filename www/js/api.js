// Minimal API client for the MyFamily Health backend.
export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

let baseUrl = 'http://10.0.2.2:8077/api/v1';
let getToken = () => null;

export function configure(opts) {
  if (opts.baseUrl !== undefined) baseUrl = opts.baseUrl;
  if (opts.token !== undefined) getToken = opts.token;
}

export function currentBaseUrl() { return baseUrl; }

function buildQuery(query) {
  if (!query) return '';
  const parts = [];
  Object.keys(query).forEach((k) => {
    const v = query[k];
    if (v === undefined || v === null) return;
    if (Array.isArray(v)) v.forEach((item) => parts.push(encodeURIComponent(k + '[]') + '=' + encodeURIComponent(item)));
    else parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(v));
  });
  return parts.length ? '?' + parts.join('&') : '';
}

export async function request(method, path, { body = null, query = null, auth = true, timeoutMs = 20000 } = {}) {
  const url = baseUrl.replace(/\/+$/, '') + '/' + path.replace(/^\/+/, '') + buildQuery(query);
  const headers = { Accept: 'application/json' };
  if (body !== null) headers['Content-Type'] = 'application/json';
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = 'Bearer ' + token;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(url, { method, headers, body: body !== null ? JSON.stringify(body) : undefined, signal: controller.signal });
  } catch (e) {
    clearTimeout(timer);
    throw new ApiError('network', 0, null);
  }
  clearTimeout(timer);

  let payload = null;
  try { payload = await res.json(); } catch (e) { payload = null; }

  if (!res.ok) {
    const message = (payload && (payload.message || (payload.errors && Object.values(payload.errors)[0] && Object.values(payload.errors)[0][0]))) || ('HTTP ' + res.status);
    throw new ApiError(message, res.status, payload);
  }
  return payload;
}

export function get(path, query) { return request('GET', path, { query }); }
export function post(path, body, opts = {}) { return request('POST', path, { body, ...opts }); }
