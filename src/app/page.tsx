'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';

export default function Home() {
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({ rooms: 0, accessToday: 0 });
  const router = useRouter();

  // Animación de entrada suave y carga de datos simulada
  useEffect(() => {
    const timer = setTimeout(() => {
      setStats({ rooms: 24, accessToday: 18 });
      setIsLoading(false);
    }, 800); // Carga más rápida para sensación de ligereza

    return () => clearTimeout(timer);
  }, []);

  // Welcome alert minimalista (solo la primera vez)
  useEffect(() => {
    const hasSeenWelcome = localStorage.getItem('hasSeenWelcomeHospitality');
    if (!hasSeenWelcome) {
      Swal.fire({
        title: 'Bienvenido',
        html: '<p style="color: #a1a1aa; margin-top: 10px;">Sistema de acceso seguro para hospedaje.</p>',
        background: '#18181b',
        color: '#ffffff',
        confirmButtonColor: '#f59e0b',
        confirmButtonText: 'Acceder',
        customClass: { popup: 'rounded-2xl' },
        backdrop: 'rgba(0,0,0,0.8)',
      });
      localStorage.setItem('hasSeenWelcomeHospitality', 'true');
    }
  }, []);

  const handleLogin = () => {
    router.push('/auth/signin');
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-amber-500/30">
      
      {/* Fondo sutil y premium */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-amber-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[300px] h-[300px] bg-zinc-800/20 rounded-full blur-[100px]" />
      </div>

      {/* Contenedor Principal */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-12 max-w-md mx-auto w-full">
        
        {/* Logo / Icono */}
        <div className={`mb-8 transition-all duration-700 ease-out ${isLoading ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'}`}>
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/10">
            <svg className="w-10 h-10 text-zinc-950" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
        </div>

        {/* Texto de Bienvenida */}
        <div className={`text-center mb-10 transition-all duration-700 delay-100 ease-out ${isLoading ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'}`}>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-3">
            Portal de Acceso
          </h1>
          <p className="text-zinc-400 text-base leading-relaxed">
            Gestión segura y minimalista de puertas y habitaciones para personal autorizado.
          </p>
        </div>

        {/* Botón de Acción Principal (Mobile Optimized) */}
        <div className={`w-full mb-12 transition-all duration-700 delay-200 ease-out ${isLoading ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'}`}>
          <button
            onClick={handleLogin}
            className="w-full group relative overflow-hidden bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold py-4 px-6 rounded-xl transition-all duration-300 active:scale-[0.98] shadow-lg shadow-amber-500/20"
          >
            <span className="relative z-10 flex items-center justify-center gap-2 text-lg">
              Iniciar Sesión
              <svg className="w-5 h-5 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </span>
          </button>
          
          <p className="text-center text-xs text-zinc-600 mt-4">
            ¿Problemas para acceder? <button className="text-amber-500 hover:text-amber-400 underline underline-offset-4">Contactar soporte</button>
          </p>
        </div>

        {/* Estadísticas Rápidas (Minimalista) */}
        <div className={`w-full grid grid-cols-2 gap-4 transition-all duration-700 delay-300 ease-out ${isLoading ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'}`}>
          <div className="bg-zinc-900/50 backdrop-blur-sm border border-zinc-800 rounded-xl p-4 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-white mb-1">
              {isLoading ? '–' : stats.rooms}
            </span>
            <span className="text-xs text-zinc-500 uppercase tracking-wider">Habitaciones</span>
          </div>
          <div className="bg-zinc-900/50 backdrop-blur-sm border border-zinc-800 rounded-xl p-4 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-amber-400 mb-1">
              {isLoading ? '–' : stats.accessToday}
            </span>
            <span className="text-xs text-zinc-500 uppercase tracking-wider">Accesos Hoy</span>
          </div>
        </div>

      </main>

      {/* Footer Minimalista */}
      <footer className="relative z-10 py-6 text-center border-t border-zinc-900">
        <p className="text-xs text-zinc-600">
          © {new Date().getFullYear()} Sistema de Hospedaje. v1.0
        </p>
      </footer>

      {/* Estilos mínimos solo para suavidad extra en mobile */}
      <style jsx global>{`
        @media (max-width: 640px) {
          body {
            -webkit-tap-highlight-color: transparent;
          }
        }
      `}</style>
    </div>
  );
}