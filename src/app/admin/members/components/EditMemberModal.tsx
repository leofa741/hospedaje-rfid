// app/admin/members/components/EditMemberModal.tsx
"use client";

import { useState } from "react";
import Swal from "sweetalert2";
import { authFetch } from "@/app/admin/payments/utils/api";

interface EditMemberModalProps {
    member: any;
    onClose: () => void;
    onSuccess: () => void;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export default function EditMemberModal({ member, onClose, onSuccess }: EditMemberModalProps) {
    const [formData, setFormData] = useState({
        nombre: member.nombre || '',
        apellido: member.apellido || '',
        dni: member.dni || '',
        telefono: member.telefono || '',
        email: member.email || '',
        direccion: member.direccion || '',
        localidad: member.localidad || '',
        ciudad: member.ciudad || 'Buenos Aires',
        provincia: member.provincia || 'Buenos Aires',
        postalCode: member.postalCode || '',
        monthlyFee: member.monthlyFee || 5000,
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            const res = await authFetch(`${API_BASE_URL}/api/uid/members/${member._id}`, {   
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            if (!res.ok) throw new Error('Error al actualizar socio');

            Swal.fire({
                icon: 'success',
                title: 'Socio actualizado',
                text: 'La información del socio se actualizó correctamente',
                background: '#0f172a',
                color: '#f1f5f9',
                confirmButtonColor: '#2563eb',
                confirmButtonText: 'Aceptar',
            });

            onSuccess();
            onClose();
        } catch (error) {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'No se pudo actualizar el socio',
                background: '#0f172a',
                color: '#f1f5f9',
                confirmButtonColor: '#ef4444',
                confirmButtonText: 'Aceptar',
            });
        }
    };

    // Clase reutilizable para los inputs para mantener consistencia y limpieza
    const inputClass = "w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-colors";
    const labelClass = "block text-sm font-medium text-slate-400 mb-1.5";

    return (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-lg w-full max-w-2xl flex flex-col max-h-[90vh] shadow-xl">
                
                {/* Header del Modal */}
                <div className="flex justify-between items-center p-5 border-b border-slate-800 flex-shrink-0">
                    <h2 className="text-lg font-semibold text-slate-100">
                        Editar Socio
                    </h2>
                    <button 
                        onClick={onClose} 
                        className="text-slate-400 hover:text-slate-200 hover:bg-slate-800 p-1.5 rounded-md transition-colors"
                        aria-label="Cerrar"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Formulario con scroll interno */}
                <form onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto flex-1">
                    
                    {/* Datos personales */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>Nombre *</label>
                            <input
                                type="text"
                                value={formData.nombre}
                                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                                className={inputClass}
                                required
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Apellido *</label>
                            <input
                                type="text"
                                value={formData.apellido}
                                onChange={(e) => setFormData({ ...formData, apellido: e.target.value })}
                                className={inputClass}
                                required
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>DNI *</label>
                            <input
                                type="text"
                                value={formData.dni}
                                onChange={(e) => setFormData({ ...formData, dni: e.target.value })}
                                className={inputClass}
                                required
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Teléfono</label>
                            <input
                                type="text"
                                value={formData.telefono}
                                onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                                className={inputClass}
                                placeholder="11-4567-8901"
                            />
                        </div>
                    </div>

                    <div>
                        <label className={labelClass}>Email</label>
                        <input
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className={inputClass}
                            placeholder="ejemplo@email.com"
                        />
                    </div>

                    {/* Sección de Dirección */}
                    <div className="p-4 bg-slate-950/50 rounded-md border border-slate-800">
                        <h3 className="font-medium text-slate-200 mb-4 flex items-center gap-2">
                            <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            Dirección
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className={labelClass}>Calle y Número</label>
                                <input
                                    type="text"
                                    value={formData.direccion}
                                    onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                                    className={inputClass}
                                    placeholder="Av. Corrientes 1234"
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Localidad</label>
                                <input
                                    type="text"
                                    value={formData.localidad}
                                    onChange={(e) => setFormData({ ...formData, localidad: e.target.value })}
                                    className={inputClass}
                                    placeholder="Palermo"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                            <div>
                                <label className={labelClass}>Ciudad</label>
                                <input
                                    type="text"
                                    value={formData.ciudad}
                                    onChange={(e) => setFormData({ ...formData, ciudad: e.target.value })}
                                    className={inputClass}
                                    placeholder="Buenos Aires"
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Provincia</label>
                                <input
                                    type="text"
                                    value={formData.provincia}
                                    onChange={(e) => setFormData({ ...formData, provincia: e.target.value })}
                                    className={inputClass}
                                    placeholder="Buenos Aires"
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Código Postal</label>
                                <input
                                    type="text"
                                    value={formData.postalCode}
                                    onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                                    className={inputClass}
                                    placeholder="C1425ABC"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Cuota mensual */}
                    <div>
                        <label className={labelClass}>Cuota Mensual (ARS)</label>
                        <input
                            type="number"
                            value={formData.monthlyFee}
                            onChange={(e) => setFormData({ ...formData, monthlyFee: parseFloat(e.target.value) || 0 })}
                            className={inputClass}
                            step="0.01"
                            min="0"
                        />
                    </div>

                    {/* Botones de acción */}
                    <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-800">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-md transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md transition-colors"
                        >
                            Guardar Cambios
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}