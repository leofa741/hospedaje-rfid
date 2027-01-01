// app/admin/members/page.tsx
"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { authFetch } from "@/app/admin/payments/utils/api";
import EditStayModal from "./components/EditStayModal";
import EditDoorsModal from "./components/EditDoorsModal";   // ← NUEVO
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export default function MembersPage() {
  const [form, setForm] = useState({
    nombre: "",
    apellido: "",
    dni: "",
    email: "",
    telefono: "",
    direccion: "",
    localidad: "",
    ciudad: "Buenos Aires",
    provincia: "Buenos Aires",
    postalCode: "",
    userId: "admin-test",
  });
  const [memberId, setMemberId] = useState("");
  const [rfidTag, setRfidTag] = useState("");
  const [newRfidTag, setNewRfidTag] = useState("");
  const [response, setResponse] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [selectedDoors, setSelectedDoors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastScanTime, setLastScanTime] = useState<Date | null>(null);

  const [validFrom, setValidFrom] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [accessType, setAccessType] = useState<"paid" | "courtesy" | "promo">("paid");
  const [accessNote, setAccessNote] = useState("");
  const [paymentConfirmed, setPaymentConfirmed] = useState(true);
  const [editStayOpen, setEditStayOpen] = useState(false);
  const [doors, setDoors] = useState<{ id: string; name: string; group: string }[]>([]);   // ← NUEVO
  const [editDoorsOpen, setEditDoorsOpen] = useState(false);   // ← NUEVO

  const toArgentinaIso = (v: string) => (v ? `${v}:00-03:00` : undefined);

  // Cargar lista de socios
  const fetchMembers = async () => {
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/members`);
      if (!res.ok) throw new Error("Error al obtener los socios");
      const data = await res.json();
      setMembers(data);
    } catch (error) {
      showErrorAlert("Error al cargar los socios");
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);


  // ← NUEVO: las puertas las define el backend
  const fetchDoors = async () => {
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/doors`);
      if (!res.ok) throw new Error();
      setDoors(await res.json());
    } catch {
      showErrorAlert("No se pudo cargar la lista de puertas");
    }
  };

  useEffect(() => {
    fetchDoors();
  }, []);

  // Crear nuevo socio
  const createMember = async () => {
    if (!form.nombre || !form.apellido || !form.dni) {
      showErrorAlert("Por favor complete todos los campos obligatorios");
      return;
    }
    setIsLoading(true);
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Error al crear el socio");
      const data = await res.json();
      setResponse(data);
      if (data?._id) {
        setMemberId(data._id);
        showSuccessAlert("Socio creado exitosamente");
        setForm({
          nombre: "",
          apellido: "",
          dni: "",
          email: "",
          telefono: "",
          direccion: "",
          localidad: "",
          ciudad: "Buenos Aires",
          provincia: "Buenos Aires",
          postalCode: "",
          userId: "admin-test",
        });
        fetchMembers();
      }
    } catch (error) {
      showErrorAlert("Error al crear el socio");
    } finally {
      setIsLoading(false);
    }
  };

  const assignRfid = async () => {
    if (!memberId || !rfidTag) {
      showErrorAlert("Seleccione un socio y espere el escaneo del RFID");
      return;
    }

    if (selectedDoors.length === 0) {                       // ← NUEVO
      showErrorAlert("Seleccione al menos una puerta");
      return;
    }
    // ← NUEVO: validaciones antes de enviar
    if (validFrom && validUntil && validUntil <= validFrom) {
      showErrorAlert("La salida debe ser posterior a la entrada");
      return;
    }
    if (accessType !== "paid" && !accessNote.trim()) {
      showErrorAlert("Indique el motivo de la cortesía o promoción");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`/api/uids/members/${memberId}/rfid`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rfidTag,
          allowedDoors: selectedDoors || [],
          validFrom: toArgentinaIso(validFrom),                                  // ← NUEVO
          validUntil: toArgentinaIso(validUntil),                                // ← NUEVO
          accessType,                                                            // ← NUEVO
          accessNote: accessNote.trim() || undefined,                            // ← NUEVO
          paymentConfirmed: accessType === "paid" ? paymentConfirmed : undefined, // ← NUEVO
        }),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Error al asignar RFID');
      }
      const data = await res.json();
      showSuccessAlert(`RFID asignado exitosamente: ${rfidTag}`);
      setRfidTag("");
      setSelectedDoors([]);
      setValidFrom("");                 // ← NUEVO (cinco reinicios)
      setValidUntil("");
      setAccessType("paid");
      setAccessNote("");
      setPaymentConfirmed(true);
      setResponse(data);
      fetchMembers(); // Recargar lista
    } catch (error: any) {
      console.error('Error al asignar RFID:', error);
      showErrorAlert(error.message || 'Error al asignar el RFID');
    } finally {
      setIsLoading(false);
    }
  };


  // Reemplazar RFID
  const replaceRfid = async () => {
    if (!memberId || !newRfidTag) {
      showErrorAlert("Seleccione un socio y escanee un nuevo tag RFID");
      return;
    }
    setIsLoading(true);
    try {
      const res = await authFetch(
        `${API_BASE_URL}/api/uid/members/${memberId}/rfid/replace`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            newRfidTag,
            allowedDoors: selectedDoors,
          }),
        }
      );
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Error en la petición");
      }
      const data = await res.json();
      setResponse(data);
      showSuccessAlert("RFID reemplazado exitosamente");
      setNewRfidTag("");
      setSelectedDoors([]);
      fetchMembers();
    } catch (error) {
      showErrorAlert("Error al reemplazar RFID");
    } finally {
      setIsLoading(false);
    }
  };

  // Escuchar último UID escaneado
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await authFetch(`${API_BASE_URL}/api/uid/last`);
        const data = await res.json();
        const uid = data?.uid || data?.lastUid || data?.tag || data?.rfidTag;

        if (uid) {
          setRfidTag(uid);
          setNewRfidTag(uid);
          setLastScanTime(new Date());
        }
      } catch (err) {
        console.error("Error fetching last UID:", err);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // SweetAlert2 Functions (Limpio y sin efectos pesados)
  const showSuccessAlert = (message: string) => {
    Swal.fire({
      icon: "success",
      title: "Operación Exitosa",
      text: message,
      background: "#0f172a",
      color: "#f1f5f9",
      confirmButtonColor: "#2563eb",
      confirmButtonText: "Aceptar",
    });
  };

  const showErrorAlert = (message: string) => {
    Swal.fire({
      icon: "error",
      title: "Error",
      text: message,
      background: "#0f172a",
      color: "#f1f5f9",
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Aceptar",
    });
  };

  const formatTimeSinceScan = () => {
    if (!lastScanTime) return "";
    const now = new Date();
    const diff = now.getTime() - lastScanTime.getTime();
    const seconds = Math.floor(diff / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ${seconds % 60}s`;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      minimumFractionDigits: 2,
    }).format(amount);
  };
  const selectedMember = members.find((m) => m._id === memberId);
  // ← NUEVO: ayudas para mostrar la estadía (siempre en hora de Argentina)
  const fmtAr = (d?: string | null) =>
    d
      ? new Date(d).toLocaleString('es-AR', {
        timeZone: 'America/Argentina/Buenos_Aires',
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      })
      : 'sin límite';

  const accessTypeLabel: Record<string, string> = {
    paid: 'Pagada',
    courtesy: 'Cortesía',
    promo: 'Promoción / agencia',
  };

  const stayStatus = (m: any): { label: string; cls: string } | null => {
    if (!m?.rfidTag) return null;
    if (m.accessEnabled === false) return { label: 'Deshabilitada', cls: 'text-red-400' };
    const now = Date.now();
    if (m.validFrom && now < new Date(m.validFrom).getTime()) return { label: 'Próxima', cls: 'text-amber-400' };
    if (m.validUntil && now > new Date(m.validUntil).getTime()) return { label: 'Vencida', cls: 'text-red-400' };
    return { label: 'Vigente', cls: 'text-green-400' };
  };

  const stay = selectedMember ? stayStatus(selectedMember) : null;

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-8 text-slate-200">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-100">
              ELITE FITNESS CLUB VACACIONAL
            </h1>
            <p className="text-slate-400 mt-1">Gestión de Socios</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
              <span className="text-sm font-medium text-slate-300">Sistema Online</span>
            </div>
            {lastScanTime && (
              <div className="text-sm text-slate-500">
                Último escaneo: {formatTimeSinceScan()}
              </div>
            )}
          </div>
        </div>
        <Link
          href="/admin/uids"
          className="inline-flex items-center text-slate-400 hover:text-slate-200 transition-colors text-sm"
        >
          <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Volver a Panel de Administración
        </Link>
        <Link href="/admin/staff" className="ml-4 text-sm text-slate-400 hover:text-slate-200">Personal</Link>.
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Crear Socio */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-md bg-amber-600 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-slate-100">Crear Nuevo Socio</h2>
          </div>

          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {["nombre", "apellido", "dni", "email", "telefono"].map((field) => (
                <div key={field}>
                  <label className="block text-sm font-medium text-slate-400 mb-1.5 capitalize">
                    {field} {["nombre", "apellido", "dni"].includes(field) && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type={field === "email" ? "email" : field === "telefono" ? "tel" : "text"}
                    placeholder={`Ingrese ${field}`}
                    value={(form as any)[field]}
                    onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-600 focus:border-transparent transition-all"
                  />
                </div>
              ))}
            </div>

            {/* Sección de Dirección */}
            <div className="p-4 bg-slate-950/50 rounded-md border border-slate-800">
              <h3 className="font-medium text-slate-200 mb-4 flex items-center gap-2">
                <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Dirección Fiscal
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {["direccion", "localidad", "ciudad", "provincia", "postalCode"].map((field) => (
                  <div key={field} className={field === "postalCode" ? "md:col-span-2" : ""}>
                    <label className="block text-sm font-medium text-slate-400 mb-1.5 capitalize">
                      {field === "direccion" ? "Calle y Número" : field === "postalCode" ? "Código Postal" : field}
                    </label>
                    <input
                      type="text"
                      value={(form as any)[field]}
                      onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-600 focus:border-transparent transition-all"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={createMember}
              disabled={isLoading}
              className="w-full px-4 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-800 disabled:opacity-50 text-white font-medium rounded-md transition-colors flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Creando Socio...
                </>
              ) : (
                "Crear Socio"
              )}
            </button>
          </div>
        </div>

        {/* Asignar/Reemplazar RFID */}
        <div className="space-y-6">
          {/* Asignar RFID */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-md bg-blue-600 flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-slate-100">Asignar RFID</h2>
            </div>

            {/* ← NUEVO: socio al que se asigna la tarjeta */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gold-400 mb-2">
                Socio al que se asigna la tarjeta
              </label>
              <select
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="premium-input w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white transition-all appearance-none"
              >
                <option value="" className="bg-gray-900 text-gray-400">
                  Seleccione un socio...
                </option>
                {members.map((m) => (
                  <option key={m._id} value={m._id} className="bg-gray-900 text-white">
                    {m.nombre} {m.apellido} - DNI: {m.dni}
                    {m.rfidTag ? " (ya tiene tarjeta)" : ""}
                  </option>
                ))}
              </select>

              {selectedMember && (
                <div className="mt-3 p-3 rounded-lg bg-gray-800/30 border border-gold-500/20 text-sm">
                  <div className="text-white font-semibold">
                    Asignando a: {selectedMember.nombre} {selectedMember.apellido}
                  </div>
                  <div className="text-gray-400">
                    DNI: {selectedMember.dni}
                    {selectedMember.telefono ? ` • Tel: ${selectedMember.telefono}` : ""}
                  </div>
                  {selectedMember.rfidTag && (
                    <div className="text-yellow-400 mt-1">
                      ⚠️ Ya tiene la tarjeta {selectedMember.rfidTag}. Para cambiarla usá "Reemplazar RFID".
                      {selectedMember.rfidTag && (
                        <div className="mt-2 text-xs text-gray-400">
                          <span className={stay?.cls}>{stay?.label}</span>
                          {' • '}Tipo: {accessTypeLabel[selectedMember.accessType] ?? 'Pagada'}
                          {' • '}Entrada: {fmtAr(selectedMember.validFrom)}
                          {' • '}Salida: {fmtAr(selectedMember.validUntil)}
                          {selectedMember.accessNote ? ` • Motivo: ${selectedMember.accessNote}` : ''}
                        </div>
                      )}

                      {selectedMember.rfidTag && (
                        <button
                          type="button"
                          onClick={() => setEditStayOpen(true)}
                          className="mt-2 text-xs text-blue-400 hover:text-blue-300 underline"
                        >
                          Editar estadía
                        </button>
                        
                      )}
                                        {selectedMember.rfidTag && (
                    <button
                      type="button"
                      onClick={() => setEditDoorsOpen(true)}
                      className="mt-2 ml-3 text-xs text-blue-400 hover:text-blue-300 underline"
                    >
                      Editar puertas
                    </button>
                  )}



                    </div>

                  )}
                </div>
              )}
            </div>

            <div className="mb-5">
              <label className="block text-sm font-medium text-slate-400 mb-1.5">UID Detectado</label>
              <div className="relative">
                <input
                  type="text"
                  value={rfidTag || "Esperando escaneo..."}
                  readOnly
                  className={`w-full px-3 py-2 bg-slate-950 border rounded-md font-mono text-sm transition-all ${rfidTag ? "border-green-600 text-green-400" : "border-slate-700 text-slate-500"}`}
                />
                {rfidTag && <div className="absolute right-3 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-green-500"></div>}
              </div>
            </div>

            <div className="mb-5">
              
              <div className="mb-5">
                <label className="block text-sm font-medium text-slate-400 mb-2">Puertas Habilitadas</label>
                {Array.from(new Set(doors.map((d) => d.group))).map((group) => (
                  <div key={group} className="mb-3">
                    <div className="text-xs uppercase tracking-wider text-slate-500 mb-1.5">{group}</div>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {doors.filter((d) => d.group === group).map((door) => (
                        <label
                          key={door.id}
                          onClick={() => setSelectedDoors((prev) => prev.includes(door.id) ? prev.filter((d) => d !== door.id) : [...prev, door.id])}
                          className={`flex items-center gap-3 p-3 rounded-md border cursor-pointer transition-colors ${selectedDoors.includes(door.id) ? "bg-amber-900/20 border-amber-700/50" : "bg-slate-950 border-slate-800 hover:border-slate-700"}`}
                        >
                          <div className={`w-4 h-4 rounded border flex items-center justify-center ${selectedDoors.includes(door.id) ? "border-amber-500 bg-amber-500" : "border-slate-600"}`}>
                            {selectedDoors.includes(door.id) && <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                          </div>
                          <span className="text-sm text-slate-300">{door.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ← NUEVO: estadía */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-slate-400 mb-2">Estadía</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Entrada</label>
                  <input
                    type="datetime-local"
                    value={validFrom}
                    onChange={(e) => setValidFrom(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Salida</label>
                  <input
                    type="datetime-local"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>
              </div>
              {!validUntil && (
                <p className="text-xs text-amber-500 mt-2">Sin fecha de salida, la tarjeta no vence.llenar campos de fecha y hora</p>
              )}

              <div className="mt-3">
                <label className="block text-xs text-slate-500 mb-1">Tipo de habilitación</label>
                <select
                  value={accessType}
                  onChange={(e) => setAccessType(e.target.value as "paid" | "courtesy" | "promo")}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                >
                  <option value="paid">Pagada</option>
                  <option value="courtesy">Cortesía del dueño</option>
                  <option value="promo">Promoción / agencia</option>
                </select>
              </div>

              {accessType === "paid" ? (
                <label className="flex items-center gap-2 mt-3 text-sm text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={paymentConfirmed}
                    onChange={(e) => setPaymentConfirmed(e.target.checked)}
                  />
                  Pago recibido (si no, la tarjeta queda deshabilitada hasta activarla)
                </label>
              ) : (
                <div className="mt-3">
                  <label className="block text-xs text-slate-500 mb-1">Motivo (obligatorio)</label>
                  <input
                    type="text"
                    value={accessNote}
                    onChange={(e) => setAccessNote(e.target.value)}
                    placeholder='Ej: "Obsequio del dueño" o "Agencia X, código 123"'
                    maxLength={200}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>
              )}
            </div>

            <button
              onClick={assignRfid}
              disabled={!memberId || !rfidTag || isLoading}
              className="w-full px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-medium rounded-md transition-colors flex items-center justify-center gap-2"
            >
              {isLoading ? "Asignando..." : "Asignar Acceso"}
            </button>
          </div>



          {/* Reemplazar RFID */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-md bg-purple-600 flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-slate-100">Reemplazar RFID</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1.5">Seleccionar Socio</label>
                <select
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                >
                  <option value="">Seleccione un socio...</option>
                  {members.map((m) => (
                    <option key={m._id} value={m._id}>{m.nombre} {m.apellido} - DNI: {m.dni}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1.5">Nuevo UID del Tag</label>
                <input
                  type="text"
                  placeholder="Escaneé el nuevo tag RFID"
                  value={newRfidTag}
                  onChange={(e) => setNewRfidTag(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                />
              </div>
              <button
                onClick={replaceRfid}
                disabled={!memberId || !newRfidTag || isLoading}
                className="w-full px-4 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-medium rounded-md transition-colors flex items-center justify-center gap-2"
              >
                {isLoading ? "Reemplazando..." : "Reemplazar Tag"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Response Section */}
      {response && (
        <div className="max-w-7xl mx-auto mt-8">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-md bg-green-600 flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-100">Operación Exitosa</h3>
                  <p className="text-sm text-slate-400">Socio creado/actualizado correctamente</p>
                </div>
              </div>
              <button onClick={() => setResponse(null)} className="text-slate-400 hover:text-slate-200 p-1">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="bg-slate-950 rounded-lg p-5 border border-slate-800 mb-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-md bg-slate-800 flex items-center justify-center text-xl font-bold text-slate-200">
                    {response.nombre?.charAt(0)}{response.apellido?.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-lg font-semibold text-slate-100">{response.nombre} {response.apellido}</h4>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-sm">
                      <span className="text-slate-400">DNI: <span className="text-slate-200">{response.dni}</span></span>
                      {response.rfidTag && (
                        <span className="text-slate-400">RFID: <span className="text-blue-400 font-mono">{response.rfidTag}</span></span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-left md:text-right">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium border ${response.paymentStatus === 'active' ? 'bg-green-900/30 text-green-400 border-green-800' :
                    response.paymentStatus === 'overdue' ? 'bg-red-900/30 text-red-400 border-red-800' :
                      'bg-yellow-900/30 text-yellow-400 border-yellow-800'
                    }`}>
                    {response.paymentStatus === 'active' ? 'Activo' : response.paymentStatus === 'overdue' ? 'Vencido' : 'Pendiente'}
                  </span>
                  <div className="mt-2 text-sm text-slate-500">
                    Cuota: <span className="text-slate-300">{formatCurrency(response.monthlyFee || 5000)}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="p-3 bg-slate-900 rounded-md border border-slate-800">
                  <h5 className="font-medium text-amber-500 mb-2">Datos Personales</h5>
                  {response.telefono && <div className="text-slate-400 mb-1">Tel: <span className="text-slate-200">{response.telefono}</span></div>}
                  {response.email && <div className="text-slate-400 break-all">Email: <span className="text-slate-200">{response.email}</span></div>}
                </div>
                <div className="p-3 bg-slate-900 rounded-md border border-slate-800">
                  <h5 className="font-medium text-amber-500 mb-2">Dirección</h5>
                  {response.direccion && <div className="text-slate-200 mb-1">{response.direccion}</div>}
                  <div className="text-slate-400">
                    {response.localidad && `${response.localidad}, `}
                    {response.ciudad || 'Buenos Aires'}, {response.provincia || 'Buenos Aires'}
                  </div>
                  {response.postalCode && <div className="text-slate-400 mt-1">CP: {response.postalCode}</div>}
                </div>
                <div className="p-3 bg-slate-900 rounded-md border border-slate-800">
                  <h5 className="font-medium text-amber-500 mb-2">Sistema</h5>
                  <div className="text-slate-400 mb-1 font-mono text-xs break-all">ID: {response._id}</div>
                  <div className="text-slate-400">Creado: {new Date(response.createdAt).toLocaleDateString('es-AR')}</div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-800">
                <button
                  onClick={() => {
                    Swal.fire({
                      title: 'Datos Completos (JSON)',
                      html: `<pre class="bg-slate-950 p-4 rounded-md text-xs text-slate-300 max-h-96 overflow-auto text-left">${JSON.stringify(response, null, 2)}</pre>`,
                      background: '#0f172a',
                      color: '#f1f5f9',
                      confirmButtonColor: '#2563eb',
                      confirmButtonText: 'Cerrar',
                      width: '80%',
                    });
                  }}
                  className="text-sm text-slate-400 hover:text-slate-200 flex items-center gap-1.5 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                  </svg>
                  Ver JSON completo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editStayOpen && selectedMember && (
        <EditStayModal
          member={selectedMember}
          onClose={() => setEditStayOpen(false)}
          onSuccess={fetchMembers}
        />
      )}

            {editDoorsOpen && selectedMember && (
        <EditDoorsModal
          member={selectedMember}
          doors={doors}
          onClose={() => setEditDoorsOpen(false)}
          onSuccess={fetchMembers}
        />
      )}

    </div>
  );
}