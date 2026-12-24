'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import MqttUIDList from '../mqttuidlist/MqttUIDList';

interface UidEntry {
  uid: string;
  accessGranted?: boolean;
  allowedDoors?: string[];
  timestamp?: string;
  memberId?: { nombre: string; apellido: string } | null;
}

export default function CombinedUidList({ door = 'puerta_101' }) {
  const [dbUids, setDbUids] = useState<UidEntry[]>([]);
  const [espUids, setEspUids] = useState<string[]>([]);
  const [loadingDb, setLoadingDb] = useState(false);
  const [loadingEsp, setLoadingEsp] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'success' | 'error' | null>(null);
  const [syncMessage, setSyncMessage] = useState<string>('');

  const fetchDbUids = async () => {
    setLoadingDb(true);
    try {
      const res = await fetch(`/api/uids?door=${door}`);
      const data: UidEntry[] = await res.json();
      setDbUids(data);
    } catch (err) {
      console.error('Error al obtener UIDs de la base:', err);
      setDbUids([]);
    } finally {
      setLoadingDb(false);
    }
  };

  const fetchEspUids = async () => {
    setLoadingEsp(true);
    try {
      const res = await fetch(`/api/uids/esp-response?door=${door}`);
     
      let data: any;
      try {
        data = await res.json();
        console.log("esp", data);
      } catch {
        const text = await res.text();
        data = { response: text };
      }

      let arr: string[] = [];
      if (Array.isArray(data?.response)) arr = data.response.map(String);
      else if (typeof data?.response === 'string') {
        arr = data.response
          .split(/[\r\n,;|]+/)
          .map((s: any) => s.replace(/^"+|"+$/g, '').trim())
          .filter(Boolean);
      }
      setEspUids(arr);
    } catch (err) {
      console.error('Error al obtener lista del ESP:', err);
      setEspUids([]);
    } finally {
      setLoadingEsp(false);
    }
  };

  // 🔹 NUEVA FUNCIÓN: Sincronizar ESP con BD
  const syncEspWithDb = async () => {
    setSyncing(true);
    setSyncStatus(null);
    setSyncMessage('');
    
    try {
      const res = await fetch('/api/uids/sync-esp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ door }),
      });

      if (!res.ok) {
        const error = await res.json();
        console.error('Error sincronizando ESP:', error);
        setSyncStatus('error');
        setSyncMessage(`❌ Error: ${error.message || 'No se pudo sincronizar'}`);
        return;
      }

      const data = await res.json();
      console.log('✅ Sincronización iniciada:', data.message);

      setSyncMessage('🔄 Esperando respuesta del ESP...');
      
      // Esperar 4 segundos para que el ESP actualice su lista
      await new Promise(resolve => setTimeout(resolve, 4000));
      
      // Refrescar lista del ESP para ver los cambios
      await fetchEspUids();
      
      // Actualizar timestamp de última sincronización
      setLastSyncTime(new Date().toLocaleString());
      setSyncStatus('success');
      setSyncMessage('✅ ESP sincronizado correctamente con la base de datos');
      
    } catch (err) {
      console.error('Error sincronizando ESP:', err);
      setSyncStatus('error');
      setSyncMessage('❌ Error al sincronizar ESP. Verifica la conexión.');
    } finally {
      setSyncing(false);
      // Limpiar mensaje después de 5 segundos
      setTimeout(() => {
        setSyncStatus(null);
        setSyncMessage('');
      }, 5000);
    }
  };

  useEffect(() => {
    fetchDbUids();
    fetchEspUids();
  }, [door]);

  const toggleAccess = async (uid: string, current: boolean) => {
    try {
      await fetch(`/api/uids`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, accessGranted: !current }),
      });
      fetchDbUids();
      
      // Mostrar mensaje de que necesita sincronizar
      setSyncStatus('success');
      setSyncMessage(`✅ UID ${uid} actualizado en la base de datos. Usa "Sincronizar ESP con BD" para actualizar el dispositivo.`);
      
      setTimeout(() => {
        setSyncStatus(null);
        setSyncMessage('');
      }, 6000);
    } catch (err) {
      console.error('Error actualizando acceso:', err);
    }
  };

  // Crear una lista combinada, evitando duplicados
  const combined = [
    ...dbUids,
    ...espUids
      .filter((uid) => !dbUids.find((d) => d.uid === uid))
      .map((uid) => ({ uid } as UidEntry)),
  ];

  // Verificar si un UID está sincronizado (presente en ambos)
  const isSynced = (uid: string) => {
    return dbUids.some(d => d.uid === uid) && espUids.includes(uid);
  };

  // Verificar si un UID está deshabilitado en BD pero sigue en ESP
  const isOutOfSync = (uid: string) => {
    const dbEntry = dbUids.find(d => d.uid === uid);
    return dbEntry && !dbEntry.accessGranted && espUids.includes(uid);
  };

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Panel de UIDs - Base + ESP ({door})</h1>

      <span className="text-sm text-gray-500 mb-2 block">
        UIDs obtenidos de la base de datos y del ESP combinados en una sola lista.
      </span>
       <MqttUIDList />

      {/* ✅ Mensaje de estado de sincronización (sin Alert) */}
      {syncMessage && (
        <div 
          className={`mb-4 p-3 rounded-md text-sm ${
            syncStatus === 'success' 
              ? 'bg-green-100 text-green-800 border border-green-300' 
              : 'bg-red-100 text-red-800 border border-red-300'
          }`}
          role="alert"
        >
          {syncMessage}
        </div>
      )}

      {/* ✅ Estado de última sincronización */}
      {lastSyncTime && (
        <div className="mb-4 p-3 bg-green-50 rounded-md text-sm text-green-700 border border-green-200">
          🔄 Última sincronización exitosa: {lastSyncTime}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <Button onClick={fetchDbUids} disabled={loadingDb} className="flex-1">
          {loadingDb ? '🔄 Cargando base...' : 'Actualizar base'}
        </Button>
        <Button onClick={fetchEspUids} disabled={loadingEsp} className="flex-1">
          {loadingEsp ? '🔄 Cargando ESP...' : 'Leer lista ESP'}
        </Button>
        {/* ✅ NUEVO BOTÓN DE SINCRONIZACIÓN */}
        <Button 
          onClick={syncEspWithDb} 
          disabled={syncing}
          className="flex-1 bg-green-600 hover:bg-green-700"
        >
          {syncing ? '📤 Sincronizando...' : '📤 Sincronizar ESP con BD'}
        </Button>
      </div>

      <div className="grid gap-4">
        {combined.length > 0 ? (
          combined.map((entry) => {
            const synced = isSynced(entry.uid);
            const outOfSync = isOutOfSync(entry.uid);
            
            return (
              <Card 
                key={entry.uid} 
                className={`border p-4 transition-all ${
                  outOfSync ? 'border-red-500 bg-red-50' : 
                  synced ? 'border-green-500 bg-green-50' : 
                  'border-gray-200'
                }`}
              >
                <CardContent className="flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-lg font-bold truncate">
                        UID: {entry.uid}
                      </p>
                      {synced && <span className="text-green-600 text-sm font-medium">✅ Sincronizado</span>}
                      {outOfSync && <span className="text-red-600 text-sm font-medium">⚠️ Desincronizado</span>}
                    </div>
                    <p className="text-sm mt-1">
                      Socio:{' '}
                      {entry.memberId
                        ? `${entry.memberId.nombre} ${entry.memberId.apellido}`
                        : 'Sin asignar'}
                    </p>
                    <p className="text-sm text-gray-500">
                      Puertas: {entry.allowedDoors?.join(', ') || door}
                    </p>
                    <p className="text-sm">
                      Fecha:{' '}
                      {entry.timestamp ? new Date(entry.timestamp).toLocaleString() : 'No disponible'}
                    </p>
                    {!entry.accessGranted && !entry.memberId && (
                      <p className="text-sm text-yellow-600 font-medium mt-1">⚠️ Solo en ESP</p>
                    )}
                    {entry.accessGranted === false && entry.memberId && (
                      <p className="text-sm text-red-600 font-medium mt-1">❌ Deshabilitado en BD</p>
                    )}
                  </div>
                  {entry.accessGranted !== undefined && (
                    <div className="flex items-center gap-2 min-w-[150px] mt-2 sm:mt-0">
                      <Switch
                        checked={entry.accessGranted}
                        onCheckedChange={() =>
                          toggleAccess(entry.uid, entry.accessGranted as boolean)
                        }
                        disabled={syncing}
                      />
                      <span 
                        className={`font-medium ${
                          entry.accessGranted ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        {entry.accessGranted ? '✅ Habilitado' : '❌ Deshabilitado'}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        ) : (
          <p className="text-gray-500 py-8 text-center">No hay UIDs disponibles.</p>
        )}
      </div>
    </div>
  );
}