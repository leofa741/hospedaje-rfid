// app/admin/members/components/EditDoorsModal.tsx
"use client";

import { useState } from "react";
import Swal from "sweetalert2";
import { authFetch } from "@/app/admin/payments/utils/api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

interface Door {
  id: string;
  name: string;
  group: string;
}

interface EditDoorsModalProps {
  member: any;
  doors: Door[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditDoorsModal({ member, doors, onClose, onSuccess }: EditDoorsModalProps) {
  const [selected, setSelected] = useState<string[]>(member.allowedDoors ?? []);
  const [saving, setSaving] = useState(false);

  // Puertas que la tarjeta ya tiene pero que hoy no figuran como activas: se muestran para poder quitarlas
  const known = new Set(doors.map((d) => d.id));
  const extra: Door[] = (member.allowedDoors ?? [])
    .filter((id: string) => !known.has(id))
    .map((id: string) => ({ id, name: `${id} (inactiva)`, group: "Otras" }));
  const allDoors = [...doors, ...extra];
  const groups = Array.from(new Set(allDoors.map((d) => d.group)));

  const showError = (text: string) =>
    Swal.fire({
      icon: "error", title: "Error", text,
      background: "#0f172a", color: "#f1f5f9", confirmButtonColor: "#ef4444", confirmButtonText: "Aceptar",
    });

  const toggleDoor = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]));

  const toggleGroup = (group: string) => {
    const ids = allDoors.filter((d) => d.group === group).map((d) => d.id);
    const allOn = ids.every((id) => selected.includes(id));
    setSelected((prev) => (allOn ? prev.filter((id) => !ids.includes(id)) : Array.from(new Set([...prev, ...ids]))));
  };

  const save = async () => {
    if (selected.length === 0) {
      showError("Seleccione al menos una puerta");
      return;
    }
    setSaving(true);
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/members/${member._id}/doors`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allowedDoors: selected }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const m = err.message;
        throw new Error(Array.isArray(m) ? m.join(", ") : m || "No se pudieron actualizar las puertas");
      }
      const data = await res.json();
      await Swal.fire({
        icon: "success",
        title: data.changed ? "Puertas actualizadas" : "Sin cambios",
        background: "#0f172a", color: "#f1f5f9", confirmButtonColor: "#2563eb", confirmButtonText: "Aceptar",
      });
      onSuccess();
      onClose();
    } catch (e: any) {
      showError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-lg w-full max-w-2xl flex flex-col max-h-[90vh] shadow-xl">
        <div className="flex justify-between items-center p-5 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Editar puertas</h2>
            <p className="text-sm text-slate-400">
              {member.nombre} {member.apellido} • Tarjeta {member.rfidTag}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-200 text-2xl leading-none" aria-label="Cerrar">
            ×
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {groups.map((group) => (
            <div key={group} className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs uppercase tracking-wider text-slate-500">{group}</span>
                <button type="button" onClick={() => toggleGroup(group)} className="text-xs text-blue-400 hover:text-blue-300 underline">
                  Marcar / desmarcar todas
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {allDoors.filter((d) => d.group === group).map((door) => (
                  <label
                    key={door.id}
                    onClick={() => toggleDoor(door.id)}
                    className={`flex items-center gap-3 p-2.5 rounded-md border cursor-pointer transition-colors ${selected.includes(door.id) ? "bg-amber-900/20 border-amber-700/50" : "bg-slate-950 border-slate-800 hover:border-slate-700"}`}
                  >
                    <div className={`w-4 h-4 rounded border flex items-center justify-center ${selected.includes(door.id) ? "border-amber-500 bg-amber-500" : "border-slate-600"}`}>
                      {selected.includes(door.id) && (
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

        <div className="flex flex-col sm:flex-row gap-3 p-5 border-t border-slate-800">
          <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-md transition-colors">
            Cancelar
          </button>
          <button type="button" onClick={save} disabled={saving} className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-md transition-colors">
            {saving ? "Guardando..." : `Guardar (${selected.length} puertas)`}
          </button>
        </div>
      </div>
    </div>
  );
}