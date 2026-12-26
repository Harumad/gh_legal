// The API base is resolved at runtime so a production build never carries a
// hardcoded host: the environment variable wins, then a value injected by
// public/config.js, then the origin the app is served from.
const API_BASE =
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined' && window.__AILegal_API_URL__) ||
  `${typeof window !== 'undefined' ? window.location.origin : ''}/api/v1`;

/* A file the server stores is returned as a path such as /uploads/<uid>/x.png.
   The API and the app can sit on different origins in development, so the
   path is turned into a full URL before it reaches an <img> tag. */
export function resolveMediaUrl(path) {
  if (!path) return '';
  const value = String(path);
  if (value.startsWith('data:')) return value;
  const apiOrigin = API_BASE.replace(/\/api\/v1\/?$/, '');
  const appOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  if (value.startsWith('http://') || value.startsWith('https://')) {
    try {
      const url = new URL(value);
      // Older uploads were saved with the full host they were uploaded on
      // (localhost, an ngrok tunnel, or a previous Render URL). Keep the file
      // path but serve it from the current API/frontend origin so those
      // product photos survive a deployment move.
      if (url.pathname.startsWith('/uploads/')) {
        return `${apiOrigin}${url.pathname}${url.search}`;
      }
      if (url.pathname.startsWith('/demo-assets/')) {
        return `${appOrigin}${url.pathname}${url.search}`;
      }
    } catch {
      // Not a valid absolute URL; return it unchanged below.
    }
    return value;
  }
  const normalized = value.startsWith('/') ? value : `/${value}`;
  // Seeded demo photos ship in the frontend's public folder. Serving them
  // from the app origin works even when the API is a separate Render service
  // whose deploy did not include the bundled demo-assets directory.
  if (normalized.startsWith('/demo-assets/')) {
    return `${appOrigin}${normalized}`;
  }
  return `${apiOrigin}${normalized}`;
}

// Session storage keys
const SESSION_TOKEN_KEY = 'AILegal_session_token';
const SESSION_ID_KEY = 'AILegal_session_id';
const DEVICE_ID_KEY = 'AILegal_device_id';
const ACCESS_TOKEN_KEY = 'AILegal_access_token';

function getSessionToken() {
  return localStorage.getItem(SESSION_TOKEN_KEY);
}

function getSessionId() {
  return localStorage.getItem(SESSION_ID_KEY);
}

function setSessionData(token, sessionId) {
  localStorage.setItem(SESSION_TOKEN_KEY, token);
  localStorage.setItem(SESSION_ID_KEY, sessionId);
}

function clearSessionData() {
  localStorage.removeItem(SESSION_TOKEN_KEY);
  localStorage.removeItem(SESSION_ID_KEY);
}

// Access token issued by the backend on sign-in.
function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

function setAccessToken(token) {
  if (token) {
    localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
  }
}

function applyAuthResult(result) {
  if (result?.access_token) setAccessToken(result.access_token);
  if (result?.session_token && result?.session_id) {
    setSessionData(result.session_token, result.session_id);
  }
  return result;
}

// Device ID management
function getDeviceId() {
  let deviceId = localStorage.getItem(DEVICE_ID_KEY);
  if (!deviceId) {
    // Generate a new device ID
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    deviceId = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
  }
  return deviceId;
}

async function getAuthToken() {
  // The backend signs its own access tokens. A signed token is used when the
  // user has signed in. The unsigned local identity only exists in a Vite dev
  // build; a production bundle must never impersonate the dev account.
  return getAccessToken() || (import.meta.env.DEV ? 'local-dev-token' : '');
}

function handleUnauthorized(endpoint) {
  if (endpoint.startsWith('/auth/') || endpoint.startsWith('/payments/public')) return;
  clearSessionData();
  setAccessToken(null);
  try {
    localStorage.removeItem('AILegal_current_user');
  } catch {
    // Storage can be unavailable in private browsing; the redirect still works.
  }
  if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
    const next = `${window.location.pathname}${window.location.search}`;
    window.location.assign(`/login?next=${encodeURIComponent(next)}`);
  }
}

