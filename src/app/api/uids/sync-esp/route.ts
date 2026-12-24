// src/app/api/uids/sync-esp/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';                      // ← NUEVO
import { authOptions } from '@/app/api/auth/[...nextauth]/route';  // ← NUEVO

const BACKEND_API_URL = process.env.BACKEND_API_URL;
const SECRET_BEARER_TOKEN = process.env.SECRET_BEARER_TOKEN;

export async function POST(request: NextRequest) {
  try {
    // ← NUEVO: solo admins
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }
    const role = session.user?.role;
    if (role !== 'admin' && role !== 'super_admin') {
      return NextResponse.json({ error: 'Sin permisos' }, { status: 403 });
    }

    const body = await request.json();
    const { door } = body;

    if (!door) {
      return NextResponse.json(
        { error: 'El parámetro "door" es obligatorio' },
        { status: 400 }
      );
    }

    if (!BACKEND_API_URL) {
      console.error('❌ BACKEND_API_URL no está configurado');
      return NextResponse.json(
        { error: 'Error de configuración del servidor' },
        { status: 500 }
      );
    }

    const backendUrl = `${BACKEND_API_URL}/api/uid/sync-esp`;

    const res = await fetch(backendUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SECRET_BEARER_TOKEN || ''}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ door }),
      cache: 'no-store',
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ message: 'Error desconocido' }));
      console.error('❌ Error del backend:', errorData);
      
      return NextResponse.json(
        { 
          error: errorData.message || 'Error al sincronizar ESP',
          backendStatus: res.status 
        },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('🔥 Error crítico al contactar backend:', {
      message: error.message,
    });

    return NextResponse.json(
      { 
        error: 'Servicio no disponible. Verifica que el backend esté activo',
        details: error.message 
      },
      { status: 503 }
    );
  }
}