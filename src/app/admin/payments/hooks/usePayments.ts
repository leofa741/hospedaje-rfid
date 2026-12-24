// app/admin/payments/hooks/usePayments.ts
"use client";
import { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { loadClubConfig } from "../utils/invoiceConfig";
import { formatCurrency } from "../utils/formatters";
import { authFetch } from "../utils/api";


const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export function usePayments() {
  const [members, setMembers] = useState<any[]>([]);
  const [selectedMember, setSelectedMember] = useState<string>("");
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    paymentMethod: "efectivo",
    notes: "",
    userId: "admin",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "overdue">("all");
  const [stats, setStats] = useState({
    totalMembers: 0,
    activeMembers: 0,
    overdueMembers: 0,
    paymentsThisMonth: 0,
    totalRevenue: 0,
    averagePayment: 0,
  });

  // Cargar datos iniciales
  useEffect(() => {
    fetchMembers();
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);




  // 🔹 Cargar socios con estado de pago
  const fetchMembers = async () => {
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/members`); // ✅ Usar authFetch
      if (!res.ok) throw new Error("Error al cargar los socios");
      const data = await res.json();
      const membersWithStatus = data.map((member: any) => ({
        ...member,
        status: member.paymentStatus || 'pending',
        amount: member.monthlyFee || 5000,
      }));
      setMembers(membersWithStatus);
    } catch (error) {
      console.error("Error fetching members:", error);
      showErrorAlert("Error al cargar los socios");
    }
  };




  // 🔹 Cargar estadísticas
  const fetchStats = async () => {
    try {
      const res = await authFetch(`${API_BASE_URL}/api/uid/payments/stats`); // ✅ Usar authFetch
      if (!res.ok) throw new Error("Error al cargar estadísticas");
      const data = await res.json();
      setStats(data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };




  // 🔹 ✅ REGISTRAR PAGO ACTUALIZADO: Recibe paymentData como parámetro
  const registerPayment = async (paymentData: {
    amount: number;
    paymentMethod: string;
    notes: string;
  }) => {
    if (!selectedMember || !paymentData.amount) {
      showErrorAlert("Seleccione un socio e ingrese el monto");
      return;
    }
    setIsLoading(true);
    try {
      const res = await authFetch( // ✅ Usar authFetch
        `${API_BASE_URL}/api/uid/payments/members/${selectedMember}/payment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: paymentData.amount,
            paymentMethod: paymentData.paymentMethod,
            notes: paymentData.notes,
            // userId se obtiene del token JWT, no del body
          }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Error al registrar el pago");
      }

      const data = await res.json();
      showSuccessAlert("¡Pago registrado exitosamente!");
      // Actualizar lista de socios
      fetchMembers();
      // Reset selección del socio
      setSelectedMember("");
    } catch (error: any) {
      showErrorAlert(error.message || "Error al registrar el pago");
    } finally {
      setIsLoading(false);
    }
  };



  // 🔹 Toggle acceso (conceder/bloquear)
  const toggleAccess = async (memberId: string, enable: boolean) => {
    try {
      setMembers(prev =>
        prev.map(m =>
          m._id === memberId
            ? { ...m, status: enable ? 'active' : 'overdue' }
            : m
        )
      );

      const res = await authFetch( // ✅ Usar authFetch
        `${API_BASE_URL}/api/uid/payments/members/${memberId}/access`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            enabled: enable,
            // userId se obtiene del token JWT
          }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        setMembers(prev =>
          prev.map(m =>
            m._id === memberId
              ? { ...m, status: enable ? 'overdue' : 'active' }
              : m
          )
        );
        throw new Error(errorData.message || "Error al actualizar acceso");
      }

      const data = await res.json();
      showSuccessAlert(data.message || (enable ? "¡Acceso concedido!" : "¡Acceso bloqueado!"));
    } catch (error: any) {
      showErrorAlert(error.message || "Error al actualizar el acceso");
    }
  };



  // 🔹 Obtener detalles de factura con fallback
  const getInvoiceDetails = async (invoiceNumber: string, memberId?: string) => {
    try {
      // ✅ Paso 1: Obtener la factura
      let res = await authFetch(`${API_BASE_URL}/api/uid/payments/invoice/${invoiceNumber}`); // ✅ Usar authFetch
      let invoice: any;

      if (res.ok) {
        invoice = await res.json();
      } else if (memberId) {
        // Fallback: buscar en historial de pagos del socio

        res = await authFetch(`${API_BASE_URL}/api/uid/payments/members/${memberId}/payments?limit=10`);
        if (!res.ok) throw new Error("No se pudo obtener el historial de pagos");
        const data = await res.json();
        const payment = data.payments.find((p: any) => p.invoiceNumber === invoiceNumber);
        if (!payment) throw new Error("Factura no encontrada en el historial");
        invoice = payment;
      } else {
        throw new Error("Factura no encontrada");
      }

      // ✅ Paso 2: SIEMPRE obtener el socio completo por separado (garantiza datos fiscales)
      const memberIdToUse = invoice.memberId || invoice.member?._id || memberId;
      if (memberIdToUse) {
        const memberRes = await authFetch(`${API_BASE_URL}/api/uid/members/${memberIdToUse}`); // ✅ Usar authFetch
        if (memberRes.ok) {
          const fullMember = await memberRes.json();
          // ✅ CORRECCIÓN CLAVE: Asignar el socio completo AL OBJETO INVOICE
          invoice.member = fullMember;
          // ✅ También asignar nombre completo si no existe
          if (!invoice.memberName && fullMember.nombre && fullMember.apellido) {
            invoice.memberName = `${fullMember.nombre} ${fullMember.apellido}`;
          }
        } else {
          console.warn("No se pudo cargar el socio completo:", memberIdToUse);
        }
      }

      return invoice;
    } catch (error) {
      console.error("Error al obtener factura:", error);
      throw error;
    }
  };

  // 🔹 Ver factura en modal
  const viewInvoice = async (invoiceNumber: string, memberName?: string, memberId?: string) => {
    try {
      // 🔑 CARGAR CONFIGURACIÓN DEL CLUB DESDE localStorage
      const clubConfig = loadClubConfig();

      // Mostrar loading
      Swal.fire({
        title: 'Cargando factura...',
        html: '<div class="flex justify-center"><div class="animate-spin rounded-full h-8 w-8 border-b-2 border-gold-400"></div></div>',
        showConfirmButton: false,
        background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
        color: "#ffffff",
        allowOutsideClick: false,
      });

      const invoice = await getInvoiceDetails(invoiceNumber, memberId);
      Swal.close();

      // Formatear fecha
      const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString('es-AR', {
          day: '2-digit',
          month: 'long',
          year: 'numeric'
        });
      };

      // Estado con colores
      const statusBadge = (status: string) => {
        const badges = {
          'paid': `<span style="background: linear-gradient(135deg, #10b981, #059669); padding: 4px 12px; border-radius: 20px; color: white; font-weight: 600;">✅ Pagada</span>`,
          'pending': `<span style="background: linear-gradient(135deg, #f59e0b, #d97706); padding: 4px 12px; border-radius: 20px; color: white; font-weight: 600;">⏳ Pendiente</span>`,
          'cancelled': `<span style="background: linear-gradient(135deg, #ef4444, #dc2626); padding: 4px 12px; border-radius: 20px; color: white; font-weight: 600;">❌ Cancelada</span>`
        };
        return badges[status as keyof typeof badges] || badges.pending;
      };

      // Método de pago con iconos
      const paymentMethodText = (method: string) => {
        const methods = {
          'efectivo': '💵 Efectivo',
          'mercado-pago': '📱 Mercado Pago',
          'transferencia': '🏦 Transferencia',
          'tarjeta': '💳 Tarjeta',
          'pending': '⏳ Sin definir'
        };
        return methods[method as keyof typeof methods] || method;
      };

      // ✅ GENERAR HEADER DINÁMICO CON TODOS LOS DATOS FISCALES
      const getClubHeader = (forPrint = false) => {
        if (forPrint) {
          return `
            <div class="header">
              ${clubConfig.logoUrl ? `<img src="${clubConfig.logoUrl}" alt="${clubConfig.name}" style="max-height: 60px; margin-bottom: 10px; display: block; margin-left: auto; margin-right: auto;" />` : ''}
              <h1>${clubConfig.name}</h1>
              <p style="font-size: 14px; line-height: 1.6;">
                ${clubConfig.address} • ${clubConfig.city}, ${clubConfig.province} ${clubConfig.postalCode}<br />
                📞 ${clubConfig.phone} • 📧 ${clubConfig.email}
                ${clubConfig.website ? `<br />🌐 ${clubConfig.website}` : ''}
              </p>
              ${clubConfig.cuit ? `
                <div style="background: #f8f9fa; padding: 8px; border-radius: 6px; margin-top: 8px; font-size: 12px; border-left: 3px solid #10b981;">
                  <strong>CUIT:</strong> ${clubConfig.cuit}<br />
                  ${clubConfig.iibb ? `<strong>IIBB:</strong> ${clubConfig.iibb}<br />` : ''}
                  ${clubConfig.condicionIVA ? `<strong>Cond. IVA:</strong> ${clubConfig.condicionIVA}` : ''}
                </div>
              ` : ''}
            </div>
          `;
        }
        return `
          <div style="text-align: center; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 2px dashed rgba(255, 215, 0, 0.5);">
            ${clubConfig.logoUrl ? `<img src="${clubConfig.logoUrl}" alt="${clubConfig.name}" style="max-height: 60px; margin-bottom: 10px; border-radius: 8px;" />` : ''}
            <div style="font-size: 1.8em; font-weight: bold; background: linear-gradient(135deg, #FFD700, #FFA500); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 5px;">
              ${clubConfig.name}
            </div>
            <div style="color: #9ca3af; font-size: 0.9em; line-height: 1.6;">
              ${clubConfig.address} • ${clubConfig.city}, ${clubConfig.province} ${clubConfig.postalCode}<br />
              📞 ${clubConfig.phone} • 📧 ${clubConfig.email}
              ${clubConfig.website ? `<br />🌐 ${clubConfig.website}` : ''}
            </div>
            ${clubConfig.cuit ? `
              <div style="color: #9ca3af; font-size: 0.85em; margin-top: 10px; padding: 10px; background: rgba(30, 30, 30, 0.3); border-radius: 8px; border-left: 3px solid #FFD700;">
                <div><strong>CUIT:</strong> ${clubConfig.cuit}</div>
                ${clubConfig.iibb ? `<div><strong>IIBB:</strong> ${clubConfig.iibb}</div>` : ''}
                ${clubConfig.condicionIVA ? `<div><strong>Cond. IVA:</strong> ${clubConfig.condicionIVA}</div>` : ''}
              </div>
            ` : ''}
          </div>
        `;
      };

      // ✅ GENERAR DETALLES DEL SOCIO CON MAPEO ROBUSTO DE CAMPOS
      const getMemberDetails = (forPrint = false) => {
        const member = invoice.member || {};

        const memberName =
          (member.nombre && member.apellido) ? `${member.nombre} ${member.apellido}` :
            invoice.memberName ||
            (invoice.member?.nombre && invoice.member?.apellido ? `${invoice.member.nombre} ${invoice.member.apellido}` : 'Socio');

        const dni =
          member.dni ||
          member.documento ||
          member.documentNumber ||
          invoice.member?.dni ||
          'N/A';

        const address =
          member.direccion ||
          member.address ||
          member.calle ||
          'No especificada';

        const city =
          member.localidad ||
          member.ciudad ||
          member.city ||
          clubConfig.city ||
          'Buenos Aires';

        const phone =
          member.telefono ||
          member.celular ||
          member.phone ||
          member.phoneNumber ||
          'No especificado';

        const email = member.email || '';

        if (forPrint) {
          return `
            <div class="info-item">
              <div class="info-label">FACTURAR A:</div>
              <div class="info-value">${memberName}</div>
              <div style="font-size: 11px; margin-top: 5px; line-height: 1.5;">
                DNI: ${dni}<br />
                📍 ${address}, ${city}<br />
                📞 ${phone}<br />
                ${email ? `📧 ${email}` : ''}
              </div>
            </div>
          `;
        }
        return `
          <div>
            <div style="font-size: 0.85em; color: #6b7280; margin-bottom: 5px;">FACTURAR A:</div>
            <div style="font-weight: bold; font-size: 1.1em; color: #ffffff;">${memberName}</div>
            <div style="color: #9ca3af; font-size: 0.9em; margin-top: 5px; line-height: 1.5;">
              <div>DNI: ${dni}</div>
              <div>📍 ${address}, ${city}</div>
              <div>📞 ${phone}</div>
              ${email ? `<div>📧 ${email}</div>` : ''}
            </div>
          </div>
        `;
      };

      // ✅ GENERAR DETALLES DEL SERVICIO PAGADO (DESCRIPCIÓN OBLIGATORIA)
      const getServiceDetails = (forPrint = false) => {
        const monthYear = new Date(invoice.paymentDate).toLocaleString('es-AR', {
          month: 'long',
          year: 'numeric'
        });

        if (forPrint) {
          return `
            <tr>
              <td>Cuota de Socio - ${monthYear}</td>
              <td style="text-align: right;">1</td>
              <td style="text-align: right;">${formatCurrency(invoice.amount)}</td>
              <td style="text-align: right; font-weight: bold;">${formatCurrency(invoice.amount)}</td>
            </tr>
            <tr>
              <td colspan="4" style="font-size: 10px; color: #666; padding-top: 8px; border-top: 1px dashed #ccc;">
                <strong>Concepto:</strong> Cuota mensual de socio correspondiente a ${monthYear}. Incluye acceso a todas las instalaciones y actividades del club.
              </td>
            </tr>
          `;
        }
        return `
          <div style="display: grid; grid-template-columns: 2fr 1fr 1fr; padding: 8px 0; border-bottom: 1px dashed rgba(255, 215, 0, 0.1);">
            <div style="color: #ffffff;">
              <div>Cuota de Socio - ${monthYear}</div>
              <div style="font-size: 0.75em; color: #9ca3af; margin-top: 4px;">
                <strong>Concepto:</strong> Cuota mensual de socio correspondiente a ${monthYear}. Incluye acceso a todas las instalaciones y actividades del club.
              </div>
            </div>
            <div style="text-align: right; color: #9ca3af;">1</div>
            <div style="text-align: right; color: #10b981; font-weight: bold;">${formatCurrency(invoice.amount)}</div>
          </div>
        `;
      };

      // ✅ MOSTRAR MODAL CON TODOS LOS DATOS OBLIGATORIOS
      await Swal.fire({
        title: `<div style="text-align: center; margin-bottom: 10px;">
          <span style="background: linear-gradient(135deg, #FFD700, #FFA500); -webkit-background-clip: text; -webkit-text-fill-color: transparent; font-weight: bold; font-size: 1.3em;">
            📄 FACTURA #${invoiceNumber}
          </span>
        </div>`,
        html: `
          <div id="invoice-container" style="background: rgba(30, 30, 30, 0.9); border: 2px solid rgba(255, 215, 0, 0.3); border-radius: 15px; padding: 25px; margin: 10px 0; font-family: 'Courier New', monospace; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);">
            ${getClubHeader()}
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
              ${getMemberDetails()}
              <div style="text-align: right;">
                <div style="font-size: 0.85em; color: #6b7280; margin-bottom: 5px;">FECHA EMISIÓN:</div>
                <div style="font-weight: bold; font-size: 1.1em; color: #ffffff;">${formatDate(invoice.paymentDate)}</div>
                <div style="color: #9ca3af; font-size: 0.9em; margin-top: 5px;">
                  Vencimiento: ${formatDate(invoice.dueDate)}<br>
                  ${statusBadge(invoice.status)}
                </div>
                <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed rgba(255, 215, 0, 0.3); font-size: 0.85em;">
                  <strong>N° Factura:</strong> ${invoice.invoiceNumber || 'N/A'}<br>
                  <strong>ID Transacción:</strong> ${invoice._id}
                </div>
              </div>
            </div>
            
            <div style="margin: 25px 0; border: 1px solid rgba(255, 215, 0, 0.2); border-radius: 8px; overflow: hidden;">
              <div style="display: grid; grid-template-columns: 2fr 1fr 1fr; background: rgba(255, 215, 0, 0.1); padding: 12px 15px; font-weight: bold; color: #FFD700; border-bottom: 1px solid rgba(255, 215, 0, 0.3);">
                <div>DESCRIPCIÓN</div>
                <div style="text-align: right;">CANT.</div>
                <div style="text-align: right;">IMPORTE</div>
              </div>
              <div style="padding: 12px 15px;">
                ${getServiceDetails()}
              </div>
            </div>
            
            <div style="margin-top: 20px; padding-top: 15px; border-top: 2px solid rgba(255, 215, 0, 0.5);">
              <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                <span style="color: #9ca3af;">Subtotal:</span>
                <span style="color: #ffffff; font-weight: bold;">${formatCurrency(invoice.amount)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                <span style="color: #9ca3af;">Descuentos:</span>
                <span style="color: #ef4444; font-weight: bold;">${formatCurrency(0)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding-top: 10px; border-top: 2px solid rgba(255, 215, 0, 0.5);">
                <span style="font-size: 1.2em; font-weight: bold; color: #FFD700;">TOTAL A PAGAR:</span>
                <span style="font-size: 1.4em; font-weight: bold; color: #10b981;">${formatCurrency(invoice.amount)}</span>
              </div>
            </div>
            
            <div style="margin-top: 20px; padding: 15px; background: rgba(255, 215, 0, 0.05); border-radius: 8px; border-left: 4px solid #FFD700;">
              <div style="font-size: 0.9em; color: #6b7280; margin-bottom: 5px;">MÉTODO DE PAGO:</div>
              <div style="font-weight: bold; color: #ffffff; font-size: 1.1em;">
                ${paymentMethodText(invoice.paymentMethod)}
              </div>
              ${invoice.notes ? `
                <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed rgba(255, 215, 0, 0.3);">
                  <div style="font-size: 0.85em; color: #9ca3af;">Notas:</div>
                  <div style="font-size: 0.9em; color: #d1d5db;">${invoice.notes}</div>
                </div>
              ` : ''}
            </div>
            
            <div style="margin-top: 25px; padding-top: 15px; border-top: 2px dashed rgba(255, 215, 0, 0.5); text-align: center; color: #6b7280; font-size: 0.85em;">
              <div style="margin-bottom: 5px; font-weight: bold;">${clubConfig.name}</div>
              <div>${clubConfig.address} • ${clubConfig.city}, ${clubConfig.province}</div>
              ${clubConfig.cuit ? `<div><strong>CUIT:</strong> ${clubConfig.cuit}</div>` : ''}
              <div style="margin-top: 10px; padding: 8px; background: rgba(255, 215, 0, 0.1); border-radius: 5px; font-size: 0.8em;">
                <div>Esta es una factura digital válida • No requiere firma</div>
                <div>ID de Transacción: ${invoice._id} • N° Factura: ${invoice.invoiceNumber || 'N/A'}</div>
              </div>
            </div>
          </div>
        `,
        background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
        color: "#ffffff",
        showCloseButton: true,
        showConfirmButton: true,
        confirmButtonText: '🖨️ Imprimir',
        confirmButtonColor: '#10b981',
        cancelButtonText: 'Cerrar',
        showCancelButton: true,
        width: '750px',
        customClass: {
          popup: 'premium-alert',
          title: 'glow-text',
        },
        preConfirm: () => {
          const printWindow = window.open('', '_blank');
          if (printWindow) {
            printWindow.document.write(`
              <!DOCTYPE html>
              <html>
              <head>
                <title>Factura #${invoiceNumber}</title>
                <style>
                  * { margin: 0; padding: 0; box-sizing: border-box; }
                  body { font-family: 'Courier New', monospace; padding: 40px; background: white; color: #000; }
                  .invoice { max-width: 800px; margin: 0 auto; border: 3px double #000; padding: 30px; position: relative; }
                  .invoice::after { content: "ORIGINAL"; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-45deg); font-size: 24px; font-weight: bold; color: rgba(0, 0, 0, 0.1); letter-spacing: 5px; }
                  .header { text-align: center; margin-bottom: 30px; border-bottom: 3px double #000; padding-bottom: 20px; }
                  .header h1 { font-size: 28px; font-weight: bold; margin-bottom: 5px; }
                  .header p { font-size: 14px; color: #333; line-height: 1.6; }
                  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
                  .info-item { margin-bottom: 15px; }
                  .info-label { font-size: 11px; color: #666; margin-bottom: 4px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; }
                  .info-value { font-size: 15px; font-weight: bold; margin-bottom: 3px; }
                  table { width: 100%; border-collapse: collapse; margin: 25px 0; }
                  th { background: #f0f0f0; padding: 12px; text-align: left; border: 1px solid #000; font-size: 13px; font-weight: bold; }
                  td { padding: 10px; border: 1px solid #000; font-size: 13px; }
                  .total-row { font-weight: bold; background: #f0f0f0; }
                  .footer { margin-top: 40px; padding-top: 20px; border-top: 2px solid #000; text-align: center; font-size: 11px; color: #333; line-height: 1.6; }
                  .barcode { text-align: center; margin: 25px 0 15px; font-family: 'Code39', monospace; font-size: 26px; letter-spacing: 3px; padding: 10px; background: #f9f9f9; border: 1px dashed #000; }
                  @media print { body { padding: 0; } .invoice { border-width: 4px; padding: 40px; } }
                </style>
              </head>
              <body onload="window.print(); window.close()">
                <div class="invoice">
                  ${getClubHeader(true)}
                  <div class="info-grid">
                    ${getMemberDetails(true)}
                    <div class="info-item" style="text-align: right;">
                      <div class="info-label">FECHA EMISIÓN:</div>
                      <div class="info-value">${formatDate(invoice.paymentDate)}</div>
                      <div style="font-size: 12px; margin-top: 3px;">
                        Vencimiento: ${formatDate(invoice.dueDate)}<br>
                        Estado: ${invoice.status === 'paid' ? '✅ PAGADA' : '⏳ PENDIENTE'}
                      </div>
                      <div style="margin-top: 12px; padding-top: 10px; border-top: 1px dashed #000; font-size: 11px; background: #f9f9f9; border-radius: 4px;">
                        <strong>N° Factura:</strong> ${invoice.invoiceNumber || 'N/A'}<br>
                        <strong>ID Transacción:</strong> ${invoice._id}
                      </div>
                    </div>
                  </div>
                  
                  <table>
                    <thead>
                      <tr>
                        <th>DESCRIPCIÓN</th>
                        <th style="text-align: right;">CANT.</th>
                        <th style="text-align: right;">IMPORTE</th>
                        <th style="text-align: right;">TOTAL</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${getServiceDetails(true)}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colspan="3" style="text-align: right; padding: 10px; font-weight: bold; background: #f5f5f5;">SUBTOTAL:</td>
                        <td style="text-align: right; padding: 10px; background: #f5f5f5;">${formatCurrency(invoice.amount)}</td>
                      </tr>
                      <tr>
                        <td colspan="3" style="text-align: right; padding: 10px; font-weight: bold; background: #f5f5f5;">DESCUENTOS:</td>
                        <td style="text-align: right; padding: 10px; color: #dc2626; background: #f5f5f5;">${formatCurrency(0)}</td>
                      </tr>
                      <tr class="total-row">
                        <td colspan="3" style="text-align: right; padding: 15px; font-size: 16px;">TOTAL A PAGAR:</td>
                        <td style="text-align: right; padding: 15px; font-size: 18px; color: #10b981;">${formatCurrency(invoice.amount)}</td>
                      </tr>
                    </tfoot>
                  </table>
                  
                  <div style="margin-top: 25px; padding: 15px; background: #f9f9f9; border-left: 4px solid #000; border-radius: 4px;">
                    <div style="font-size: 12px; color: #555; margin-bottom: 4px; font-weight: bold;">MÉTODO DE PAGO:</div>
                    <div style="font-weight: bold; font-size: 14px;">${paymentMethodText(invoice.paymentMethod)}</div>
                    ${invoice.notes ? `
                      <div style="margin-top: 12px; padding-top: 10px; border-top: 1px dashed #000;">
                        <div style="font-size: 11px; color: #666; margin-bottom: 3px; font-weight: bold;">Notas:</div>
                        <div style="font-size: 12px;">${invoice.notes}</div>
                      </div>
                    ` : ''}
                  </div>
                  
                  <div class="barcode">
                    ${invoiceNumber}
                  </div>
                  
                  <div class="footer">
                    <div style="font-weight: bold; margin-bottom: 4px;">${clubConfig.name}</div>
                    <div>${clubConfig.address} • ${clubConfig.city}, ${clubConfig.province} ${clubConfig.postalCode}</div>
                    <div>Tel: ${clubConfig.phone} • Email: ${clubConfig.email}</div>
                    ${clubConfig.cuit ? `<div><strong>CUIT:</strong> ${clubConfig.cuit} ${clubConfig.iibb ? `• <strong>IIBB:</strong> ${clubConfig.iibb}` : ''}</div>` : ''}
                    ${clubConfig.condicionIVA ? `<div><strong>Condición IVA:</strong> ${clubConfig.condicionIVA}</div>` : ''}
                    <div style="margin-top: 15px; padding-top: 10px; border-top: 1px solid #000; font-size: 10px; color: #666;">
                      <div>Esta es una factura digital válida • No requiere firma</div>
                      <div>ID de Transacción: ${invoice._id} • N° de Factura: ${invoice.invoiceNumber || 'N/A'}</div>
                      <div style="margin-top: 8px; font-weight: bold;">¡Gracias por ser parte de nuestro club!</div>
                    </div>
                  </div>
                </div>
              </body>
              </html>
            `);
            printWindow.document.close();
          }
          return false;
        }
      });
    } catch (error: any) {
      Swal.close();
      Swal.fire({
        icon: "error",
        title: "¡Factura no disponible!",
        html: `
          <div style="text-align: center; line-height: 1.6;">
            <p>No se pudieron cargar los detalles de la factura #${invoiceNumber}</p>
            <p style="color: #9ca3af; font-size: 0.9em; margin-top: 10px;">
              Posibles causas:<br>
              • La factura aún no fue generada<br>
              • Problema temporal de conexión<br>
              • El socio no tiene historial de pagos
            </p>
          </div>
        `,
        background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
        color: "#ffffff",
        confirmButtonColor: "#dc2626",
        confirmButtonText: "Aceptar",
      });
    }
  };

  // 🔹 Generar facturas en lote (CON SOPORTE PARA DATOS PERSONALIZADOS)
  const generateInvoices = async (customData?: {
    amount: number;
    description: string;
    serviceType: string;
    dueDate?: string;
  }) => {
    if (selectedMembers.length === 0) {
      showErrorAlert("Seleccione al menos un socio");
      return;
    }

    if (customData) {
      if (!customData.amount || customData.amount <= 0) {
        showErrorAlert("El monto debe ser mayor a 0");
        return;
      }
      if (!customData.description?.trim()) {
        showErrorAlert("La descripción del servicio es obligatoria");
        return;
      }
    }

    setIsLoading(true);
    try {
      const res = await authFetch( // ✅ Usar authFetch
        `${API_BASE_URL}/api/uid/payments/batch-invoice`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            memberIds: selectedMembers,
            dueDate: customData?.dueDate
              ? new Date(customData.dueDate).toISOString()
              : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            customAmount: customData?.amount,
            description: customData?.description,
            serviceType: customData?.serviceType,
          }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Error al generar facturas");
      }

      const data = await res.json();

      // ... resto del código de generación de facturas (sin cambios) ...

      setSelectedMembers([]);
      fetchMembers();
    } catch (error: any) {
      showErrorAlert(error.message || "Error al generar facturas");
    } finally {
      setIsLoading(false);
    }
  };

  // 🔹 Alertas
  const showSuccessAlert = (message: string) => {
    Swal.fire({
      icon: "success",
      title: "¡Operación Exitosa!",
      text: message,
      background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
      color: "#ffffff",
      iconColor: "#FFD700",
      confirmButtonColor: "#FFD700",
      confirmButtonText: "Aceptar",
      customClass: {
        popup: "premium-alert",
        title: "glow-text",
      },
      backdrop: `
        rgba(0,0,0,0.9)
        url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h40v40H0z' fill='none'/%3E%3Cpath d='M0 0h20v20H0zM20 20h20v20H20z' fill='%23FFD700' fill-opacity='0.05'/%3E%3C/svg%3E")
      `,
    });
  };

  const showErrorAlert = (message: string) => {
    Swal.fire({
      icon: "error",
      title: "¡Error!",
      text: message,
      background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
      color: "#ffffff",
      iconColor: "#ff4444",
      confirmButtonColor: "#ff4444",
      confirmButtonText: "Aceptar",
      customClass: {
        popup: "premium-alert",
      },
    });
  };

  // 🔹 Funciones de formato reutilizables
  const formatDate = (dateString: string | null | Date) => {
    if (!dateString) return "N/A";
    const date = typeof dateString === "string" ? new Date(dateString) : dateString;
    return date.toLocaleDateString("es-AR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // 🔹 Filtrar miembros según estado
  const filteredMembers = members.filter(member => {
    if (filterStatus === "all") return true;
    if (filterStatus === "active") return member.status === "active";
    if (filterStatus === "overdue") return member.status === "overdue";
    return true;
  });

  return {
    members,
    selectedMember,
    setSelectedMember,
    paymentForm,
    setPaymentForm,
    isLoading,
    selectedMembers,
    setSelectedMembers,
    filterStatus,
    setFilterStatus,
    stats,
    filteredMembers,
    registerPayment,
    toggleAccess,
    generateInvoices,
    viewInvoice,
    formatDate,
    formatCurrency,
    fetchMembers,
  };
}