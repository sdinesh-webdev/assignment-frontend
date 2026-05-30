import { supabase } from './supabase';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const fetchWithAuth = async (endpoint: string, options: RequestInit = {}) => {
  // Get the current session from Supabase
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;

  // Set up the headers, including the Authorization Bearer token if logged in
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Construct the full URL and execute the fetch
  const url = `${API_URL}${endpoint}`;
  
  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Request failed with status ${response.status}`);
  }

  return response.json();
};
