export interface Member {
  _id: string;
  nombre: string;
  apellido: string;
  dni: string;
  email?: string;
  telefono?: string;
  rfidTag?: string;
  allowedDoors?: string[];
  accessEnabled?: boolean;
  lastPaymentDate?: string | null;
  nextDueDate?: string | null;
  paymentStatus: 'active' | 'overdue' | 'pending';
  monthlyFee?: number;
  lastAccess?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  _id: string;
  memberId: string;
  amount: number;
  paymentMethod: 'efectivo' | 'mercado-pago' | 'transferencia' | 'tarjeta';
  paymentDate: string;
  dueDate: string;
  status: 'pending' | 'paid' | 'overdue';
  notes?: string;
  invoiceNumber?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentStats {
  totalMembers: number;
  activeMembers: number;
  overdueMembers: number;
  paymentsThisMonth: number;
  totalRevenue: number;
  averagePayment: number;
}