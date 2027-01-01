// app/admin/logs/page.tsx
"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { authFetch } from "@/app/admin/payments/utils/api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

interface LogItem {
  _id: string;
  createdAt: string;
  action: string;
  door: string;
  uid?: string;
  details?: string;
  user: string;
  userName?: string;
  person?: string;
}

interface Door {
  id: string;
  name: string;
  group: string;
}

interface Filters {
  door: string;
  uid: string;
  type: string;
  from: string;
  to: string;
}

const GREEN = "bg-green-900/30 text-green-400 border-green-800";
const RED = "bg-red-900/30 text-red-400 border-red-800";
const BLUE = "bg-blue-900/30 text-blue-400 border-blue-800";
const AMBER = "bg-amber-900/30 text-amber-400 border-amber-800";
const ORANGE = "bg-orange-900/30 text-orange-400 border-orange-800";
const SLATE = "bg-slate-800 text-slate-300 border-slate-700";

const ACTIONS: Record<string, { label: string; cls: string }> = {
  acceso_concedido: { label: "Acceso concedido", cls: GREEN },
  acceso_denegado: { label: "Acceso denegado", cls: RED },
  acceso_bloqueado: { label: "Tarjeta bloqueada", cls: RED },
  acceso_habilitado: { label: "Tarjeta habilitada", cls: GREEN },
  tarjeta_asignada: { label: "Tarjeta asignada", cls: BLUE },
  tarjeta_reemplazada: { label: "Tarjeta reemplazada", cls: BLUE },
  estadia_editada: { label: "Estadía editada", cls: AMBER },
  puertas_editadas: { label: "Puertas editadas", cls: AMBER },
  apertura_remota: { label: "Apertura remota", cls: ORANGE },
  reinicio_remoto: { label: "Reinicio remoto", cls: ORANGE },
  comando_remoto: { label: "Comando remoto", cls: ORANGE },
  puerta_creada: { label: "Puerta creada", cls: SLATE },
  puerta_editada: { label: "Puerta editada", cls: SLATE },
  puertas_creadas_lote: { label: "Puertas creadas", cls: SLATE },
  creacion_socio: { label: "Persona creada", cls: SLATE },
  actualizacion_socio: { label: "Persona editada", cls: SLATE },
};

const TYPES = [
  { value: "", label: "Todos los eventos" },
  { value: "access", label: "Accesos (concedidos y denegados)" },
  { value: "denied", label: "Solo accesos denegados" },
  { value: "cards", label: "Cambios de tarjetas" },
  { value: "commands", label: "Comandos remotos" },
  { value: "doors", label: "Puertas" },
  { value: "people", label: "Personas" },
];

const EMPTY: Filters = { door: "", uid: "", type: "", from: "", to: "" };

