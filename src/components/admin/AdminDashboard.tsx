import React, { useState } from 'react';
import {
  Users,
  Wrench,
  Clock,
  AlertTriangle,
  Calendar,
  DollarSign,
  Package,
  Bike,
  CheckCircle2,
  ArrowRight,
  Printer,
} from 'lucide-react';
import { Booking, ServiceJob, Sparepart, User, Motorcycle } from '../../types';
import { formatRupiah, formatDateIndo } from '../../utils/formatters';
import { PrintReportModal } from '../common/PrintReportModal';
import { workshopService } from '../../services/workshopService';

interface AdminDashboardProps {
  bookings: Booking[];
  jobs: ServiceJob[];
  spareparts: Sparepart[];
  users: User[];
  motorcycles: Motorcycle[];
  onNavigate: (tab: string) => void;
  onApproveBooking: (bookingId: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  bookings,
  jobs,
  spareparts,
  users,
  motorcycles,
  onNavigate,
  onApproveBooking,
}) => {
  const [isPrintReportOpen, setIsPrintReportOpen] = useState(false);
  // Metrics calculation
  const customersCount = users.filter((u) => u.role === 'customer').length;
  const inProgressJobs = jobs.filter((j) => j.currentStatus === 'Sedang Dikerjakan');
  const queuedJobs = jobs.filter((j) => j.currentStatus === 'Menunggu Antrean');
  const pendingBookings = bookings.filter((b) => b.status === 'pending');
  const lowStockParts = spareparts.filter((p) => p.stock <= p.minStock);

  // Today's total estimate revenue
  const totalRevenue = jobs.reduce((sum, j) => sum + (j.isPaid ? j.totalCost : 0), 0);

  // Workshop Bay Status (Pit 1, Pit 2, Pit 3)
  const bayStatus = [1, 2, 3].map((bayNumber) => {
    const activeJobOnBay = jobs.find(
      (j) =>
        j.bayNumber === bayNumber &&
        (j.currentStatus === 'Sedang Dikerjakan' ||
          j.currentStatus === 'Menunggu Antrean' ||
          j.currentStatus === 'Menunggu Sparepart')
    );
    const bayMoto = activeJobOnBay
      ? motorcycles.find((m) => m.id === activeJobOnBay.motorcycleId)
      : undefined;

    return {
      bayNumber,
      job: activeJobOnBay,
      motorcycle: bayMoto,
    };
  });

  return (
    <div className="space-y-6">
      {/* Admin Operational Header & Quick Report Action */}
      <div className="p-5 rounded-2xl bg-zinc-950 text-white border border-zinc-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700">
              Admin & Service Advisor
            </span>
            <span className="text-xs text-zinc-400">· Kendali Operasional Harian</span>
          </div>
          <h2 className="text-lg font-extrabold text-white mt-1">
            Ringkasan Operasional & Workshop Bengkel
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Monitoring antrean pit, jadwal booking harian, dan ketersediaan stok suku cadang.
          </p>
        </div>

        <button
          onClick={() => setIsPrintReportOpen(true)}
          className="px-4 py-2 rounded-xl bg-white text-zinc-950 hover:bg-zinc-100 font-bold text-xs flex items-center gap-2 transition-colors shadow-xs self-start sm:self-auto shrink-0"
        >
          <Printer className="w-3.5 h-3.5 text-zinc-950" />
          <span>Cetak Rekap Operasional</span>
        </button>
      </div>

      {/* Metrics Banner Grid - Simple Modern Style */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Metric 1: Antrean */}
        <div className="p-4.5 rounded-xl bg-white border border-zinc-200 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium">Menunggu Antrean</span>
            <Clock className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-zinc-900 tracking-tight">
              {queuedJobs.length + pendingBookings.length}
            </h3>
            <p className="text-[11px] text-zinc-500 font-medium mt-0.5">
              {pendingBookings.length} booking menunggu respon
            </p>
          </div>
        </div>

        {/* Metric 2: Sedang Dikerjakan */}
        <div className="p-4.5 rounded-xl bg-white border border-zinc-200 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium">Sedang Dikerjakan</span>
            <Wrench className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-zinc-900 tracking-tight">
              {inProgressJobs.length} <span className="text-sm font-normal text-zinc-500">Motor</span>
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">Aktif di Pit Bay</p>
          </div>
        </div>

        {/* Metric 3: Total Pelanggan */}
        <div className="p-4.5 rounded-xl bg-white border border-zinc-200 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium">Total Pelanggan</span>
            <Users className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-zinc-900 tracking-tight">
              {customersCount}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              {motorcycles.length} motor terdaftar
            </p>
          </div>
        </div>

        {/* Metric 4: Total Omset */}
        <div className="p-4.5 rounded-xl bg-white border border-zinc-200 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium">Pendapatan Servis</span>
            <DollarSign className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="mt-3">
            <h3 className="text-xl font-bold text-zinc-900 tracking-tight">
              {formatRupiah(totalRevenue)}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">Total transaksi lunas</p>
          </div>
        </div>
      </div>

      {/* Low Stock Warning Banner if any */}
      {lowStockParts.length > 0 && (
        <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-zinc-700 shrink-0" />
            <span className="text-zinc-700">
              Peringatan Inventaris: Terdapat <strong className="text-zinc-900 font-semibold">{lowStockParts.length} jenis sparepart</strong> dengan stok menipis (seperti {lowStockParts[0].name}).
            </span>
          </div>
          <button
            onClick={() => onNavigate('spareparts')}
            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium shrink-0 transition-colors"
          >
            Update Stok Sekarang &rarr;
          </button>
        </div>
      )}

      {/* Workshop Bay Live Status (Pit 1, Pit 2, Pit 3) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
            <Wrench className="w-4 h-4 text-zinc-700" />
            Live Status Pit Bay Bengkel
          </h2>
          <button
            onClick={() => onNavigate('workshop')}
            className="text-xs text-zinc-600 hover:text-zinc-900 font-medium hover:underline"
          >
            Kelola Pengerjaan Lengkap &rarr;
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {bayStatus.map(({ bayNumber, job, motorcycle }) => {
            const isBusy = !!job;
            return (
              <div
                key={bayNumber}
                className={`p-4.5 rounded-xl border transition-all ${
                  isBusy
                    ? 'bg-white border-zinc-300 shadow-xs'
                    : 'bg-zinc-50/60 border-zinc-200'
                }`}
              >
                <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${isBusy ? 'bg-zinc-900' : 'bg-zinc-300'}`}></span>
                    <span className="font-semibold text-xs text-zinc-900">
                      Pit Bay #{bayNumber}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-medium px-2 py-0.5 rounded border ${
                      isBusy
                        ? 'bg-zinc-100 text-zinc-800 border-zinc-200'
                        : 'bg-zinc-100 text-zinc-500 border-zinc-200'
                    }`}
                  >
                    {isBusy ? job.currentStatus : 'Kosong / Standby'}
                  </span>
                </div>

                <div className="pt-3 min-h-[85px] flex flex-col justify-between">
                  {isBusy && motorcycle ? (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-zinc-900 px-1.5 py-0.5 rounded bg-zinc-100 border border-zinc-200">
                          {motorcycle.plateNumber}
                        </span>
                        <span className="text-xs font-semibold text-zinc-800">
                          {motorcycle.model}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 line-clamp-1">
                        Mekanik: {job.mechanicName || 'Mekanik'} · {job.mechanicNotes || 'Sedang proses'}
                      </p>
                    </div>
                  ) : (
                    <div className="text-xs text-zinc-400 italic flex items-center justify-center h-full">
                      Siap menerima motor berikutnya
                    </div>
                  )}

                  {isBusy && (
                    <button
                      onClick={() => onNavigate('workshop')}
                      className="mt-2.5 w-full py-1.5 text-[11px] font-medium bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-lg transition-colors border border-zinc-200"
                    >
                      Update Status Progres
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Grid: Permintaan Booking Terbaru & Aksi Cepat */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Booking Menunggu Persetujuan (2 Cols) */}
        <div className="lg:col-span-2 p-5 rounded-xl bg-white border border-zinc-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-zinc-700" />
              <h3 className="text-sm font-bold text-zinc-900">
                Permintaan Booking Menunggu Konfirmasi ({pendingBookings.length})
              </h3>
            </div>
            <button
              onClick={() => onNavigate('bookings')}
              className="text-xs text-zinc-600 hover:text-zinc-900 font-medium hover:underline"
            >
              Lihat Semua Booking
            </button>
          </div>

          <div className="space-y-2.5">
            {pendingBookings.length === 0 ? (
              <div className="p-8 rounded-xl bg-zinc-50 border border-zinc-200 text-center text-xs text-zinc-500">
                Tidak ada permintaan booking yang tertunda saat ini. Semua telah ditindaklanjuti.
              </div>
            ) : (
              pendingBookings.slice(0, 3).map((bkg) => {
                const bUser = users.find((u) => u.id === bkg.userId);
                const bMoto = motorcycles.find((m) => m.id === bkg.motorcycleId);

                return (
                  <div
                    key={bkg.id}
                    className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-zinc-900 bg-white px-2 py-0.5 rounded border border-zinc-200">
                          {bkg.bookingCode}
                        </span>
                        <span className="text-xs font-bold text-zinc-900">
                          {bUser?.name} ({bMoto?.plateNumber})
                        </span>
                      </div>
                      <p className="text-xs text-zinc-700 font-medium">
                        {bkg.serviceType}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        Jadwal: {formatDateIndo(bkg.scheduledDate)} pukul {bkg.scheduledTime} WIB
                      </p>
                      {bkg.complaint && (
                        <p className="text-[11px] text-zinc-500 italic">
                          "{bkg.complaint}"
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => onApproveBooking(bkg.id)}
                        className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Terima Booking</span>
                      </button>
                      <button
                        onClick={() => onNavigate('bookings')}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-200 text-xs font-medium transition-colors"
                      >
                        Detail
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Quick Nav Shortcut (1 Col) */}
        <div className="p-5 rounded-xl bg-white border border-zinc-200 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-zinc-900">Menu Cepat Bengkel</h3>
          <div className="space-y-2">
            <button
              onClick={() => onNavigate('workshop')}
              className="w-full p-3 rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 flex items-center justify-between text-left group transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-md bg-white text-zinc-800 border border-zinc-200 flex items-center justify-center">
                  <Wrench className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-900 group-hover:text-black">
                    Manajemen Pengerjaan
                  </p>
                  <p className="text-[11px] text-zinc-500">Update status & suku cadang</p>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              onClick={() => onNavigate('bookings')}
              className="w-full p-3 rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 flex items-center justify-between text-left group transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-md bg-white text-zinc-800 border border-zinc-200 flex items-center justify-center">
                  <Calendar className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-900 group-hover:text-black">
                    Manajemen Booking
                  </p>
                  <p className="text-[11px] text-zinc-500">Terima & jadwalkan ulang</p>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              onClick={() => onNavigate('spareparts')}
              className="w-full p-3 rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 flex items-center justify-between text-left group transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-md bg-white text-zinc-800 border border-zinc-200 flex items-center justify-center">
                  <Package className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-900 group-hover:text-black">
                    Inventaris Sparepart
                  </p>
                  <p className="text-[11px] text-zinc-500">Katalog & kontrol stok</p>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              onClick={() => onNavigate('users')}
              className="w-full p-3 rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 flex items-center justify-between text-left group transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-md bg-white text-zinc-800 border border-zinc-200 flex items-center justify-center">
                  <Users className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-900 group-hover:text-black">
                    Manajemen User & Staf
                  </p>
                  <p className="text-[11px] text-zinc-500">Kelola teknisi, kasir, admin & owner</p>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              onClick={() => onNavigate('customers')}
              className="w-full p-3 rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 flex items-center justify-between text-left group transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-md bg-white text-zinc-800 border border-zinc-200 flex items-center justify-center">
                  <Users className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-900 group-hover:text-black">
                    Database Pelanggan
                  </p>
                  <p className="text-[11px] text-zinc-500">Riwayat motor & catatan</p>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </div>

      {/* MODAL CETAK REKAP LAPORAN OPERASIONAL ADMIN */}
      <PrintReportModal
        isOpen={isPrintReportOpen}
        onClose={() => setIsPrintReportOpen(false)}
        reportType="admin"
        title="Laporan Rekapitulasi Operasional & Layanan Bengkel"
        subtitle="Monitoring Antrean Pit Bay, Permintaan Booking Kedatangan, & Ketersediaan Suku Cadang"
        authorName="Pak Bambang Setyawan"
        authorRole="Kepala Administrasi & Service Advisor"
        periodText="Hari Ini / Posisi Operasional Berjalan"
        summaryMetrics={[
          {
            label: 'Menunggu Antrean',
            value: `${queuedJobs.length + pendingBookings.length} Unit`,
            subtext: `${pendingBookings.length} booking menunggu konfirmasi`,
          },
          {
            label: 'Sedang Dikerjakan',
            value: `${inProgressJobs.length} Motor`,
            subtext: 'Aktif di pit bay mekanik',
          },
          {
            label: 'Total Pelanggan Terdaftar',
            value: `${customersCount} Orang`,
            subtext: `${motorcycles.length} motor tercatat`,
          },
          {
            label: 'Omset Servis Lunas',
            value: formatRupiah(totalRevenue),
            subtext: 'Pendapatan riil kasir',
          },
        ]}
        tableHeaders={['No', 'ID / Faktur', 'Motor (Plat)', 'Pelanggan', 'Pit Bay', 'Mekanik', 'Status Layanan', 'Total Biaya']}
        tableRows={jobs.map((j, i) => {
          const moto = motorcycles.find((m) => m.id === j.motorcycleId);
          const cust = users.find((u) => u.id === j.userId);
          return [
            i + 1,
            j.invoiceNumber || j.id,
            `${moto?.plateNumber || ''} (${moto?.model || ''})`,
            cust?.name || 'Pelanggan',
            j.bayNumber ? `Pit ${j.bayNumber}` : 'Antrean',
            j.mechanicName || 'Belum Ditugaskan',
            j.currentStatus,
            formatRupiah(j.totalCost),
          ];
        })}
        additionalNotes={[
          `Batas kuota antrean booking saat ini diatur sebesar ${workshopService.getDailyQueueLimit()} motor/hari. Jika tanggal booking mencapai kapasitas ini, tanggal otomatis berwarna merah dan terkunci di aplikasi pelanggan.`,
          lowStockParts.length > 0
            ? `Peringatan Inventaris: Terdapat ${lowStockParts.length} jenis sparepart dengan stok di bawah batas minimum (seperti ${lowStockParts[0].name}). Harap segera lakukan restok!`
            : 'Seluruh stok suku cadang dalam kondisi aman dan memenuhi batas minimum inventaris.',
        ]}
      />
    </div>
  );
};
