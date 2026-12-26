// src/app/api/uids/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { connectMongo } from '@/lib/mongodb';
import { Uid } from '@/models/Uid';
import { getServerSession } from 'next-auth';                      
import { authOptions } from "@/lib/auth"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;   




// ← NUEVO: exige sesión iniciada y rol admin
async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }
  const role = session.user?.role;
  if (role !== 'admin' && role !== 'super_admin') {
    return NextResponse.json({ error: 'Sin permisos' }, { status: 403 });
  }
  return null;
}


export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  await connectMongo();
  const url = new URL(req.url);
  const door = url.searchParams.get('door');

  if (!door) {
    return NextResponse.json({ error: 'Falta parámetro "door"' }, { status: 400 });
  }

  const uids = await Uid.find({ allowedDoors: door })
    .populate('memberId', 'nombre apellido') // <--- esto trae nombre y apellido
    .select('-__v -_id');

  const populated = uids.map((u) => ({
    ...u.toObject(),
    memberId: u.memberId ? { nombre: u.memberId.nombre, apellido: u.memberId.apellido } : null
  }));

  const filtered = populated.filter((u) => u.allowedDoors.includes(door));

  return NextResponse.json(filtered);
}


export async function PUT(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const session = await getServerSession(authOptions);
  const body = await req.json();
  const { uid, accessGranted } = body;

  if (!uid || typeof accessGranted !== 'boolean') {
    return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/uid/cards/${encodeURIComponent(uid)}/access`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session?.accessToken}`,
      },
      body: JSON.stringify({ enabled: accessGranted }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const m = data.message;
      return NextResponse.json(
        { error: Array.isArray(m) ? m.join(', ') : (m || 'No se pudo actualizar el acceso') },
        { status: res.status }
      );
    }
    return NextResponse.json({ message: 'Actualizado correctamente', ...data });
  } catch (error) {
    console.error('Error en PUT /api/uids:', error);
    return NextResponse.json({ error: 'No se pudo contactar al backend' }, { status: 503 });
  }
}





