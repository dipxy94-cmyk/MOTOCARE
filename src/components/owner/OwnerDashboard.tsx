import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  DollarSign,
  Wrench,
  Package,
  Calendar,
  Users,
  CreditCard,
  Printer,
  Search,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  PieChart as PieIcon,
  BarChart3,
  FileSpreadsheet,
} from 'lucide-react';
import { ServiceJob, Motorcycle, User, Sparepart } from '../../types';
import { formatRupiah, formatDateTimeIndo } from '../../utils/formatters';
import { PrintReportModal } from '../common/PrintReportModal';

interface OwnerDashboardProps {
  jobs: ServiceJob[];
  motorcycles: Motorcycle[];
  users: User[];
  spareparts: Sparepart[];
  onOpenInvoice: (job: ServiceJob) => void;
}

export const OwnerDashboard: React.FC<OwnerDashboardProps> = ({
  jobs,
  motorcycles,
  users,
  spareparts,
  onOpenInvoice,
}) => {
  const [period, setPeriod] = useState<'today' | '7days' | '30days' | 'all'>('30days');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPrintReportOpen, setIsPrintReportOpen] = useState(false);

  // Filter jobs by selected period & controls
  const filteredJobs = useMemo(() => {
    const now = new Date();
    return jobs.filter((job) => {
      const jobDate = new Date(job.paidAt || job.startedAt);
      if (period === 'today') {
        const isSameDay =
          jobDate.getFullYear() === now.getFullYear() &&
          jobDate.getMonth() === now.getMonth() &&
          jobDate.getDate() === now.getDate();
        if (!isSameDay) return false;
      } else if (period === '7days') {
        const diffDays = (now.getTime() - jobDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays > 7) return false;
      } else if (period === '30days') {
        const diffDays = (now.getTime() - jobDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays > 30) return false;
      }

      if (paymentFilter !== 'all' && job.paymentMethod !== paymentFilter) return false;
      if (statusFilter === 'paid' && !job.isPaid) return false;
      if (statusFilter === 'unpaid' && job.isPaid) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const moto = motorcycles.find((m) => m.id === job.motorcycleId);
        const cust = users.find((u) => u.id === job.userId);
        const matchPlate = moto?.plateNumber.toLowerCase().includes(q);
        const matchCust = cust?.name.toLowerCase().includes(q);
        const matchInvoice = job.invoiceNumber?.toLowerCase().includes(q);
        const matchMek = job.mechanicName?.toLowerCase().includes(q);
        if (!matchPlate && !matchCust && !matchInvoice && !matchMek) return false;
      }

      return true;
    });
  }, [jobs, motorcycles, users, period, paymentFilter, statusFilter, searchQuery]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    let totalRevenue = 0;
    let serviceRevenue = 0;
    let partsRevenue = 0;
    let paidCount = 0;
    let unpaidCount = 0;
    let unpaidTotal = 0;

    const paymentMethodsMap: Record<string, number> = {
      QRIS: 0,
      Tunai: 0,
      'Transfer Bank': 0,
      'Kartu Debit': 0,
    };

    const mechanicMap: Record<string, { count: number; revenue: number }> = {};

    filteredJobs.forEach((job) => {
      const partsTotal = job.partsUsed.reduce((s, p) => s + p.price * p.quantity, 0);

      if (job.isPaid) {
        totalRevenue += job.totalCost;
        serviceRevenue += job.serviceFee;
        partsRevenue += partsTotal;
        paidCount++;

        const method = job.paymentMethod || 'Tunai';
        paymentMethodsMap[method] = (paymentMethodsMap[method] || 0) + job.totalCost;
      } else {
        unpaidCount++;
        unpaidTotal += job.totalCost;
      }

      const mech = job.mechanicName || 'Mekanik Lain';
      if (!mechanicMap[mech]) {
        mechanicMap[mech] = { count: 0, revenue: 0 };
      }
      mechanicMap[mech].count += 1;
      if (job.isPaid) {
        mechanicMap[mech].revenue += job.totalCost;
      }
    });

    const averageOrderValue = paidCount > 0 ? Math.round(totalRevenue / paidCount) : 0;

    return {
      totalRevenue,
      serviceRevenue,
      partsRevenue,
      paidCount,
      unpaidCount,
      unpaidTotal,
      averageOrderValue,
      paymentMethodsMap,
      mechanicMap,
      totalTransactions: filteredJobs.length,
    };
  }, [filteredJobs]);

  // Daily Chart Aggregation (Last 7 Days)
  const dailyChartData = useMemo(() => {
    const days: { label: string; dateStr: string; revenue: number; count: number }[] = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('id-ID', { weekday: 'short' });
      const dayDate = d.getDate();

      const daysJobs = jobs.filter((j) => {
        if (!j.isPaid) return false;
        const jDate = (j.paidAt || j.startedAt).split('T')[0];
        return jDate === dateStr;
      });

      const dayRevenue = daysJobs.reduce((sum, j) => sum + j.totalCost, 0);

      days.push({
        label: `${dayName} ${dayDate}`,
        dateStr,
        revenue: dayRevenue,
        count: daysJobs.length,
      });
    }

    const maxRevenue = Math.max(...days.map((d) => d.revenue), 100000);

    return { days, maxRevenue };
  }, [jobs]);

  return (
    <div className="space-y-6">
      {/* 1. Header & Control Cluster */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">
            Laporan Finansial PBHTech
          </span>
          <h1 className="text-2xl font-extrabold text-zinc-900 tracking-tight">
            Rekap Transaksi & Analitik
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Monitoring omset bersih, porsi jasa vs suku cadang, dan kinerja operasional bengkel.
          </p>
        </div>

        {/* Filter Period Segmented Control & Print */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-zinc-100 p-1 border border-zinc-200 text-xs">
            <button
              onClick={() => setPeriod('today')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                period === 'today'
                  ? 'bg-white text-zinc-900 font-bold shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Hari Ini
            </button>
            <button
              onClick={() => setPeriod('7days')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                period === '7days'
                  ? 'bg-white text-zinc-900 font-bold shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              7 Hari
            </button>
            <button
              onClick={() => setPeriod('30days')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                period === '30days'
                  ? 'bg-white text-zinc-900 font-bold shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              30 Hari
            </button>
            <button
              onClick={() => setPeriod('all')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                period === 'all'
                  ? 'bg-white text-zinc-900 font-bold shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Semua
            </button>
          </div>

          <button
            onClick={() => setIsPrintReportOpen(true)}
            className="px-3.5 py-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Rekap</span>
          </button>
        </div>
      </div>

      {/* 2. Top Summary KPI Cards (Uniform Height & Padding) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Omset */}
        <div className="p-5 rounded-2xl bg-zinc-950 text-white space-y-2 border border-zinc-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Omset Bersih</span>
            <DollarSign className="w-4 h-4 text-zinc-300" />
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono tracking-tight text-white">
              {formatRupiah(metrics.totalRevenue)}
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">
              {metrics.paidCount} Transaksi Lunas
            </p>
          </div>
        </div>

        {/* Pendapatan Jasa Servis */}
        <div className="p-5 rounded-2xl bg-white border border-zinc-200 space-y-2 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Pendapatan Jasa Servis</span>
            <Wrench className="w-4 h-4 text-zinc-700" />
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono tracking-tight text-zinc-900">
              {formatRupiah(metrics.serviceRevenue)}
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">
              {metrics.totalRevenue > 0
                ? `${Math.round((metrics.serviceRevenue / metrics.totalRevenue) * 100)}% dari total omset`
                : 'Jasa mekanik'}
            </p>
          </div>
        </div>

        {/* Pendapatan Suku Cadang */}
        <div className="p-5 rounded-2xl bg-white border border-zinc-200 space-y-2 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Penjualan Sparepart</span>
            <Package className="w-4 h-4 text-zinc-700" />
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono tracking-tight text-zinc-900">
              {formatRupiah(metrics.partsRevenue)}
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">
              {metrics.totalRevenue > 0
                ? `${Math.round((metrics.partsRevenue / metrics.totalRevenue) * 100)}% dari total omset`
                : 'Oli & suku cadang'}
            </p>
          </div>
        </div>

        {/* Rata-Rata Tiket (ATV) */}
        <div className="p-5 rounded-2xl bg-white border border-zinc-200 space-y-2 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Rata-Rata Tiket (ATV)</span>
            <TrendingUp className="w-4 h-4 text-zinc-700" />
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono tracking-tight text-zinc-900">
              {formatRupiah(metrics.averageOrderValue)}
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">
              {metrics.unpaidCount > 0 ? (
                <span>{metrics.unpaidCount} unit belum lunas</span>
              ) : (
                'Tertagih penuh'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* 3. VISUAL CHARTS SECTION (Neat Grid Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Chart: Bar Chart Tren Omset 7 Hari */}
        <div className="lg:col-span-8 p-6 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-zinc-900" />
                <span>Grafik Tren Omset Harian (7 Hari Terakhir)</span>
              </h3>
              <p className="text-xs text-zinc-500">
                Penerimaan pembayaran kasir per hari pengerjaan motor.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-zinc-800 bg-zinc-100 px-2.5 py-1 rounded-md">
              Puncak: {formatRupiah(dailyChartData.maxRevenue)}
            </span>
          </div>

          {/* Clean Bar Chart Canvas */}
          <div className="relative pt-4">
            {/* Horizontal guide lines */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
              <div className="border-b border-zinc-300 w-full" />
              <div className="border-b border-zinc-300 w-full" />
              <div className="border-b border-zinc-300 w-full" />
            </div>

            <div className="h-52 flex items-end justify-between gap-3 px-3 relative z-10">
              {dailyChartData.days.map((item, idx) => {
                const heightPercent =
                  dailyChartData.maxRevenue > 0
                    ? Math.max(8, Math.round((item.revenue / dailyChartData.maxRevenue) * 100))
                    : 8;

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                    {/* Hover Tooltip */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] bg-zinc-950 text-white px-2 py-1 rounded shadow-md pointer-events-none whitespace-nowrap mb-1">
                      <p className="font-bold">{formatRupiah(item.revenue)}</p>
                      <p className="text-zinc-400">{item.count} Motor Selesai</p>
                    </div>

                    {/* Bar */}
                    <div className="w-full max-w-[44px] bg-zinc-100 rounded-t-lg overflow-hidden flex flex-col justify-end transition-all h-full">
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className="w-full bg-zinc-900 group-hover:bg-zinc-700 transition-all rounded-t-lg relative"
                      >
                        {item.revenue > 0 && (
                          <span className="hidden sm:block absolute top-1 inset-x-0 text-center text-[9px] font-bold text-white font-mono">
                            {Math.round(item.revenue / 1000)}k
                          </span>
                        )}
                      </div>
                    </div>

                    <span className="text-[11px] font-medium text-zinc-600 truncate text-center w-full">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Side Column: Komposisi Omset & Metode Bayar */}
        <div className="lg:col-span-4 space-y-6">
          {/* Komposisi Sumber Omset */}
          <div className="p-5 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-zinc-800" />
              <span>Komposisi Sumber Omset</span>
            </h3>

            <div className="space-y-3">
              <div className="h-2.5 w-full rounded-full bg-zinc-100 overflow-hidden flex">
                <div
                  style={{
                    width: `${
                      metrics.totalRevenue > 0
                        ? Math.round((metrics.serviceRevenue / metrics.totalRevenue) * 100)
                        : 50
                    }%`,
                  }}
                  className="bg-zinc-900 h-full"
                />
                <div
                  style={{
                    width: `${
                      metrics.totalRevenue > 0
                        ? Math.round((metrics.partsRevenue / metrics.totalRevenue) * 100)
                        : 50
                    }%`,
                  }}
                  className="bg-zinc-400 h-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-100 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-zinc-900"></span>
                    <span className="font-medium text-zinc-700">Jasa</span>
                  </div>
                  <p className="font-mono font-bold text-zinc-900">{formatRupiah(metrics.serviceRevenue)}</p>
                  <p className="text-[10px] text-zinc-500">
                    {metrics.totalRevenue > 0
                      ? `${Math.round((metrics.serviceRevenue / metrics.totalRevenue) * 100)}%`
                      : '0%'}
                  </p>
                </div>

                <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-100 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-zinc-400"></span>
                    <span className="font-medium text-zinc-700">Part</span>
                  </div>
                  <p className="font-mono font-bold text-zinc-900">{formatRupiah(metrics.partsRevenue)}</p>
                  <p className="text-[10px] text-zinc-500">
                    {metrics.totalRevenue > 0
                      ? `${Math.round((metrics.partsRevenue / metrics.totalRevenue) * 100)}%`
                      : '0%'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Metode Pembayaran */}
          <div className="p-5 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-zinc-800" />
              <span>Metode Pembayaran</span>
            </h3>

            <div className="space-y-2 text-xs">
              {Object.entries(metrics.paymentMethodsMap).map(([method, amount]) => {
                const percentage =
                  metrics.totalRevenue > 0 ? Math.round((amount / metrics.totalRevenue) * 100) : 0;

                return (
                  <div key={method} className="space-y-1">
                    <div className="flex items-center justify-between text-zinc-700">
                      <span className="font-medium">{method}</span>
                      <span className="font-mono font-bold text-zinc-900">
                        {formatRupiah(amount)} ({percentage}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${percentage}%` }}
                        className="h-full bg-zinc-900 rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Mekanik & Pit Productivity Card (Clean Columns) */}
      <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4">
        <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
          <Users className="w-4 h-4 text-zinc-800" />
          <span>Produktivitas Teknisi Bengkel</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {Object.entries(metrics.mechanicMap).map(([mechName, data]) => (
            <div
              key={mechName}
              className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/60 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-900">{mechName}</span>
                <span className="text-[10px] font-semibold text-zinc-600">
                  {data.count} Motor
                </span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">Omset Dihasilkan</span>
                <span className="text-sm font-extrabold text-zinc-900 font-mono">
                  {formatRupiah(data.revenue)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. TABEL REKAPITULASI TRANSAKSI */}
      <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-zinc-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-zinc-900">
              Daftar Rekapitulasi Seluruh Transaksi
            </h3>
            <p className="text-xs text-zinc-500">
              Menampilkan {filteredJobs.length} transaksi sesuai filter.
            </p>
          </div>

          {/* Unified Filter Row */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Cari Plat, Nama, Faktur..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-3 pr-8 py-1.5 rounded-lg border border-zinc-200 bg-zinc-50 text-xs focus:ring-1 focus:ring-zinc-900 focus:bg-white"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-zinc-50 text-xs font-medium focus:outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="paid">Lunas Saja</option>
              <option value="unpaid">Belum Lunas</option>
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-zinc-50 text-xs font-medium focus:outline-none"
            >
              <option value="all">Semua Pembayaran</option>
              <option value="QRIS">QRIS</option>
              <option value="Tunai">Tunai</option>
              <option value="Transfer Bank">Transfer Bank</option>
              <option value="Kartu Debit">Kartu Debit</option>
            </select>
          </div>
        </div>

        {/* Clean Transactions Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border border-zinc-200 rounded-xl overflow-hidden divide-y divide-zinc-200">
            <thead className="bg-zinc-100 text-zinc-700 font-semibold">
              <tr>
                <th className="py-3 px-3.5">Faktur / Tanggal</th>
                <th className="py-3 px-3.5">Pelanggan & Motor</th>
                <th className="py-3 px-3.5">Mekanik</th>
                <th className="py-3 px-3.5 text-right">Jasa</th>
                <th className="py-3 px-3.5 text-right">Sparepart</th>
                <th className="py-3 px-3.5 text-right">Total</th>
                <th className="py-3 px-3.5 text-center">Status</th>
                <th className="py-3 px-3.5 text-center">Nota</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 bg-white">
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-zinc-400">
                    Tidak ada transaksi ditemukan pada filter ini.
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job) => {
                  const moto = motorcycles.find((m) => m.id === job.motorcycleId);
                  const cust = users.find((u) => u.id === job.userId);
                  const partsTotal = job.partsUsed.reduce(
                    (sum, p) => sum + p.price * p.quantity,
                    0
                  );

                  return (
                    <tr key={job.id} className="hover:bg-zinc-50 transition-colors">
                      <td className="py-3 px-3.5">
                        <span className="font-mono font-bold text-zinc-900 block">
                          {job.invoiceNumber || job.id}
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          {formatDateTimeIndo(job.paidAt || job.startedAt)}
                        </span>
                      </td>

                      <td className="py-3 px-3.5">
                        <span className="font-semibold text-zinc-900 block">
                          {cust?.name || 'Pelanggan'}
                        </span>
                        <span className="text-[11px] font-mono text-zinc-500">
                          {moto?.plateNumber} · {moto?.model}
                        </span>
                      </td>

                      <td className="py-3 px-3.5 text-zinc-700">
                        {job.mechanicName || 'Mekanik'}
                      </td>

                      <td className="py-3 px-3.5 text-right font-mono text-zinc-700">
                        {formatRupiah(job.serviceFee)}
                      </td>

                      <td className="py-3 px-3.5 text-right font-mono text-zinc-700">
                        {formatRupiah(partsTotal)}
                      </td>

                      <td className="py-3 px-3.5 text-right font-mono font-bold text-zinc-900">
                        {formatRupiah(job.totalCost)}
                      </td>

                      <td className="py-3 px-3.5 text-center">
                        {job.isPaid ? (
                          <span className="text-[10px] font-bold text-zinc-900 bg-zinc-100 px-2 py-0.5 rounded">
                            {job.paymentMethod} · Lunas
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-zinc-500">
                            Belum Bayar
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3.5 text-center">
                        <button
                          onClick={() => onOpenInvoice(job)}
                          className="px-2.5 py-1 rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-[11px] font-medium transition-colors"
                        >
                          Nota
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL CETAK REKAP LAPORAN EKSEKUTIF OWNER */}
      <PrintReportModal
        isOpen={isPrintReportOpen}
        onClose={() => setIsPrintReportOpen(false)}
        reportType="owner"
        title="Laporan Eksekutif Kinerja Finansial & Omset Bengkel"
        subtitle="Analisis Pendapatan Servis, Penjualan Suku Cadang, & Kinerja Operasional PBHTech"
        authorName="Pak Hendra Wijaya"
        authorRole="Owner & Pimpinan Bengkel"
        periodText={
          period === 'today'
            ? 'Hari Ini'
            : period === '7days'
            ? '7 Hari Terakhir'
            : period === '30days'
            ? '30 Hari Terakhir'
            : 'Semua Riwayat (All Time)'
        }
        summaryMetrics={[
          {
            label: 'Total Omset Bersih',
            value: formatRupiah(metrics.totalRevenue),
            subtext: `${metrics.paidCount} transaksi lunas`,
          },
          {
            label: 'Pendapatan Jasa Servis',
            value: formatRupiah(metrics.serviceRevenue),
            subtext: `${metrics.totalRevenue > 0 ? Math.round((metrics.serviceRevenue / metrics.totalRevenue) * 100) : 0}% dari omset`,
          },
          {
            label: 'Pendapatan Sparepart',
            value: formatRupiah(metrics.partsRevenue),
            subtext: `${metrics.totalRevenue > 0 ? Math.round((metrics.partsRevenue / metrics.totalRevenue) * 100) : 0}% dari omset`,
          },
          {
            label: 'Rata-rata Order (AOV)',
            value: formatRupiah(metrics.averageOrderValue),
            subtext: 'Per unit motor',
          },
        ]}
        tableHeaders={['No', 'No. Faktur', 'Tanggal/Waktu', 'Pelanggan', 'Motor (Plat)', 'Mekanik', 'Metode Bayar', 'Status', 'Total (Rp)']}
        tableRows={filteredJobs.map((j, i) => {
          const moto = motorcycles.find((m) => m.id === j.motorcycleId);
          const cust = users.find((u) => u.id === j.userId);
          return [
            i + 1,
            j.invoiceNumber || j.id,
            j.paidAt ? formatDateTimeIndo(j.paidAt) : j.startedAt ? formatDateTimeIndo(j.startedAt) : '-',
            cust?.name || 'Pelanggan',
            `${moto?.plateNumber || ''} ${moto?.model ? `(${moto.model})` : ''}`,
            j.mechanicName || 'Pit Bengkel',
            j.paymentMethod || 'Tunai',
            j.isPaid ? 'Lunas' : 'Belum Lunas',
            formatRupiah(j.totalCost),
          ];
        })}
        additionalNotes={[
          `Distribusi Metode Pembayaran: QRIS: ${formatRupiah(metrics.paymentMethodsMap.QRIS || 0)} | Tunai: ${formatRupiah(metrics.paymentMethodsMap.Tunai || 0)} | Transfer: ${formatRupiah(metrics.paymentMethodsMap['Transfer Bank'] || 0)} | Debit: ${formatRupiah(metrics.paymentMethodsMap['Kartu Debit'] || 0)}.`,
          `Sebanyak ${metrics.unpaidCount} unit transaksi masih dalam proses pengerjaan / menunggu pembayaran dengan estimasi nilai ${formatRupiah(metrics.unpaidTotal)}.`,
        ]}
      />
    </div>
  );
};
