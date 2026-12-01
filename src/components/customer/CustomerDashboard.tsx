import React from 'react';
import {
  Calendar,
  Wrench,
  Clock,
  Bike,
  Package,
  Bell,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { User, Motorcycle, Booking, ServiceJob, ServiceReminder } from '../../types';
import {
  formatRupiah,
  formatDateIndo,
  getServiceStatusColor,
  getBookingStatusBadge,
} from '../../utils/formatters';

interface CustomerDashboardProps {
  customer: User;
  motorcycles: Motorcycle[];
  bookings: Booking[];
  jobs: ServiceJob[];
  reminders: ServiceReminder[];
  onNavigate: (tab: string) => void;
  onOpenBooking: (motorcycleId?: string) => void;
  onOpenInvoice: (job: ServiceJob) => void;
}

export const CustomerDashboard: React.FC<CustomerDashboardProps> = ({
  customer,
  motorcycles,
  bookings,
  jobs,
  reminders,
  onNavigate,
  onOpenBooking,
  onOpenInvoice,
}) => {
  // Find if any motorcycle is currently in workshop (status != Bisa Diambil or recent)
  const activeJob = jobs.find(
    (j) => j.currentStatus !== 'Bisa Diambil'
  );

  const activeJobMoto = activeJob
    ? motorcycles.find((m) => m.id === activeJob.motorcycleId)
    : undefined;

  // Upcoming scheduled booking
  const upcomingBooking = bookings.find(
    (b) => b.status === 'confirmed' || b.status === 'pending'
  );
  const upcomingBookingMoto = upcomingBooking
    ? motorcycles.find((m) => m.id === upcomingBooking.motorcycleId)
    : undefined;

  // Urgent reminders
  const urgentReminder = reminders.find((r) => r.isDue);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-white border border-zinc-200 p-6 md:p-7 space-y-4 shadow-xs">
        <div className="max-w-2xl space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-600">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-900"></span>
            <span>PBHTech Service Portal</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-zinc-900 tracking-tight">
            Halo, <span className="text-zinc-900 font-extrabold">{customer.name}</span>
          </h1>
          <p className="text-xs md:text-sm text-zinc-600 leading-relaxed">
            Pantau progres servis motor secara realtime, buat janji temu servis tanpa antre, dan dapatkan pengingat servis otomatis berbasis jarak tempuh.
          </p>
        </div>

        <div className="pt-1 flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onOpenBooking()}
            className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs flex items-center gap-2 transition-all shadow-xs"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Booking Servis</span>
          </button>
          <button
            onClick={() => onNavigate('tracker')}
            className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border border-zinc-200 font-medium text-xs flex items-center gap-2 transition-colors"
          >
            <Wrench className="w-3.5 h-3.5 text-zinc-600" />
            <span>Lacak Motor</span>
          </button>
        </div>
      </div>

      {/* Realtime Workshop Alert Card (If motor is in workshop) */}
      {activeJob && (
        <div className="p-5 rounded-xl bg-zinc-900 text-white shadow-xs space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white shrink-0">
                <Bike className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-zinc-800 text-white border border-zinc-700">
                    {activeJobMoto?.plateNumber || 'Motor Anda'}
                  </span>
                  <span className="text-xs font-medium text-zinc-300">
                    Sedang di PBHTech Workshop
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white mt-1">
                  Status: <span>{activeJob.currentStatus}</span>
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Pit {activeJob.bayNumber || 1} · Mekanik: {activeJob.mechanicName || 'Mekanik PBHTech'} · {activeJob.mechanicNotes || 'Dalam proses pengerjaan'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('tracker')}
                className="px-3.5 py-2 rounded-lg bg-white hover:bg-zinc-100 text-zinc-900 font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <span>Lihat Live Tracker</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Service Reminder Card */}
      {urgentReminder && (
        <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white border border-zinc-200 text-zinc-800 flex items-center justify-center shrink-0">
              <Bell className="w-4.5 h-4.5" />
            </div>
            <div>
              <p className="font-semibold text-zinc-900">
                Pengingat: Waktunya Servis Berkala Motor Anda
              </p>
              <p className="text-zinc-500">
                Sisa jarak tempuh <span className="font-medium text-zinc-800">{urgentReminder.kmRemaining} KM</span> (Jatuh tempo: {formatDateIndo(urgentReminder.dueDate)}).
              </p>
            </div>
          </div>
          <button
            onClick={() => onOpenBooking(urgentReminder.motorcycleId)}
            className="px-3.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs shrink-0 flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <span>Jadwalkan Servis</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Grid: Jadwal Terdekat & Motor Terdaftar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Jadwal Booking Terdekat (2 Cols) */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-zinc-700" />
              <h3 className="text-sm font-bold text-zinc-900">Jadwal Booking Servis Terdekat</h3>
            </div>
            <button
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:underline"
            >
              Lihat Riwayat
            </button>
          </div>

          {upcomingBooking ? (
            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-200">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white text-zinc-800 border border-zinc-200">
                      {upcomingBooking.bookingCode}
                    </span>
                    <span className="text-xs font-semibold text-zinc-900">
                      {upcomingBookingMoto?.brand} {upcomingBookingMoto?.model} ({upcomingBookingMoto?.plateNumber})
                    </span>
                  </div>
                  <p className="text-xs text-zinc-700 font-medium mt-1">
                    {upcomingBooking.serviceType}
                  </p>
                </div>
                <div>
                  {(() => {
                    const badge = getBookingStatusBadge(upcomingBooking.status);
                    return (
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-semibold border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    );
                  })()}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs text-zinc-600">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-zinc-400" />
                  <span>Tanggal: <strong className="text-zinc-900">{formatDateIndo(upcomingBooking.scheduledDate)}</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-zinc-400" />
                  <span>Jam: <strong className="text-zinc-900">{upcomingBooking.scheduledTime} WIB</strong></span>
                </div>
              </div>

              {upcomingBooking.complaint && (
                <p className="text-xs text-zinc-600 bg-white p-2.5 rounded-lg border border-zinc-200">
                  Keluhan: <span className="text-zinc-800 italic">"{upcomingBooking.complaint}"</span>
                </p>
              )}
            </div>
          ) : (
            <div className="p-8 rounded-xl bg-zinc-50 border border-zinc-200/60 text-center space-y-2">
              <Calendar className="w-8 h-8 text-zinc-400 mx-auto" />
              <p className="text-xs font-medium text-zinc-600">
                Tidak ada jadwal booking aktif saat ini.
              </p>
              <button
                onClick={() => onOpenBooking()}
                className="text-xs text-zinc-900 font-semibold hover:underline"
              >
                + Buat Janji Temu Servis Sekarang
              </button>
            </div>
          )}
        </div>

        {/* Ringkasan Garasi Motor (1 Col) */}
        <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bike className="w-4 h-4 text-zinc-700" />
              <h3 className="text-sm font-bold text-zinc-900">Motor Terdaftar</h3>
            </div>
            <button
              onClick={() => onNavigate('motorcycles')}
              className="text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:underline"
            >
              Kelola Garasi
            </button>
          </div>

          <div className="space-y-2.5">
            {motorcycles.map((moto) => (
              <div
                key={moto.id}
                className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 hover:border-zinc-300 transition-colors flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-white text-zinc-800 border border-zinc-200">
                      {moto.plateNumber}
                    </span>
                    <span className="text-xs font-semibold text-zinc-900">
                      {moto.model}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {moto.currentKm.toLocaleString('id-ID')} KM · Thn {moto.year}
                  </p>
                </div>
                <button
                  onClick={() => onOpenBooking(moto.id)}
                  className="p-2 rounded-lg bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-200 transition-colors"
                  title="Booking Servis"
                >
                  <Wrench className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <button
          onClick={() => onOpenBooking()}
          className="p-4 rounded-xl bg-white border border-zinc-200 hover:border-zinc-300 text-left transition-all group space-y-1.5 shadow-xs"
        >
          <div className="w-8 h-8 rounded-lg bg-zinc-100 text-zinc-800 flex items-center justify-center">
            <Calendar className="w-4 h-4" />
          </div>
          <p className="text-xs font-bold text-zinc-900">
            Booking Service
          </p>
          <p className="text-[11px] text-zinc-500">Pilih slot tanggal & jam</p>
        </button>

        <button
          onClick={() => onNavigate('tracker')}
          className="p-4 rounded-xl bg-white border border-zinc-200 hover:border-zinc-300 text-left transition-all group space-y-1.5 shadow-xs"
        >
          <div className="w-8 h-8 rounded-lg bg-zinc-100 text-zinc-800 flex items-center justify-center">
            <Wrench className="w-4 h-4" />
          </div>
          <p className="text-xs font-bold text-zinc-900">
            Lacak Realtime
          </p>
          <p className="text-[11px] text-zinc-500">Lihat progres di pit bay</p>
        </button>

        <button
          onClick={() => onNavigate('reminders')}
          className="p-4 rounded-xl bg-white border border-zinc-200 hover:border-zinc-300 text-left transition-all group space-y-1.5 shadow-xs"
        >
          <div className="w-8 h-8 rounded-lg bg-zinc-100 text-zinc-800 flex items-center justify-center">
            <Bell className="w-4 h-4" />
          </div>
          <p className="text-xs font-bold text-zinc-900">
            Pengingat Servis
          </p>
          <p className="text-[11px] text-zinc-500">Jadwal berkala & KM</p>
        </button>

        <button
          onClick={() => onNavigate('catalog')}
          className="p-4 rounded-xl bg-white border border-zinc-200 hover:border-zinc-300 text-left transition-all group space-y-1.5 shadow-xs"
        >
          <div className="w-8 h-8 rounded-lg bg-zinc-100 text-zinc-800 flex items-center justify-center">
            <Package className="w-4 h-4" />
          </div>
          <p className="text-xs font-bold text-zinc-900">
            Katalog Sparepart
          </p>
          <p className="text-[11px] text-zinc-500">Oli, ban & part asli</p>
        </button>
      </div>
    </div>
  );
};
