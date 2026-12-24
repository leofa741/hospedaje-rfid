import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session || session.user?.role !== "user") {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { phone, address, city, company } = body;

    // Validar datos requeridos
    if (!phone || !address || !city) {
      return NextResponse.json({ error: "Todos los campos obligatorios deben estar completos" }, { status: 400 });
    }

    // Obtener token de autorización
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.replace("Bearer ", "");

    if (!token) {
      return NextResponse.json({ error: "Token no proporcionado" }, { status: 401 });
    }

    // Enviar datos al backend para actualizar el perfil
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/profile`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        phone,
        address,
        city,
        company,
        profileCompleted: true,
      }),
    });

    if (!res.ok) {
      const error = await res.json();
      return NextResponse.json({ error: error.message || "Error al guardar el perfil" }, { status: res.status });
    }

    const updatedUser = await res.json();
    return NextResponse.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error('Error en /api/profile/complete:', error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}