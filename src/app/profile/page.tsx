"use client";

import { useSession } from "next-auth/react";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Redirigir si no ha completado el perfil
  useEffect(() => {
    if (status === "authenticated") {
      // Aquí podrías verificar si el perfil está completo
      // Si no lo está, redirigir a /profile/complete
    }
  }, [session, status]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-2xl text-gold-500">Cargando...</div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    router.push("/auth/signin");
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-xl border border-gold-500/20 p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-gold-500 to-gold-700">
              Mi Perfil
            </h1>
            <p className="text-gray-400">
              Información de tu cuenta
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-gray-700/50 p-6 rounded-lg border border-gray-600">
              <h3 className="text-xl font-semibold text-white mb-4">Información Personal</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-sm text-gray-400">Nombre</label>
                  <p className="text-white font-medium">{session?.user?.name}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Email</label>
                  <p className="text-white font-medium">{session?.user?.email}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Rol</label>
                  <span className={`text-sm font-semibold px-3 py-1 rounded ${
                    session?.user?.role === 'admin' ? 'bg-blue-500/20 text-blue-400' :
                    session?.user?.role === 'super_admin' ? 'bg-purple-500/20 text-purple-400' :
                    'bg-green-500/20 text-green-400'
                  }`}>
                    {session?.user?.role === 'admin' ? 'Administrador' :
                     session?.user?.role === 'super_admin' ? 'Super Admin' : 'Usuario'}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-gray-700/50 p-6 rounded-lg border border-gray-600">
              <h3 className="text-xl font-semibold text-white mb-4">Acciones</h3>
              <button
                onClick={() => signOut({ callbackUrl: '/' })}
                className="w-full px-6 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg font-semibold transition-all border border-red-500/30"
              >
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}