const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL ||
  (import.meta.env?.PROD ? '' : 'http://localhost:5000')
).replace(/\/+$/, '');

export async function fetchHealthStatus(signal) {
  const response = await fetch(`${API_BASE_URL}/api/health`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    signal,
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Invalid response received from backend (HTTP ${response.status}).`);
  }

  if (!data || typeof data !== 'object' || !('backend' in data) || !('database' in data)) {
    throw new Error(`Unexpected health-check payload (HTTP ${response.status}).`);
  }

  return {
    httpStatus: response.status,
    ok: response.ok,
    data,
  };
}

async function parseJsonResponse(response) {
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const err = new Error(data?.message || `Request failed with HTTP ${response.status}.`);
    err.status = response.status;
    err.errors = data?.errors || null;
    err.payload = data;
    throw err;
  }

  return data;
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body && !(options.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(options.headers || {}),
    },
  });

  return parseJsonResponse(response);
}

// Demo profile APIs
export function fetchCurrentUser() {
  return apiRequest('/api/users/me', { method: 'GET' });
}

export function updateCurrentUser(payload) {
  return apiRequest('/api/users/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function fetchBusinessProfile() {
  return apiRequest('/api/business/profile', { method: 'GET' });
}

export function updateBusinessProfile(payload) {
  return apiRequest('/api/business/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// Part 4: Spare-Part Catalogue & Unique ID APIs
export function fetchPartCategories() {
  return apiRequest('/api/parts/categories', { method: 'GET' });
}

export function fetchParts({ q = '', category = 'All' } = {}) {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (category && category !== 'All') params.set('category', category);
  const qs = params.toString();
  return apiRequest(`/api/parts${qs ? `?${qs}` : ''}`, { method: 'GET' });
}

export function fetchPartDetails(partCode) {
  return apiRequest(`/api/parts/${encodeURIComponent(partCode)}`, { method: 'GET' });
}

export function createCataloguePart(payload) {
  return apiRequest('/api/parts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCataloguePart(partCode, payload) {
  return apiRequest(`/api/parts/${encodeURIComponent(partCode)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// AI Image Recognition (Google Gemini via Flask backend)
export function identifyPartImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  return apiRequest('/api/ai/identify', {
    method: 'POST',
    body: formData,
  });
}

// MVP: Seller Inventory Management APIs
export function fetchInventory({ q = '', category = 'All', availability = 'All', city = '' } = {}) {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (category && category !== 'All') params.set('category', category);
  if (availability && availability !== 'All') params.set('availability', availability);
  if (city && city !== 'All') params.set('city', city);
  const qs = params.toString();
  return apiRequest(`/api/inventory${qs ? `?${qs}` : ''}`, { method: 'GET' });
}

export function createInventoryItem(payload) {
  return apiRequest('/api/inventory', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateInventoryItem(idOrCode, payload) {
  return apiRequest(`/api/inventory/${encodeURIComponent(idOrCode)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteInventoryItem(idOrCode) {
  return apiRequest(`/api/inventory/${encodeURIComponent(idOrCode)}`, {
    method: 'DELETE',
  });
}

// MVP: Nearby Spare-Part Discovery API
export function searchNearbyInventory({
  partCode = '',
  city = '',
  industrialArea = '',
  category = 'All',
  availability = 'all',
  sort = 'distance',
  lat = '',
  lng = '',
} = {}) {
  const params = new URLSearchParams();
  if (partCode.trim()) params.set('part_code', partCode.trim());
  if (city.trim() && city !== 'All') params.set('city', city.trim());
  if (industrialArea.trim() && industrialArea !== 'All') {
    params.set('industrial_area', industrialArea.trim());
  }
  if (category && category !== 'All') params.set('category', category);
  if (availability && availability !== 'all' && availability !== 'All') {
    params.set('availability', availability);
  }
  if (sort) params.set('sort', sort);
  if (lat !== '' && lat !== null && lat !== undefined) params.set('lat', String(lat));
  if (lng !== '' && lng !== null && lng !== undefined) params.set('lng', String(lng));
  const qs = params.toString();
  return apiRequest(`/api/inventory/search${qs ? `?${qs}` : ''}`, { method: 'GET' });
}

// MVP: Purchase Requests APIs
export function fetchPurchaseRequests(status = 'All') {
  const params = new URLSearchParams();
  if (status && status !== 'All' && status !== 'All Requests') {
    params.set('status', status);
  }
  const qs = params.toString();
  return apiRequest(`/api/requests${qs ? `?${qs}` : ''}`, { method: 'GET' });
}

export function createPurchaseRequest(payload) {
  return apiRequest('/api/requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updatePurchaseRequestStatus(idOrCode, status) {
  return apiRequest(`/api/requests/${encodeURIComponent(idOrCode)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export { API_BASE_URL };
