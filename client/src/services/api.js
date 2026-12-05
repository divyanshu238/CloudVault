import { supabase } from './supabaseClient';

const rawApiUrl =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : '');
const API_BASE_URL = rawApiUrl.replace(/\/$/, '');

// Helper to retrieve the current Supabase JWT access token
const getAuthToken = async () => {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to client/.env.');
  }
  const { data, error } = await supabase.auth.getSession();
  if (error || !data?.session?.access_token) {
    throw new Error('Your session has expired. Please log in again.');
  }
  return data.session.access_token;
};

const handleApiResponse = async (response) => {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || `Request failed with status ${response.status}`);
  }
  return payload;
};

export const apiService = {
  async checkHealth() {
    const res = await fetch(`${API_BASE_URL}/health`);
    return handleApiResponse(res);
  },

  async listFiles({ search = '', category = 'all', sort = 'newest' } = {}) {
    const token = await getAuthToken();
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category && category !== 'all') params.set('category', category);
    if (sort) params.set('sort', sort);

    const res = await fetch(`${API_BASE_URL}/files?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleApiResponse(res);
  },

  async getStats() {
    const token = await getAuthToken();
    const res = await fetch(`${API_BASE_URL}/files/stats`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleApiResponse(res);
  },

  async uploadFile(file, onProgress) {
    const token = await getAuthToken();

    // Use XMLHttpRequest so we can display real upload progress percentage
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append('file', file);

      xhr.open('POST', `${API_BASE_URL}/files/upload`);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && typeof onProgress === 'function') {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        try {
          const payload = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(payload);
          } else {
            reject(new Error(payload.message || `Upload failed (${xhr.status})`));
          }
        } catch {
          reject(new Error('Unexpected response from upload server.'));
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network error while uploading file. Check if the backend server is running.'));
      };

      xhr.send(formData);
    });
  },

  async getDownloadUrl(fileId) {
    const token = await getAuthToken();
    const res = await fetch(`${API_BASE_URL}/files/${fileId}/download`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleApiResponse(res);
  },

  async deleteFile(fileId) {
    const token = await getAuthToken();
    const res = await fetch(`${API_BASE_URL}/files/${fileId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleApiResponse(res);
  },
};