async function fetchWithAuth(endpoint, options = {}) {
  const token = await getAuthToken();
  const sessionToken = getSessionToken();
  const sessionId = getSessionId();
  
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    'Authorization': `Bearer ${token}`,
    ...options.headers,
  };
  
  // Add session headers if available
  if (sessionToken && sessionId) {
    headers['X-Session-Token'] = sessionToken;
    headers['X-Session-Id'] = sessionId;
  }
  
  // Add device ID header for device tracking
  const deviceId = getDeviceId();
  if (deviceId) {
    headers['X-Device-ID'] = deviceId;
  }
  
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    if (response.status === 401) handleUnauthorized(endpoint);
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    const detail = error.detail;
    const message = detail && typeof detail === 'object' ? detail.message : detail;
    throw new Error(message || `HTTP ${response.status}`);
  }

  return response.json();
}

// Public (unauthenticated) payment-page requests. Scope comes from the token,
// so no session/device headers are attached; error bodies carry a message the
// customer can read directly.
async function fetchPublic(endpoint, data = undefined) {
  const options = data !== undefined
    ? {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }
    : {};
  const response = await fetch(`${API_BASE}${endpoint}`, options);
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: null }));
    const detail = error.detail;
    const message = detail && typeof detail === 'object' ? detail.message : detail;
    throw new Error(message || `HTTP ${response.status}`);
  }
  return response.json();
}

// SSE stream with the same auth headers. Returns the raw Response so the
// caller can read event bytes off response.body (fetchWithAuth unwraps json).
async function fetchStream(endpoint, options = {}) {
  const token = await getAuthToken();
  const sessionToken = getSessionToken();
  const sessionId = getSessionId();

  const headers = {
    'Authorization': `Bearer ${token}`,
    ...options.headers,
  };
  if (sessionToken && sessionId) {
    headers['X-Session-Token'] = sessionToken;
    headers['X-Session-Id'] = sessionId;
  }
  const deviceId = getDeviceId();
  if (deviceId) headers['X-Device-ID'] = deviceId;

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: `HTTP ${response.status}` }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }
  return response;
}

async function fetchBlob(endpoint) {
  const token = await getAuthToken();
  const sessionToken = getSessionToken();
  const sessionId = getSessionId();

  const headers = {
    'Authorization': `Bearer ${token}`,
  };
  if (sessionToken && sessionId) {
    headers['X-Session-Token'] = sessionToken;
    headers['X-Session-Id'] = sessionId;
  }
  const deviceId = getDeviceId();
  if (deviceId) headers['X-Device-ID'] = deviceId;

  const response = await fetch(`${API_BASE}${endpoint}`, { headers });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: `HTTP ${response.status}` }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }
  const disposition = response.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/);
  return { blob: await response.blob(), filename: match ? match[1] : 'invoice.pdf' };
}

