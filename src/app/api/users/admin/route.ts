// src/app/api/users/admin/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function GET(req: NextRequest) {
  try {
    // Verificar autenticación
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    
    if (!token || !token.accessToken) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    // Llamar al backend
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/users`, {
      headers: {
        'Authorization': `Bearer ${token.accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error('Error al obtener usuarios');
    }

    const users = await res.json();
    return NextResponse.json(users);
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Error al obtener usuarios' }, { status: 500 });
  }
}