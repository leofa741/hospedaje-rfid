"use client";

import { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { 
  loadClubConfig, 
  saveClubConfig, 
  defaultClubConfig,
  ClubConfig 
} from "../utils/invoiceConfig";

interface ClubConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ClubConfigModal({ isOpen, onClose }: ClubConfigModalProps) {
  const [config, setConfig] = useState<ClubConfig>(loadClubConfig());

  useEffect(() => {
    if (isOpen) {
      setConfig(loadClubConfig());
    }
  }, [isOpen]);

  const handleSubmit = () => {
    saveClubConfig(config);
    Swal.fire({
      icon: "success",
      title: "¡Configuración guardada!",
      text: "Los datos del club han sido actualizados",
      background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
      color: "#ffffff",
      confirmButtonColor: "#10b981",
    });
    onClose();
  };

  const handleReset = () => {
    Swal.fire({
      title: "¿Restablecer valores por defecto?",
      text: "Se perderán los cambios personalizados",
      icon: "warning",
      background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
      color: "#ffffff",
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Sí, restablecer",
      cancelButtonText: "Cancelar",
    }).then((result) => {
      if (result.isConfirmed) {
        setConfig(defaultClubConfig);
        Swal.fire({
          icon: "success",
          title: "¡Valores restablecidos!",
          background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
          color: "#ffffff",
          confirmButtonColor: "#10b981",
        });
      }
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl p-6 w-full max-w-2xl border border-gold-500/30">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gold-400 to-gold-600">
            📝 Configuración de Factura
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors text-2xl"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
          {/* Nombre del Club */}
          <div>
            <label className="block text-sm font-semibold text-gold-400 mb-2">
              Nombre del Club *
            </label>
            <input
              type="text"
              value={config.name}
              onChange={(e) => setConfig({ ...config, name: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all"
              placeholder="Ej: CLUB DEPORTIVO XYZ"
            />
          </div>

          {/* Dirección */}
          <div>
            <label className="block text-sm font-semibold text-gold-400 mb-2">
              Dirección *
            </label>
            <input
              type="text"
              value={config.address}
              onChange={(e) => setConfig({ ...config, address: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all"
              placeholder="Ej: Av. Corrientes 1234"
            />
          </div>

          {/* Ciudad y Provincia */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gold-400 mb-2">
                Ciudad *
              </label>
              <input
                type="text"
                value={config.city}
                onChange={(e) => setConfig({ ...config, city: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all"
                placeholder="Ej: Buenos Aires"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gold-400 mb-2">
                Provincia *
              </label>
              <input
                type="text"
                value={config.province}
                onChange={(e) => setConfig({ ...config, province: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all"
                placeholder="Ej: CABA"
              />
            </div>
          </div>

          {/* Código Postal */}
          <div>
            <label className="block text-sm font-semibold text-gold-400 mb-2">
              Código Postal *
            </label>
            <input
              type="text"
              value={config.postalCode}
              onChange={(e) => setConfig({ ...config, postalCode: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all"
              placeholder="Ej: C1425FDC"
            />
          </div>

          {/* Teléfono y Email */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gold-400 mb-2">
                Teléfono *
              </label>
              <input
                type="tel"
                value={config.phone}
                onChange={(e) => setConfig({ ...config, phone: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all"
                placeholder="(11) 1234-5678"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gold-400 mb-2">
                Email *
              </label>
              <input
                type="email"
                value={config.email}
                onChange={(e) => setConfig({ ...config, email: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all"
                placeholder="info@club.com"
              />
            </div>
          </div>

          {/* CUIT - DATO FISCAL CLAVE */}
          <div>
            <label className="block text-sm font-semibold text-gold-400 mb-2">
              CUIT * (Dato fiscal obligatorio)
            </label>
            <input
              type="text"
              value={config.cuit || ''}
              onChange={(e) => setConfig({ ...config, cuit: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all"
              placeholder="30-12345678-9"
            />
          </div>

          {/* Condición IVA */}
          <div>
            <label className="block text-sm font-semibold text-gold-400 mb-2">
              Condición IVA *
            </label>
            <select
              value={config.condicionIVA || ''}
              onChange={(e) => setConfig({ ...config, condicionIVA: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-gray-800/50 border-2 border-gray-700/50 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 text-white placeholder-gray-500 transition-all appearance-none"
            >
              <option value="">Seleccionar...</option>
              <option value="IVA Responsable Inscripto">IVA Responsable Inscripto</option>
              <option value="IVA Responsable Monotributo">IVA Responsable Monotributo</option>
              <option value="IVA Exento">IVA Exento</option>
              <option value="Consumidor Final">Consumidor Final</option>
            </select>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={handleReset}
            className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-md"
          >
            🔄 Restablecer
          </button>
          <button
            onClick={handleSubmit}
            className="flex-1 bg-gradient-to-r from-emerald-500 to-emerald-700 hover:from-emerald-600 hover:to-emerald-800 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-lg"
          >
            ✅ Guardar Configuración
          </button>
        </div>
      </div>
    </div>
  );
}