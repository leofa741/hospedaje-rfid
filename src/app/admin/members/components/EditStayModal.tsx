// app/admin/members/components/EditStayModal.tsx
"use client";

import { useState } from "react";
import Swal from "sweetalert2";
import { authFetch } from "@/app/admin/payments/utils/api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

interface EditStayModalProps {
  member: any;
  onClose: () => void;
  onSuccess: () => void;
}

// Argentina es UTC-3 todo el año.
// De ISO (UTC) a "YYYY-MM-DDTHH:mm" para el campo datetime-local:
const toInput = (iso?: string | null) =>
  iso ? new Date(new Date(iso).getTime() - 3 * 60 * 60 * 1000).toISOString().slice(0, 16) : "";
// Y de vuelta, fijando la zona de Argentina:
const toIso = (v: string) => `${v}:00-03:00`;

export default function EditStayModal({ member, onClose, onSuccess }: EditStayModalProps) {
  const [validFrom, setValidFrom] = useState(toInput(member.validFrom));
  const [validUntil, setValidUntil] = useState(toInput(member.validUntil));
  const [accessType, setAccessType] = useState<"paid" | "courtesy" | "promo">(member.accessType ?? "paid");
  const [accessNote, setAccessNote] = useState(member.accessNote ?? "");
  const [saving, setSaving] = useState(false);

  const showError = (text: string) =>
    Swal.fire({
      icon: "error", title: "Error", text,
      background: "#0f172a", color: "#f1f5f9", confirmButtonColor: "#ef4444", confirmButtonText: "Aceptar",
    });

  // Extiende la salida (late check-out, un día más...). Si no hay salida, no hace nada.
  const extendUntil = (ms: number) => {
    if (!validUntil) return;
    setValidUntil(toInput(new Date(new Date(toIso(validUntil)).getTime() + ms).toISOString()));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validFrom && validUntil && validUntil <= validFrom) {
      showError("La salida debe ser posterior a la entrada");
      return;
    }
    if (accessType !== "paid" && !accessNote.trim()) {
      showError("Indique el motivo de la cortesía o promoción");
      return;
    }
    setSaving(true);
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/members/${member._id}/stay`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          validFrom: validFrom ? toIso(validFrom) : null,
          validUntil: validUntil ? toIso(validUntil) : null,
          accessType,
          accessNote: accessNote.trim() || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const m = err.message;
        throw new Error(Array.isArray(m) ? m.join(", ") : m || "No se pudo actualizar la estadía");
      }
      const data = await res.json();
      await Swal.fire({
        icon: "success",
        title: data.changed ? "Estadía actualizada" : "Sin cambios",
        background: "#0f172a", color: "#f1f5f9", confirmButtonColor: "#2563eb", confirmButtonText: "Aceptar",
      });
      onSuccess();
      onClose();
    } catch (error: any) {
      showError(error.message || "No se pudo actualizar la estadía");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-colors";
  const labelClass = "block text-sm font-medium text-slate-400 mb-1.5";

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-lg w-full max-w-lg shadow-xl">
        <div className="flex justify-between items-center p-5 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Editar estadía</h2>
            <p className="text-sm text-slate-400">
              {member.nombre} {member.apellido} • Tarjeta {member.rfidTag}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-200 text-2xl leading-none" aria-label="Cerrar">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Entrada</label>
              <input type="datetime-local" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Salida</label>
              <input type="datetime-local" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className={inputClass} />
              <div className="flex gap-2 mt-2">
                <button type="button" onClick={() => extendUntil(2 * 60 * 60 * 1000)} disabled={!validUntil}
                  className="px-2 py-1 text-xs bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded">
                  +2 h
                </button>
                <button type="button" onClick={() => extendUntil(24 * 60 * 60 * 1000)} disabled={!validUntil}
                  className="px-2 py-1 text-xs bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded">
                  +1 día
                </button>
              </div>
            </div>
          </div>
          {!validUntil && <p className="text-xs text-amber-500">Sin fecha de salida, la tarjeta no vence.</p>}

          <div>
            <label className={labelClass}>Tipo de habilitación</label>
            <select value={accessType} onChange={(e) => setAccessType(e.target.value as "paid" | "courtesy" | "promo")} className={inputClass}>
              <option value="paid">Pagada</option>
              <option value="courtesy">Cortesía del dueño</option>
              <option value="promo">Promoción / agencia</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Motivo {accessType !== "paid" && "(obligatorio)"}</label>
            <input type="text" value={accessNote} onChange={(e) => setAccessNote(e.target.value)} maxLength={200}
              placeholder='Ej: "Obsequio del dueño" o "Agencia X, código 123"' className={inputClass} />
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-800">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-md transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-md transition-colors">
              {saving ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}