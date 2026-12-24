"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function AdminDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Verificar rol y redirigir si no es admin
  useEffect(() => {
    if (status === "authenticated") {
      if (session?.user?.role !== "admin" && session?.user?.role !== "super_admin") {
        router.push("/profile");
      }
    }
  }, [session, status, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-gold-500"></div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    router.push("/auth/signin");
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-xl border border-gold-500/20 p-8">
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-gold-500 to-gold-700">
            Panel de Administración
          </h1>
          <p className="text-gray-400 mb-8">
            Bienvenido, {session?.user?.name}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-gray-700/50 p-6 rounded-lg border border-gray-600">
              <h3 className="text-xl font-semibold text-white mb-2">Estadísticas</h3>
              <p className="text-gray-400">Próximamente...</p>
            </div>

            <div className="bg-gray-700/50 p-6 rounded-lg border border-gray-600">
              <h3 className="text-xl font-semibold text-white mb-2">Usuarios</h3>
              <p className="text-gray-400">Gestión de usuarios</p>
            </div>

            <div className="bg-gray-700/50 p-6 rounded-lg border border-gray-600">
              <h3 className="text-xl font-semibold text-white mb-2">Configuración</h3>
              <p className="text-gray-400">Ajustes del sistema</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}