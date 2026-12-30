'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

interface MqttUIDListProps {
  door?: string;
}

// La lista se le pide al backend, que es quien habla con la placa por MQTT.
// El navegador ya no se conecta al broker ni guarda sus claves.
const MqttUIDList = ({ door = 'puerta_101' }: MqttUIDListProps) => {
  const [uids, setUids] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const requestId = useRef(0);

  const pedirLista = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/uids/esp-list?door=${encodeURIComponent(door)}`);
      const data = await res.json().catch(() => ({}));
      if (id !== requestId.current) return; // llegó una respuesta vieja (cambió la puerta): se ignora
      if (!res.ok) throw new Error(data?.error || 'La placa no respondió');
      setUids(Array.isArray(data.response) ? data.response.map(String) : []);
      setLastUpdate(new Date());
    } catch (e: any) {
      if (id !== requestId.current) return;
      setUids([]);
      setError(e?.message || 'No se pudo obtener la lista');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [door]);

  // Se pide la lista al abrir la pantalla y cada vez que cambia la puerta
  useEffect(() => {
    pedirLista();
  }, [pedirLista]);

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-2">📋 Lista local desde ESP32 Para que pueda operar sin wifi si hay cortes</h2>
      <span className="text-sm text-gray-400 mb-4 block">
        Esta lista se le pide a la placa de {door} a través del servidor, no se lee de la base de datos.
      </span>

      <button
        onClick={pedirLista}
        className="mb-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition disabled:opacity-50"
        disabled={loading}
      >
        {loading ? '🔄 Pidiendo lista...' : '🔄 Actualizar lista'}
      </button>

      {error ? (
        <p className="text-red-400">❌ {error}</p>
      ) : loading && uids.length === 0 ? (
        <p>🔄 Esperando lista...</p>
      ) : uids.length > 0 ? (
        <>
          <ul className="list-disc list-inside">
            {uids.map((uid, i) => (
              <li key={i}>{uid}</li>
            ))}
          </ul>
          {lastUpdate && (
            <p className="text-xs text-gray-500 mt-2">
              Actualizada a las {lastUpdate.toLocaleTimeString('es-AR')}
            </p>
          )}
        </>
      ) : (
        <p>La placa no tiene tarjetas guardadas.</p>
      )}
    </div>
  );
};

export default MqttUIDList;