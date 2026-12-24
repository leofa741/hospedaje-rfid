'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

export default function EspUidList({ door = 'puerta_101' }: { door?: string }) {
  const [uids, setUids] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  // Función para obtener la lista del ESP
  const fetchEspUids = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/uids/esp-response?door=${door}`);
      const data = await res.json();

      let arr: string[] = [];
      if (Array.isArray(data?.response)) arr = data.response.map(String);
      else if (typeof data?.response === 'string') {
        arr = data.response
          .split(/[\r\n,;|]+/)
          .map((s:any) => s.replace(/^"+|"+$/g, '').trim())
          .filter(Boolean);
      }

      setUids(arr);
    } catch (err) {
      console.error('Error al obtener lista del ESP:', err);
      setUids([]);
    } finally {
      setLoading(false);
    }
  };

  // Traer la lista automáticamente al montar el componente
  useEffect(() => {
    fetchEspUids();
  }, [door]);

  return (
    <div className="p-4 border rounded shadow">
      <h2 className="text-xl font-bold mb-2">📋 Lista de UIDs del ESP ({door})</h2>

      <span className="text-sm text-gray-500 mb-4 block">
        Esta lista se obtiene directamente del ESP cada vez que se actualiza. 
        Si el ESP no responde, mostrará la última lista obtenida o un mensaje de error.
        se trae desde la ruta /api/uids/esp-response que a su vez hace la petición al ESP.
      </span>

      <Button
        onClick={fetchEspUids}
        className="mb-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        disabled={loading}
      >
        {loading ? '🔄 Cargando...' : '🔄 Actualizar lista'}
      </Button>

      {uids.length > 0 ? (
        <ul className="list-disc list-inside font-mono">
          {uids.map((uid) => (
            <li key={uid}>{uid}</li>
          ))}
        </ul>
      ) : (
        <p>🔄 Esperando lista...</p>
      )}
    </div>
  );
}
