import { loadClubConfig } from "../utils/invoiceConfig";

interface ClubInvoiceHeaderProps {
  showFiscalData?: boolean; // Mostrar CUIT e IVA en versión impresa
}

export default function ClubInvoiceHeader({ showFiscalData = false }: ClubInvoiceHeaderProps) {
  const config = loadClubConfig();

  return (
    <div style={{ textAlign: 'center', marginBottom: '20px', paddingBottom: '15px', borderBottom: '2px dashed rgba(255, 215, 0, 0.5)' }}>
      {config.logoUrl && (
        <img 
          src={config.logoUrl} 
          alt={config.name} 
          style={{ maxHeight: '60px', marginBottom: '10px', borderRadius: '8px' }} 
        />
      )}
      <div style={{ 
        fontSize: '1.8em', 
        fontWeight: 'bold', 
        background: 'linear-gradient(135deg, #FFD700, #FFA500)', 
        WebkitBackgroundClip: 'text', 
        WebkitTextFillColor: 'transparent',
        marginBottom: '5px'
      }}>
        {config.name}
      </div>
      <div style={{ color: '#9ca3af', fontSize: '0.9em', lineHeight: '1.5' }}>
        {config.address} • {config.city}, {config.province} {config.postalCode}<br />
        📞 {config.phone} • 📧 {config.email}<br />
        {config.website && `🌐 ${config.website}`}
      </div>
      
      {/* DATOS FISCALES - Solo visible en versión impresa */}
      {showFiscalData && config.cuit && (
        <div style={{ 
          color: '#9ca3af', 
          fontSize: '0.85em', 
          marginTop: '8px', 
          paddingTop: '8px', 
          borderTop: '1px solid rgba(255, 215, 0, 0.3)',
          background: 'rgba(30, 30, 30, 0.3)',
          borderRadius: '6px',
          display: 'inline-block',
          padding: '4px 12px'
        }}>
          <div><strong>CUIT:</strong> {config.cuit}</div>
          {config.iibb && <div><strong>IIBB:</strong> {config.iibb}</div>}
          {config.condicionIVA && <div><strong>Cond. IVA:</strong> {config.condicionIVA}</div>}
        </div>
      )}
    </div>
  );
}