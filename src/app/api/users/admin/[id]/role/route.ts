// src/app/api/users/admin/[id]/role/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> } // ✅ 1. Cambiado a Promise
) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    
    if (!token || !token.accessToken) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const body = await req.json();
    const { role } = body;

    // ✅ 2. Hacemos await a params para obtener el 'id' real
    const { id } = await params;

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/auth/users/${id}/role`, // ✅ 3. Usamos la variable 'id' resuelta
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role }),
      }
    );

    if (!res.ok) {
      throw new Error('Error al actualizar rol');
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Error al actualizar rol' }, { status: 500 });
  }
}