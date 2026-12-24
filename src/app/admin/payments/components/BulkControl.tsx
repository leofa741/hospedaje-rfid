// app/admin/payments/components/BulkControl.tsx
"use client";

import { useState, useEffect } from "react";
import Swal from "sweetalert2";

interface BulkControlProps {
  selectedMembers: string[];
  setSelectedMembers: (ids: string[]) => void;
  filterStatus: "all" | "active" | "overdue";
  setFilterStatus: (status: "all" | "active" | "overdue") => void;
  generateInvoices: (customData?: {
    amount: number;
    description: string;
    serviceType: string;
    dueDate?: string;
  }) => Promise<void>;
  toggleAccess: (memberId: string, enable: boolean) => Promise<void>;
  members: any[]; // ✅ Necesario para calcular montos por socio
}

export default function BulkControl({
  selectedMembers,
  setSelectedMembers,
  filterStatus,
  setFilterStatus,
  generateInvoices,
  toggleAccess,
  members,
}: BulkControlProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  
  // Estado del formulario de facturación personalizada
  const [invoiceForm, setInvoiceForm] = useState({
    serviceType: "full_month", // full_month, personal_classes, three_times, pool, custom
    customAmount: "",
    customDescription: "",
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });

  // Calcular monto sugerido basado en socios seleccionados
  const getRecommendedAmount = () => {
    if (selectedMembers.length === 0) return 9800;
    
    const selectedMembersData = members.filter(m => 
      selectedMembers.includes(m._id)
    );
    
    // Si todos tienen el mismo monto, usar ese monto
    const uniqueAmounts = [...new Set(selectedMembersData.map(m => m.monthlyFee || 9800))];
    if (uniqueAmounts.length === 1) {
      return uniqueAmounts[0];
    }
    
    // Si montos diferentes, usar promedio
    const avg = selectedMembersData.reduce((sum, m) => sum + (m.monthlyFee || 9800), 0) / selectedMembersData.length;
    return Math.round(avg);
  };

  // Actualizar montos y descripciones cuando cambie el tipo de servicio
  useEffect(() => {
    const presets = {
      full_month: { 
        amount: getRecommendedAmount().toString(), 
        description: "Cuota mensual completa - Acceso total a instalaciones y actividades" 
      },
      personal_classes: { 
        amount: "15000", 
        description: "Clases personalizadas mensuales (4 sesiones individuales con entrenador)" 
      },
      three_times: { 
        amount: "7000", 
        description: "Acceso 3 veces por semana a todas las instalaciones" 
      },
      pool: { 
        amount: "5000", 
        description: "Acceso exclusivo a pileta y solarium" 
      },
      custom: { 
        amount: "", 
        description: "" 
      }
    };
    
    const preset = presets[invoiceForm.serviceType as keyof typeof presets];
    if (preset && invoiceForm.serviceType !== 'custom') {
      setInvoiceForm(prev => ({
        ...prev,
        customAmount: preset.amount,
        customDescription: preset.description
      }));
    }
  }, [invoiceForm.serviceType, selectedMembers, members]);

  // Manejar generación de facturas con datos personalizados
  const handleGenerateInvoices = async () => {
    if (selectedMembers.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "Seleccione socios",
        text: "Debe seleccionar al menos un socio para generar facturas",
        background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
        color: "#ffffff",
        confirmButtonColor: "#10b981",
      });
      return;
    }

    // Validar monto
    const amount = parseFloat(invoiceForm.customAmount);
    if (!amount || amount <= 0) {
      Swal.fire({
        icon: "error",
        title: "Monto inválido",
        text: "Ingrese un monto válido mayor a 0",
        background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
        color: "#ffffff",
        confirmButtonColor: "#dc2626",
      });
      return;
    }

    // Validar descripción
    if (!invoiceForm.customDescription.trim()) {
      Swal.fire({
        icon: "error",
        title: "Descripción requerida",
        text: "Ingrese una descripción del servicio",
        background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
        color: "#ffffff",
        confirmButtonColor: "#dc2626",
      });
      return;
    }

    // Confirmar generación
    const result = await Swal.fire({
      title: `¿Generar ${selectedMembers.length} factura${selectedMembers.length > 1 ? 's' : ''}?`,
      html: `
        <div style="text-align: left; line-height: 1.6;">
          <p><strong>Servicio:</strong> ${
            invoiceForm.serviceType === 'full_month' ? '✅ Mes completo' :
            invoiceForm.serviceType === 'personal_classes' ? '🧘 Clases personalizadas' :
            invoiceForm.serviceType === 'three_times' ? '🕒 3 veces por semana' :
            invoiceForm.serviceType === 'pool' ? '🏊 Pileta' : '✏️ Personalizado'
          }</p>
          <p><strong>Monto:</strong> $${amount.toLocaleString('es-AR')}</p>
          <p><strong>Descripción:</strong></p>
          <p style="background: rgba(255, 215, 0, 0.1); padding: 8px; border-radius: 6px; font-size: 0.9em;">
            ${invoiceForm.customDescription}
          </p>
          <p><strong>Vencimiento:</strong> ${new Date(invoiceForm.dueDate).toLocaleDateString('es-AR')}</p>
          <p style="color: #f59e0b; margin-top: 10px; font-weight: 500;">
            ⚠️ Esta acción generará facturas con estos datos para todos los socios seleccionados
          </p>
        </div>
      `,
      icon: "question",
      background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
      color: "#ffffff",
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Sí, generar facturas",
      cancelButtonText: "Cancelar",
    });

    if (!result.isConfirmed) return;

    setIsLoading(true);
    try {
      await generateInvoices({
        amount,
        description: invoiceForm.customDescription,
        serviceType: invoiceForm.serviceType,
        dueDate: invoiceForm.dueDate
      });
      
      // Reset form y cerrar modal
      setInvoiceForm({
        serviceType: "full_month",
        customAmount: "",
        customDescription: "",
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      });
      setIsGenerateModalOpen(false);
      setSelectedMembers([]);
      
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error al generar facturas",
        text: "Hubo un problema al generar las facturas. Intente nuevamente.",
        background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
        color: "#ffffff",
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Funciones existentes de acceso (sin cambios)
  const handleConcedeAccess = async () => { /* ... mismo código existente ... */ };
  const handleBlockAccess = async () => { /* ... mismo código existente ... */ };

  // Formatear moneda
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      minimumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <>
      <div className="premium-card rounded-2xl p-6 border border-gold-900/20 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center mr-4">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-purple-400">
              Control Masivo
            </h2>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setFilterStatus("all")}
              className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                filterStatus === "all"
                  ? "bg-gold-500/20 text-gold-400"
                  : "bg-gray-800/50 text-gray-400 hover:bg-gray-800"
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setFilterStatus("active")}
              className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                filterStatus === "active"
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "bg-gray-800/50 text-gray-400 hover:bg-gray-800"
              }`}
            >
              Activos
            </button>
            <button
              onClick={() => setFilterStatus("overdue")}
              className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                filterStatus === "overdue"
                  ? "bg-red-500/20 text-red-400"
                  : "bg-gray-800/50 text-gray-400 hover:bg-gray-800"
              }`}
            >
              Vencidos
            </button>
          </div>
        </div>

        <div className="mb-4">
          <p className="text-gray-400 mb-2">
            Socios seleccionados: <span className="text-gold-400 font-bold">{selectedMembers.length}</span>
          </p>

          <div className="flex gap-3">
            {/* ✅ BOTÓN MODIFICADO: Abre modal de facturación personalizada */}
            <button
              onClick={() => {
                if (selectedMembers.length === 0) {
                  Swal.fire({
                    icon: "warning",
                    title: "Seleccione socios",
                    text: "Primero seleccione los socios para generar facturas",
                    background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
                    color: "#ffffff",
                    confirmButtonColor: "#10b981",
                  });
                  return;
                }
                setIsGenerateModalOpen(true);
              }}
              disabled={isLoading}
              className="premium-btn gradient-border flex-1 bg-gradient-to-r from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white font-bold py-3 px-6 rounded-xl text-sm shadow-2xl hover:shadow-blue-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              📄 Generar Facturas
            </button>

            <button
              onClick={handleConcedeAccess}
              disabled={selectedMembers.length === 0 || isLoading}
              className="premium-btn gradient-border flex-1 bg-gradient-to-r from-emerald-500 to-emerald-700 hover:from-emerald-600 hover:to-emerald-800 text-white font-bold py-3 px-6 rounded-xl text-sm shadow-2xl hover:shadow-emerald-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              🔓 Conceder Acceso
            </button>

            <button
              onClick={handleBlockAccess}
              disabled={selectedMembers.length === 0 || isLoading}
              className="premium-btn gradient-border flex-1 bg-gradient-to-r from-red-500 to-red-700 hover:from-red-600 hover:to-red-800 text-white font-bold py-3 px-6 rounded-xl text-sm shadow-2xl hover:shadow-red-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              🔒 Bloquear Acceso
            </button>
          </div>
        </div>
      </div>

      {/* ✅ MODAL DE FACTURACIÓN PERSONALIZADA */}
      {isGenerateModalOpen && (
        <div 
          className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
          onClick={() => setIsGenerateModalOpen(false)}
        >
          <div 
            className="bg-gradient-to-br from-gray-900 to-black rounded-2xl p-8 w-full max-w-2xl border border-gold-500/30 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gold-400 to-gold-600">
                📝 Generar Facturas Personalizadas
              </h2>
              <button
                onClick={() => setIsGenerateModalOpen(false)}
                className="text-gray-400 hover:text-white transition-colors text-2xl"
                aria-label="Cerrar modal"
              >
                ✕
              </button>
            </div>

            <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
              {/* Socios seleccionados */}
              <div className="p-4 bg-gray-800/50 rounded-xl border border-gold-500/20">
                <h3 className="font-bold text-lg text-white mb-2 flex items-center gap-2">
                  <span className="bg-emerald-500/20 text-emerald-400 rounded-full w-6 h-6 flex items-center justify-center text-sm">
                    {selectedMembers.length}
                  </span>
                  Socios seleccionados
                </h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {selectedMembers.map(id => {
                    const member = members.find(m => m._id === id);
                    return member ? (
                      <div key={id} className="flex justify-between items-center p-2 bg-gray-900/50 rounded-lg">
                        <span className="font-medium">{member.nombre} {member.apellido}</span>
                        <span className="text-sm text-gold-400 font-mono">
                          {formatCurrency(member.monthlyFee || 9800)}
                        </span>
                      </div>
                    ) : null;
                  })}
                </div>
                <div className="mt-3 pt-3 border-t border-gold-500/20 text-sm text-gray-300">
                  <div className="flex justify-between">
                    <span>Monto promedio sugerido:</span>
                    <span className="font-bold text-gold-400">{formatCurrency(getRecommendedAmount())}</span>
                  </div>
                </div>
              </div>

              {/* Tipo de servicio */}
              <div>
                <label className="block text-sm font-semibold text-gold-400 mb-2">
                  Tipo de Servicio *
                </label>
                <select
                  value={invoiceForm.serviceType}
                  onChange={(e) => setInvoiceForm({...invoiceForm, serviceType: e.target.value})}
                  className="premium-input w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all appearance-none"
                >
                  <option value="full_month">✅ Mes completo (cuota estándar)</option>
                  <option value="personal_classes">🧘 Clases personalizadas</option>
                  <option value="three_times">🕒 3 veces por semana</option>
                  <option value="pool">🏊 Acceso a pileta</option>
                  <option value="custom">✏️ Personalizar servicio</option>
                </select>
              </div>

              {/* Monto */}
              <div>
                <label className="block text-sm font-semibold text-gold-400 mb-2">
                  Monto por Factura (ARS) *
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">$</span>
                  <input
                    type="number"
                    value={invoiceForm.customAmount}
                    onChange={(e) => setInvoiceForm({...invoiceForm, customAmount: e.target.value})}
                    className="premium-input w-full pl-8 pr-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all"
                    placeholder="Ej: 9800.00"
                    step="0.01"
                    min="0"
                    autoFocus
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                  <span>💡</span>
                  {invoiceForm.serviceType === 'full_month' && "Monto sugerido basado en la cuota mensual de los socios seleccionados"}
                  {invoiceForm.serviceType === 'personal_classes' && "Incluye 4 sesiones individuales con entrenador profesional"}
                  {invoiceForm.serviceType === 'three_times' && "Acceso ilimitado 3 días a la semana"}
                  {invoiceForm.serviceType === 'pool' && "Acceso exclusivo a pileta y solarium"}
                </p>
              </div>

              {/* Descripción */}
              <div>
                <label className="block text-sm font-semibold text-gold-400 mb-2">
                  Descripción del Servicio *
                </label>
                <textarea
                  value={invoiceForm.customDescription}
                  onChange={(e) => setInvoiceForm({...invoiceForm, customDescription: e.target.value})}
                  className="premium-input w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all min-h-[100px] resize-none"
                  placeholder="Describa el servicio que se está facturando..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Ej: "Cuota mensual completa - Incluye acceso a gimnasio, clases grupales y pileta"
                </p>
              </div>

              {/* Fecha de vencimiento */}
              <div>
                <label className="block text-sm font-semibold text-gold-400 mb-2">
                  Fecha de Vencimiento
                </label>
                <input
                  type="date"
                  value={invoiceForm.dueDate}
                  onChange={(e) => setInvoiceForm({...invoiceForm, dueDate: e.target.value})}
                  className="premium-input w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all"
                />
              </div>

              {/* Resumen */}
              <div className="p-4 bg-gray-800/30 rounded-xl border border-gold-500/20">
                <h3 className="font-bold text-lg text-white mb-3 flex items-center gap-2">
                  <svg className="w-5 h-5 text-gold-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Resumen de Facturación
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Socios:</span>
                    <span className="font-bold text-white">{selectedMembers.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Monto unitario:</span>
                    <span className="font-bold text-gold-400">{formatCurrency(parseFloat(invoiceForm.customAmount) || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Total estimado:</span>
                    <span className="font-bold text-emerald-400 text-lg">
                      {formatCurrency((parseFloat(invoiceForm.customAmount) || 0) * selectedMembers.length)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gold-500/20">
                    <span className="text-gray-400">Vencimiento:</span>
                    <span className="font-medium text-white">
                      {new Date(invoiceForm.dueDate).toLocaleDateString('es-AR', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Botones */}
            <div className="flex gap-3 mt-6 pt-4 border-t border-gold-500/20">
              <button
                onClick={() => setIsGenerateModalOpen(false)}
                disabled={isLoading}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-xl transition-all disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleGenerateInvoices}
                disabled={isLoading || !invoiceForm.customAmount || !invoiceForm.customDescription.trim()}
                className="flex-1 premium-btn gradient-border bg-gradient-to-r from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white font-bold py-3 px-6 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Generando...
                  </span>
                ) : (
                  "✅ Generar Facturas"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}