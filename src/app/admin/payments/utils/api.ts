// app/admin/payments/utils/api.ts
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

/**
 * Obtener token JWT actual
 */
export async function getAccessToken(): Promise<string | null> {
  // Para server-side
  if (typeof window === 'undefined') {
    const session = await getServerSession(authOptions);
    return session?.accessToken || null;
  }
  
  // Para client-side
  try {
    const res = await fetch('/api/auth/session', {
      credentials: 'include',
    });
    
    if (!res.ok) return null;
    
    const session = await res.json();
    return session?.accessToken || null;
  } catch (error) {
    console.error('Error al obtener token:', error);
    return null;
  }
}

/**
 * Fetch con autenticación automática
 */
export async function authFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = await getAccessToken();
  
  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  
  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }
  
  return fetch(url, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...(options.headers as Record<string, string> || {}),
    },
  });
}