import { supabase } from './supabase';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const fetchWithAuth = async (endpoint: string, options: RequestInit = {}) => {
  // Get the current session token from Supabase
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = `${API_URL}${endpoint}`;

  const response = await fetch(url, { ...options, headers });

  // Parse body only when there is content to parse
  const contentType = response.headers.get('content-type') || '';
  const hasJson = contentType.includes('application/json');
  const body = hasJson ? await response.json().catch(() => ({})) : {};

  if (!response.ok) {
    const message = (body as any).error || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return body;
};
