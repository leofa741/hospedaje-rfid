// src/app/api/uids/esp-request/route.ts
import { NextResponse } from 'next/server';



export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const door = url.searchParams.get('door');

    if (!door) {
      return NextResponse.json({ error: 'Falta parámetro "door"' }, { status: 400 });
    }

    // Aquí simulamos la llamada al ESP o al broker MQTT
    // Si usas MQTT, podés publicar un mensaje o llamar a tu servicio
    // Por ahora devolvemos algo fijo para que no rompa el JSON
 

    // 🚀 Simulamos respuesta válida
    return NextResponse.json({
      message: `Solicitud enviada al ESP para la puerta ${door}`,
      status: 'ok'
    });
  } catch (err) {
    console.error('Error en esp-request:', err);
    

    // Devuelve siempre JSON aunque haya un error
    return NextResponse.json({
      error: 'Error interno del servidor',
      details: err instanceof Error ? err.message : String(err)
    }, { status: 500 });
  }
}
