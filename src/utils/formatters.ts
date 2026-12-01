import { ServiceStatus, BookingStatus } from '../types';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateIndo(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return dateStr;
  }
}

export function formatDateTimeIndo(dateTimeStr: string): string {
  try {
    const date = new Date(dateTimeStr);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return dateTimeStr;
  }
}

export function getServiceStatusColor(status: ServiceStatus): {
  bg: string;
  text: string;
  dot: string;
  border: string;
} {
  switch (status) {
    case 'Menunggu Antrean':
      return {
        bg: 'bg-zinc-100',
        text: 'text-zinc-700',
        dot: 'bg-zinc-400',
        border: 'border-zinc-200',
      };
    case 'Sedang Dikerjakan':
      return {
        bg: 'bg-zinc-900',
        text: 'text-white',
        dot: 'bg-blue-400 animate-pulse',
        border: 'border-zinc-900',
      };
    case 'Menunggu Sparepart':
      return {
        bg: 'bg-amber-50',
        text: 'text-amber-800',
        dot: 'bg-amber-500',
        border: 'border-amber-200',
      };
    case 'Selesai':
      return {
        bg: 'bg-emerald-50',
        text: 'text-emerald-800',
        dot: 'bg-emerald-500',
        border: 'border-emerald-200',
      };
    case 'Bisa Diambil':
      return {
        bg: 'bg-zinc-100',
        text: 'text-zinc-900 font-semibold',
        dot: 'bg-zinc-800',
        border: 'border-zinc-300',
      };
    default:
      return {
        bg: 'bg-zinc-100',
        text: 'text-zinc-700',
        dot: 'bg-zinc-400',
        border: 'border-zinc-200',
      };
  }
}

export function getBookingStatusBadge(status: BookingStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'pending':
      return { label: 'Menunggu Respon', className: 'text-amber-800 bg-amber-50 border-amber-200' };
    case 'confirmed':
      return { label: 'Disetujui', className: 'text-emerald-800 bg-emerald-50 border-emerald-200' };
    case 'rejected':
      return { label: 'Ditolak', className: 'text-rose-800 bg-rose-50 border-rose-200' };
    case 'completed':
      return { label: 'Selesai', className: 'text-zinc-800 bg-zinc-100 border-zinc-200' };
    case 'cancelled':
      return { label: 'Dibatalkan', className: 'text-zinc-500 bg-zinc-100 border-zinc-200' };
    default:
      return { label: status, className: 'text-zinc-700 bg-zinc-100 border-zinc-200' };
  }
}
