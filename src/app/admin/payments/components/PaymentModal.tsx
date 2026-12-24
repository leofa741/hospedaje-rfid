// app/admin/payments/components/PaymentModal.tsx
"use client";

import { useState, useEffect } from "react";
import Swal from "sweetalert2";

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedMember: any;
  onConfirm: (paymentData: {
    amount: number;
    paymentMethod: string;
    notes: string;
  }) => Promise<void>;
}

export default function PaymentModal({
  isOpen,
  onClose,
  selectedMember,
  onConfirm,
}: PaymentModalProps) {
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    paymentMethod: "efectivo",
    notes: "",
  });
  const [isLoading, setIsLoading] = useState(false);

  // Resetear formulario cuando se abra el modal
  useEffect(() => {
    if (isOpen && selectedMember) {
      setPaymentForm({
        amount: selectedMember.monthlyFee?.toString() || "9800",
        paymentMethod: "efectivo",
        notes: "",
      });
    }
  }, [isOpen, selectedMember]);

  // Cerrar modal al presionar Escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const handleSubmit = async () => {
    if (!paymentForm.amount || parseFloat(paymentForm.amount) <= 0) {
      Swal.fire({
        icon: "warning",
        title: "Monto inválido",
        text: "Por favor ingrese un monto válido",
        background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
        color: "#ffffff",
        confirmButtonColor: "#10b981",
      });
      return;
    }

    setIsLoading(true);
    try {
      await onConfirm({
        amount: parseFloat(paymentForm.amount),
        paymentMethod: paymentForm.paymentMethod,
        notes: paymentForm.notes,
      });
      onClose();
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error al registrar pago",
        text: "Hubo un problema al registrar el pago. Intente nuevamente.",
        background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
        color: "#ffffff",
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      minimumFractionDigits: 2,
    }).format(amount);
  };

  if (!isOpen || !selectedMember) return null;

  return (
    // ✅ FIX 1: Agregado z-[100] para superponerse a TODO (navbar, sidebar, etc.)
    // ✅ FIX 2: Agregado onClick en el backdrop para cerrar al hacer clic fuera
    // ✅ FIX 3: stopPropagation en el contenido para evitar cerrar al hacer clic dentro

    <div
      className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-sm"    
      onClick={onClose} // Cierra al hacer clic en el fondo oscuro
    >
      <div
        className="bg-gradient-to-br from-gray-900 to-black rounded-2xl p-8 w-full max-w-md border border-gold-500/30 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()} // Evita que el clic dentro cierre el modal
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gold-400 to-gold-600">
            💰 Registrar Pago
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors text-2xl absolute top-4 right-4"
            aria-label="Cerrar modal"
          >
            ✕
          </button>
        </div>

        {/* Información del socio seleccionado */}
        <div className="mb-6 p-4 bg-gray-800/50 rounded-xl border border-gold-500/20">
          <h3 className="font-bold text-lg text-white mb-2">
            {selectedMember.nombre} {selectedMember.apellido}
          </h3>
          <p className="text-sm text-gray-400">
            DNI: {selectedMember.dni}
          </p>
          <p className="text-sm text-gray-400">
            Cuota mensual: {formatCurrency(selectedMember.monthlyFee || 9800)}
          </p>
          <div className="mt-3">
            <span className={`px-3 py-1 rounded-lg text-xs font-semibold ${selectedMember.status === 'active'
                ? 'bg-emerald-500/20 text-emerald-400'
                : selectedMember.status === 'overdue'
                  ? 'bg-red-500/20 text-red-400'
                  : 'bg-yellow-500/20 text-yellow-400'
              }`}>
              {selectedMember.status === 'active'
                ? '✅ Activo'
                : selectedMember.status === 'overdue'
                  ? '⚠️ Vencido'
                  : '⏳ Pendiente'}
            </span>
          </div>
        </div>

        <div className="space-y-4">
          {/* Monto */}
          <div>
            <label className="block text-sm font-semibold text-gold-400 mb-2">
              Monto a pagar (ARS) *
            </label>
            <input
              type="number"
              value={paymentForm.amount}
              onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
              className="premium-input w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all"
              placeholder="Ej: 9800.00"
              step="0.01"
              min="0"
              autoFocus // Enfocar automáticamente el campo de monto
            />
            <p className="text-xs text-gray-500 mt-1">
              Monto sugerido: {formatCurrency(selectedMember.monthlyFee || 9800)}
            </p>
          </div>

          {/* Método de Pago */}
          <div>
            <label className="block text-sm font-semibold text-gold-400 mb-2">
              Método de Pago *
            </label>
            <select
              value={paymentForm.paymentMethod}
              onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
              className="premium-input w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all appearance-none"
            >
              <option value="efectivo" className="bg-gray-900 text-white">
                💵 Efectivo
              </option>
              <option value="mercado-pago" className="bg-gray-900 text-white">
                📱 Mercado Pago
              </option>
              <option value="transferencia" className="bg-gray-900 text-white">
                🏦 Transferencia
              </option>
              <option value="tarjeta" className="bg-gray-900 text-white">
                💳 Tarjeta de Crédito
              </option>
            </select>
          </div>

          {/* Notas */}
          <div>
            <label className="block text-sm font-semibold text-gold-400 mb-2">
              Notas (Opcional)
            </label>
            <textarea
              value={paymentForm.notes}
              onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
              className="premium-input w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all min-h-[80px] resize-none"
              placeholder="Notas sobre el pago (ej: descuento especial, pago adelantado, etc.)"
            />
          </div>

          {/* Resumen */}
          <div className="p-4 bg-gray-800/30 rounded-xl border border-gold-500/20">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-400">Total a pagar:</span>
              <span className="text-2xl font-bold text-gold-400">
                {formatCurrency(parseFloat(paymentForm.amount) || 0)}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm text-gray-500">
              <span>Método:</span>
              <span>
                {paymentForm.paymentMethod === 'efectivo' && '💵 Efectivo'}
                {paymentForm.paymentMethod === 'mercado-pago' && '📱 Mercado Pago'}
                {paymentForm.paymentMethod === 'transferencia' && '🏦 Transferencia'}
                {paymentForm.paymentMethod === 'tarjeta' && '💳 Tarjeta'}
              </span>
            </div>
          </div>

          {/* Botones */}
          <div className="flex gap-3 mt-6">
            <button
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-xl transition-all disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleSubmit}
              disabled={isLoading || !paymentForm.amount}
              className="flex-1 premium-btn gradient-border bg-gradient-to-r from-emerald-500 to-emerald-700 hover:from-emerald-600 hover:to-emerald-800 text-white font-bold py-3 px-6 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Registrando...
                </span>
              ) : (
                "✅ Confirmar Pago"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>

  );
}