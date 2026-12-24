export interface ClubConfig {
  name: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  phone: string;
  email: string;
  website?: string;
  cuit?: string;          // ✅ DATO FISCAL OBLIGATORIO
  iibb?: string;          // Ingresos Brutos
  condicionIVA?: string;  // Condición frente al IVA
  logoUrl?: string;
}

// Configuración por defecto - EDITA ESTOS VALORES CON TUS DATOS REALES
export const defaultClubConfig: ClubConfig = {
  name: "TU CLUB DEPORTIVO SRL",
  address: "Av. Corrientes 1234",
  city: "Buenos Aires",
  province: "CABA",
  postalCode: "C1043AAZ",
  phone: "(11) 4567-8900",
  email: "facturacion@tuclub.com.ar",
  website: "www.tuclub.com.ar",
  cuit: "30-12345678-9",           // ✅ ¡COMPLETA TU CUIT REAL!
  iibb: "CM1234567890",            // Número de Ingresos Brutos
  condicionIVA: "IVA Responsable Inscripto", // Tu condición fiscal
  logoUrl: "/logo-club.png",
};

// Cargar configuración desde localStorage
export const loadClubConfig = (): ClubConfig => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('clubInvoiceConfig');
    if (saved) return JSON.parse(saved);
  }
  return defaultClubConfig;
};

// Guardar configuración en localStorage
export const saveClubConfig = (config: ClubConfig) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('clubInvoiceConfig', JSON.stringify(config));
  }
};