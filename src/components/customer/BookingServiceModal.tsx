import React, { useState, useRef, useEffect } from 'react';
import { X, Wrench, AlertCircle, CheckCircle2, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { Motorcycle, User } from '../../types';
import { workshopService } from '../../services/workshopService';

interface BookingServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: User;
  motorcycles: Motorcycle[];
  onBookingSuccess: () => void;
  preselectedMotoId?: string;
  preselectedServiceType?: string;
}

const SERVICE_PACKAGES = [
  {
    title: 'Service Rutin (Tune Up) + Ganti Oli',
    desc: 'Pembersihan injektor/karbu, cek busi, filter udara, rem, kelistrikan & oli baru.',
    duration: '± 45 - 60 Menit',
    estFee: 'Rp 65.000 - Rp 120.000',
  },
  {
    title: 'Service Lengkap CVT Matic',
    desc: 'Bongkar & cuci pulley CVT, ganti grease khusus, cek keausan roller & v-belt.',
    duration: '± 60 Menit',
    estFee: 'Rp 50.000 - Rp 85.000',
  },
  {
    title: 'Service Sistem Pengereman & Ban',
    desc: 'Penggantian kampas rem cakram/tromol, bleeding minyak rem DOT 4, pasang ban baru.',
    duration: '± 30 - 45 Menit',
    estFee: 'Rp 35.000 - Rp 60.000',
  },
  {
    title: 'Kelistrikan, Lampu & Penggantian Aki',
    desc: 'Tes voltase pengisian kiprok, diagnosa soket ECU, penggantian aki gel.',
    duration: '± 30 Menit',
    estFee: 'Rp 25.000 - Rp 50.000',
  },
  {
    title: 'Servis Besar / Turun Mesin (Overhaul)',
    desc: 'Skir klep, ganti ring piston, rantai keteng, pembersihan kerak ruang bakar.',
    duration: '1 - 2 Hari Kerja',
    estFee: 'Rp 250.000 - Rp 450.000',
  },
  {
    title: 'Keluhan Khusus / Diagnosa Kerusakan',
    desc: 'Konsultasi masalah mesin mati mendadak, suara kasar, gredek, atau getaran.',
    duration: 'Sesuai Hasil Analisa',
    estFee: 'Pengecekan Awal Gratis',
  },
];

const TIME_SLOTS = [
  '08:30', '09:30', '10:30', '11:30',
  '13:00', '14:00', '15:00', '16:00'
];

