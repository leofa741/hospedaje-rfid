// src/app/api/uids/esp-list/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';


const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.accessToken) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const role = session.user?.role;
  if (role !== 'admin' && role !== 'super_admin') {
    return NextResponse.json({ error: 'Sin permisos' }, { status: 403 });
  }

  const door = request.nextUrl.searchParams.get('door');
  if (!door) {
    return NextResponse.json({ error: 'Falta el parámetro "door"' }, { status: 400 });
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/uid/esp-list?door=${encodeURIComponent(door)}`, {
      headers: { Authorization: `Bearer ${session.accessToken}` },
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const m = data.message;
      return NextResponse.json(
        { error: Array.isArray(m) ? m.join(', ') : m || 'No se pudo obtener la lista' },
        { status: res.status }
      );
    }
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: 'No se pudo contactar al backend' }, { status: 503 });
  }
}