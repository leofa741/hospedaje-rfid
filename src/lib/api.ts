import { getToken } from "next-auth/jwt";
import { getSession } from "next-auth/react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

// Obtener headers con JWT token
export async function getAuthHeaders(req?: any) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return {
    'Content-Type': 'application/json',
    'Authorization': token?.accessToken ? `Bearer ${token.accessToken}` : '',
  };
}

// Fetch con autenticación
export async function authFetch(url: string, options: RequestInit = {}) {
  const res = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!res.ok) {
    throw new Error(`HTTP error! status: ${res.status}`);
  }

  return res.json();
}


// Fetch con JWT token
export async function authFetchWithToken(url: string, options: RequestInit = {}) {
  const session = await getSession();
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': session?.accessToken ? `Bearer ${session.accessToken}` : '',
    ...options.headers,
  };

  const res = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    throw new Error(`HTTP error! status: ${res.status}`);
  }

  return res.json();
}