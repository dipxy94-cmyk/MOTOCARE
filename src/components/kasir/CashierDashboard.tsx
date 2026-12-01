import React, { useState, useMemo } from 'react';
import {
  CreditCard,
  DollarSign,
  Printer,
  CheckCircle2,
  Clock,
  Bike,
  User as UserIcon,
  Search,
  Receipt,
  QrCode,
  ArrowRight,
  ShieldCheck,
  Check,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import { ServiceJob, Motorcycle, User, Sparepart } from '../../types';
import { workshopService } from '../../services/workshopService';
import { formatRupiah, formatDateTimeIndo } from '../../utils/formatters';
import { PrintReportModal } from '../common/PrintReportModal';

interface CashierDashboardProps {
  currentCashierUser: User;
  jobs: ServiceJob[];
  motorcycles: Motorcycle[];
  users: User[];
  onRefresh: () => void;
  onOpenInvoice: (job: ServiceJob) => void;
}

export const CashierDashboard: React.FC<CashierDashboardProps> = ({
  currentCashierUser,
  jobs,
  motorcycles,
  users,
  onRefresh,
  onOpenInvoice,
}) => {
  const [activeTab, setActiveTab] = useState<'billing' | 'handover' | 'recap'>('billing');
  const [searchQuery, setSearchQuery] = useState('');

  // Recap Filters: Sesuai kasir yang melayani
  const [selectedCashierFilter, setSelectedCashierFilter] = useState<string>('my_shift');
  const [dateRangeFilter, setDateRangeFilter] = useState<'today' | 'week' | 'month' | 'all'>('all');
  const [isPrintReportOpen, setIsPrintReportOpen] = useState(false);

  // Payment Drawer / Modal State
  const [payingJob, setPayingJob] = useState<ServiceJob | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'Tunai' | 'QRIS' | 'Transfer Bank' | 'Kartu Debit'>('QRIS');
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [receivedCash, setReceivedCash] = useState<number>(0);
  const [paymentNotes, setPaymentNotes] = useState('');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Unpaid jobs waiting for payment
  const readyToPayJobs = useMemo(() => {
    return jobs.filter((j) => !j.isPaid);
  }, [jobs]);

  // Paid jobs ready for handover or recently paid
  const readyHandoverJobs = useMemo(() => {
    return jobs.filter((j) => j.isPaid && j.currentStatus === 'Bisa Diambil');
  }, [jobs]);

  // All paid jobs
  const allPaidJobs = useMemo(() => {
    return jobs.filter((j) => j.isPaid);
  }, [jobs]);

  // List of distinct cashiers from users or jobs
  const cashierStaffList = useMemo(() => {
    const list: string[] = [];
    users.filter((u) => u.role === 'kasir').forEach((u) => {
      if (!list.includes(u.name)) list.push(u.name);
    });
    allPaidJobs.forEach((j) => {
      if (j.cashierName && !list.includes(j.cashierName)) {
        list.push(j.cashierName);
      }
    });
    return list;
  }, [users, allPaidJobs]);

  // Filtered paid jobs based on date range & selected cashier
  const filteredRecapJobs = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    return allPaidJobs.filter((j) => {
      // 1. Date Filter
      const jobDateStr = (j.paidAt || j.completedAt || j.startedAt).split('T')[0];
      if (dateRangeFilter === 'today') {
        if (jobDateStr !== todayStr) return false;
      } else if (dateRangeFilter === 'week') {
        const jobDate = new Date(jobDateStr);
        const diffDays = (now.getTime() - jobDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays > 7) return false;
      } else if (dateRangeFilter === 'month') {
        const jobDate = new Date(jobDateStr);
        if (jobDate.getMonth() !== now.getMonth() || jobDate.getFullYear() !== now.getFullYear()) {
          return false;
        }
      }

      // 2. Cashier Filter
      if (selectedCashierFilter === 'my_shift') {
        return j.cashierName === currentCashierUser.name;
      } else if (selectedCashierFilter === 'all') {
        return true;
      } else {
        return j.cashierName === selectedCashierFilter;
      }
    });
  }, [allPaidJobs, dateRangeFilter, selectedCashierFilter, currentCashierUser.name]);

  // Performance breakdown by cashier (Semua Kasir)
  const cashierPerformanceSummary = useMemo(() => {
    const summaryMap: Record<
      string,
      {
        cashierName: string;
        txCount: number;
        totalCash: number;
        totalQRIS: number;
        totalTransfer: number;
        totalDebit: number;
        grandTotal: number;
      }
    > = {};

    // Initialize with known cashiers
    cashierStaffList.forEach((name) => {
      summaryMap[name] = {
        cashierName: name,
        txCount: 0,
        totalCash: 0,
        totalQRIS: 0,
        totalTransfer: 0,
        totalDebit: 0,
        grandTotal: 0,
      };
    });

    // Populate from allPaidJobs
    allPaidJobs.forEach((j) => {
      const cName = j.cashierName || 'Kasir Default';
      if (!summaryMap[cName]) {
        summaryMap[cName] = {
          cashierName: cName,
          txCount: 0,
          totalCash: 0,
          totalQRIS: 0,
          totalTransfer: 0,
          totalDebit: 0,
          grandTotal: 0,
        };
      }

      summaryMap[cName].txCount += 1;
      summaryMap[cName].grandTotal += j.totalCost;
      if (j.paymentMethod === 'Tunai') summaryMap[cName].totalCash += j.totalCost;
      else if (j.paymentMethod === 'QRIS') summaryMap[cName].totalQRIS += j.totalCost;
      else if (j.paymentMethod === 'Transfer Bank') summaryMap[cName].totalTransfer += j.totalCost;
      else if (j.paymentMethod === 'Kartu Debit') summaryMap[cName].totalDebit += j.totalCost;
    });

    return Object.values(summaryMap);
  }, [cashierStaffList, allPaidJobs]);

  // Current active recap totals
  const currentRecapTotals = useMemo(() => {
    let totalCash = 0;
    let totalQRIS = 0;
    let totalTransfer = 0;
    let totalDebit = 0;
    let grandTotal = 0;

    filteredRecapJobs.forEach((j) => {
      grandTotal += j.totalCost;
      if (j.paymentMethod === 'Tunai') totalCash += j.totalCost;
      else if (j.paymentMethod === 'QRIS') totalQRIS += j.totalCost;
      else if (j.paymentMethod === 'Transfer Bank') totalTransfer += j.totalCost;
      else if (j.paymentMethod === 'Kartu Debit') totalDebit += j.totalCost;
    });

    return { totalCash, totalQRIS, totalTransfer, totalDebit, grandTotal };
  }, [filteredRecapJobs]);

  const handleStartPayment = (job: ServiceJob) => {
    setPayingJob(job);
    setPaymentMethod('QRIS');
    setDiscountAmount(0);
    setReceivedCash(job.totalCost);
    setPaymentNotes('');
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingJob) return;

    try {
      const updated = workshopService.processPayment(payingJob.id, {
        paymentMethod,
        cashierName: currentCashierUser.name,
        cashierId: currentCashierUser.id,
        discount: Number(discountAmount) || 0,
        notes: paymentNotes,
      });

      setSuccessMsg(`Pembayaran untuk ${payingJob.invoiceNumber || payingJob.id} berhasil diproses oleh Kasir ${currentCashierUser.name}!`);
      const targetJob = updated || payingJob;
      setPayingJob(null);
      onRefresh();

      // Open printable invoice immediately for customer
      if (targetJob) {
        onOpenInvoice(targetJob);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal memproses pembayaran kasir.');
      }
    }
  };

  const calculateChange = () => {
    if (!payingJob) return 0;
    const net = Math.max(0, payingJob.totalCost - (Number(discountAmount) || 0));
    return Math.max(0, receivedCash - net);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Kasir */}
      <div className="p-5 rounded-2xl bg-zinc-950 text-white border border-zinc-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center font-bold text-white text-lg">
            <Receipt className="w-6 h-6 text-zinc-200" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">{currentCashierUser.name}</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700">
                Front Desk & Kasir Billing
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              PBHTech POS Kasir · {readyToPayJobs.length} Faktur Menunggu Pembayaran
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800 text-xs">
          <button
            onClick={() => setActiveTab('billing')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeTab === 'billing'
                ? 'bg-white text-zinc-950 font-bold shadow-xs'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Siap Bayar ({readyToPayJobs.length})
          </button>
          <button
            onClick={() => setActiveTab('handover')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeTab === 'handover'
                ? 'bg-white text-zinc-950 font-bold shadow-xs'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Serah Terima Motor ({readyHandoverJobs.length})
          </button>
          <button
            onClick={() => setActiveTab('recap')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeTab === 'recap'
                ? 'bg-white text-zinc-950 font-bold shadow-xs'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Rekap Kasir Hari Ini
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-zinc-900 text-white text-xs flex items-center gap-2 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* TAB 1: BILLING & KASIR SIAP BAYAR */}
      {activeTab === 'billing' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-zinc-900">
                Antrean Kasir & Penagihan Faktur
              </h2>
              <p className="text-xs text-zinc-500">
                Daftar motor yang telah selesai diservis teknisi dan siap dibayar oleh pelanggan.
              </p>
            </div>

            <div className="relative max-w-xs w-full">
              <input
                type="text"
                placeholder="Cari Plat atau Nama Pelanggan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-zinc-200 bg-white text-xs focus:ring-1 focus:ring-zinc-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {readyToPayJobs.length === 0 ? (
              <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-zinc-200 text-zinc-500">
                <CheckCircle2 className="w-8 h-8 mx-auto text-zinc-400 mb-2" />
                <p className="font-semibold text-zinc-800">Semua faktur telah lunas dibayar!</p>
                <p className="text-xs text-zinc-500">Tidak ada tagihan tertunda di loket kasir saat ini.</p>
              </div>
            ) : (
              readyToPayJobs.map((job) => {
                const moto = motorcycles.find((m) => m.id === job.motorcycleId);
                const cust = users.find((u) => u.id === job.userId);
                const partsCost = job.partsUsed.reduce((s, p) => s + p.price * p.quantity, 0);

                return (
                  <div
                    key={job.id}
                    className="p-5 rounded-2xl bg-white border border-zinc-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-zinc-300 transition-all"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono text-zinc-400">#{job.id}</span>
                        {job.currentStatus === 'Selesai' ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            Siap Ditagih (Dari Teknisi)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900">
                            Dalam Pengerjaan
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-sm font-extrabold text-zinc-900 font-mono">
                          {moto?.plateNumber || 'Plat Nomor'}
                        </h3>
                        <p className="text-xs text-zinc-700 font-medium">
                          {cust?.name || 'Pelanggan'} · {cust?.phone}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {moto?.brand} {moto?.model} ({moto?.year})
                        </p>
                      </div>

                      {job.mechanicNotes && (
                        <div className="p-2 rounded-lg bg-zinc-50 border border-zinc-100 text-[11px] text-zinc-700">
                          <span className="font-semibold text-zinc-900">Catatan Teknisi: </span>
                          {job.mechanicNotes}
                        </div>
                      )}

                      {/* Rincian Singkat Biaya */}
                      <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-100 space-y-1.5 text-xs">
                        <div className="flex justify-between text-zinc-600">
                          <span>Jasa Mekanik:</span>
                          <span className="font-mono">{formatRupiah(job.serviceFee)}</span>
                        </div>
                        <div className="flex justify-between text-zinc-600">
                          <span>Sparepart ({job.partsUsed.length} item):</span>
                          <span className="font-mono">{formatRupiah(partsCost)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-zinc-900 pt-1 border-t border-zinc-200">
                          <span>Total Tagihan:</span>
                          <span className="font-mono text-sm">{formatRupiah(job.totalCost)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between">
                      <span className="text-[11px] text-zinc-500">
                        Mekanik: {job.mechanicName || 'Pit 1'}
                      </span>
                      <button
                        onClick={() => handleStartPayment(job)}
                        className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-xs"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Proses Bayar</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SERAH TERIMA MOTOR */}
      {activeTab === 'handover' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-zinc-900">
              Penyerahan Motor ke Pelanggan (Sudah Lunas)
            </h2>
            <p className="text-xs text-zinc-500">
              Daftar motor yang telah lunas dibayar dan siap diserahkan kuncinya ke pemilik.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {readyHandoverJobs.map((job) => {
              const moto = motorcycles.find((m) => m.id === job.motorcycleId);
              const cust = users.find((u) => u.id === job.userId);

              return (
                <div
                  key={job.id}
                  className="p-5 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-zinc-900">
                      {moto?.plateNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-900">
                      ✓ LUNAS {job.paymentMethod}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-zinc-900">{cust?.name}</p>
                    <p className="text-[11px] text-zinc-500">{moto?.brand} {moto?.model}</p>
                    <p className="text-[11px] font-mono text-zinc-400 mt-1">Faktur: {job.invoiceNumber || job.id}</p>
                  </div>

                  <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
                    <button
                      onClick={() => onOpenInvoice(job)}
                      className="text-xs text-zinc-700 hover:text-zinc-900 font-semibold flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Cetak Nota</span>
                    </button>

                    <button
                      onClick={() => {
                        alert(`Motor ${moto?.plateNumber} telah diserahkan dengan garansi 7 hari kepada ${cust?.name}.`);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-zinc-900 text-white font-bold text-xs"
                    >
                      Serahkan Motor
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: REKAP TRANSAKSI SESUAI KASIR YANG MELAYANI */}
      {activeTab === 'recap' && (
        <div className="space-y-6">
          {/* Filter Bar: Kasir & Rentang Tanggal */}
          <div className="p-5 rounded-2xl bg-white border border-zinc-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-zinc-900 text-white">
                  Rekap Akuntabilitas Kasir
                </span>
                <span className="text-xs text-zinc-500 font-medium">
                  {selectedCashierFilter === 'my_shift'
                    ? `Kasir Aktif: ${currentCashierUser.name}`
                    : selectedCashierFilter === 'all'
                    ? 'Semua Kasir Bengkel'
                    : `Kasir: ${selectedCashierFilter}`}
                </span>
              </div>
              <h2 className="text-base font-extrabold text-zinc-900 mt-1">
                Rekap Transaksi Sesuai Kasir yang Melayani
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Pantau omset harian kasir perorangan, uang tunai di laci, dan transaksi digital yang dilayani tiap kasir.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Dropdown Filter Kasir */}
              <div className="flex items-center gap-1.5 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-1.5 text-xs">
                <UserIcon className="w-3.5 h-3.5 text-zinc-500" />
                <span className="text-zinc-500 font-medium">Kasir:</span>
                <select
                  value={selectedCashierFilter}
                  onChange={(e) => setSelectedCashierFilter(e.target.value)}
                  className="bg-transparent font-bold text-zinc-900 focus:outline-none cursor-pointer"
                >
                  <option value="my_shift">Kasir Saya ({currentCashierUser.name})</option>
                  <option value="all">Semua Kasir Bengkel ({cashierStaffList.length})</option>
                  {cashierStaffList.map((cName) => (
                    <option key={cName} value={cName}>
                      {cName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Dropdown Filter Tanggal */}
              <div className="flex items-center gap-1.5 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-1.5 text-xs">
                <Clock className="w-3.5 h-3.5 text-zinc-500" />
                <span className="text-zinc-500 font-medium">Periode:</span>
                <select
                  value={dateRangeFilter}
                  onChange={(e) => setDateRangeFilter(e.target.value as any)}
                  className="bg-transparent font-bold text-zinc-900 focus:outline-none cursor-pointer"
                >
                  <option value="today">Hari Ini</option>
                  <option value="week">7 Hari Terakhir</option>
                  <option value="month">Bulan Ini</option>
                  <option value="all">Semua Riwayat</option>
                </select>
              </div>

              <button
                onClick={() => setIsPrintReportOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-zinc-900 text-white font-bold text-xs hover:bg-zinc-800 flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak Rekap</span>
              </button>
            </div>
          </div>

          {/* KPI Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs">
            <div className="p-4.5 rounded-2xl bg-zinc-950 text-white space-y-1.5 shadow-xs">
              <span className="text-[11px] text-zinc-400 font-medium">
                Total Omset {selectedCashierFilter === 'my_shift' ? 'Kasir Saya' : 'Terpilih'}
              </span>
              <p className="text-xl font-extrabold tracking-tight">
                {formatRupiah(currentRecapTotals.grandTotal)}
              </p>
              <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1 border-t border-zinc-800">
                <span>{filteredRecapJobs.length} Transaksi Selesai</span>
              </div>
            </div>

            <div className="p-4.5 rounded-2xl bg-white border border-zinc-200 space-y-1.5 shadow-xs">
              <span className="text-[11px] text-zinc-500 font-medium flex items-center justify-between">
                <span>Uang Tunai (Cash di Laci)</span>
                <DollarSign className="w-3.5 h-3.5 text-zinc-400" />
              </span>
              <p className="text-base font-extrabold text-zinc-900">
                {formatRupiah(currentRecapTotals.totalCash)}
              </p>
              <p className="text-[10px] text-zinc-400">Wajib setor fisik saat tutup shift</p>
            </div>

            <div className="p-4.5 rounded-2xl bg-white border border-zinc-200 space-y-1.5 shadow-xs">
              <span className="text-[11px] text-zinc-500 font-medium flex items-center justify-between">
                <span>QRIS Dinamis</span>
                <QrCode className="w-3.5 h-3.5 text-zinc-400" />
              </span>
              <p className="text-base font-extrabold text-zinc-900">
                {formatRupiah(currentRecapTotals.totalQRIS)}
              </p>
              <p className="text-[10px] text-zinc-400">Masuk rekening otomatis</p>
            </div>

            <div className="p-4.5 rounded-2xl bg-white border border-zinc-200 space-y-1.5 shadow-xs">
              <span className="text-[11px] text-zinc-500 font-medium flex items-center justify-between">
                <span>Transfer Bank</span>
                <CreditCard className="w-3.5 h-3.5 text-zinc-400" />
              </span>
              <p className="text-base font-extrabold text-zinc-900">
                {formatRupiah(currentRecapTotals.totalTransfer)}
              </p>
              <p className="text-[10px] text-zinc-400">Bukti mutasi diverifikasi</p>
            </div>

            <div className="p-4.5 rounded-2xl bg-white border border-zinc-200 space-y-1.5 shadow-xs">
              <span className="text-[11px] text-zinc-500 font-medium flex items-center justify-between">
                <span>Kartu Debit EDC</span>
                <CreditCard className="w-3.5 h-3.5 text-zinc-400" />
              </span>
              <p className="text-base font-extrabold text-zinc-900">
                {formatRupiah(currentRecapTotals.totalDebit)}
              </p>
              <p className="text-[10px] text-zinc-400">Settlement mesin EDC</p>
            </div>
          </div>

          {/* Tabel Perbandingan Performa Semua Kasir yang Melayani */}
          <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-zinc-800" />
                  <span>Rekap Akumulasi Performa Setiap Kasir yang Melayani</span>
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Rincian total setoran dan jumlah nota yang diproses oleh masing-masing kasir bengkel.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-zinc-200 rounded-xl overflow-hidden divide-y divide-zinc-200">
                <thead className="bg-zinc-100 text-zinc-700 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3.5">Nama Kasir</th>
                    <th className="py-2.5 px-3 text-center">Jumlah Transaksi</th>
                    <th className="py-2.5 px-3 text-right">Uang Tunai (Cash)</th>
                    <th className="py-2.5 px-3 text-right">Non-Tunai (QRIS/EDC)</th>
                    <th className="py-2.5 px-3 text-right">Total Kas Dilayani</th>
                    <th className="py-2.5 px-3 text-center">Filter Tampilan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 bg-white">
                  {cashierPerformanceSummary.map((c) => {
                    const isCurrent = c.cashierName === currentCashierUser.name;
                    const isFiltered = selectedCashierFilter === c.cashierName || (selectedCashierFilter === 'my_shift' && isCurrent);
                    const nonCash = c.totalQRIS + c.totalTransfer + c.totalDebit;

                    return (
                      <tr
                        key={c.cashierName}
                        className={`transition-colors ${isFiltered ? 'bg-zinc-50/80 font-medium' : 'hover:bg-zinc-50'}`}
                      >
                        <td className="py-3 px-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-zinc-900">{c.cashierName}</span>
                            {isCurrent && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                Anda (Shift Ini)
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-zinc-900">
                          {c.txCount} Nota
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-zinc-800">
                          {formatRupiah(c.totalCash)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-zinc-700">
                          {formatRupiah(nonCash)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-extrabold text-zinc-900 text-sm">
                          {formatRupiah(c.grandTotal)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            onClick={() => setSelectedCashierFilter(c.cashierName)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                              isFiltered
                                ? 'bg-zinc-900 text-white'
                                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                            }`}
                          >
                            {isFiltered ? 'Sedang Ditampilkan' : 'Lihat Rekap'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Log Riwayat Transaksi Kasir Terpilih */}
          <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-900">
                  Rincian Transaksi yang Dilayani (
                  {selectedCashierFilter === 'my_shift'
                    ? `Kasir ${currentCashierUser.name}`
                    : selectedCashierFilter === 'all'
                    ? 'Semua Kasir'
                    : `Kasir ${selectedCashierFilter}`}
                  )
                </h3>
                <p className="text-xs text-zinc-500">
                  {filteredRecapJobs.length} transaksi tercatat pada filter aktif.
                </p>
              </div>

              {selectedCashierFilter !== 'all' && (
                <button
                  onClick={() => setSelectedCashierFilter('all')}
                  className="text-xs font-semibold text-zinc-600 hover:text-zinc-900 underline"
                >
                  Tampilkan Semua Kasir
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              {filteredRecapJobs.length === 0 ? (
                <div className="py-10 text-center text-zinc-400 text-xs">
                  <p className="font-semibold text-zinc-700">Belum ada transaksi untuk filter ini.</p>
                  <p>Coba pilih periode lain atau pilih "Semua Kasir Bengkel".</p>
                </div>
              ) : (
                <table className="w-full text-left text-xs border border-zinc-200 rounded-xl overflow-hidden divide-y divide-zinc-200">
                  <thead className="bg-zinc-100 text-zinc-700 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">No. Faktur & Waktu</th>
                      <th className="py-2.5 px-3">Motor & Pelanggan</th>
                      <th className="py-2.5 px-3">Kasir yang Melayani</th>
                      <th className="py-2.5 px-3">Metode Bayar</th>
                      <th className="py-2.5 px-3 text-right">Total Tagihan</th>
                      <th className="py-2.5 px-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 bg-white">
                    {filteredRecapJobs.map((j) => {
                      const m = motorcycles.find((moto) => moto.id === j.motorcycleId);
                      const c = users.find((u) => u.id === j.userId);
                      const timeStr = j.paidAt ? formatDateTimeIndo(j.paidAt) : '-';

                      return (
                        <tr key={j.id} className="hover:bg-zinc-50">
                          <td className="py-2.5 px-3">
                            <span className="font-mono font-bold text-zinc-900 block">
                              {j.invoiceNumber || j.id}
                            </span>
                            <span className="text-[10px] text-zinc-400">{timeStr}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-zinc-900">{m?.plateNumber}</span>
                            <span className="text-zinc-500 ml-2">({c?.name})</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-zinc-100 text-zinc-800 border border-zinc-200">
                              <UserIcon className="w-3 h-3 text-zinc-500" />
                              <span>{j.cashierName || 'Kasir Default'}</span>
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-medium text-zinc-800">{j.paymentMethod}</span>
                            {j.discount ? (
                              <span className="block text-[10px] text-emerald-600 font-semibold">
                                Diskon: {formatRupiah(j.discount)}
                              </span>
                            ) : null}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-extrabold text-zinc-900">
                            {formatRupiah(j.totalCost)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              onClick={() => onOpenInvoice(j)}
                              className="px-2.5 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200 font-semibold text-zinc-800 text-[11px] transition-colors"
                            >
                              Nota
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. MODAL PEMBAYARAN KASIR */}
      {payingJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="relative w-full max-w-lg bg-white border border-zinc-200 rounded-2xl shadow-2xl p-6 space-y-5 text-zinc-900">
            <div className="flex items-start justify-between border-b border-zinc-100 pb-3">
              <div>
                <span className="text-[11px] font-mono text-zinc-400">FAKTUR KASIR</span>
                <h3 className="text-lg font-extrabold text-zinc-900">
                  Pembayaran Servis PBHTech
                </h3>
              </div>
              <button
                onClick={() => setPayingJob(null)}
                className="p-1 rounded-lg hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700"
              >
                ✕
              </button>
            </div>

            {/* Rincian Transaksi */}
            <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-2 text-xs">
              <div className="flex justify-between font-semibold text-zinc-800">
                <span>Motor:</span>
                <span className="font-mono">
                  {motorcycles.find((m) => m.id === payingJob.motorcycleId)?.plateNumber}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Jasa Servis:</span>
                <span className="font-mono">{formatRupiah(payingJob.serviceFee)}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Total Suku Cadang:</span>
                <span className="font-mono">
                  {formatRupiah(
                    payingJob.partsUsed.reduce((s, p) => s + p.price * p.quantity, 0)
                  )}
                </span>
              </div>
              <div className="flex justify-between font-extrabold text-base text-zinc-900 pt-2 border-t border-zinc-200">
                <span>Total Pembayaran:</span>
                <span className="font-mono">
                  {formatRupiah(
                    Math.max(0, payingJob.totalCost - (Number(discountAmount) || 0))
                  )}
                </span>
              </div>
            </div>

            {/* Form Pembayaran */}
            <form onSubmit={handleConfirmPayment} className="space-y-4 text-xs">
              {/* Pilihan Metode Bayar */}
              <div>
                <label className="block font-semibold text-zinc-800 mb-1.5">
                  Metode Pembayaran
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['QRIS', 'Tunai', 'Transfer Bank', 'Kartu Debit'] as const).map((method) => (
                    <button
                      type="button"
                      key={method}
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2 px-2.5 rounded-xl font-bold border text-center transition-all ${
                        paymentMethod === method
                          ? 'border-zinc-900 bg-zinc-900 text-white shadow-xs'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              {/* Detail Tunai / QRIS */}
              {paymentMethod === 'Tunai' && (
                <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2">
                  <label className="block font-semibold text-zinc-800">
                    Jumlah Uang Diterima dari Pelanggan (Rp)
                  </label>
                  <input
                    type="number"
                    value={receivedCash}
                    onChange={(e) => setReceivedCash(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white font-mono text-sm font-bold"
                  />
                  <div className="flex justify-between text-xs pt-1 font-bold text-zinc-800">
                    <span>Uang Kembalian:</span>
                    <span className="font-mono text-emerald-600">
                      {formatRupiah(calculateChange())}
                    </span>
                  </div>
                </div>
              )}

              {paymentMethod === 'QRIS' && (
                <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 text-center space-y-2">
                  <div className="w-28 h-28 mx-auto bg-white border border-zinc-300 rounded-lg flex items-center justify-center p-2 shadow-xs">
                    <QrCode className="w-24 h-24 text-zinc-900" />
                  </div>
                  <p className="text-[11px] text-zinc-600">
                    Pindai QRIS PBHTech via BCA / Mandiri / GoPay / OVO / Dana / ShopeePay
                  </p>
                </div>
              )}

              {/* Diskon / Potongan */}
              <div>
                <label className="block font-semibold text-zinc-800 mb-1">
                  Diskon / Potongan Promo (Rp) - Opsional
                </label>
                <input
                  type="number"
                  min={0}
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Number(e.target.value))}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-zinc-800 mb-1">
                  Catatan Kasir / Keterangan
                </label>
                <input
                  type="text"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="Contoh: Tunai pas / QRIS atas nama Budi"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setPayingJob(null)}
                  className="px-4 py-2 rounded-xl border border-zinc-200 text-zinc-700 font-semibold hover:bg-zinc-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-zinc-900 text-white font-bold hover:bg-zinc-800 shadow-md flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Selesaikan & Cetak Struk</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CETAK REKAP LAPORAN KASIR */}
      <PrintReportModal
        isOpen={isPrintReportOpen}
        onClose={() => setIsPrintReportOpen(false)}
        reportType="kasir"
        title="Laporan Rekapitulasi Kasir & Closing Shift"
        subtitle={
          selectedCashierFilter === 'my_shift'
            ? `Rekap Transaksi Kasir Pribadi: ${currentCashierUser.name}`
            : selectedCashierFilter === 'all'
            ? 'Rekapitulasi Seluruh Kasir Bengkel PBHTech'
            : `Rekap Transaksi Kasir: ${selectedCashierFilter}`
        }
        authorName={currentCashierUser.name}
        authorRole="Kasir & Front Desk Billing"
        periodText={
          dateRangeFilter === 'today'
            ? 'Hari Ini'
            : dateRangeFilter === 'week'
            ? '7 Hari Terakhir'
            : dateRangeFilter === 'month'
            ? 'Bulan Ini'
            : 'Semua Riwayat Transaksi'
        }
        summaryMetrics={[
          {
            label: 'Total Omset Kasir',
            value: formatRupiah(currentRecapTotals.grandTotal),
            subtext: `${filteredRecapJobs.length} transaksi selesai`,
          },
          {
            label: 'Uang Tunai di Laci',
            value: formatRupiah(currentRecapTotals.totalCash),
            subtext: 'Wajib disetor fisik',
          },
          {
            label: 'Pembayaran QRIS',
            value: formatRupiah(currentRecapTotals.totalQRIS),
            subtext: 'BCA / Mandiri / GoPay',
          },
          {
            label: 'Transfer & Debit',
            value: formatRupiah(currentRecapTotals.totalTransfer + currentRecapTotals.totalDebit),
            subtext: 'EDC & Rekening',
          },
        ]}
        tableHeaders={['No', 'No. Faktur', 'Waktu Bayar', 'Pelanggan', 'Motor (Plat)', 'Kasir', 'Metode', 'Total (Rp)']}
        tableRows={filteredRecapJobs.map((j, i) => {
          const moto = motorcycles.find((m) => m.id === j.motorcycleId);
          const cust = users.find((u) => u.id === j.userId);
          return [
            i + 1,
            j.invoiceNumber || j.id,
            j.paidAt ? formatDateTimeIndo(j.paidAt) : '-',
            cust?.name || 'Pelanggan',
            `${moto?.plateNumber || ''} ${moto?.model ? `(${moto.model})` : ''}`,
            j.cashierName || currentCashierUser.name,
            j.paymentMethod || 'Tunai',
            formatRupiah(j.totalCost),
          ];
        })}
        additionalNotes={[
          `Uang kas tunai fisik sejumlah ${formatRupiah(currentRecapTotals.totalCash)} harus diserah-terimakan dan dicocokkan dengan catatan laci saat penutupan shift.`,
          'Semua bukti pembayaran digital (QRIS, Transfer, Debit) telah tervalidasi dan struk resmi telah diterbitkan kepada pelanggan.',
        ]}
      />
    </div>
  );
};
