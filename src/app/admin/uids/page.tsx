'use client';

import { useEffect, useState } from 'react';

import CombinedUidList from '@/components/conbined/ConbinedLid';
import Link from 'next/link';
import Swal from 'sweetalert2';

import { authFetch } from '@/app/admin/payments/utils/api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

interface Member {
  nombre: string;
  apellido: string;
}

interface UidEntry {
  uid: string;
  accessGranted: boolean;
  allowedDoors: string[];
  timestamp: string;
  memberId?: Member | null;
}

export default function UidAdminPage() {
  const [door, setDoor] = useState('puerta_101');
  const [uids, setUids] = useState<UidEntry[]>([]);
  const [espUids, setEspUids] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingEsp, setLoadingEsp] = useState(false);
  const [systemStatus, setSystemStatus] = useState('online');
  const [doors, setDoors] = useState<{ id: string; name: string; group: string }[]>([]);


  useEffect(() => {
    fetchUIDs();
    const statusInterval = setInterval(() => {
      setSystemStatus(Math.random() > 0.1 ? 'online' : 'offline');
    }, 5000);
    return () => clearInterval(statusInterval);
  }, [door]);



  useEffect(() => {
    const loadDoors = async () => {
      try {
        const res = await authFetch(`${API_BASE_URL}/api/uid/doors`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        setDoors(data);
        if (data.length > 0 && !data.some((d: any) => d.id === door)) setDoor(data[0].id);
      } catch {
        showErrorAlert('No se pudo cargar la lista de puertas');
      }
    };
    loadDoors();
  }, []);

  const doorName = (id: string) => doors.find((d) => d.id === id)?.name ?? id;   // ← NUEVO

  const fetchUIDs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/uids?door=${door}`);
      if (!res.ok) throw new Error('No se pudo cargar la lista');
      const data = await res.json();
      setUids(data);
      showInfoToast('Lista actualizada exitosamente');
    } catch (error) {
      console.error('Error al obtener UIDs:', error);
      showErrorAlert('Error al cargar los UIDs');
    } finally {
      setLoading(false);
    }
  };


  const toggleAccess = async (uid: string, current: boolean) => {
    try {
      const action = !current ? 'habilitar' : 'deshabilitar';
      const result = await Swal.fire({
        title: `¿${action.charAt(0).toUpperCase() + action.slice(1)} acceso?`,
        text: `UID: ${uid}`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: `Sí, ${action}`,
        cancelButtonText: 'Cancelar',
        background: '#0f172a',
        color: '#f1f5f9',
        iconColor: current ? '#ef4444' : '#10b981',
        confirmButtonColor: current ? '#ef4444' : '#10b981',
        cancelButtonColor: '#475569',
      });

      if (result.isConfirmed) {
        const resp = await fetch(`/api/uids`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uid, accessGranted: !current }),
        });
        if (!resp.ok) throw new Error('No se pudo actualizar');
        fetchUIDs();
        showSuccessAlert(`Acceso ${action}do exitosamente`);
      }
    } catch (err) {
      console.error('Error actualizando acceso:', err);
      showErrorAlert('Error al actualizar el acceso');
    }
  };


  const enviarComando = async (command: string, label: string) => {
    try {
      setLoading(true);
      const res = await fetch('/api/uids/restar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ door, command }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || 'Error');   // ← NUEVO
      showSuccessAlert(`${label} exitoso: ${data.message || ''}`);
    } catch (err) {
      console.error('Error al enviar comando:', err);
      showErrorAlert(`Error al ${label.toLowerCase()}`);
    } finally {
      setLoading(false);
    }
  };


  const enviarComandoActualizarListaEsp = async (command: string, label: string) => {
    try {
      setLoading(true);
      const res = await fetch('/api/uids/sync-esp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ door, command }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || 'Error');   // ← NUEVO
      showSuccessAlert(`${label} exitoso: ${data.message || ''}`);
    } catch (err) {
      console.error('Error al enviar comando:', err);
      showErrorAlert(`Error al ${label.toLowerCase()}`);
    } finally {
      setLoading(false);
    }
  };

  const enviarComandoAbrirPuerta = async (command: string) => {
    const result = await Swal.fire({
      title: 'Acceso de Emergencia',
      text: `¿Está seguro de abrir ${door}? Esta acción será registrada.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, abrir puerta',
      cancelButtonText: 'Cancelar',
      background: '#0f172a',
      color: '#f1f5f9',
      iconColor: '#f59e0b',
      confirmButtonColor: '#f59e0b',
      cancelButtonColor: '#475569',
    });

    if (result.isConfirmed) {
      try {
        const res = await fetch('/api/uids/open-door', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ door, command }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || data.message || 'Error');   // ← NUEVO
        showSuccessAlert(`Puerta abierta exitosamente: ${data.message || ''}`);
      } catch (err) {
        console.error('Error al abrir puerta:', err);
        showErrorAlert('Error al abrir la puerta');
      } finally {
        setLoading(false);
      }
    }
  };


  const pedirListaESP = async () => {
    await Swal.fire({
      title: 'Solicitar Lista al ESP',
      text: `Enviando solicitud a ${door}...`,
      icon: 'info',
      showConfirmButton: false,
      timer: 2000,
      background: '#0f172a',
      color: '#f1f5f9',
      iconColor: '#3b82f6',
    });

    try {
      await fetch(`/api/uids/esp-request?door=${door}`);
      showInfoAlert('Solicitud enviada', 'Espera unos segundos y luego verifica la lista');
    } catch (error) {
      showErrorAlert('Error al enviar solicitud al ESP');
    }
  };


  const verListaESP = async () => {
    setLoadingEsp(true);
    setEspUids(null);
    try {
      // const res = await fetch(`/api/uids/esp-response?door=${door}`);
      const res = await fetch(`/api/uids/esp-list?door=${door}`);     // antes: /api/uids/esp-response?door=...
      let data: any;
      try {
        data = await res.json();
      } catch (e) {
        const text = await res.text();
        data = { response: text };
      }

      if (!res.ok) throw new Error(data?.error || 'La placa no respondió');

      let arr: string[] = [];
      if (Array.isArray(data?.response)) arr = data.response.map(String);
      else if (typeof data?.response === 'string') {
        arr = data.response
          .split(/[\r\n,;|]+/)
          .map((s: any) => s.replace(/^"+|"+$/g, '').trim())
          .filter(Boolean);
      }
      setEspUids(arr);

      if (arr.length > 0) {
        showSuccessAlert(`Lista del ESP cargada: ${arr.length} UIDs`);
      } else {
        showInfoAlert('Lista vacía', 'No se encontraron UIDs en el ESP');
      }
    } catch (error) {
      console.error('Error al obtener lista del ESP:', error);
      showErrorAlert('Error al obtener la lista del ESP');
      setEspUids([]);
    } finally {
      setLoadingEsp(false);
    }
  };



  const showSuccessAlert = (message: string) => {
    Swal.fire({
      icon: 'success',
      title: 'Éxito',
      text: message,
      background: '#0f172a',
      color: '#f1f5f9',
      confirmButtonColor: '#2563eb',
      confirmButtonText: 'Aceptar',
      timer: 3000,
      timerProgressBar: true,
    });
  };

  const showErrorAlert = (message: string) => {
    Swal.fire({
      icon: 'error',
      title: 'Error',
      text: message,
      background: '#0f172a',
      color: '#f1f5f9',
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Aceptar',
    });
  };

  const showInfoAlert = (title: string, message: string) => {
    Swal.fire({
      icon: 'info',
      title: title,
      text: message,
      background: '#0f172a',
      color: '#f1f5f9',
      confirmButtonColor: '#3b82f6',
      confirmButtonText: 'Aceptar',
    });
  };

  const showInfoToast = (message: string) => {
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'info',
      title: message,
      showConfirmButton: false,
      timer: 2000,
      background: '#1e293b',
      color: '#f1f5f9',
    });
  };


  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-8 text-slate-200">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-100">
              HOSPEDAJE
            </h1>
            <p className="text-slate-400 mt-1">
              Panel de Administración de Acceso
            </p>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full ${systemStatus === 'online' ? 'bg-green-500' : 'bg-red-500'}`}></div>
              <span className="text-sm font-medium text-slate-300">
                {systemStatus === 'online' ? 'Sistema Online' : 'Sistema Offline'}
              </span>
            </div>
            <div className="text-center md:text-right">
              <div className="text-xs text-slate-500 uppercase tracking-wider">Puerta Activa</div>
              <div className="mt-1 text-sm font-semibold text-amber-400">
                {door.replace('puerta_', 'Puerta ')}
              </div>
            </div>
          </div>
        </div>

        <Link
          href="/admin/members"
          className="inline-flex items-center text-slate-400 hover:text-slate-200 transition-colors text-sm"
        >
          <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Volver a Gestión de Socios
        </Link>
      </div>

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Control de Puerta */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
          <h2 className="text-lg font-semibold text-slate-100 mb-4">
            Configuración de Puerta
          </h2>
          <div className="flex flex-col sm:flex-row items-end gap-4">
            <div className="flex-1 w-full">
              <label className="block text-sm font-medium text-slate-400 mb-1.5">
                Seleccionar Puerta
              </label>
              <select
                value={door}
                onChange={(e) => setDoor(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              >
                {Array.from(new Set(doors.map((d) => d.group))).map((group) => (
                  <optgroup key={group} label={group}>
                    {doors.filter((d) => d.group === group).map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <button
              onClick={fetchUIDs}
              disabled={loading}
              className="w-full sm:w-auto px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:opacity-50 text-white font-medium rounded-md transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Buscando...
                </>
              ) : (
                'Buscar'
              )}
            </button>
          </div>
        </div>

        {/* Panel de Comandos */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <button
            onClick={() => enviarComando('restart', 'Reinicio')}
            className="flex flex-col items-center justify-center p-4 bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:border-red-900/50 rounded-lg transition-colors group"
          >
            <svg className="w-6 h-6 mb-2 text-slate-400 group-hover:text-red-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span className="text-sm font-medium text-slate-200 group-hover:text-red-400">Reiniciar</span>
            <span className="text-xs text-slate-500">Dispositivo</span>
          </button>

          <button
            onClick={() => enviarComandoActualizarListaEsp('actualizar_lista', 'Actualización')}
            className="flex flex-col items-center justify-center p-4 bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:border-purple-900/50 rounded-lg transition-colors group"
          >
            <svg className="w-6 h-6 mb-2 text-slate-400 group-hover:text-purple-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span className="text-sm font-medium text-slate-200 group-hover:text-purple-400">Actualizar Tags</span>
            <span className="text-xs text-slate-500 text-center">Modo híbrido</span>
          </button>

          <button
            onClick={() => enviarComandoAbrirPuerta('abrir')}
            className="flex flex-col items-center justify-center p-4 bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:border-orange-900/50 rounded-lg transition-colors group"
          >
            <svg className="w-6 h-6 mb-2 text-slate-400 group-hover:text-orange-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <span className="text-sm font-medium text-slate-200 group-hover:text-orange-400">Acceso</span>
            <span className="text-xs text-slate-500">Emergencia</span>
          </button>

          <button
            onClick={pedirListaESP}
            className="flex flex-col items-center justify-center p-4 bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:border-cyan-900/50 rounded-lg transition-colors group"
          >
            <svg className="w-6 h-6 mb-2 text-slate-400 group-hover:text-cyan-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
            <span className="text-sm font-medium text-slate-200 group-hover:text-cyan-400">Pedir Lista</span>
            <span className="text-xs text-slate-500">Al ESP</span>
          </button>

          <button
            onClick={verListaESP}
            disabled={loadingEsp}
            className="flex flex-col items-center justify-center p-4 bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:border-green-900/50 rounded-lg transition-colors group disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-6 h-6 mb-2 text-slate-400 group-hover:text-green-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="text-sm font-medium text-slate-200 group-hover:text-green-400">Ver Lista</span>
            <span className="text-xs text-slate-500">Del ESP</span>
          </button>
        </div>

        {/* Lista ESP */}
        {loadingEsp && (
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 flex items-center justify-center gap-3">
            <svg className="animate-spin h-5 w-5 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span className="text-slate-300 font-medium">Cargando lista del ESP...</span>
          </div>
        )}

        {espUids && espUids.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-100">
                Lista de UIDs del ESP ({espUids.length}) - {door.replace('puerta_', 'Puerta ')}
              </h2>
              <button
                onClick={() => setEspUids(null)}
                className="text-slate-400 hover:text-slate-200 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
              {espUids.map((uid, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-slate-950 border border-slate-800 rounded-md font-mono text-sm text-slate-300">
                  <span className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0"></span>
                  {uid}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Lista de UIDs */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-slate-100">
              Control de Accesos - {door.replace('puerta_', 'Puerta ')}
            </h2>
            <div className="text-sm text-slate-500">
              Total: {uids.length} registros
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 gap-3">
              <svg className="animate-spin h-6 w-6 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span className="text-slate-300 font-medium">Cargando registros...</span>
            </div>
          ) : (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
              {Array.isArray(uids) && uids.length > 0 ? (
                uids.map((entry) => (
                  <div
                    key={entry.uid}
                    className="bg-slate-950 border border-slate-800 rounded-lg p-4 hover:border-slate-700 transition-colors"
                  >
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-3 mb-3">
                          <span className="font-mono text-base font-semibold text-slate-100">
                            {entry.uid}
                          </span>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${entry.accessGranted
                            ? 'bg-green-900/30 text-green-400 border-green-800'
                            : 'bg-red-900/30 text-red-400 border-red-800'
                            }`}>
                            {entry.accessGranted ? 'Habilitado' : 'Deshabilitado'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                          <div>
                            <span className="text-slate-500 block text-xs uppercase tracking-wider mb-1">Socio</span>
                            <span className={`text-slate-200 ${!entry.memberId ? 'text-slate-500 italic' : ''}`}>
                              {entry.memberId
                                ? `${entry.memberId.nombre} ${entry.memberId.apellido}`
                                : 'Sin asignar'
                              }
                            </span>
                          </div>

                          <div>
                            <span className="text-slate-500 block text-xs uppercase tracking-wider mb-1">Puertas</span>
                            <div className="flex flex-wrap gap-1.5">
                              {entry.allowedDoors.map((d, idx) => (
                                <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
                                  {d.replace('puerta_', 'P')}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div>
                            <span className="text-slate-500 block text-xs uppercase tracking-wider mb-1">Último acceso</span>
                            <span className="text-slate-300 block">
                              {new Date(entry.timestamp).toLocaleDateString('es-ES')}
                            </span>
                            <span className="text-slate-500 text-xs">
                              {new Date(entry.timestamp).toLocaleTimeString('es-ES')}
                            </span>
                          </div>
                        </div>
                      </div>


                      <div className="flex items-center gap-4 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleAccess(entry.uid, entry.accessGranted)}
                          className={`${entry.accessGranted ? 'bg-green-600' : 'bg-slate-700'
                            } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-950 focus:ring-blue-500`}
                        >
                          <span className="sr-only">Toggle access</span>
                          <span
                            className={`${entry.accessGranted ? 'translate-x-5' : 'translate-x-0'
                              } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <svg className="w-16 h-16 mx-auto text-slate-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-slate-400 font-medium">No hay registros disponibles</p>
                  <p className="text-sm text-slate-600 mt-1">Intenta actualizar la lista o verificar la puerta seleccionada</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Componentes adicionales */}
      <div className="max-w-7xl mx-auto mt-8">
        <CombinedUidList door={door} />      {/* antes: <CombinedUidList /> */}
      </div>
    </div>
  );
}