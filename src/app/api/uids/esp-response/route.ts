import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';                      // ← NUEVO
import { authOptions } from '@/app/api/auth/[...nextauth]/route';  // ← NUEVO

const BACKEND_API_URL = process.env.BACKEND_API_URL;
const SECRET_BEARER_TOKEN = process.env.SECRET_BEARER_TOKEN;



export async function GET(request: NextRequest) {
  // ← NUEVO: solo admins
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }
  const role = session.user?.role;
  if (role !== 'admin' && role !== 'super_admin') {
    return NextResponse.json({ error: 'Sin permisos' }, { status: 403 });
  }

  const searchParams = request.nextUrl.searchParams;
  const door = searchParams.get('door');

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

  const backendUrl = `${BACKEND_API_URL}/api/uid/esp-response?door=${encodeURIComponent(door)}`;

  try {
    const res = await fetch(backendUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SECRET_BEARER_TOKEN || ''}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
      next: { revalidate: 0 },
    });

    console.log('🔵 Backend status:', res.status);
    console.log('🔵 Backend headers:', Object.fromEntries(res.headers.entries()));

    // ✅ Leer el body UNA SOLA VEZ
    const text = await res.text();
    console.log('🔵 Backend raw response:', text);

    if (!res.ok) {
      let errorData;
      try {
        errorData = JSON.parse(text);
      } catch {
        errorData = { message: 'Error desconocido' };
      }

      console.error('❌ Error del backend:', errorData);
      return NextResponse.json(
        {
          error: errorData.message || 'Error al obtener respuesta del ESP',
          backendStatus: res.status
        },
        { status: res.status }
      );
    }

    // ✅ Parsear el JSON
    let data;
    try {
      data = JSON.parse(text);
      console.log('🔵 Backend parsed JSON:', data);
    } catch (err) {
      console.log('🔵 Backend response is not JSON');
      data = { response: text };
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('🔥 Error crítico al contactar backend:', {
      message: error.message,
      url: backendUrl,
      cause: error.cause
    });

    return NextResponse.json(
      {
        error: 'Servicio no disponible. Verifica que el backend esté activo en Render',
        details: error.message
      },
      { status: 503 }
    );
  }
}