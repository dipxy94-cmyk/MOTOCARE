import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  User,
  Bike,
  Filter,
  Check,
  X,
  AlertCircle,
  CalendarCheck,
} from 'lucide-react';
import { Booking, BookingStatus, Motorcycle, User as UserType } from '../../types';
import { workshopService } from '../../services/workshopService';
import { formatDateIndo, getBookingStatusBadge } from '../../utils/formatters';

interface AdminBookingManagerProps {
  bookings: Booking[];
  users: UserType[];
  motorcycles: Motorcycle[];
  onRefresh: () => void;
}

export const AdminBookingManager: React.FC<AdminBookingManagerProps> = ({
  bookings,
  users,
  motorcycles,
  onRefresh,
}) => {
  const [filterStatus, setFilterStatus] = useState<string>('all');
  
  // Modals state
  const [approvingBooking, setApprovingBooking] = useState<Booking | null>(null);
  const [pitAssigned, setPitAssigned] = useState('Pit 1 (Quick Service)');
  const [mechanicName, setMechanicName] = useState('Rudi Hartono');
  const [adminNote, setAdminNote] = useState('');

  const [rejectingBooking, setRejectingBooking] = useState<Booking | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const [reschedulingBooking, setReschedulingBooking] = useState<Booking | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('09:30');

  const filteredBookings = bookings.filter((b) => {
    if (filterStatus === 'all') return true;
    return b.status === filterStatus;
  });

  const handleConfirmApproval = () => {
    if (!approvingBooking) return;
    workshopService.updateBookingStatus(approvingBooking.id, 'confirmed', {
      pitAssigned,
      mechanicName,
      adminNote,
    });
    setApprovingBooking(null);
    onRefresh();
  };

  const handleConfirmRejection = () => {
    if (!rejectingBooking) return;
    if (!rejectionReason.trim()) {
      alert('Mohon masukkan alasan penolakan.');
      return;
    }
    workshopService.updateBookingStatus(rejectingBooking.id, 'rejected', {
      rejectionReason,
    });
    setRejectingBooking(null);
    onRefresh();
  };

  const handleConfirmReschedule = () => {
    if (!reschedulingBooking || !newDate) return;
    const b = reschedulingBooking;
    workshopService.updateBookingStatus(b.id, 'confirmed', {
      adminNote: `Dijadwalkan ulang ke ${newDate} pk ${newTime} WIB`,
    });
    b.scheduledDate = newDate;
    b.scheduledTime = newTime;
    setReschedulingBooking(null);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-zinc-700" />
            Manajemen Permintaan Booking Service
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Terima, tolak, atau jadwalkan ulang booking kedatangan pelanggan bengkel
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 bg-zinc-100 p-1 rounded-xl border border-zinc-200">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'pending', label: 'Menunggu' },
            { id: 'confirmed', label: 'Disetujui' },
            { id: 'rejected', label: 'Ditolak' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                filterStatus === tab.id
                  ? 'bg-white text-zinc-900 font-semibold shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Info Kuota & Limit Antrean Harian */}
      <div className="p-4 rounded-xl bg-white border border-zinc-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-zinc-100 flex items-center justify-center font-bold text-zinc-800">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-zinc-900">Batas Kuota Antrean Booking:</span>
              <span className="px-2 py-0.5 rounded font-extrabold bg-zinc-900 text-white text-[11px]">
                {workshopService.getDailyQueueLimit()} Motor / Hari
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Jika antrean pada suatu tanggal mencapai limit, tanggal tersebut otomatis berubah menjadi <strong>merah</strong> dan terkunci di aplikasi booking pelanggan.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <span className="text-[11px] text-zinc-500">Ubah Limit:</span>
          {[5, 8, 10, 15].map((lim) => (
            <button
              key={lim}
              onClick={() => {
                workshopService.setDailyQueueLimit(lim);
                onRefresh();
              }}
              className={`px-2.5 py-1 rounded-md font-bold text-xs transition-colors ${
                workshopService.getDailyQueueLimit() === lim
                  ? 'bg-zinc-900 text-white'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              {lim}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-white border border-zinc-200 space-y-2 shadow-xs">
          <CalendarCheck className="w-8 h-8 text-zinc-400 mx-auto" />
          <p className="text-sm font-semibold text-zinc-800">Tidak ada booking yang sesuai</p>
          <p className="text-xs text-zinc-500">Coba pilih tab filter status lainnya di atas.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBookings.map((bkg) => {
            const customer = users.find((u) => u.id === bkg.userId);
            const moto = motorcycles.find((m) => m.id === bkg.motorcycleId);
            const badge = getBookingStatusBadge(bkg.status);

            return (
              <div
                key={bkg.id}
                className="p-5 rounded-xl bg-white border border-zinc-200 hover:border-zinc-300 shadow-xs transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Left Info */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-zinc-100 text-zinc-900 border border-zinc-200">
                      {bkg.bookingCode}
                    </span>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-medium border ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    <span className="text-xs text-zinc-400">
                      Dibuat: {formatDateIndo(bkg.createdAt.split('T')[0])}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-zinc-900">
                      {customer?.name || 'Pelanggan'} ·{' '}
                      <span className="text-zinc-800 font-mono">
                        {moto?.plateNumber || 'Plat Motor'}
                      </span>{' '}
                      ({moto?.brand} {moto?.model})
                    </h3>
                    <p className="text-xs text-zinc-700 font-medium mt-0.5">
                      Paket: {bkg.serviceType}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Jadwal Kedatangan:{' '}
                      <strong className="text-zinc-800 font-semibold">
                        {formatDateIndo(bkg.scheduledDate)}
                      </strong>{' '}
                      pukul <strong className="text-zinc-800 font-semibold">{bkg.scheduledTime} WIB</strong>
                    </p>
                  </div>

                  {bkg.complaint && (
                    <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-700">
                      <span className="text-zinc-400 font-medium">Keluhan: </span>
                      "{bkg.complaint}"
                    </div>
                  )}

                  {bkg.adminNote && (
                    <p className="text-[11px] text-zinc-600">
                      Catatan Admin: {bkg.adminNote} (Pit: {bkg.pitAssigned}, Mekanik: {bkg.mechanicName})
                    </p>
                  )}

                  {bkg.rejectionReason && (
                    <p className="text-[11px] text-rose-600">
                      Alasan Ditolak: {bkg.rejectionReason}
                    </p>
                  )}
                </div>

                {/* Right Actions */}
                <div className="flex flex-wrap lg:flex-col items-end gap-2 shrink-0">
                  {bkg.status === 'pending' && (
                    <>
                      <button
                        onClick={() => {
                          setApprovingBooking(bkg);
                          setAdminNote('');
                        }}
                        className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Terima & Buka Job</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setReschedulingBooking(bkg);
                            setNewDate(bkg.scheduledDate);
                            setNewTime(bkg.scheduledTime);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-medium border border-zinc-200 transition-colors"
                        >
                          Jadwalkan Ulang
                        </button>
                        <button
                          onClick={() => {
                            setRejectingBooking(bkg);
                            setRejectionReason('');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-zinc-200 text-xs font-medium transition-colors"
                        >
                          Tolak
                        </button>
                      </div>
                    </>
                  )}

                  {bkg.status === 'confirmed' && (
                    <span className="text-xs text-zinc-700 font-medium flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Telah Dimasukkan ke Antrean
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Approve Booking Modal */}
      {approvingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl p-6 space-y-4 text-zinc-900 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Terima Booking #{approvingBooking.bookingCode}
              </h3>
              <button
                onClick={() => setApprovingBooking(null)}
                className="text-zinc-400 hover:text-zinc-700 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Tentukan Pit Bay Bengkel *</label>
                <select
                  value={pitAssigned}
                  onChange={(e) => setPitAssigned(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-zinc-400"
                >
                  <option value="Pit 1 (Quick Service / Tune Up)">Pit 1 (Quick Service / Tune Up)</option>
                  <option value="Pit 2 (Piaggio / Maxi Scooter)">Pit 2 (Piaggio / Maxi Scooter)</option>
                  <option value="Pit 3 (Heavy Repair & Overhaul)">Pit 3 (Heavy Repair & Overhaul)</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Tugaskan Mekanik *</label>
                <select
                  value={mechanicName}
                  onChange={(e) => setMechanicName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-zinc-400"
                >
                  <option value="Rudi Hartono (Mekanik Senior)">Rudi Hartono (Mekanik Senior)</option>
                  <option value="Agus Santoso (Spesialis CVT/Injeksi)">Agus Santoso (Spesialis CVT/Injeksi)</option>
                  <option value="Hendra Gunawan (Spesialis Mesin & Ban)">Hendra Gunawan (Spesialis Mesin & Ban)</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Catatan Tambahan untuk Tim</label>
                <textarea
                  rows={2}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Siapkan sparepart oli dan kampas rem cadangan..."
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
                ></textarea>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setApprovingBooking(null)}
                className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmApproval}
                className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white shadow-xs transition-colors"
              >
                Konfirmasi & Buka Job
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl p-6 space-y-4 text-zinc-900 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-500" />
                Tolak Booking #{rejectingBooking.bookingCode}
              </h3>
              <button onClick={() => setRejectingBooking(null)} className="text-zinc-400 hover:text-zinc-700 p-1 rounded-lg">
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <label className="block text-zinc-700 font-medium">
                Alasan Penolakan (Akan diinformasikan ke Pelanggan) *
              </label>
              <textarea
                rows={3}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Contoh: Slot bengkel pada jam tersebut sudah penuh. Silakan pilih hari atau jam lain."
                className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
              ></textarea>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setRejectingBooking(null)}
                className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmRejection}
                className="flex-1 py-2 text-xs font-medium rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors"
              >
                Tolak Permintaan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {reschedulingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl p-6 space-y-4 text-zinc-900 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-zinc-700" />
                Jadwalkan Ulang Booking #{reschedulingBooking.bookingCode}
              </h3>
              <button onClick={() => setReschedulingBooking(null)} className="text-zinc-400 hover:text-zinc-700 p-1 rounded-lg">
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Tanggal Baru *</label>
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-zinc-400"
                />
              </div>

              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Jam Kedatangan Baru *</label>
                <select
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-zinc-400"
                >
                  <option value="08:30">08:30 WIB</option>
                  <option value="09:30">09:30 WIB</option>
                  <option value="10:30">10:30 WIB</option>
                  <option value="13:00">13:00 WIB</option>
                  <option value="14:30">14:30 WIB</option>
                  <option value="16:00">16:00 WIB</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setReschedulingBooking(null)}
                className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmReschedule}
                className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white shadow-xs transition-colors"
              >
                Simpan Jadwal Baru
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
