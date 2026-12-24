'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import AuthButton from '../authbutton/AuthButton';

interface NavbarProps {
  systemStatus?: 'online' | 'offline';
  notifications?: number;
  userName?: string;
}

export default function Navbar({
  systemStatus = 'online',
  notifications = 0,
  userName = 'Admin'
}: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const pathname = usePathname();
  const { data: session } = useSession();

  // 🔑 NORMALIZACIÓN DE RUTAS: Evita problemas con barras finales
  const normalizePath = (path: string) =>
    path === '/' ? '/' : path.replace(/\/$/, '');

  const currentPath = pathname ? normalizePath(pathname) : '';

  // Obtener rol del usuario
  const userRole = session?.user?.role || 'guest';

  // Manejar dark mode
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedDarkMode = localStorage.getItem('darkMode');
      if (savedDarkMode !== null) {
        setIsDarkMode(JSON.parse(savedDarkMode));
      }
    }
  }, []);

  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    localStorage.setItem('darkMode', JSON.stringify(newMode));

    // SweetAlert para confirmar
    showModeChangeAlert(newMode ? '🌙 Modo Oscuro Activado' : '☀️ Modo Claro Activado');
  };

  const toggleDropdown = () => {
    setDropdownOpen(!dropdownOpen);
  };

  const closeMenu = () => {
    setIsOpen(false);
    setDropdownOpen(false);
  };

  // SweetAlert para modo oscuro
  const showModeChangeAlert = (message: string) => {
    if (typeof window !== 'undefined') {
      const Swal = require('sweetalert2');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: message,
        showConfirmButton: false,
        timer: 2000,
        background: 'linear-gradient(135deg, #18181b 0%, #27272a 100%)',
        color: '#ffffff',
        iconColor: '#f59e0b',
      });
    }
  };

  // 🔐 Navegación con control de permisos (LÓGICA INTACTA)
  const navConfig = [
    { 
      href: '/', 
      label: 'Home', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
      ),
      roles: undefined,
      requiresAuth: false
    },
    { 
      href: '/admin/uids', 
      label: 'Panel de Control', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
      ),
      roles: ['admin', 'super_admin'],
      requiresAuth: true
    },
    { 
      href: '/admin/members', 
      label: 'Gestión de Socios', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
      ),
      roles: ['admin', 'super_admin'],
      requiresAuth: true
    },
    { 
      href: '/admin/payments', 
      label: 'Pagos y Membresías', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
      ),
      roles: ['admin', 'super_admin'],
      requiresAuth: true
    },
    { 
      href: '/admin/dashboard', 
      label: 'Dashboard',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
      ),
      roles: ['admin', 'super_admin'],
      requiresAuth: true
    },
    { 
      href: '/profile', 
      label: 'Perfil', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
      ),
      roles: ['user', 'admin', 'super_admin'],
      requiresAuth: true
    },
    { 
      href: '/admin/users', 
      label: 'Administración de Usuarios', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
      ),
      roles: ['super_admin'],
      requiresAuth: true
    },
  ];

  // 🔐 Filtrar items según rol y autenticación (LÓGICA INTACTA)
  const filteredNavItems = navConfig.filter(item => {
    if (!item.requiresAuth) return true;
    if (!session) return false;
    if (item.roles) {
      return item.roles.includes(userRole);
    }
    return true;
  });

  // Menú dropdown de usuario (LÓGICA INTACTA)
  const userMenuItems = [
    { href: '/profile', label: 'Perfil', icon: '👤' },
    { href: '/settings', label: 'Configuración', icon: '⚙️' },
    { href: '/notifications', label: 'Notificaciones', icon: '🔔', badge: notifications },
    { href: '/help', label: 'Ayuda', icon: '❓' },
  ];

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-800/50 transition-all duration-300">
        
        {/* Top bar con información del sistema (Minimalista) */}
        <div className="bg-zinc-900/50 border-b border-zinc-800/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-10">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${systemStatus === 'online' ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                    <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${systemStatus === 'online' ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                  </span>
                  <span className="text-xs font-medium text-zinc-400">
                    {systemStatus === 'online' ? 'Sistema Online' : 'Sistema Offline'}
                  </span>
                </div>
                <div className="hidden md:flex items-center space-x-3 text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                  <span>v2.0.0</span>
                  <span className="w-1 h-1 rounded-full bg-zinc-700"></span>
                  <span>Seguridad Activa</span>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <button
                  onClick={toggleDarkMode}
                  className="p-1.5 rounded-md text-zinc-400 hover:text-amber-400 hover:bg-zinc-800/50 transition-all duration-200"
                  title={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                >
                  {isDarkMode ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                  )}
                </button>

                <div className="hidden md:block">
                  <AuthButton />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main navbar */}
        <div className="bg-zinc-950/90 backdrop-blur-xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              
              {/* Logo */}
              <Link href="/" className="flex items-center space-x-3 group">
                <div className="relative">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/10 group-hover:shadow-amber-500/20 transition-all duration-300">
                    <span className="text-zinc-950 font-bold text-lg">EA</span>
                  </div>
                </div>
                <div>
                  <h1 className="text-lg font-bold text-zinc-100 tracking-tight leading-none">
                    Easy
                  </h1>
                  <span className="text-[10px] font-medium text-amber-500/80 uppercase tracking-widest">
                    Accesos
                  </span>
                </div>
              </Link>

              {/* Desktop Navigation */}
              <div className="hidden md:flex items-center space-x-1">
                {filteredNavItems.map((item) => {
                  const itemPath = normalizePath(item.href);
                  const isActive = currentPath === itemPath;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={closeMenu}
                      className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? 'text-amber-400 bg-amber-500/10'
                          : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              {/* User Menu & Notifications */}
              <div className="hidden md:flex items-center space-x-3">
                {session && notifications > 0 && (
                  <button className="relative p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50 rounded-lg transition-colors">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                    </svg>
                    <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 ring-2 ring-zinc-950"></span>
                    </span>
                  </button>
                )}

                {/* ✅ CONDICIÓN: Solo se muestra si hay sesión activa */}
                {session && (
                  <div className="relative" onMouseLeave={() => setDropdownOpen(false)}>
                    <button
                      onClick={toggleDropdown}
                      className="flex items-center space-x-2 p-1.5 pr-3 rounded-full hover:bg-zinc-800/50 transition-colors group border border-transparent hover:border-zinc-700"
                    >
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-zinc-700 to-zinc-800 flex items-center justify-center border border-zinc-600 group-hover:border-amber-500/50 transition-colors">
                        <span className="text-zinc-200 font-semibold text-sm">
                          {userName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="hidden lg:block text-left">
                        <div className="text-sm font-medium text-zinc-200 group-hover:text-amber-400 transition-colors">
                          {userName}
                        </div>
                        <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Administrador</div>
                      </div>
                      <svg className={`w-4 h-4 text-zinc-500 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {dropdownOpen && (
                      <div className="absolute right-0 mt-2 w-56 bg-zinc-900 rounded-xl border border-zinc-800 shadow-2xl py-1.5 z-50 overflow-hidden">
                        {userMenuItems.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={closeMenu}
                            className="flex items-center space-x-3 px-4 py-2.5 hover:bg-zinc-800/50 transition-colors group"
                          >
                            <span className="text-base">{item.icon}</span>
                            <span className="text-sm font-medium text-zinc-300 group-hover:text-amber-400 flex-1">
                              {item.label}
                            </span>
                            {item.badge && item.badge > 0 && (
                              <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                                {item.badge > 9 ? '9+' : item.badge}
                              </span>
                            )}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Mobile menu button */}
              <div className="md:hidden flex items-center space-x-3">
                <AuthButton />
                <button
                  onClick={() => setIsOpen(!isOpen)}
                  className="p-2 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50 transition-colors"
                  aria-label="Toggle menu"
                >
                  {isOpen ? (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  ) : (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Navigation */}
          {isOpen && (
            <div className="md:hidden bg-zinc-950 border-t border-zinc-800/50 animate-in slide-in-from-top-2 duration-200">
              <div className="px-4 py-4 space-y-1">
                {filteredNavItems.map((item) => {
                  const isActive = currentPath === normalizePath(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={closeMenu}
                      className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-base font-medium transition-all ${
                        isActive
                          ? 'text-amber-400 bg-amber-500/10 border border-amber-500/20'
                          : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </Link>
                  );
                })}

                {/* ✅ CONDICIÓN: Solo se muestra en móvil si hay sesión activa */}
                {session && (
                  <div className="pt-4 mt-4 border-t border-zinc-800/50 space-y-2">
                    {userMenuItems.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={closeMenu}
                        className="flex items-center space-x-3 px-4 py-3 rounded-xl hover:bg-zinc-800/50 transition-colors"
                      >
                        <span className="text-base">{item.icon}</span>
                        <span className="text-sm text-zinc-300 flex-1">{item.label}</span>
                        {item.badge && item.badge > 0 && (
                          <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                            {item.badge > 9 ? '9+' : item.badge}
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Spacer para evitar que el contenido quede debajo del navbar */}
      <div className="h-28"></div>
    </>
  );
}