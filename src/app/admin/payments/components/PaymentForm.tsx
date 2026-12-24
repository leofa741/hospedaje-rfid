// app/admin/payments/components/PaymentForm.tsx
"use client";

import { useState } from "react";
import PaymentModal from "./PaymentModal";

interface PaymentFormProps {
  members: any[];
  selectedMember: string;
  setSelectedMember: (id: string) => void;
  registerPayment: (paymentData: {
    amount: number;
    paymentMethod: string;
    notes: string;
  }) => Promise<void>;
}

export default function PaymentForm({
  members,
  selectedMember,
  setSelectedMember,
  registerPayment,
}: PaymentFormProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMemberData, setSelectedMemberData] = useState<any>(null);

  const handleSelectMember = (memberId: string) => {
    const member = members.find(m => m._id === memberId);
    if (member) {
      setSelectedMember(memberId);
      setSelectedMemberData(member);
      setIsModalOpen(true); // Abrir modal al seleccionar socio
    }
  };

  const handleConfirmPayment = async (paymentData: {
    amount: number;
    paymentMethod: string;
    notes: string;
  }) => {
    await registerPayment(paymentData);
    setSelectedMember("");
    setSelectedMemberData(null);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      minimumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <div className="premium-card rounded-2xl p-6 border border-gold-900/20">
      <div className="flex items-center mb-6">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center mr-4">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-emerald-400">
          Registrar Pago
        </h2>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gold-400 mb-2">
            Seleccionar Socio *
          </label>
          <select
            value={selectedMember}
            onChange={(e) => handleSelectMember(e.target.value)}
            className="premium-input w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all appearance-none"
          >
            <option value="" className="bg-gray-900 text-gray-400">
              Seleccione un socio...
            </option>
            {members.map((m) => (
              <option
                key={m._id}
                value={m._id}
                className="bg-gray-900 text-white hover:bg-gold-500/20"
              >
                {m.nombre} {m.apellido} - {formatCurrency(m.monthlyFee || 9000)}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">
            Al seleccionar un socio, se abrirá un formulario para ingresar el monto del pago.
          </p>
        </div>
      </div>

      {/* Modal de Pago */}
      <PaymentModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedMember("");
          setSelectedMemberData(null);
        }}
        selectedMember={selectedMemberData}
        onConfirm={handleConfirmPayment}
      />
    </div>
  );
}