export const BookingServiceModal: React.FC<BookingServiceModalProps> = ({
  isOpen,
  onClose,
  customer,
  motorcycles,
  onBookingSuccess,
  preselectedMotoId,
  preselectedServiceType,
}) => {
  const [selectedMotoId, setSelectedMotoId] = useState(
    preselectedMotoId || (motorcycles.length > 0 ? motorcycles[0].id : '')
  );
  const [serviceType, setServiceType] = useState(
    preselectedServiceType || SERVICE_PACKAGES[0].title
  );
  const [complaint, setComplaint] = useState('');

  React.useEffect(() => {
    if (preselectedMotoId) {
      setSelectedMotoId(preselectedMotoId);
    } else if (motorcycles.length > 0) {
      setSelectedMotoId(motorcycles[0].id);
    }
    if (preselectedServiceType) {
      setServiceType(preselectedServiceType);
    }
  }, [isOpen, preselectedMotoId, preselectedServiceType, motorcycles]);
  
  // Daily queue limit
  const dailyLimit = workshopService.getDailyQueueLimit();

  // Find initial available date
  const getInitialAvailableDate = () => {
    const today = new Date();
    for (let i = 1; i < 14; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      if (!workshopService.isDateFull(dateStr)) {
        return dateStr;
      }
    }
    const fallback = new Date(today);
    fallback.setDate(today.getDate() + 2);
    return fallback.toISOString().split('T')[0];
  };

  const [scheduledDate, setScheduledDate] = useState(getInitialAvailableDate());
  const [scheduledTime, setScheduledTime] = useState('09:30');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successBookingCode, setSuccessBookingCode] = useState<string | null>(null);

  // Datepicker popup state
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [pickerNotice, setPickerNotice] = useState<string | null>(null);
  const dateTriggerRef = useRef<HTMLButtonElement>(null);
  const datePickerRef = useRef<HTMLDivElement>(null);
  const [pickerCoords, setPickerCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 300,
  });

  const initialDateObj = new Date(scheduledDate || Date.now() + 86400000);
  const [viewYear, setViewYear] = useState(initialDateObj.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDateObj.getMonth());

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];

  // Reset initial date & close datepicker when modal opens
  useEffect(() => {
    if (isOpen) {
      const initDate = getInitialAvailableDate();
      setScheduledDate(initDate);
      const d = new Date(initDate);
      if (!isNaN(d.getTime())) {
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
      }
      setIsDatePickerOpen(false);
      setPickerNotice(null);
    }
  }, [isOpen]);

  // Position datepicker popup cleanly without clipping
  const updatePickerPosition = () => {
    if (!dateTriggerRef.current) return;
    const rect = dateTriggerRef.current.getBoundingClientRect();
    const pickerHeight = 340;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < pickerHeight && rect.top > pickerHeight;
    setPickerCoords({
      top: openUpward ? Math.max(8, rect.top - pickerHeight - 6) : rect.bottom + 6,
      left: Math.min(rect.left, window.innerWidth - 316),
      width: Math.max(296, Math.min(rect.width, 320)),
    });
  };

  useEffect(() => {
    if (!isDatePickerOpen) return;
    updatePickerPosition();

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        datePickerRef.current &&
        !datePickerRef.current.contains(target) &&
        dateTriggerRef.current &&
        !dateTriggerRef.current.contains(target)
      ) {
        setIsDatePickerOpen(false);
        setPickerNotice(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDatePickerOpen(false);
        setPickerNotice(null);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePickerPosition);
    window.addEventListener('scroll', updatePickerPosition, true);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePickerPosition);
      window.removeEventListener('scroll', updatePickerPosition, true);
    };
  }, [isDatePickerOpen]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((prev) => prev - 1);
    } else {
      setViewMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((prev) => prev + 1);
    } else {
      setViewMonth((prev) => prev + 1);
    }
  };

  const calendarDays = React.useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const totalDaysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const todayStr = new Date().toISOString().split('T')[0];

    const days: Array<{
      dayNum: number;
      dateStr: string;
      isPast: boolean;
      isFull: boolean;
      count: number;
      remainingSlots: number;
    } | null> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      days.push(null);
    }
    for (let d = 1; d <= totalDaysInMonth; d++) {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isPast = dateStr <= todayStr;
      const queueInfo = !isPast ? workshopService.getDateQueueInfo(dateStr) : null;
      days.push({
        dayNum: d,
        dateStr,
        isPast,
        isFull: queueInfo?.isFull || false,
        count: queueInfo?.count || 0,
        remainingSlots: queueInfo?.remainingSlots || 0,
      });
    }
    return days;
  }, [viewYear, viewMonth, isOpen]);

  const currentDateInfo = workshopService.getDateQueueInfo(scheduledDate);
  const isSelectedDateFull = currentDateInfo.isFull;

  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return 'Pilih tanggal';
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return dateStr;
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  if (!isOpen) return null;

  const handlePickDate = (cell: {
    dayNum: number;
    dateStr: string;
    isPast: boolean;
    isFull: boolean;
    count: number;
  }) => {
    if (cell.isPast) return;
    if (cell.isFull) {
      setPickerNotice(`Tanggal ${cell.dayNum} ${monthNames[viewMonth]} penuh (${cell.count}/${dailyLimit}). Pilih tanggal biru.`);
      return;
    }
    setScheduledDate(cell.dateStr);
    setPickerNotice(null);
    setIsDatePickerOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMotoId) {
      alert('Silakan pilih motor terlebih dahulu.');
      return;
    }
    if (!complaint.trim()) {
      alert('Mohon isi keluhan atau catatan kebutuhan servis.');
      return;
    }
    if (workshopService.isDateFull(scheduledDate)) {
      alert(
        `Mohon maaf, antrean pada tanggal ${scheduledDate} sudah PENUH (Limit maksimal ${dailyLimit} motor per hari). Silakan pilih tanggal lain.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const newBooking = workshopService.createBooking({
        userId: customer.id,
        motorcycleId: selectedMotoId,
        serviceType,
        complaint,
        scheduledDate,
        scheduledTime,
      });

      setSuccessBookingCode(newBooking.bookingCode);
      onBookingSuccess();
    } catch (err: unknown) {
      if (err instanceof Error) {
        alert(err.message);
      } else {
        alert('Gagal membuat booking.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-xl my-8 bg-white border border-zinc-200 rounded-2xl shadow-xl text-zinc-900 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-zinc-100 text-zinc-800 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Booking Service Motor</h3>
              <p className="text-xs text-zinc-500">Pilih jadwal tanpa perlu antre lama di bengkel PBHTech</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-700 rounded-lg hover:bg-zinc-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {successBookingCode ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-base font-bold text-zinc-900">Booking Berhasil Dibuat</h4>
              <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                Admin bengkel PBHTech akan meninjau dan menyiapkan slot pit mekanik untuk Anda.
              </p>
            </div>
            <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 text-xs inline-block text-left w-full max-w-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-zinc-500">Kode Booking:</span>
                <span className="font-mono font-bold text-zinc-900">{successBookingCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Tanggal:</span>
                <span className="font-medium text-zinc-800">{scheduledDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Jam Kedatangan:</span>
                <span className="font-medium text-zinc-800">{scheduledTime} WIB</span>
              </div>
            </div>
            <div className="pt-2">
              <button
                onClick={() => {
                  setSuccessBookingCode(null);
                  onClose();
                }}
                className="w-full py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs rounded-lg transition-colors shadow-xs"
              >
                Selesai & Lihat Status
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            {/* Pilih Motor */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Pilih Motor yang Akan Diservis *
              </label>
              {motorcycles.length === 0 ? (
                <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-lg text-xs text-zinc-600">
                  Belum ada motor terdaftar. Harap tambahkan motor di profil Anda terlebih dahulu.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {motorcycles.map((m) => (
                    <label
                      key={m.id}
                      className={`p-3 rounded-xl border cursor-pointer flex flex-col justify-between transition-all ${
                        selectedMotoId === m.id
                          ? 'bg-zinc-50 border-zinc-900 ring-1 ring-zinc-900/10 shadow-xs'
                          : 'bg-white border-zinc-200 hover:border-zinc-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="motoSelect"
                        value={m.id}
                        checked={selectedMotoId === m.id}
                        onChange={() => setSelectedMotoId(m.id)}
                        className="sr-only"
                      />
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-zinc-900 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200">
                          {m.plateNumber}
                        </span>
                        <span className="text-[11px] text-zinc-500">{m.brand}</span>
                      </div>
                      <p className="text-xs font-semibold text-zinc-900 mt-1.5">{m.model}</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        Tahun {m.year} · {m.currentKm?.toLocaleString('id-ID')} KM
                      </p>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Paket Layanan */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Paket Layanan Servis *
              </label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400"
              >
                {SERVICE_PACKAGES.map((pkg) => (
                  <option key={pkg.title} value={pkg.title}>
                    {pkg.title} ({pkg.duration})
                  </option>
                ))}
              </select>
            </div>

            {/* Keluhan / Catatan */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Deskripsi Keluhan / Kebutuhan Khusus *
              </label>
              <textarea
                required
                rows={3}
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
                placeholder="Contoh: Tarikan awal gredek di CVT, rem depan bunyi decit, mohon ganti oli mesin dan cek filter udara."
                className="w-full px-3.5 py-2.5 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400"
              ></textarea>
            </div>

            {/* Tanggal Kedatangan (Input standar bersih + Datepicker dengan indikator biru/merah) */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Pilih Tanggal Kedatangan *
                </label>

                <button
                  ref={dateTriggerRef}
                  type="button"
                  onClick={() => setIsDatePickerOpen((prev) => !prev)}
                  className="w-full px-3.5 py-2.5 bg-white border border-zinc-200 hover:border-zinc-300 focus:outline-none focus:border-zinc-400 rounded-lg text-xs text-zinc-900 flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="font-medium">{formatDisplayDate(scheduledDate)}</span>
                  <div className="flex items-center gap-2 text-zinc-400">
                    <span className="text-[11px] font-normal text-zinc-500">
                      {isSelectedDateFull
                        ? 'Penuh'
                        : `${currentDateInfo.remainingSlots} slot tersedia`}
                    </span>
                    <Calendar className="w-4 h-4 text-zinc-500" />
                  </div>
                </button>

                {/* Datepicker Popup */}
                {isDatePickerOpen && (
                  <div
                    ref={datePickerRef}
                    style={{
                      top: `${pickerCoords.top}px`,
                      left: `${pickerCoords.left}px`,
                      width: `${pickerCoords.width}px`,
                    }}
                    className="fixed z-[60] bg-white rounded-xl shadow-2xl border border-zinc-200 p-3.5 space-y-3"
                  >
                    {/* Header Bulan & Tahun */}
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={handlePrevMonth}
                        className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-600 transition-colors cursor-pointer"
                        aria-label="Bulan sebelumnya"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-xs font-bold text-zinc-900">
                        {monthNames[viewMonth]} {viewYear}
                      </span>
                      <button
                        type="button"
                        onClick={handleNextMonth}
                        className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-600 transition-colors cursor-pointer"
                        aria-label="Bulan berikutnya"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Nama Hari */}
                    <div className="grid grid-cols-7 gap-1 text-center">
                      {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day) => (
                        <span key={day} className="text-[10px] font-semibold text-zinc-400 py-0.5">
                          {day}
                        </span>
                      ))}
                    </div>

                    {/* Grid Tanggal dengan Indikator Biru (Tersedia) & Merah (Penuh) */}
                    <div className="grid grid-cols-7 gap-1">
                      {calendarDays.map((cell, idx) => {
                        if (!cell) {
                          return <div key={`empty-${idx}`} className="h-8" />;
                        }

                        const isSelected = scheduledDate === cell.dateStr;

                        return (
                          <button
                            type="button"
                            key={cell.dateStr}
                            disabled={cell.isPast}
                            onClick={() => handlePickDate(cell)}
                            title={
                              cell.isPast
                                ? 'Tanggal sudah lewat'
                                : cell.isFull
                                ? `Penuh (${cell.count}/${dailyLimit})`
                                : `Tersedia (${cell.remainingSlots} slot)`
                            }
                            className={`h-8 rounded-lg text-[11px] flex flex-col items-center justify-center relative transition-all ${
                              cell.isPast
                                ? 'text-zinc-300 cursor-not-allowed'
                                : cell.isFull
                                ? 'bg-red-50 text-red-600 font-semibold hover:bg-red-100 cursor-not-allowed'
                                : isSelected
                                ? 'bg-blue-600 text-white font-bold shadow-xs cursor-pointer'
                                : 'bg-blue-50/80 text-blue-700 font-semibold hover:bg-blue-100 cursor-pointer'
                            }`}
                          >
                            <span className="leading-none">{cell.dayNum}</span>
                            {!cell.isPast && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                                  cell.isFull
                                    ? 'bg-red-500'
                                    : isSelected
                                    ? 'bg-white'
                                    : 'bg-blue-600'
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Pesan singkat jika klik tanggal penuh */}
                    {pickerNotice && (
                      <p className="text-[11px] font-medium text-red-600 text-center">
                        {pickerNotice}
                      </p>
                    )}

                    {/* Indikator Legenda Ringkas di dalam Datepicker */}
                    <div className="flex items-center justify-between pt-2 border-t border-zinc-100 text-[10px] text-zinc-500">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1 font-medium text-blue-700">
                          <span className="w-2 h-2 rounded-full bg-blue-600 inline-block" />
                          Tersedia
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-red-600">
                          <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
                          Penuh
                        </span>
                      </div>
                      <span className="text-zinc-400">Kuota {dailyLimit}/hari</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Slot Jam Kedatangan */}
              <div>
                <label className="block text-[11px] font-semibold text-zinc-700 mb-1.5">
                  Pilih Slot Jam Kedatangan *:
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      type="button"
                      key={slot}
                      disabled={isSelectedDateFull}
                      onClick={() => setScheduledTime(slot)}
                      className={`py-1.5 px-1 text-xs font-mono font-medium rounded-lg border transition-all ${
                        scheduledTime === slot
                          ? 'bg-zinc-900 text-white border-zinc-900 font-semibold shadow-xs'
                          : 'bg-white border-zinc-200 text-zinc-700 hover:border-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Bengkel Note */}
            <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 flex items-start gap-2.5 text-xs text-zinc-600">
              <AlertCircle className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
              <span>
                Harap datang 10-15 menit sebelum slot jam yang dipilih. Jika ada keterlambatan, jadwal pit akan disesuaikan dengan antrean berjalan.
              </span>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting || motorcycles.length === 0 || isSelectedDateFull}
                className="w-full py-3 px-4 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed text-white"
              >
                {isSubmitting ? (
                  'Memproses Booking...'
                ) : (
                  <>
                    <Wrench className="w-4 h-4" />
                    <span>Konfirmasi Booking Sekarang</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
