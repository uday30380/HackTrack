const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const APPLICATIONS_URL = `${API_BASE_URL}/applications`;

export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

const request = async (url, options = {}) => {
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch {
    throw new ApiError(
      'Unable to reach the server. Make sure the backend is running.',
      0,
      {}
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.success === false) {
    throw new ApiError(
      payload?.message || `Request failed with status ${response.status}`,
      response.status,
      payload?.errors || {}
    );
  }

  return payload;
};

export const checkHealth = async () => {
  return request(`${API_BASE_URL}/health`);
};

export const getApplications = async (filters = {}) => {
  const params = new URLSearchParams();

  if (filters.type) params.set('type', filters.type);
  if (filters.status) params.set('status', filters.status);
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.search && filters.search.trim()) {
    params.set('search', filters.search.trim());
  }

  const query = params.toString();
  const url = query ? `${APPLICATIONS_URL}?${query}` : APPLICATIONS_URL;
  const payload = await request(url);
  return payload.data;
};

export const getUpcomingApplications = async () => {
  const payload = await request(`${APPLICATIONS_URL}/upcoming`);
  return payload.data;
};

export const getApplicationById = async (id) => {
  const payload = await request(`${APPLICATIONS_URL}/${id}`);
  return payload.data;
};

export const createApplication = async (applicationData) => {
  const payload = await request(APPLICATIONS_URL, {
    method: 'POST',
    body: JSON.stringify(applicationData),
  });
  return payload.data;
};

export const updateApplication = async (id, applicationData) => {
  const payload = await request(`${APPLICATIONS_URL}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(applicationData),
  });
  return payload.data;
};

export const deleteApplication = async (id) => {
  const payload = await request(`${APPLICATIONS_URL}/${id}`, {
    method: 'DELETE',
  });
  return payload.data;
};
