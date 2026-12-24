import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { token } = req.nextauth;
    
    // Si no hay token, redirigir al login
    if (!token) {
      return NextResponse.redirect(new URL("/auth/signin", req.url));
    }

    // Proteger ruta de administración de usuarios (solo super_admin) - PRIMERO
    if (req.nextUrl.pathname.startsWith("/admin/users")) {
      if (token.role !== 'super_admin') {
        return NextResponse.redirect(new URL("/unauthorized", req.url));
      }
    }

    // Proteger rutas de admin (admin y super_admin)
    if (req.nextUrl.pathname.startsWith("/admin")) {
      const validRoles = ['admin', 'super_admin'];
      if (!validRoles.includes(token.role as string)) {
        return NextResponse.redirect(new URL("/unauthorized", req.url));
      }
    }

    // Proteger perfil (cualquier usuario autenticado)
    if (req.nextUrl.pathname.startsWith("/profile")) {
      // Ya verificamos que hay token arriba, así que está protegido
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

export const config = {
  matcher: ['/admin/:path*', '/profile/:path*'],
};