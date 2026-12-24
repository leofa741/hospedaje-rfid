// app/api/uids/restar/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

const nextApiUrl = process.env.NEXT_PUBLIC_API_URL;



export async function POST(req: NextRequest) {
  try {
    // ✅ Obtener sesión del usuario autenticado
    const session = await getServerSession(authOptions);
    
    if (!session || !session.accessToken) {
      return NextResponse.json(
        { error: 'No autorizado - sesión inválida' },
        { status: 401 }
      );
    }

       
    const role = session.user?.role;
    if (role !== 'admin' && role !== 'super_admin') {
      return NextResponse.json({ error: 'Sin permisos' }, { status: 403 });
    }

    const { door, command } = await req.json();

    if (!door || !command) {
      return NextResponse.json(
        { error: 'Faltan datos: door y command son obligatorios' },
        { status: 400 }
      );
    }

    // ✅ Usar el token JWT del usuario autenticado
    const res = await fetch(`${nextApiUrl}/api/uid/restart`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.accessToken}`, // ✅ Token JWT correcto
      },
      body: JSON.stringify({ door, command }),
    });

    if (!res.ok) {
      const errorData = await res.json();
      console.error('Error del backend NestJS:', errorData);
      return NextResponse.json(
        { error: errorData.message || 'Error al reiniciar dispositivo' },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error en API Route /api/uids/restar:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}