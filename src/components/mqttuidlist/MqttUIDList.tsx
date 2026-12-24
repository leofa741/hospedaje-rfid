'use client';

import React, { useEffect, useRef, useState } from 'react';
import mqtt from 'mqtt';

const MqttUIDList = () => {
  const [uids, setUids] = useState<string[]>([]);
  const [connected, setConnected] = useState(false);
  const clientRef = useRef<mqtt.MqttClient | null>(null);

  useEffect(() => {
 const client = mqtt.connect({
  host: '4b0841f10e0c488494a4993242abe8e0.s1.eu.hivemq.cloud',
  port: 8884,
  protocol: 'wss',
  path: '/mqtt',
  username: 'puentes',
  password: 'Puentes_1234',
  clean: true,
  reconnectPeriod: 2000,
  connectTimeout: 10000,
});


    clientRef.current = client;

    client.on('connect', () => {
      console.log('✅ Conectado al broker MQTT');
      setConnected(true);

      client.subscribe('esp32/puerta_101/response', (err) => {
        if (!err) {
          console.log('📡 Suscripción exitosa al topic esp32/puerta_101/response');
          client.publish('esp32/puerta_101/cmd', 'pedir_lista'); // pedimos la lista al conectarse
        }
      });
    });

    client.on('message', (topic, message) => {
      if (topic === 'esp32/puerta_101/response') {
        const msgStr = message.toString();
        let data: string[] = [];

        try {
          // Intentar parsear JSON
          const parsed = JSON.parse(msgStr);
          if (Array.isArray(parsed)) {
            data = parsed.map((item) => item.toString());
          }
        } catch {
          // Si no es JSON, asumimos lista separada por comas
          data = msgStr.split(',').map((s) => s.trim()).filter(Boolean);
        }

        setUids(data);
        console.log('✅ Lista recibida del ESP:', data);
      }
    });

    client.on('error', (err) => console.error('MQTT Error:', err));

    return () => {
      client.end();
    };
  }, []);

  const pedirLista = () => {
    if (clientRef.current && connected) {
      clientRef.current.publish('esp32/puerta_101/cmd', 'pedir_lista');
    }
  };

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-2">📋 Lista local desde ESP32 Para que pueda operar sin wifi si hay cortes</h2>
      <span className="text-sm text-gray-400 mb-4 block">Esta lista se obtiene directamente del ESP32 mediante mqtt, no de la base de datos.</span>

      <button
        onClick={pedirLista}
        className="mb-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
        disabled={!connected}
      >
        🔄 Actualizar lista
      </button>

      {connected ? (
        uids.length > 0 ? (
          <ul className="list-disc list-inside">
            {uids.map((uid, i) => (
              <li key={i}>{uid}</li>
            ))}
          </ul>
        ) : (
          <p>🔄 Esperando lista...</p>
        )
      ) : (
        <p>Conectando al broker MQTT...</p>
      )}
    </div>
  );
};

export default MqttUIDList;
