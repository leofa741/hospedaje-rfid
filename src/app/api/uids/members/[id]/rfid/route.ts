// app/api/uids/members/[id]/rfid/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;



export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    //  Obtener sesión y token JWT
    const session = await getServerSession(authOptions);

    if (!session || !session.accessToken) {
      return NextResponse.json(
        { error: 'No autorizado' },
        { status: 401 }
      );
    }

    //  solo admins
    const role = session.user?.role;
    if (role !== 'admin' && role !== 'super_admin') {
      return NextResponse.json({ error: 'Sin permisos' }, { status: 403 });
    }

    const memberId = params.id;
    const body = await req.json();

    // ✅ Validar campos requeridos
    if (!body.rfidTag) {
      return NextResponse.json(
        { error: 'El campo "rfidTag" es obligatorio' },
        { status: 400 }
      );
    }

    // ✅ Enviar a NestJS con token JWT
    const res = await fetch(
      `${API_BASE_URL}/api/uid/members/${memberId}/rfid`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({
          rfidTag: body.rfidTag,
          allowedDoors: body.allowedDoors || [], // Array vacío por defecto
          validFrom: body.validFrom,             // ← NUEVO (cinco campos)
          validUntil: body.validUntil,
          accessType: body.accessType,
          accessNote: body.accessNote,
          paymentConfirmed: body.paymentConfirmed,
        }),
      }
    );

    if (!res.ok) {
      const errorData = await res.json();
      const m = errorData.message;                                          // ← NUEVO
      return NextResponse.json(
        { error: Array.isArray(m) ? m.join(', ') : (m || 'Error al asignar RFID') },  // ← cambió
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error en API Route /api/uids/members/[id]/rfid:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}