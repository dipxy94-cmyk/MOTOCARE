export type UserRole = 'owner' | 'admin' | 'teknisi' | 'kasir' | 'customer';

export type ServiceStatus = 
  | 'Menunggu Antrean'
  | 'Sedang Dikerjakan'
  | 'Menunggu Sparepart'
  | 'Selesai'
  | 'Bisa Diambil';

export type BookingStatus = 
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'completed'
  | 'cancelled';

export interface User {
  id: string;
  uid?: string;
  role: UserRole;
  name: string;
  phone: string;
  email: string;
  password?: string;
  avatar?: string;
  address?: string;
  specialization?: string;
  createdAt: string;
}

export interface Motorcycle {
  id: string;
  userId: string;
  brand: 'Honda' | 'Yamaha' | 'Suzuki' | 'Kawasaki' | 'Vespa' | string;
  model: string;
  year: number;
  plateNumber: string;
  color?: string;
  currentKm: number;
  lastServiceDate?: string;
  lastServiceKm?: number;
}

export interface UsedPart {
  partId: string;
  partName: string;
  price: number;
  quantity: number;
}

export interface Booking {
  id: string;
  bookingCode: string;
  userId: string;
  motorcycleId: string;
  serviceType: string;
  complaint: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  status: BookingStatus;
  pitAssigned?: string;
  mechanicName?: string;
  adminNote?: string;
  rejectionReason?: string;
  createdAt: string;
}

export interface StatusHistoryItem {
  status: ServiceStatus;
  timestamp: string;
  note?: string;
  updatedBy?: string;
}

export interface ServiceJob {
  id: string;
  bookingId?: string; // Optional if walk-in
  userId: string;
  motorcycleId: string;
  currentStatus: ServiceStatus;
  statusHistory: StatusHistoryItem[];
  partsUsed: UsedPart[];
  serviceFee: number;
  totalCost: number;
  mechanicNotes: string;
  bayNumber?: number;
  mechanicName?: string;
  estimatedCompletionTime?: string;
  isPaid?: boolean;
  paymentMethod?: 'Tunai' | 'QRIS' | 'Transfer Bank' | 'Kartu Debit';
  cashierId?: string;
  cashierName?: string;
  paidAt?: string;
  invoiceNumber?: string;
  discount?: number;
  startedAt: string;
  completedAt?: string;
}

export interface Sparepart {
  id: string;
  sku: string;
  name: string;
  category: 'Oli & Pelumas' | 'Ban & Velg' | 'Pengereman' | 'CVT & Rantai' | 'Mesin & Busi' | 'Kelistrikan & Aki' | 'Aksesoris';
  compatibleModels: string[];
  price: number;
  stock: number;
  minStock: number;
  imageUrl: string;
  description: string;
  brand?: string;
}

export interface ServiceReminder {
  id: string;
  motorcycleId: string;
  userId: string;
  serviceType: string;
  dueDate: string;
  dueKm: number;
  currentKm: number;
  isDue: boolean;
  daysRemaining: number;
  kmRemaining: number;
  recommendedAction: string;
}
