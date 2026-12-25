'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import AuthButton from '../authbutton/AuthButton';

interface NavbarProps {
  systemStatus?: 'online' | 'offline';
  notifications?: number;
}

export default function Navbar({
  systemStatus = 'online',
  notifications = 0
}: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const pathname = usePathname();

  // ✅ Capturamos también el 'status' para manejar la carga sin parpadeos
  const { data: session, status } = useSession();

  const normalizePath = (path: string) =>
    path === '/' ? '/' : path.replace(/\/$/, '');

  const currentPath = pathname ? normalizePath(pathname) : '';
  const userRole = session?.user?.role || 'guest';

  // ✅ Nombre real del usuario, evitando el placeholder "Admin"
  const displayName = session?.user?.name || session?.user?.email?.split('@')[0] || 'Usuario';
  const userInitial = displayName.charAt(0).toUpperCase();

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
    showModeChangeAlert(newMode ? 'Modo Oscuro Activado' : 'Modo Claro Activado');
  };

  const closeMenu = () => {
    setIsOpen(false);
    setDropdownOpen(false);
  };

  const showModeChangeAlert = (message: string) => {
    if (typeof window !== 'undefined') {
      const Swal = require('sweetalert2');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'info',
        title: message,
        showConfirmButton: false,
        timer: 1500,
        background: '#0f172a',
        color: '#f1f5f9',
      });
    }
  };

  const navConfig = [
    {
      href: '/',
      label: 'Inicio',
      icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>,
      roles: undefined,
      requiresAuth: false
    },
    {
      href: '/admin/uids',
      label: 'Panel de Control',
      icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>,
      roles: ['admin', 'super_admin'],
      requiresAuth: true
    },
    {
      href: '/admin/members',
      label: 'Socios',
      icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>,
      roles: ['admin', 'super_admin'],
      requiresAuth: true
    },
    {
      href: '/admin/payments',
      label: 'Pagos',
      icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>,
      roles: ['admin', 'super_admin'],
      requiresAuth: true
    },
    {
      href: '/admin/dashboard',
      label: 'Dashboard',
      icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
      roles: ['admin', 'super_admin'],
      requiresAuth: true
    },
    {
      href: '/admin/users',
      label: 'Usuarios',
      icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
      roles: ['super_admin'],
      requiresAuth: true
    },
  ];

  const filteredNavItems = navConfig.filter(item => {
    if (!item.requiresAuth) return true;
    if (status === 'loading') return false; // Ocultar menús protegidos mientras carga
    if (!session) return false;
    if (item.roles) return item.roles.includes(userRole);
    return true;
  });

  const userMenuItems = [
    { href: '/profile', label: 'Mi Perfil', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg> },
    { href: '/settings', label: 'Configuración', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg> },
    { href: '/notifications', label: 'Notificaciones', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>, badge: notifications },
  ];

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-950 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">

            {/* 1. Logo */}
            <Link href="/" className="flex items-center gap-3 group" onClick={closeMenu}>
              <div className="w-8 h-8 rounded bg-amber-500 flex items-center justify-center">
                <span className="text-slate-950 font-bold text-sm">EA</span>
              </div>
              <div className="hidden sm:block">
                <h1 className="text-base font-bold text-slate-100 leading-none">Easy Accesos</h1>
                <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                  {systemStatus === 'online' ? 'Sistema Online' : 'Sistema Offline'}
                </span>
              </div>
            </Link>

            {/* 2. Desktop Navigation (Center) */}
            <div className="hidden lg:flex items-center gap-1">
              {filteredNavItems.map((item) => {
                const itemPath = normalizePath(item.href);
                const isActive = currentPath === itemPath;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive
                        ? 'text-amber-400 bg-slate-800'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                      }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            {/* 3. Right Actions (Desktop) */}
            <div className="hidden lg:flex items-center gap-3">
              {/* Dark Mode Toggle */}
              <button
                onClick={toggleDarkMode}
                className="p-2 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
                title={isDarkMode ? 'Modo Claro' : 'Modo Oscuro'}
              >
                {isDarkMode ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                )}
              </button>


              {/* AUTENTICACIÓN UNIFICADA */}
              <div className="relative">
                {status === 'loading' ? (
                  <div className="w-32 h-9 bg-slate-800 rounded-full animate-pulse" />
                ) : !session ? (
                  <AuthButton />
                ) : (
                  <>
                    <div
                      className="relative"
                      onMouseLeave={() => setDropdownOpen(false)}
                    >
                      <button
                        onClick={() => setDropdownOpen(!dropdownOpen)}
                        aria-expanded={dropdownOpen}
                        aria-haspopup="true"
                        className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full
          hover:bg-slate-800 transition-colors border border-transparent
          hover:border-slate-700"
                      >
                        <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center
          justify-center border border-blue-500">
                          <span className="text-white font-semibold text-xs">
                            {userInitial}
                          </span>
                        </div>

                        <span className="text-sm font-medium text-slate-200">
                          {displayName}
                        </span>

                        <svg
                          className={`w-4 h-4 text-slate-500 transition-transform ${dropdownOpen ? 'rotate-180' : ''
                            }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </button>

                      {dropdownOpen && (
                        <div className="absolute right-0 mt-2 w-56 bg-slate-900
          rounded-md border border-slate-800 shadow-xl py-1 z-50">

                          {userMenuItems.map((item) => (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={closeMenu}
                              className="flex items-center gap-3 px-4 py-2.5
                hover:bg-slate-800 transition-colors text-sm
                text-slate-300 hover:text-slate-100"
                            >
                              {item.icon}

                              <span className="flex-1">
                                {item.label}
                              </span>

                              {item.badge && item.badge > 0 && (
                                <span className="bg-red-500 text-white text-[10px]
                  font-bold px-1.5 py-0.5 rounded-full">
                                  {item.badge > 9 ? '9+' : item.badge}
                                </span>
                              )}
                            </Link>
                          ))}

                          <div className="border-t border-slate-800 my-1" />

                          <div className="px-4 py-2">
                            <AuthButton />
                          </div>

                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>




            {/* 4. Mobile Menu Button */}
            <div className="lg:hidden flex items-center gap-2">
              <button
                onClick={toggleDarkMode}
                className="p-2 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
              >
                {isDarkMode ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                )}
              </button>
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-2 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
              >
                {isOpen ? (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                ) : (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {isOpen && (
          <div className="lg:hidden bg-slate-950 border-t border-slate-800">
            <div className="px-4 py-3 space-y-1">
              {filteredNavItems.map((item) => {
                const isActive = currentPath === normalizePath(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMenu}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive
                        ? 'text-amber-400 bg-slate-800'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                      }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              {/* ✅ Manejo de estado de carga en móvil */}
              {status === 'loading' ? (
                <div className="px-3 py-2">
                  <div className="h-9 bg-slate-800 rounded-md animate-pulse" />
                </div>
              ) : session ? (
                <>
                  <div className="border-t border-slate-800 my-2"></div>
                  {userMenuItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={closeMenu}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 transition-colors"
                    >
                      {item.icon}
                      <span className="flex-1">{item.label}</span>
                      {item.badge && item.badge > 0 && (
                        <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                          {item.badge > 9 ? '9+' : item.badge}
                        </span>
                      )}
                    </Link>
                  ))}
                  <div className="border-t border-slate-800 my-2"></div>
                  <div className="px-3 py-2">
                    <AuthButton />
                  </div>
                </>
              ) : (
                <>
                  <div className="border-t border-slate-800 my-2"></div>
                  <div className="px-3 py-2">
                    <AuthButton />
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Spacer ajustado a la altura exacta del navbar unificado (h-16 = 64px) */}
      <div className="h-16"></div>
    </>
  );
}