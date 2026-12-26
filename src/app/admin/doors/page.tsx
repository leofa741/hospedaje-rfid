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
                  <button
                    onClick={() => toggleActive(d)}
                    className={`px-3 py-1 text-xs rounded border ${d.active ? "border-slate-700 text-slate-300 hover:bg-slate-800" : "border-green-800 text-green-400 hover:bg-green-900/20"}`}
                  >
                    {d.active ? "Desactivar" : "Activar"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}