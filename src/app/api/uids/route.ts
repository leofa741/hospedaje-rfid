// src/app/api/uids/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { connectMongo } from '@/lib/mongodb';
import { Uid } from '@/models/Uid';
import { getServerSession } from 'next-auth';                      // ← NUEVO
import { authOptions } from '@/app/api/auth/[...nextauth]/route';  // ← NUEVO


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
  await connectMongo();

  const body = await req.json();
  const { uid, accessGranted } = body;

  if (!uid || typeof accessGranted !== 'boolean') {
    return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
  }

  const updated = await Uid.findOneAndUpdate(
    { uid },
    { accessGranted },
    { new: true }
  );

  if (!updated) {
    return NextResponse.json({ error: 'UID no encontrado' }, { status: 404 });
  }

  return NextResponse.json({ message: 'Actualizado correctamente', uid: updated });
}





