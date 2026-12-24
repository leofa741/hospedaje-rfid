"use client";

import { signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AuthButton() {
  const { data: session } = useSession();
  const router = useRouter();
  const [showMenu, setShowMenu] = useState(false);

  if (!session) {
    return (
      <button
        onClick={() => router.push("/auth/signin")}
        className="px-4 py-2 bg-gradient-to-r from-gold-500 to-gold-700 hover:from-gold-600 hover:to-gold-800 text-white rounded-lg font-semibold transition-all shadow-lg"
      >
        Iniciar Sesión
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="flex items-center gap-2 p-2 hover:bg-gray-800/50 rounded-lg transition-all"
      >
        {session.user?.image ? (
          <img
            src={session.user.image}
            alt={session.user.name || ''}
            className="w-10 h-10 rounded-full border-2 border-gold-500/50"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
            {session.user?.name?.charAt(0)}
          </div>
        )}
        <div className="text-left hidden md:block">
          <div className="text-white font-semibold text-sm">{session.user?.name}</div>
          <div className="text-gray-400 text-xs capitalize">{session.user?.role || 'user'}</div>
        </div>
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {showMenu && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowMenu(false)}
          />
          <div className="absolute right-0 mt-2 w-48 bg-gray-900/95 backdrop-blur-sm rounded-xl border border-gold-500/20 shadow-2xl z-50">
            <div className="p-3 border-b border-gray-800">
              <div className="text-sm font-semibold text-white">{session.user?.name}</div>
              <div className="text-xs text-gray-400">{session.user?.email}</div>
              <div className="mt-2 px-2 py-1 bg-gray-800/50 rounded-lg text-center">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                  session.user?.role === 'admin' ? 'bg-blue-500/20 text-blue-400' :
                  session.user?.role === 'super_admin' ? 'bg-purple-500/20 text-purple-400' :
                  'bg-green-500/20 text-green-400'
                }`}>
                  {session.user?.role === 'admin' ? 'Administrador' :
                   session.user?.role === 'super_admin' ? 'Super Admin' : 'Usuario'}
                </span>
              </div>
            </div>
            
            <div className="py-1">
              <button
                onClick={() => {
                  router.push("/profile");
                  setShowMenu(false);
                }}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-800/50 hover:text-white transition-all flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Mi Perfil
              </button>
              
              <button
                onClick={() => {
                  signOut({ callbackUrl: '/' });
                  setShowMenu(false);
                }}
                className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Cerrar Sesión
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}