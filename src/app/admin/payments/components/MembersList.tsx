// app/admin/payments/components/MembersList.tsx
"use client";

import { useState } from "react";

interface MembersListProps {
    members: any[];
    selectedMembers: string[];
    setSelectedMembers: (ids: string[]) => void;
    filterStatus: "all" | "active" | "overdue";
    toggleAccess: (memberId: string, enable: boolean) => Promise<void>;
    viewInvoice: (invoiceNumber: string, memberName?: string, memberId?: string) => Promise<void>;
    onEditMember: (member: any) => void; // ✅ NUEVA PROP PARA EDITAR
}

export default function MembersList({
    members,
    selectedMembers,
    setSelectedMembers,
    filterStatus,
    toggleAccess,
    viewInvoice,
    onEditMember, // ✅ NUEVA PROP
}: MembersListProps) {
    // Función para formatear moneda ARS
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("es-AR", {
            style: "currency",
            currency: "ARS",
            minimumFractionDigits: 2,
        }).format(amount);
    };

    // Función para formatear fecha
    const formatDate = (dateString: string | null | Date) => {
        if (!dateString) return "N/A";
        const date = typeof dateString === "string" ? new Date(dateString) : dateString;
        return date.toLocaleDateString("es-AR", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    // Filtrar miembros según el estado seleccionado
    const filteredMembers = members.filter(member => {
        if (filterStatus === "all") return true;
        if (filterStatus === "active") return member.status === "active";
        if (filterStatus === "overdue") return member.status === "overdue";
        return true;
    });

        // Manejar selección de miembros
    const handleSelectMember = (memberId: string) => {
        if (selectedMembers.includes(memberId)) {
            setSelectedMembers(selectedMembers.filter(id => id !== memberId));
        } else {
            setSelectedMembers([...selectedMembers, memberId]);
        }
    };




  return (
    <div className="premium-card rounded-2xl p-6 border border-gold-900/20">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center mr-4">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-purple-400">
            Lista de Socios
          </h2>
        </div>
        <span className="px-3 py-1 bg-gradient-to-r from-purple-500 to-purple-700 text-white rounded-full text-sm font-semibold">
          {filteredMembers.length} socios
        </span>
      </div>

      <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
        {filteredMembers.map((member) => (
          <div
            key={member._id}
            className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50 hover:border-gold-500/50 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <input
                  type="checkbox"
                  checked={selectedMembers.includes(member._id)}
                  onChange={() => handleSelectMember(member._id)}
                  className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-gold-500 focus:ring-gold-500"
                />
                <div>
                  <div className="font-bold text-white">
                    {member.nombre} {member.apellido}
                  </div>
                  <div className="text-sm text-gray-400">
                    DNI: {member.dni} • Cuota: {formatCurrency(member.monthlyFee || 5000)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* ✅ Botón de Editar */}
                {onEditMember && (
                  <button
                    onClick={() => onEditMember(member)}
                    className="p-2 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-all"
                    title="Editar socio"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                )}

                {/* Botón de Ver Factura */}
                <button
                  onClick={() => viewInvoice(member.lastInvoice?.invoiceNumber, `${member.nombre} ${member.apellido}`, member._id)}
                  className="p-2 text-gray-400 hover:text-gold-400 hover:bg-gold-500/10 rounded-lg transition-all"
                  title="Ver última factura"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </button>

                {/* Botón de Conceder/Bloquear Acceso */}
                <button
                  onClick={() => toggleAccess(member._id, member.status !== 'active')}
                  className={`p-2 rounded-lg transition-all ${
                    member.status === 'active'
                      ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                      : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                  }`}
                  title={member.status === 'active' ? 'Bloquear acceso' : 'Conceder acceso'}
                >
                  {member.status === 'active' ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.567-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A4.5 4.5 0 1013.5 11.5 4.5 4.5 0 003 7.09zm0 0L12 16" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Información adicional */}
            <div className="mt-3 pt-3 border-t border-gray-700/50 flex justify-between items-center">
              <div className="flex items-center space-x-4 text-sm">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  member.status === 'active'
                    ? 'bg-green-500/20 text-green-400'
                    : member.status === 'overdue'
                    ? 'bg-red-500/20 text-red-400'
                    : 'bg-yellow-500/20 text-yellow-400'
                }`}>
                  {member.status === 'active' ? '✅ Activo' : member.status === 'overdue' ? '❌ Vencido' : '⏳ Pendiente'}
                </span>
                <span className="text-gray-400">
                  Último pago: {member.lastPaymentDate ? formatDate(member.lastPaymentDate) : 'Nunca'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}