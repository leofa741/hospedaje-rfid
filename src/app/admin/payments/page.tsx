"use client";

import { useState } from "react";
import Link from "next/link";
import PaymentForm from "./components/PaymentForm";
import BulkControl from "./components/BulkControl";
import MembersList from "./components/MembersList";
import StatsCards from "./components/StatsCards";
import ClubConfigModal from "./components/ClubConfigModal";
import EditMemberModal from "../members/components/EditMemberModal";
import { usePayments } from "./hooks/usePayments";

export default function PaymentsPage() {
  const {
    members,
    selectedMember,
    setSelectedMember,
    paymentForm,
    setPaymentForm,
    selectedMembers,
    setSelectedMembers,
    filterStatus,
    setFilterStatus,
    stats,
    registerPayment,
    toggleAccess,
    generateInvoices,
    viewInvoice,
    fetchMembers,
  } = usePayments();

  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<any>(null);

  // ✅ Manejar cierre del modal de edición y actualizar lista
  const handleEditSuccess = () => {
    setEditingMember(null);
    fetchMembers(); // Recargar lista de socios
  };

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-8 text-slate-200">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-100">
              Gestión de Pagos
            </h1>
            <p className="text-slate-400 mt-1">Control de Cuotas y Acceso</p>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setIsConfigModalOpen(true)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md font-medium flex items-center gap-2 transition-colors border border-slate-700"
              title="Configurar datos del club"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Configurar Club
            </button>
            
            <Link
              href="/admin/members"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium flex items-center gap-2 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              Gestionar Socios
            </Link>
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
      </div>

      {/* Contenido Principal */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panel de Registro de Pago */}
        <div className="lg:col-span-1">
          <PaymentForm
            members={members}
            selectedMember={selectedMember}
            setSelectedMember={setSelectedMember}
            registerPayment={registerPayment}
          />
        </div>

        {/* Panel de Control Masivo + Lista de Socios */}
        <div className="lg:col-span-2 space-y-6">
          <BulkControl
            selectedMembers={selectedMembers}
            setSelectedMembers={setSelectedMembers}
            filterStatus={filterStatus}
            setFilterStatus={setFilterStatus}
            generateInvoices={generateInvoices}
            toggleAccess={toggleAccess}
            members={members}
          />

          <MembersList
            members={members}
            selectedMembers={selectedMembers}
            setSelectedMembers={setSelectedMembers}
            filterStatus={filterStatus}
            toggleAccess={toggleAccess}
            viewInvoice={viewInvoice}
            onEditMember={setEditingMember}
          />
        </div>
      </div>

      {/* Estadísticas */}
      <div className="max-w-7xl mx-auto mt-6">
        <StatsCards stats={stats} />
      </div>

      {/* Modal de Configuración del Club */}
      <ClubConfigModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
      />

      {/* Modal de Edición de Socio */}
      {editingMember && (
        <EditMemberModal
          member={editingMember}
          onClose={() => setEditingMember(null)}
          onSuccess={handleEditSuccess}
        />
      )}
    </div>
    
  );
}