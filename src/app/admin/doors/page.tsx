// app/admin/doors/page.tsx
"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { authFetch } from "@/app/admin/payments/utils/api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

interface Door {
  id: string;
  name: string;
  group: string;
  active: boolean;
}

export default function DoorsPage() {
  const [doors, setDoors] = useState<Door[]>([]);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [group, setGroup] = useState("");
  const [saving, setSaving] = useState(false);

  const [bPrefix, setBPrefix] = useState("hab_");          // ← NUEVO (cinco campos del lote)
  const [bName, setBName] = useState("Habitación");
  const [bFrom, setBFrom] = useState("");
  const [bTo, setBTo] = useState("");
  const [bGroup, setBGroup] = useState("Habitaciones");
  const [statuses, setStatuses] = useState<Record<string, { online: boolean; at: number }>>({});   // ← NUEVO

  const showError = (text: string) =>
    Swal.fire({
      icon: "error", title: "Error", text,
      background: "#0f172a", color: "#f1f5f9", confirmButtonColor: "#ef4444", confirmButtonText: "Aceptar",
    });

  const readError = async (res: Response, fallback: string) => {
    const err = await res.json().catch(() => ({}));
    const m = err.message;
    return Array.isArray(m) ? m.join(", ") : m || fallback;
  };

  const load = async () => {
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/doors?all=true`);
      if (!res.ok) throw new Error();
      setDoors(await res.json());
    } catch {
      showError("No se pudo cargar la lista de puertas");
    }
  };

  useEffect(() => {
    load();
  }, []);

    // ← NUEVO: estado de las placas, se renueva cada 10 segundos
  const loadStatuses = async () => {
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/doors/status`);
      if (res.ok) setStatuses(await res.json());
    } catch {
      /* se reintenta en el próximo ciclo */
    }
  };

  useEffect(() => {
    loadStatuses();
    const t = setInterval(loadStatuses, 10000);
    return () => clearInterval(t);
  }, []);

  const statusBadge = (id: string) => {
    const st = statuses[id];
    if (!st) {
      return <span className="text-xs px-2 py-0.5 rounded-full border border-slate-700 text-slate-500">Sin datos</span>;
    }
    const since = new Date(st.at).toLocaleString("es-AR");
    return st.online ? (
      <span title={`Desde ${since}`} className="text-xs px-2 py-0.5 rounded-full border border-green-800 bg-green-900/30 text-green-400">● Conectada</span>
    ) : (
      <span title={`Desde ${since}`} className="text-xs px-2 py-0.5 rounded-full border border-red-800 bg-red-900/30 text-red-400">● Sin conexión</span>
    );
  };

  const createDoor = async () => {
    if (!id.trim() || !name.trim()) {
      showError("Complete el identificador y el nombre");
      return;
    }
    setSaving(true);
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/doors`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: id.trim(), name: name.trim(), group: group.trim() || undefined }),
      });
      if (!res.ok) throw new Error(await readError(res, "No se pudo crear la puerta"));
      setId("");
      setName("");
      await load();
    } catch (e: any) {
      showError(e.message);
    } finally {
      setSaving(false);
    }
  };

  // ← NUEVO: cuántas puertas se van a crear (para mostrar la vista previa)
  const bulkCount = bFrom !== "" && bTo !== "" && Number(bTo) >= Number(bFrom) ? Number(bTo) - Number(bFrom) + 1 : 0;

  const createBulk = async () => {
    const from = Number(bFrom);
    const to = Number(bTo);
    if (!bPrefix.trim() || bFrom === "" || bTo === "" || !Number.isInteger(from) || !Number.isInteger(to)) {
      showError("Complete el prefijo y los números desde y hasta");
      return;
    }
    setSaving(true);
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/doors/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prefix: bPrefix.trim(),
          namePrefix: bName.trim(),
          from,
          to,
          group: bGroup.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error(await readError(res, "No se pudieron crear las puertas"));
      const data = await res.json();
      await Swal.fire({
        icon: "success",
        title: "Puertas creadas",
        text: `Se crearon ${data.created}${data.skipped ? ` (${data.skipped} ya existían)` : ""}`,
        background: "#0f172a", color: "#f1f5f9", confirmButtonColor: "#2563eb", confirmButtonText: "Aceptar",
      });
      await load();
    } catch (e: any) {
      showError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (d: Door) => {
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/doors/${encodeURIComponent(d.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !d.active }),
      });
      if (!res.ok) throw new Error(await readError(res, "No se pudo actualizar la puerta"));
      await load();
    } catch (e: any) {
      showError(e.message);
    }
  };

  const groups = Array.from(new Set(doors.map((d) => d.group)));
  const inputClass =
    "w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent";

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-8 text-slate-200">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-100">Puertas del complejo</h1>
        <p className="text-slate-400 mt-1 mb-4">
          Cada placa lleva el identificador de su puerta. Primero se crea acá y después se carga en la placa.
        </p>
        <Link href="/admin/members" className="text-sm text-slate-400 hover:text-slate-200">
          ← Volver a Gestión de Socios
        </Link>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 my-6">
          <h2 className="text-lg font-semibold text-slate-100 mb-4">Nueva puerta</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1.5">Identificador</label>
              <input className={inputClass} value={id} onChange={(e) => setId(e.target.value)} placeholder="hab_101, cabana_01, gym" />
              <p className="text-xs text-slate-500 mt-1">Minúsculas, números y guion bajo. No se puede cambiar después.</p>
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1.5">Nombre</label>
              <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Habitación 101" />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1.5">Grupo</label>
              <input className={inputClass} list="door-groups" value={group} onChange={(e) => setGroup(e.target.value)} placeholder="Habitaciones, Cabañas..." />
              <datalist id="door-groups">
                {Array.from(new Set(["Habitaciones", "Cabañas", "Áreas comunes", ...groups])).map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
          </div>
          <button
            onClick={createDoor}
            disabled={saving}
            className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-md transition-colors"
          >
            {saving ? "Creando..." : "Crear puerta"}
          </button>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-slate-100 mb-1">Crear varias puertas</h2>
          <p className="text-sm text-slate-500 mb-4">Por ejemplo, las habitaciones 101 a 140 de una vez. Las que ya existen se saltean.</p>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1.5">Prefijo del identificador</label>
              <input className={inputClass} value={bPrefix} onChange={(e) => setBPrefix(e.target.value)} placeholder="hab_" />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1.5">Nombre</label>
              <input className={inputClass} value={bName} onChange={(e) => setBName(e.target.value)} placeholder="Habitación" />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1.5">Desde</label>
              <input className={inputClass} type="number" value={bFrom} onChange={(e) => setBFrom(e.target.value)} placeholder="101" />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1.5">Hasta</label>
              <input className={inputClass} type="number" value={bTo} onChange={(e) => setBTo(e.target.value)} placeholder="140" />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1.5">Grupo</label>
              <input className={inputClass} list="door-groups" value={bGroup} onChange={(e) => setBGroup(e.target.value)} />
            </div>
          </div>
          {bulkCount > 0 && (
            <p className="text-sm text-slate-300 mt-3">
              Se crearán <strong>{bulkCount}</strong> puertas: <span className="font-mono">{bPrefix.trim()}{bFrom}</span> hasta{" "}
              <span className="font-mono">{bPrefix.trim()}{bTo}</span> ({bName.trim()} {bFrom} … {bName.trim()} {bTo})
            </p>
          )}
          <button
            onClick={createBulk}
            disabled={saving || bulkCount === 0}
            className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-md transition-colors"
          >
            {saving ? "Creando..." : "Crear puertas"}
          </button>
        </div>

        {groups.map((g) => (
          <div key={g} className="bg-slate-900 border border-slate-800 rounded-lg p-6 mb-4">
            <h3 className="text-sm uppercase tracking-wider text-slate-500 mb-3">{g}</h3>
            <div className="space-y-2">
              {doors.filter((d) => d.group === g).map((d) => (
                 <div key={d.id} className="flex items-center justify-between p-3 bg-slate-950 border border-slate-800 rounded-md">
                  <div>
                    <div className={d.active ? "text-slate-100" : "text-slate-500 line-through"}>{d.name}</div>
                    <div className="font-mono text-xs text-slate-500">{d.id}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    {d.active && statusBadge(d.id)}
                    <button
                      onClick={() => toggleActive(d)}
                      className={`px-3 py-1 text-xs rounded border ${d.active ? "border-slate-700 text-slate-300 hover:bg-slate-800" : "border-green-800 text-green-400 hover:bg-green-900/20"}`}
                    >
                      {d.active ? "Desactivar" : "Activar"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}