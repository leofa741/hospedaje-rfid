// app/admin/staff/page.tsx
"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { authFetch } from "@/app/admin/payments/utils/api";
import EditDoorsModal from "../members/components/EditDoorsModal";   // ← NUEVO

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

interface Door {
  id: string;
  name: string;
  group: string;
}

export default function StaffPage() {
  const [staff, setStaff] = useState<any[]>([]);
  const [doors, setDoors] = useState<Door[]>([]);
  const [form, setForm] = useState({ nombre: "", apellido: "", dni: "", telefono: "" });
  const [personId, setPersonId] = useState("");
  const [cargo, setCargo] = useState("");
  const [rfidTag, setRfidTag] = useState("");
  const [selectedDoors, setSelectedDoors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const lastSeen = useRef<string | null>(null);
  const [editing, setEditing] = useState<any | null>(null);   // ← NUEVO

  const alertBase = { background: "#0f172a", color: "#f1f5f9", confirmButtonText: "Aceptar" };
  const showError = (text: string) =>
    Swal.fire({ icon: "error", title: "Error", text, ...alertBase, confirmButtonColor: "#ef4444" });
  const showOk = (text: string) =>
    Swal.fire({ icon: "success", title: "Listo", text, ...alertBase, confirmButtonColor: "#2563eb" });

  const readError = async (res: Response, fallback: string) => {
    const err = await res.json().catch(() => ({}));
    const m = err.message ?? err.error;
    return Array.isArray(m) ? m.join(", ") : m || fallback;
  };

  const loadStaff = async () => {
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/members?kind=staff`);
      if (!res.ok) throw new Error();
      setStaff(await res.json());
    } catch {
      showError("No se pudo cargar el personal");
    }
  };

  const loadDoors = async () => {
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/doors`);
      if (!res.ok) throw new Error();
      setDoors(await res.json());
    } catch {
      showError("No se pudo cargar la lista de puertas");
    }
  };

  useEffect(() => {
    loadStaff();
    loadDoors();
  }, []);

  // Último UID escaneado: solo se completa con tarjetas pasadas DESPUÉS de abrir la pantalla
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await authFetch(`${API_BASE_URL}/api/uid/last`);
        if (!res.ok) return;
        const uid = (await res.json())?.uid;
        if (lastSeen.current === null) {
          lastSeen.current = uid ?? "";
          return;
        }
        if (uid && uid !== lastSeen.current) {
          lastSeen.current = uid;
          setRfidTag(uid);
        }
      } catch {
        /* se reintenta en el próximo ciclo */
      }
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const createPerson = async () => {
    if (!form.nombre.trim() || !form.apellido.trim() || !form.dni.trim()) {
      showError("Complete nombre, apellido y DNI");
      return;
    }
    setSaving(true);
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: form.nombre.trim(),
          apellido: form.apellido.trim(),
          dni: form.dni.trim(),
          telefono: form.telefono.trim() || undefined,
          kind: "staff",
        }),
      });
      if (!res.ok) throw new Error(await readError(res, "No se pudo crear la persona"));
      const data = await res.json();
      setForm({ nombre: "", apellido: "", dni: "", telefono: "" });
      setPersonId(data._id);
      await loadStaff();
    } catch (e: any) {
      showError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const assignCard = async () => {
    if (!personId || !rfidTag) {
      showError("Elija a la persona y pase su tarjeta por el lector");
      return;
    }
    if (!cargo.trim()) {
      showError("Indique el cargo (por ejemplo: Limpieza)");
      return;
    }
    if (selectedDoors.length === 0) {
      showError("Seleccione al menos una puerta");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/uids/members/${personId}/rfid`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rfidTag,
          allowedDoors: selectedDoors,
          accessType: "staff",
          accessNote: cargo.trim(),
        }),
      });
      if (!res.ok) throw new Error(await readError(res, "No se pudo asignar la tarjeta"));
      await showOk(`Tarjeta ${rfidTag} asignada`);
      setRfidTag("");
      setSelectedDoors([]);
      setCargo("");
      setPersonId("");
      await loadStaff();
    } catch (e: any) {
      showError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleAccess = async (m: any) => {
    try {
      const res = await fetch("/api/uids", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid: m.rfidTag, accessGranted: !m.accessEnabled }),
      });
      if (!res.ok) throw new Error(await readError(res, "No se pudo actualizar el acceso"));
      await loadStaff();
    } catch (e: any) {
      showError(e.message);
    }
  };

  const toggleDoor = (id: string) =>
    setSelectedDoors((prev) => (prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]));

  // Marca o desmarca todas las puertas de un grupo (por ejemplo, todas las habitaciones)
  const toggleGroup = (group: string) => {
    const ids = doors.filter((d) => d.group === group).map((d) => d.id);
    const allOn = ids.every((id) => selectedDoors.includes(id));
    setSelectedDoors((prev) =>
      allOn ? prev.filter((id) => !ids.includes(id)) : Array.from(new Set([...prev, ...ids]))
    );
  };

  const groups = Array.from(new Set(doors.map((d) => d.group)));
  const withoutCard = staff.filter((m) => !m.rfidTag);
  const inputClass =
    "w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent";
  const labelClass = "block text-sm text-slate-400 mb-1.5";

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-8 text-slate-200">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-100">Personal del complejo</h1>
        <p className="text-slate-400 mt-1 mb-4">
          Tarjetas sin fecha de vencimiento ni pago: limpieza, camareras, mantenimiento.
        </p>
        <Link href="/admin/members" className="text-sm text-slate-400 hover:text-slate-200">
          ← Volver a Gestión de Socios
        </Link>

        {/* 1. Crear persona */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 my-6">
          <h2 className="text-lg font-semibold text-slate-100 mb-4">1. Nueva persona</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {(["nombre", "apellido", "dni", "telefono"] as const).map((f) => (
              <div key={f}>
                <label className={labelClass + " capitalize"}>{f === "dni" ? "DNI" : f}</label>
                <input
                  className={inputClass}
                  value={form[f]}
                  onChange={(e) => setForm({ ...form, [f]: e.target.value })}
                />
              </div>
            ))}
          </div>
          <button
            onClick={createPerson}
            disabled={saving}
            className="mt-4 px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-medium rounded-md transition-colors"
          >
            Crear persona
          </button>
        </div>

        {/* 2. Asignar tarjeta */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-slate-100 mb-4">2. Asignar tarjeta</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Persona (sin tarjeta)</label>
              <select className={inputClass} value={personId} onChange={(e) => setPersonId(e.target.value)}>
                <option value="">Seleccione...</option>
                {withoutCard.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.nombre} {m.apellido} - DNI {m.dni}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Cargo</label>
              <input className={inputClass} value={cargo} onChange={(e) => setCargo(e.target.value)} placeholder="Limpieza, Camarera, Mantenimiento" maxLength={200} />
            </div>
            <div>
              <label className={labelClass}>UID detectado</label>
              <input
                readOnly
                value={rfidTag || "Pase la tarjeta por el lector..."}
                className={`${inputClass} font-mono ${rfidTag ? "text-green-400 border-green-600" : "text-slate-500"}`}
              />
              <p className="text-xs text-slate-500 mt-1">Use el lector de recepción y que nadie más pase una tarjeta mientras tanto.</p>
            </div>
          </div>

          <div className="mt-5">
            <label className={labelClass}>Puertas que puede abrir</label>
            {groups.map((group) => (
              <div key={group} className="mb-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs uppercase tracking-wider text-slate-500">{group}</span>
                  <button type="button" onClick={() => toggleGroup(group)} className="text-xs text-blue-400 hover:text-blue-300 underline">
                    Marcar / desmarcar todas
                  </button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {doors.filter((d) => d.group === group).map((door) => (
                    <label
                      key={door.id}
                      onClick={() => toggleDoor(door.id)}
                      className={`flex items-center gap-3 p-2.5 rounded-md border cursor-pointer transition-colors ${selectedDoors.includes(door.id) ? "bg-amber-900/20 border-amber-700/50" : "bg-slate-950 border-slate-800 hover:border-slate-700"}`}
                    >
                      <div className={`w-4 h-4 rounded border flex items-center justify-center ${selectedDoors.includes(door.id) ? "border-amber-500 bg-amber-500" : "border-slate-600"}`}>
                        {selectedDoors.includes(door.id) && (
                          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                      <span className="text-sm text-slate-300">{door.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={assignCard}
            disabled={saving || !personId || !rfidTag}
            className="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-500 text-white font-medium rounded-md transition-colors"
          >
            {saving ? "Asignando..." : "Asignar tarjeta"}
          </button>
        </div>

        {/* 3. Lista */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
          <h2 className="text-lg font-semibold text-slate-100 mb-4">Personal registrado ({staff.length})</h2>
          {staff.length === 0 ? (
            <p className="text-slate-500">Todavía no hay personal cargado.</p>
          ) : (
            <div className="space-y-2">
              {staff.map((m) => (
                <div key={m._id} className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 bg-slate-950 border border-slate-800 rounded-md">
                  <div>
                    <div className="text-slate-100">
                      {m.nombre} {m.apellido} <span className="text-slate-500 text-sm">• DNI {m.dni}</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {m.rfidTag ? (
                        <>
                          {m.accessNote || "Sin cargo"} • {m.allowedDoors?.length ?? 0} puertas •{" "}
                          <span className="font-mono">{m.rfidTag}</span>
                        </>
                      ) : (
                        "Sin tarjeta asignada"
                      )}
                    </div>
                  </div>
                  {m.rfidTag && (
                    <div className="flex items-center gap-3">
                                              <button
                        onClick={() => setEditing(m)}
                        className="px-3 py-1 text-xs rounded border border-slate-700 text-slate-300 hover:bg-slate-800"
                      >
                        Editar puertas
                      </button>
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${m.accessEnabled ? "bg-green-900/30 text-green-400 border-green-800" : "bg-red-900/30 text-red-400 border-red-800"}`}>
                        {m.accessEnabled ? "Habilitada" : "Bloqueada"}
                      </span>
                      <button
                        onClick={() => toggleAccess(m)}
                        className="px-3 py-1 text-xs rounded border border-slate-700 text-slate-300 hover:bg-slate-800"
                      >
                        {m.accessEnabled ? "Bloquear" : "Habilitar"}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
            {editing && (
        <EditDoorsModal member={editing} doors={doors} onClose={() => setEditing(null)} onSuccess={loadStaff} />
      )}
    </div>
  );
}