export default function LogsPage() {
  const [items, setItems] = useState<LogItem[]>([]);
  const [doors, setDoors] = useState<Door[]>([]);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [auto, setAuto] = useState(false);

  const showError = (text: string) =>
    Swal.fire({
      icon: "error", title: "Error", text,
      background: "#0f172a", color: "#f1f5f9", confirmButtonColor: "#ef4444", confirmButtonText: "Aceptar",
    });

  const fetchLogs = async (p: number, f: Filters, silent = false) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p), limit: "50" });
      if (f.door) params.set("door", f.door);
      if (f.uid.trim()) params.set("uid", f.uid.trim());
      if (f.type) params.set("type", f.type);
      // las fechas se interpretan como días completos en hora de Argentina
      if (f.from) params.set("from", `${f.from}T00:00:00-03:00`);
      if (f.to) params.set("to", `${f.to}T23:59:59.999-03:00`);

      const res = await authFetch(`${API_BASE_URL}/api/uid/logs?${params.toString()}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const m = err.message;
        throw new Error(Array.isArray(m) ? m.join(", ") : m || "No se pudo cargar el registro");
      }
      const data = await res.json();
      setItems(data.items);
      setTotal(data.total);
      setPage(data.page);
      setPages(data.pages);
    } catch (e: any) {
      if (!silent) showError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1, EMPTY);
    (async () => {
      try {
        const res = await authFetch(`${API_BASE_URL}/api/uid/doors?all=true`);
        if (res.ok) setDoors(await res.json());
      } catch {
        /* el filtro por puerta queda vacío */
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Actualización automática cada 15 segundos (para ver los accesos en vivo)
  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => fetchLogs(page, filters, true), 15000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, page, filters]);

  const clearFilters = () => {
    setFilters(EMPTY);
    fetchLogs(1, EMPTY);
  };

  const userLabel = (i: LogItem) => {
    if (i.userName) return i.userName;
    if (i.user === "dispositivo") return "Lector (placa)";
    if (i.user === "system") return "Sistema";
    if (/^[a-f0-9]{24}$/i.test(i.user)) return "Usuario desconocido";
    return i.user;
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString("es-AR", {
      timeZone: "America/Argentina/Buenos_Aires",
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    });

  const groupsOfDoors = Array.from(new Set(doors.map((d) => d.group)));
  const inputClass =
    "w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent";
  const labelClass = "block text-xs text-slate-500 mb-1";

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-8 text-slate-200">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-100">Registro de accesos</h1>
        <p className="text-slate-400 mt-1 mb-4">Cada pasada de tarjeta y cada cambio, con fecha, persona y responsable.</p>
        <Link href="/admin/members" className="text-sm text-slate-400 hover:text-slate-200">
          ← Volver a Gestión de Socios
        </Link>

        {/* Filtros */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 my-6">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className={labelClass}>Evento</label>
              <select className={inputClass} value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}>
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Puerta</label>
              <select className={inputClass} value={filters.door} onChange={(e) => setFilters({ ...filters, door: e.target.value })}>
                <option value="">Todas las puertas</option>
                {groupsOfDoors.map((g) => (
                  <optgroup key={g} label={g}>
                    {doors.filter((d) => d.group === g).map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Tarjeta (UID)</label>
              <input className={`${inputClass} font-mono`} value={filters.uid} onChange={(e) => setFilters({ ...filters, uid: e.target.value })} placeholder="A3E0EDF6" />
            </div>
            <div>
              <label className={labelClass}>Desde</label>
              <input type="date" className={inputClass} value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} />
            </div>
            <div>
              <label className={labelClass}>Hasta</label>
              <input type="date" className={inputClass} value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-4">
            <button onClick={() => fetchLogs(1, filters)} disabled={loading} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-md transition-colors">
              {loading ? "Buscando..." : "Buscar"}
            </button>
            <button onClick={clearFilters} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md transition-colors">
              Limpiar
            </button>
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer ml-auto">
              <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
              Actualizar cada 15 segundos
            </label>
          </div>
        </div>

        {/* Resultados */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-5">
          <div className="text-sm text-slate-500 mb-3">{total} registros</div>
          {items.length === 0 ? (
            <p className="text-slate-500 py-8 text-center">No hay registros con esos filtros.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-slate-500 border-b border-slate-800">
                    <th className="py-2 pr-4">Fecha y hora</th>
                    <th className="pr-4">Evento</th>
                    <th className="pr-4">Puerta</th>
                    <th className="pr-4">Tarjeta / persona</th>
                    <th className="pr-4">Hecho por</th>
                    <th>Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((i) => {
                    const a = ACTIONS[i.action];
                    return (
                      <tr key={i._id} className="border-b border-slate-800/60 align-top">
                        <td className="py-2 pr-4 whitespace-nowrap text-slate-300">{formatDate(i.createdAt)}</td>
                        <td className="pr-4 whitespace-nowrap">
                          <span className={`text-xs px-2 py-0.5 rounded-full border ${a?.cls ?? SLATE}`}>{a?.label ?? i.action}</span>
                        </td>
                        <td className="pr-4 font-mono text-xs text-slate-400">{i.door}</td>
                        <td className="pr-4">
                          {i.uid ? (
                            <>
                              <div className="text-slate-200">{i.person ?? "Sin asignar"}</div>
                              <div className="font-mono text-xs text-slate-500">{i.uid}</div>
                            </>
                          ) : (
                            <span className="text-slate-600">—</span>
                          )}
                        </td>
                        <td className="pr-4 text-slate-300">{userLabel(i)}</td>
                        <td className="text-slate-400 max-w-md break-words">{i.details}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between mt-4">
            <button onClick={() => fetchLogs(page - 1, filters)} disabled={page <= 1 || loading} className="px-3 py-1.5 text-sm bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-md">
              ← Anterior
            </button>
            <span className="text-sm text-slate-500">Página {page} de {pages}</span>
            <button onClick={() => fetchLogs(page + 1, filters)} disabled={page >= pages || loading} className="px-3 py-1.5 text-sm bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-md">
              Siguiente →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}