export const api = {
  // Generic helpers. The admin console talks to many small endpoints, so it
  // uses these instead of a named method for every one of them.
  get: (endpoint) => fetchWithAuth(endpoint),
  post: (endpoint, data) => fetchWithAuth(endpoint, {
    method: 'POST',
    body: data === undefined ? undefined : JSON.stringify(data),
  }),
  patch: (endpoint, data) => fetchWithAuth(endpoint, {
    method: 'PATCH',
    body: data === undefined ? undefined : JSON.stringify(data),
  }),
  put: (endpoint, data) => fetchWithAuth(endpoint, {
    method: 'PUT',
    body: data === undefined ? undefined : JSON.stringify(data),
  }),
  delete: (endpoint, data) => fetchWithAuth(endpoint, {
    method: 'DELETE',
    body: data === undefined ? undefined : JSON.stringify(data),
  }),
  exportAuditLogs: (query) => fetchBlob(`/admin/audit-logs/export${query ? `?${query}` : ''}`),
  // Realtime updates (SSE). The backend pushes conversation_updated from the
  // webhook pipeline, so the Inbox lands as fast as the channel reply.
  events: {
    stream: (options = {}) => fetchStream('/events/stream', options),
  },
  // Support tickets (live backend storage + ticket_updated SSE events)
  tickets: {
    list: () => fetchWithAuth('/tickets'),
    create: (data) => fetchWithAuth('/tickets', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    update: (ticketId, data) => fetchWithAuth(`/tickets/${encodeURIComponent(ticketId)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  },
  // Conversations
  conversations: {
    list: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return fetchWithAuth(`/conversations${query ? `?${query}` : ''}`);
    },
    get: (id) => fetchWithAuth(`/conversations/${id}`),
    create: (data) => fetchWithAuth('/conversations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    update: (id, data) => fetchWithAuth(`/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
    sendMessage: (conversationId, content, senderType = 'human') =>
      fetchWithAuth(
        `/conversations/${conversationId}/messages?sender_type=${encodeURIComponent(senderType)}`,
        {
          method: 'POST',
          body: JSON.stringify({ content }),
        }
      ),
    delete: (id) => fetchWithAuth(`/conversations/${id}`, {
      method: 'DELETE',
    }),
    openSimulation: () => fetchWithAuth('/conversations/simulation', {
      method: 'POST',
    }),
    resetSimulation: (id) => fetchWithAuth(`/conversations/${id}/reset-simulation`, {
      method: 'POST',
    }),
  },

  // Customers
  customers: {
    list: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return fetchWithAuth(`/customers${query ? `?${query}` : ''}`);
    },
    get: (id) => fetchWithAuth(`/customers/${id}`),
    create: (data) => fetchWithAuth('/customers', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    update: (id, data) => fetchWithAuth(`/customers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
    delete: (id) => fetchWithAuth(`/customers/${id}`, {
      method: 'DELETE',
    }),
  },

  // AI Chat
  chat: {
    send: (message, conversationId, conversationHistory = []) =>
      fetchWithAuth('/chat', {
        method: 'POST',
        body: JSON.stringify({ message, conversationId, conversationHistory }),
      }),
    transcribe: (file) => {
      const form = new FormData();
      form.append('audio', file, file.name || 'recording.webm');
      return fetchWithAuth('/chat/transcribe', {
        method: 'POST',
        body: form,
      });
    },
  },

  // AI helpers
  ai: {
    enrichProduct: (payload) => fetchWithAuth('/ai/enrich-product', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
    suggestReply: (conversationId) => fetchWithAuth('/ai/suggest-reply', {
      method: 'POST',
      body: JSON.stringify({ conversationId }),
    }),
  },

  // Products
  products: {
    list: () => fetchWithAuth('/products'),
    get: (id) => fetchWithAuth(`/products/${id}`),
    journey: (id) => fetchWithAuth(`/products/${encodeURIComponent(id)}/journey`),
    create: (data) => fetchWithAuth('/products', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    importFromUrl: (data) => fetchWithAuth('/products/import', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    update: (id, data) => fetchWithAuth(`/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
    delete: (id) => fetchWithAuth(`/products/${id}`, {
      method: 'DELETE',
    }),
    restore: (id) => fetchWithAuth(`/products/${encodeURIComponent(id)}/restore`, {
      method: 'POST',
    }),
  },

  // Orders
  orders: {
    list: () => fetchWithAuth('/orders'),
    get: (id) => fetchWithAuth(`/orders/${encodeURIComponent(id)}`),
    create: (data) => fetchWithAuth('/orders', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    update: (id, data) => fetchWithAuth(`/orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
    delete: (id) => fetchWithAuth(`/orders/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
    clearDemo: () => fetchWithAuth('/orders/demo/clear', {
      method: 'POST',
    }),
  },

  // Analytics
  analytics: {
    get: (range = '30 days') => fetchWithAuth(`/analytics?range=${encodeURIComponent(range)}`),
  },

  // Settings
  settings: {
    get: () => fetchWithAuth('/settings'),
    update: (data) => fetchWithAuth('/settings', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  },

  // Knowledge hub
  knowledge: {
    list: () => fetchWithAuth('/knowledge'),
    create: (data) => fetchWithAuth('/knowledge', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    update: (id, data) => fetchWithAuth(`/knowledge/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
    delete: (id) => fetchWithAuth(`/knowledge/${id}`, {
      method: 'DELETE',
    }),
  },

  // Storefront (public, no auth required)
  storefront: {
    get: (sellerId) => fetch(`${API_BASE}/storefront/${encodeURIComponent(sellerId)}`).then(r => {
      if (!r.ok) throw new Error('Storefront not available');
      return r.json();
    }),
    products: (sellerId) => fetch(`${API_BASE}/storefront/${encodeURIComponent(sellerId)}/products`).then(r => {
      if (!r.ok) throw new Error('Failed to fetch products');
      return r.json();
    }),
    product: (sellerId, productId) => fetch(`${API_BASE}/storefront/${encodeURIComponent(sellerId)}/products/${encodeURIComponent(productId)}`).then(r => {
      if (!r.ok) throw new Error('Product not found');
      return r.json();
    }),
    chat: (sellerId, data, guestToken) => fetch(`${API_BASE}/storefront/${encodeURIComponent(sellerId)}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(guestToken ? { 'X-Storefront-Token': guestToken } : {}),
      },
      body: JSON.stringify(data),
    }).then(r => {
      if (!r.ok) throw new Error('Chat unavailable');
      return r.json();
    }),
    chatState: (sellerId, conversationId, guestToken) =>
      fetch(
        `${API_BASE}/storefront/${encodeURIComponent(sellerId)}/chat/${encodeURIComponent(conversationId)}`,
        { headers: guestToken ? { 'X-Storefront-Token': guestToken } : {} }
      ).then(r => {
        if (!r.ok) throw new Error('Chat state unavailable');
        return r.json();
      }),
    paymentMethods: (sellerId) =>
      fetchPublic(`/storefront/${encodeURIComponent(sellerId)}/payment-methods`),
    checkout: (sellerId, data) =>
      fetchPublic(`/storefront/${encodeURIComponent(sellerId)}/checkout`, data),
    orderStatus: (sellerId, token) =>
      fetchPublic(`/storefront/${encodeURIComponent(sellerId)}/order-status/${encodeURIComponent(token)}`),
  },

  // Notifications
  notifications: {
    list: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return fetchWithAuth(`/notifications/events${query ? `?${query}` : ''}`);
    },
    create: (data) => fetchWithAuth('/notifications/events', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    markRead: (id) => fetchWithAuth(`/notifications/events/${id}`, {
      method: 'PATCH',
    }),
    markAllRead: () => fetchWithAuth('/notifications/events', {
      method: 'PATCH',
    }),
    clearAll: () => fetchWithAuth('/notifications/events', {
      method: 'DELETE',
    }),
    delete: (id) => fetchWithAuth(`/notifications/events/${id}`, {
      method: 'DELETE',
    }),
  },

  // Order payments (seller-side)
  payments: {
    methods: () => fetchWithAuth('/payments/methods'),
    attempts: (orderId) => fetchWithAuth(`/orders/${encodeURIComponent(orderId)}/payments`),
    charge: (orderId, data = {}) => fetchWithAuth(`/orders/${encodeURIComponent(orderId)}/pay`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    requestMomo: (orderId, data = {}) => fetchWithAuth(`/orders/${encodeURIComponent(orderId)}/momo-request`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    confirmMomo: (orderId, data = {}) => fetchWithAuth(`/orders/${encodeURIComponent(orderId)}/momo-confirm`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    rejectMomo: (orderId, data = {}) => fetchWithAuth(`/orders/${encodeURIComponent(orderId)}/momo-reject`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    outstanding: () => fetchWithAuth('/momo/outstanding'),
    mtnSandboxTest: (data = {}) => fetchWithAuth('/payments/mtn/sandbox-test', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    paystackSandboxTest: (data = {}) => fetchWithAuth('/payments/paystack/sandbox-test', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    reconcile: (reference) => fetchWithAuth('/payments/reconcile', {
      method: 'POST',
      body: JSON.stringify({ reference }),
    }),
  },

  // Public customer payment page (no auth; the token scopes the request)
  pay: {
    view: (token) => fetchPublic(`/pay/${encodeURIComponent(token)}`),
    intent: (token, data) => fetchPublic(`/pay/${encodeURIComponent(token)}/intent`, data),
    claim: (token, data) => fetchPublic(`/pay/${encodeURIComponent(token)}/claim`, data),
    status: (token) => fetchPublic(`/pay/${encodeURIComponent(token)}/status`),
  },

  legal: {
    chat: {
      // Local Flask agent: keep the repo's call signature, but send the
      // conversation to this project's own /api/chat endpoint.
      send: async (message, conversationId, conversationHistory = [], matterId = '') => {
        void matterId;
        const history = (Array.isArray(conversationHistory) ? conversationHistory : [])
          .map((item) => {
            const roleSource = item?.role || item?.sender;
            const role = roleSource === 'assistant' || roleSource === 'ai' ? 'assistant' : 'user';
            const content = typeof item?.content === 'string' ? item.content : String(item?.content ?? '');
            return { role, content };
          })
          .filter((item) => item.content.trim());
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message, history }),
        });
        let data;
        try {
          data = await response.json();
        } catch {
          data = {};
        }
        if (!response.ok) {
          throw new Error(data.error || `HTTP ${response.status}`);
        }
        if (!data.reply) {
          throw new Error('The assistant returned an empty response.');
        }
        return { response: data.reply, model: data.model || '' };
      },
    },
    matterWorkspace: (matterId) =>
      fetchWithAuth(`/legal/matters/${encodeURIComponent(matterId)}/workspace`),
    searchMatterDocuments: (matterId, query, limit = 8) => {
      const search = new URLSearchParams({ q: query, limit: String(limit) }).toString();
      return fetchWithAuth(
        `/legal/matters/${encodeURIComponent(matterId)}/document-search?${search}`
      );
    },
    matterMemory: {
      list: (matterId) =>
        fetchWithAuth(`/legal/matters/${encodeURIComponent(matterId)}/memory`),
      create: (matterId, data) => fetchWithAuth(`/legal/matters/${encodeURIComponent(matterId)}/memory`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
      update: (memoryId, data) => fetchWithAuth(`/legal/matter-memory/${encodeURIComponent(memoryId)}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
      remove: (memoryId) => fetchWithAuth(`/legal/matter-memory/${encodeURIComponent(memoryId)}`, {
        method: 'DELETE',
      }),
    },
    conversations: {
      list: (params = {}) => {
        const search = new URLSearchParams(
          Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
        ).toString();
        return fetchWithAuth(`/legal/conversations${search ? `?${search}` : ''}`);
      },
      get: (conversationId) =>
        fetchWithAuth(`/legal/conversations/${encodeURIComponent(conversationId)}`),
      create: (data) => fetchWithAuth('/legal/conversations', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
      update: (conversationId, data) =>
        fetchWithAuth(`/legal/conversations/${encodeURIComponent(conversationId)}`, {
          method: 'PATCH',
          body: JSON.stringify(data),
        }),
      remove: (conversationId) =>
        fetchWithAuth(`/legal/conversations/${encodeURIComponent(conversationId)}`, {
          method: 'DELETE',
        }),
      append: (conversationId, data) =>
        fetchWithAuth(`/legal/conversations/${encodeURIComponent(conversationId)}/messages`, {
          method: 'POST',
          body: JSON.stringify(data),
        }),
    },
    uploadDocument: (formData) => fetchWithAuth('/legal/documents/upload', {
      method: 'POST',
      body: formData,
    }),
    courtForms: () => fetchWithAuth('/legal/court-forms'),
    courtFormFile: (formId) =>
      fetchBlob(`/legal/court-forms/${encodeURIComponent(formId)}/file`),
    createCourtFormWorkspace: (formId, data) =>
      fetchWithAuth(`/legal/court-forms/${encodeURIComponent(formId)}/workspace`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    documentFile: (documentId) =>
      fetchBlob(`/legal/documents/${encodeURIComponent(documentId)}/file`),
    documentText: (documentId, limit = 200000) =>
      fetchWithAuth(`/legal/documents/${encodeURIComponent(documentId)}/text?limit=${limit}`),
    list: (resource, params = {}) => {
      const search = new URLSearchParams(
        Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
      ).toString();
      return fetchWithAuth(`/legal/${resource}${search ? `?${search}` : ''}`);
    },
    get: (resource, id) => fetchWithAuth(`/legal/${resource}/${encodeURIComponent(id)}`),
    create: (resource, data) => fetchWithAuth(`/legal/${resource}`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    update: (resource, id, data) => fetchWithAuth(`/legal/${resource}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
    remove: (resource, id) => fetchWithAuth(`/legal/${resource}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
    summary: () => fetchWithAuth('/legal/summary'),

  },

  legalSources: {
    list: () => fetchWithAuth('/admin/legal-sources'),
    seedReference: () => fetchWithAuth('/admin/legal-sources/seed-reference', { method: 'POST' }),
    create: (data) => fetchWithAuth('/admin/legal-sources', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    update: (id, data) => fetchWithAuth(`/admin/legal-sources/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
    ingest: (id, text) => fetchWithAuth(`/admin/legal-sources/${encodeURIComponent(id)}/ingest`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
    publish: (id) => fetchWithAuth(`/admin/legal-sources/${encodeURIComponent(id)}/publish`, {
      method: 'POST',
    }),
    deprecate: (id) => fetchWithAuth(`/admin/legal-sources/${encodeURIComponent(id)}/deprecate`, {
      method: 'POST',
    }),
    chunks: (id) => fetchWithAuth(`/admin/legal-sources/${encodeURIComponent(id)}/chunks`),
    published: () => fetchWithAuth('/legal/knowledge/sources'),
    getScope: () => fetchWithAuth('/legal/knowledge/scope'),
    setScope: (enabledSourceIds) => fetchWithAuth('/legal/knowledge/scope', {
      method: 'PUT',
      body: JSON.stringify({ enabledSourceIds }),
    }),
    search: (payload) => fetchWithAuth('/legal/knowledge/search', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  },

  // Search
  search: {
    global: (q, limit = 10) => {
      const params = new URLSearchParams({ q, limit: limit.toString() });
      return fetchWithAuth(`/search?${params}`);
    },
  },

  // Channels
  channels: {
    list: () => fetchWithAuth('/channels'),
    get: (type) => fetchWithAuth(`/channels/${type}`),
    create: (data) => fetchWithAuth('/channels', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    update: (type, data) => fetchWithAuth(`/channels/${type}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
    connect: (type) => fetchWithAuth(`/channels/${type}/connect`, {
      method: 'POST',
    }),
    disconnect: (type) => fetchWithAuth(`/channels/${type}/disconnect`, {
      method: 'POST',
    }),
    delete: (type) => fetchWithAuth(`/channels/${type}`, {
      method: 'DELETE',
    }),
    // WhatsApp-specific endpoints
    whatsapp: {
      setup: (credentials) => fetchWithAuth('/channels/whatsapp/setup', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
      webhookConfig: () => fetchWithAuth('/channels/whatsapp/webhook-config'),
      embeddedSignupConfig: () => fetchWithAuth('/channels/whatsapp/embedded-signup/config'),
      embeddedSignup: (payload) => fetchWithAuth('/channels/whatsapp/embedded-signup', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
      testSend: ({ phone, message } = {}) => fetchWithAuth(
        `/channels/whatsapp/test-send?phone=${encodeURIComponent(phone || '')}&message=${encodeURIComponent(message || '')}`,
        { method: 'POST' },
      ),
      disconnect: () => fetchWithAuth('/channels/whatsapp/disconnect', {
        method: 'POST',
      }),
    },
    // Instagram-specific endpoint (verifies the token with Meta before saving)
    instagram: {
      setup: (credentials) => fetchWithAuth('/channels/instagram/setup', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
      discover: (credentials) => fetchWithAuth('/channels/instagram/discover', {
        method: 'POST',
        body: JSON.stringify({ credentials }),
      }),
    },
    // SMTP check for the saved mailbox, without sending a campaign
    email: {
      verify: (credentials) => fetchWithAuth('/channels/email/verify', {
        method: 'POST',
        body: JSON.stringify({ credentials }),
      }),
    },
    // Send one test SMS through the saved provider settings
    sms: {
      test: ({ to, credentials }) => fetchWithAuth('/channels/sms/test', {
        method: 'POST',
        body: JSON.stringify({ to, credentials }),
      }),
    },
    // Telegram-specific endpoints
    telegram: {
      setup: (credentials) => fetchWithAuth('/channels/telegram/setup', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
      verify: () => fetchWithAuth('/channels/telegram/verify', {
        method: 'POST',
      }),
      webhook: () => fetchWithAuth('/channels/telegram/webhook/register', {
        method: 'POST',
      }),
      rotateWebhookSecret: () => fetchWithAuth('/channels/telegram/webhook', {
        method: 'POST',
      }),
      disconnect: () => fetchWithAuth('/channels/telegram/disconnect', {
        method: 'POST',
      }),
    },
  },

  // Publishing (social product posts)
  publishing: {
    list: (productId) => fetchWithAuth(`/publishing?productId=${encodeURIComponent(productId)}`),
    available: () => fetchWithAuth('/publishing/available'),
    create: (data) => fetchWithAuth('/publishing', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    update: (id, data) => fetchWithAuth(`/publishing/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
    publish: (id) => fetchWithAuth(`/publishing/${encodeURIComponent(id)}/publish`, {
      method: 'POST',
    }),
    cancel: (id) => fetchWithAuth(`/publishing/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
    }),
  },

  // AI marketing studio (posters, AI styling, captions)
  marketing: {
    options: () => fetchWithAuth('/marketing/options'),
    list: (productId) => fetchWithAuth(
      `/marketing/creatives${productId ? `?productId=${encodeURIComponent(productId)}` : ''}`,
    ),
    create: (data) => fetchWithAuth('/marketing/creatives', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    update: (id, data) => fetchWithAuth(`/marketing/creatives/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
    remove: (id) => fetchWithAuth(`/marketing/creatives/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
    caption: (data) => fetchWithAuth('/marketing/caption', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  },

  // Seller campaigns persist on the server; due ones publish from the
  // backend scheduler. The demo workspace keeps its local campaign list.
  campaigns: {
    list: () => fetchWithAuth('/campaigns'),
    recipients: (channel, segment) => fetchWithAuth(
      `/campaigns/recipients?channel=${encodeURIComponent(channel)}&segment=${encodeURIComponent(segment)}`,
    ),
    create: (data) => fetchWithAuth('/campaigns', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    update: (id, data) => fetchWithAuth(`/campaigns/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
    remove: (id) => fetchWithAuth(`/campaigns/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
    cancel: (id) => fetchWithAuth(`/campaigns/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
    }),
    publish: (id) => fetchWithAuth(`/campaigns/${encodeURIComponent(id)}/publish`, {
      method: 'POST',
    }),
  },

  // Facebook Page connection (OAuth handled on the server)
  social: {
    facebook: {
      status: () => fetchWithAuth('/social/facebook'),
      connect: () => fetchWithAuth('/social/facebook/connect', { credentials: 'include' }),
      verify: () => fetchWithAuth('/social/facebook/verify', { method: 'POST' }),
      testMessage: (payload) =>
        fetchWithAuth('/social/facebook/test-message', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      disconnect: () => fetchWithAuth('/social/facebook/disconnect', { method: 'POST' }),
    },
    tiktok: {
      status: () => fetchWithAuth('/social/tiktok'),
      connect: () => fetchWithAuth('/social/tiktok/connect', { credentials: 'include' }),
      disconnect: () => fetchWithAuth('/social/tiktok/disconnect', { method: 'POST' }),
    },
  },

  // Team & Access
  team: {
    list: () => fetchWithAuth('/team'),
    add: (data) => fetchWithAuth('/team', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    update: (memberId, data) => fetchWithAuth(`/team/${memberId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
    remove: (memberId) => fetchWithAuth(`/team/${memberId}`, {
      method: 'DELETE',
    }),
    acceptInvite: (memberId) => fetchWithAuth(`/team/${memberId}/accept`, {
      method: 'POST',
    }),
    listInvitations: () => fetchWithAuth('/team/invitations'),
  },

  // Business Info
  business: {
    getInfo: () => fetchWithAuth('/business/info'),
  },

  // Sessions & Security
  sessions: {
    create: async () => {
      const session = await fetchWithAuth('/sessions', { method: 'POST' });
      if (session.session_token) {
        setSessionData(session.session_token, session.id);
      }
      return session;
    },
    list: () => fetchWithAuth('/sessions'),
    revoke: (sessionId) => fetchWithAuth(`/sessions/${sessionId}`, {
      method: 'DELETE',
    }),
    revokeAll: () => fetchWithAuth('/sessions/revoke-all', {
      method: 'POST',
    }),
    logoutAll: (options = {}) => fetchWithAuth('/sessions', {
      method: 'DELETE',
      ...options,
    }),
    clearLocal: clearSessionData,
  },

  // Authentication
  auth: {
    register: async (data) => {
      const result = await fetchWithAuth('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return applyAuthResult(result);
    },
    login: async (email, password) => {
      const result = await fetchWithAuth('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      return applyAuthResult(result);
    },
    verifyMfa: async (mfaToken, code) => {
      const result = await fetchWithAuth('/auth/login/mfa', {
        method: 'POST',
        body: JSON.stringify({ mfa_token: mfaToken, code }),
      });
      return applyAuthResult(result);
    },
    clearLocal: () => setAccessToken(null),
  },

  // Account
  account: {
    changePassword: (currentPassword, newPassword) => fetchWithAuth('/account/password', {
      method: 'POST',
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    }),
    me: () => fetchWithAuth('/me'),
  },

  // Seller image uploads. The file is sent as a data URL and stored on the
  // server, so the image is served from the same origin as the API.
  uploads: {
    image: (dataUrl, filename = '') => fetchWithAuth('/uploads/image', {
      method: 'POST',
      body: JSON.stringify({ data: dataUrl, filename }),
    }),
    list: () => fetchWithAuth('/uploads/images'),
  },

  // Platform operator. The platform view aggregates every seller; the
  // per-account actions are the only place a single account is addressed.
  admin: {
    overview: () => fetchWithAuth('/admin/overview'),
    activity: (limit = 100) => fetchWithAuth(`/admin/activity?limit=${limit}`),
    sellers: () => fetchWithAuth('/admin/sellers'),
    seller: (uid) => fetchWithAuth(`/admin/sellers/${encodeURIComponent(uid)}`),
    lock: (uid, locked, reason = '') => fetchWithAuth(`/admin/sellers/${encodeURIComponent(uid)}/lock`, {
      method: 'POST',
      body: JSON.stringify({ locked, reason }),
    }),
    resetPassword: (uid, newPassword) => fetchWithAuth(`/admin/sellers/${encodeURIComponent(uid)}/password`, {
      method: 'POST',
      body: JSON.stringify({ new_password: newPassword }),
    }),
    credits: (uid) => fetchWithAuth(`/admin/sellers/${encodeURIComponent(uid)}/credits`),
    adjustCredits: (uid, credits, reason = '') => fetchWithAuth(`/admin/sellers/${encodeURIComponent(uid)}/credits`, {
      method: 'POST',
      body: JSON.stringify({ credits, reason }),
    }),
    sellerActivity: (uid, limit = 100) => fetchWithAuth(`/admin/sellers/${encodeURIComponent(uid)}/activity?limit=${limit}`),
    systemStatus: () => fetchWithAuth('/admin/system/status'),
  },

  // Two-Factor Authentication
  twoFactor: {
    setup: () => fetchWithAuth('/2fa/setup', { method: 'POST' }),
    confirm: (code) => fetchWithAuth(`/2fa/confirm?code=${encodeURIComponent(code)}`, { method: 'POST' }),
    verify: (code) => fetchWithAuth(`/2fa/verify?code=${encodeURIComponent(code)}`, { method: 'POST' }),
    disable: (code) => fetchWithAuth(`/2fa/disable?code=${encodeURIComponent(code)}`, { method: 'POST' }),
    status: () => fetchWithAuth('/2fa/status'),
    regenerateBackupCodes: (code) => fetchWithAuth(`/2fa/regenerate-backup-codes?code=${encodeURIComponent(code)}`, { method: 'POST' }),
  },

  // Security - Login History
  security: {
    loginHistory: (limit = 50) => fetchWithAuth(`/security/login-history?limit=${limit}`),
    knownDevices: () => fetchWithAuth('/security/known-devices'),
  },

  // Subscription billing (server-backed, Paystack test mode)
  billing: {
    plans: () => fetchWithAuth('/billing/plans'),
    subscription: () => fetchWithAuth('/billing/subscription'),
    invoices: (page = 1, limit = 50) => fetchWithAuth(`/billing/invoices?page=${page}&limit=${limit}`),
    usage: () => fetchWithAuth('/billing/usage'),
    credits: () => fetchWithAuth('/billing/credits'),
    limits: () => fetchWithAuth('/billing/limits'),
    entitlements: () => fetchWithAuth('/billing/entitlements'),
    quote: (planId, interval = 'MONTHLY') => fetchWithAuth(`/billing/quote?planId=${encodeURIComponent(planId)}&interval=${encodeURIComponent(interval)}`),
    renew: () => fetchWithAuth('/billing/renew', { method: 'POST' }),
    checkout: (data) => fetchWithAuth('/billing/checkout', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    confirm: (reference) => fetchWithAuth(`/billing/payments/${encodeURIComponent(reference)}/confirm`, {
      method: 'POST',
    }),
    cancel: () => fetchWithAuth('/billing/cancel', { method: 'POST' }),
    downloadInvoice: (id) => fetchBlob(`/billing/invoices/${encodeURIComponent(id)}/download`),
  },
};
