import React, { useState } from 'react';
import {
  Wrench,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  Bike,
  Package,
  Check,
  Send,
  AlertCircle,
  Search,
  Filter,
  X,
  Receipt,
  DollarSign,
  Printer,
} from 'lucide-react';
import { ServiceJob, Motorcycle, User, Sparepart, ServiceStatus } from '../../types';
import { workshopService } from '../../services/workshopService';
import { formatRupiah, getServiceStatusColor } from '../../utils/formatters';

interface TechnicianDashboardProps {
  currentTechUser: User;
  jobs: ServiceJob[];
  motorcycles: Motorcycle[];
  users: User[];
  spareparts: Sparepart[];
  onRefresh: () => void;
  onOpenInvoice?: (job: ServiceJob) => void;
}

export const TechnicianDashboard: React.FC<TechnicianDashboardProps> = ({
  currentTechUser,
  jobs,
  motorcycles,
  users,
  spareparts,
  onRefresh,
  onOpenInvoice,
}) => {
  const [activeTab, setActiveTab] = useState<'queue' | 'workorder' | 'cashierQueue' | 'inventory'>('queue');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(jobs[0]?.id || null);

  // Status and Diagnostic update form state
  const [newStatus, setNewStatus] = useState<ServiceStatus>('Sedang Dikerjakan');
  const [mechanicNotes, setMechanicNotes] = useState('');
  const [estimatedTime, setEstimatedTime] = useState('45 Menit');
  const [assignedBay, setAssignedBay] = useState<number>(1);

  // Part adder state
  const [selectedPartId, setSelectedPartId] = useState<string>('');
  const [partQty, setPartQty] = useState<number>(1);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Send to Cashier Modal State
  const [isCashierModalOpen, setIsCashierModalOpen] = useState(false);
  const [jobForCashier, setJobForCashier] = useState<ServiceJob | null>(null);
  const [cashierSendNotes, setCashierSendNotes] = useState('');

  // Inventory search
  const [partSearch, setPartSearch] = useState('');

  // The active selected job
  const activeJob = jobs.find((j) => j.id === selectedJobId) || jobs[0];
  const activeMoto = activeJob ? motorcycles.find((m) => m.id === activeJob.motorcycleId) : null;
  const activeCust = activeJob ? users.find((u) => u.id === activeJob.userId) : null;

  // Filter jobs for this mechanic or unassigned / in progress
  const inProgressJobs = jobs.filter((j) => j.currentStatus !== 'Selesai' && j.currentStatus !== 'Bisa Diambil');
  const completedTodayJobs = jobs.filter((j) => j.currentStatus === 'Selesai' || j.currentStatus === 'Bisa Diambil');
  const waitingCashierJobs = jobs.filter((j) => j.currentStatus === 'Selesai' && !j.isPaid);

  const handleSelectJob = (job: ServiceJob) => {
    setSelectedJobId(job.id);
    setNewStatus(job.currentStatus);
    setMechanicNotes(job.mechanicNotes || '');
    setEstimatedTime(job.estimatedCompletionTime || '45 Menit');
    setAssignedBay(job.bayNumber || 1);
    setActionSuccess(null);
    setActionError(null);
  };

  const handleOpenSendToCashier = (job: ServiceJob) => {
    setJobForCashier(job);
    setCashierSendNotes(
      job.mechanicNotes || 'Pengerjaan servis selesai. Komponen terpasang sudah dicek, siap diproses pembayaran di kasir.'
    );
    setIsCashierModalOpen(true);
  };

  const handleConfirmSendToCashier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobForCashier) return;

    try {
      workshopService.sendJobToCashier(jobForCashier.id, {
        mechanicName: currentTechUser.name,
        notes: cashierSendNotes,
        serviceFee: jobForCashier.serviceFee,
      });

      const m = motorcycles.find((item) => item.id === jobForCashier.motorcycleId);
      setActionSuccess(
        `✓ Motor ${m?.plateNumber || jobForCashier.id} telah dikonfirmasi SELESAI dan diteruskan ke antrean Kasir untuk proses pembayaran & cetak struk!`
      );
      setActionError(null);
      setIsCashierModalOpen(false);
      setJobForCashier(null);
      onRefresh();

      setTimeout(() => setActionSuccess(null), 4000);
    } catch {
      setActionError('Gagal mengirimkan status selesai ke kasir.');
    }
  };

  const handleUpdateStatus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeJob) return;

    try {
      workshopService.updateTechnicianWork(activeJob.id, {
        status: newStatus,
        mechanicNotes: mechanicNotes,
        bayNumber: assignedBay,
        mechanicName: currentTechUser.name,
        estimatedCompletionTime: estimatedTime,
      });

      setActionSuccess(`Status pengerjaan diperbarui menjadi "${newStatus}"!`);
      setActionError(null);
      onRefresh();

      setTimeout(() => setActionSuccess(null), 3500);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError('Gagal memperbarui status.');
      }
    }
  };

  const handleAddPart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeJob || !selectedPartId) return;

    try {
      workshopService.addPartToJob(activeJob.id, selectedPartId, partQty);
      setSelectedPartId('');
      setPartQty(1);
      setActionSuccess('Suku cadang berhasil dipasang dan dicatat ke rincian motor!');
      setActionError(null);
      onRefresh();
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError('Gagal menambahkan suku cadang.');
      }
    }
  };

  const handleRemovePart = (partId: string) => {
    if (!activeJob) return;
    try {
      workshopService.removePartFromJob(activeJob.id, partId);
      setActionSuccess('Suku cadang dihapus dari daftar penggunaan.');
      onRefresh();
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setActionError(err.message);
      }
    }
  };

  const filteredParts = spareparts.filter(
    (p) =>
      p.name.toLowerCase().includes(partSearch.toLowerCase()) ||
      p.sku.toLowerCase().includes(partSearch.toLowerCase()) ||
      p.category.toLowerCase().includes(partSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* 1. Header Mekanik & Shift Info */}
      <div className="p-5 rounded-2xl bg-zinc-950 text-white border border-zinc-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center font-bold text-white text-lg">
            <Wrench className="w-6 h-6 text-zinc-200" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">{currentTechUser.name}</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700">
                {currentTechUser.specialization || 'Mekanik Servis'}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Portal Teknisi PBHTech · Shift Kerja Aktif · {inProgressJobs.length} Motor dalam antrean pit
            </p>
          </div>
        </div>

        {/* Tab Navigation for Technician */}
        <div className="flex flex-wrap gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800 text-xs">
          <button
            onClick={() => setActiveTab('queue')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeTab === 'queue'
                ? 'bg-white text-zinc-950 font-bold shadow-xs'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Antrean Pit ({inProgressJobs.length})
          </button>
          <button
            onClick={() => setActiveTab('workorder')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeTab === 'workorder'
                ? 'bg-white text-zinc-950 font-bold shadow-xs'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Work Order & Sparepart
          </button>
          <button
            onClick={() => setActiveTab('cashierQueue')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeTab === 'cashierQueue'
                ? 'bg-white text-zinc-950 font-bold shadow-xs'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Terkirim ke Kasir ({waitingCashierJobs.length})
          </button>
          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeTab === 'inventory'
                ? 'bg-white text-zinc-950 font-bold shadow-xs'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Stok Sparepart Gudang
          </button>
        </div>
      </div>

      {/* Notifications */}
      {actionSuccess && (
        <div className="p-3.5 rounded-xl bg-zinc-900 text-white text-xs flex items-center gap-2 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 shadow-xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* TAB 1: ANTREAN PIT */}
      {activeTab === 'queue' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {inProgressJobs.length === 0 ? (
              <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-zinc-200 text-zinc-500">
                <CheckCircle2 className="w-8 h-8 mx-auto text-zinc-400 mb-2" />
                <p className="font-semibold text-zinc-800">Semua pengerjaan di Pit sudah selesai!</p>
                <p className="text-xs text-zinc-500">Menunggu unit motor berikutnya dari Front Office.</p>
              </div>
            ) : (
              inProgressJobs.map((job) => {
                const moto = motorcycles.find((m) => m.id === job.motorcycleId);
                const cust = users.find((u) => u.id === job.userId);
                const color = getServiceStatusColor(job.currentStatus);

                return (
                  <div
                    key={job.id}
                    className="p-5 rounded-2xl bg-white border border-zinc-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-zinc-300 transition-all"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-zinc-100 text-zinc-800 border border-zinc-200">
                          Pit {job.bayNumber || 1}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${color.bg} ${color.text} border ${color.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${color.dot}`} />
                          {job.currentStatus}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-extrabold text-zinc-900 font-mono">
                          {moto?.plateNumber || 'Plat Nomor'}
                        </h3>
                        <p className="text-xs text-zinc-600">
                          {moto?.brand} {moto?.model} ({moto?.year})
                        </p>
                        <p className="text-[11px] text-zinc-400 mt-0.5">
                          Pemilik: {cust?.name} · {cust?.phone}
                        </p>
                      </div>

                      {job.mechanicNotes && (
                        <div className="p-2.5 rounded-lg bg-zinc-50 text-[11px] text-zinc-700 border border-zinc-100">
                          <span className="font-semibold text-zinc-900">Catatan: </span>
                          {job.mechanicNotes}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-zinc-500">
                        {job.partsUsed.length} Part Terpasang
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            handleSelectJob(job);
                            setActiveTab('workorder');
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 text-xs font-semibold transition-colors"
                        >
                          Work Order
                        </button>
                        <button
                          onClick={() => handleOpenSendToCashier(job)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-1 shadow-2xs"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Selesai & Kirim Kasir</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Selesai Hari Ini */}
          {completedTodayJobs.length > 0 && (
            <div className="p-5 rounded-2xl bg-white border border-zinc-200 space-y-3 shadow-xs">
              <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                Motor Selesai Dikerjakan Hari Ini ({completedTodayJobs.length})
              </h3>
              <div className="divide-y divide-zinc-100 text-xs">
                {completedTodayJobs.map((job) => {
                  const moto = motorcycles.find((m) => m.id === job.motorcycleId);
                  const cust = users.find((u) => u.id === job.userId);
                  return (
                    <div key={job.id} className="py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <div>
                          <span className="font-mono font-bold text-zinc-900">{moto?.plateNumber}</span>
                          <span className="text-zinc-500 ml-2">({moto?.model} - {cust?.name})</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-zinc-700">{formatRupiah(job.totalCost)}</span>
                        {job.isPaid ? (
                          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                            Lunas Kasir
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded">
                            Menunggu Kasir
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WORK ORDER & UPDATE PENGERJAAN */}
      {activeTab === 'workorder' && activeJob && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Form Update Status, Diagnosa, & Parts */}
          <div className="lg:col-span-2 space-y-6">
            {/* Card Info Motor */}
            <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                <div>
                  <span className="text-[11px] font-mono text-zinc-400">WORK ORDER #{activeJob.id}</span>
                  <h2 className="text-lg font-extrabold text-zinc-900 font-mono">
                    {activeMoto?.plateNumber} · {activeMoto?.brand} {activeMoto?.model}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2.5 py-1 rounded-md font-bold bg-zinc-100 text-zinc-800">
                    Pit {activeJob.bayNumber || 1}
                  </span>
                  <span className="text-xs text-zinc-500">Pemilik: {activeCust?.name}</span>
                </div>
              </div>

              {/* Form Update Status & Estimasi */}
              <form onSubmit={handleUpdateStatus} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Status Pengerjaan
                    </label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as ServiceStatus)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-zinc-50 text-xs font-medium focus:ring-1 focus:ring-zinc-900 focus:bg-white"
                    >
                      <option value="Menunggu Antrean">Menunggu Antrean</option>
                      <option value="Sedang Dikerjakan">Sedang Dikerjakan (Aktif)</option>
                      <option value="Menunggu Sparepart">Menunggu Sparepart</option>
                      <option value="Selesai">Selesai (Siap Diambil/Bayar)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Nomor Pit Bay
                    </label>
                    <select
                      value={assignedBay}
                      onChange={(e) => setAssignedBay(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-zinc-50 text-xs font-medium focus:ring-1 focus:ring-zinc-900"
                    >
                      <option value={1}>Pit 1 (Injeksi & Quick)</option>
                      <option value={2}>Pit 2 (CVT & Chasis)</option>
                      <option value={3}>Pit 3 (Heavy Service)</option>
                      <option value={4}>Pit 4 (Tire & Fast Service)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Estimasi Waktu Selesai
                    </label>
                    <input
                      type="text"
                      value={estimatedTime}
                      onChange={(e) => setEstimatedTime(e.target.value)}
                      placeholder="Contoh: 45 Menit atau 11:30"
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-zinc-50 text-xs focus:ring-1 focus:ring-zinc-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Catatan Diagnosa & Pekerjaan Mekanik
                  </label>
                  <textarea
                    rows={3}
                    value={mechanicNotes}
                    onChange={(e) => setMechanicNotes(e.target.value)}
                    placeholder="Tuliskan temuan masalah, pengerjaan yang dilakukan (misal: CVT dibersihkan, ganti roller & oli), dan anjuran berikutnya..."
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-zinc-50 text-xs focus:ring-1 focus:ring-zinc-900 focus:bg-white"
                  />
                </div>

                <div className="pt-2 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenSendToCashier(activeJob)}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                    <span>✓ Konfirmasi Selesai & Kirim ke Kasir</span>
                  </button>

                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-zinc-900 text-white font-bold text-xs hover:bg-zinc-800 transition-colors flex items-center gap-1.5 shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Simpan Status & Diagnosa</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Spareparts Management in Job */}
            <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                  <Package className="w-4 h-4 text-zinc-900" />
                  <span>Suku Cadang yang Dipasang ke Motor Ini</span>
                </h3>
                <span className="text-xs font-mono font-bold text-zinc-900">
                  {formatRupiah(activeJob.partsUsed.reduce((s, p) => s + p.price * p.quantity, 0))}
                </span>
              </div>

              {/* Add Part Form */}
              <form onSubmit={handleAddPart} className="flex flex-wrap items-end gap-3 bg-zinc-50 p-3.5 rounded-xl border border-zinc-200/80">
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                    Pilih Suku Cadang dari Gudang
                  </label>
                  <select
                    value={selectedPartId}
                    onChange={(e) => setSelectedPartId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-xs"
                    required
                  >
                    <option value="">-- Pilih Sparepart --</option>
                    {spareparts.map((part) => (
                      <option
                        key={part.id}
                        value={part.id}
                        disabled={part.stock <= 0}
                      >
                        {part.name} - {formatRupiah(part.price)} (Sisa stok: {part.stock})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="w-20">
                  <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                    Jumlah
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={partQty}
                    onChange={(e) => setPartQty(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-xs"
                  />
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-zinc-900 text-white font-bold text-xs hover:bg-zinc-800 transition-colors flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Pasang Part</span>
                </button>
              </form>

              {/* Table of Parts Used */}
              <div className="divide-y divide-zinc-100 text-xs">
                {activeJob.partsUsed.length === 0 ? (
                  <p className="py-4 text-center text-zinc-400">
                    Belum ada suku cadang yang dipasang. Hanya ongkos jasa servis.
                  </p>
                ) : (
                  activeJob.partsUsed.map((p) => (
                    <div key={p.partId} className="py-2.5 flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-zinc-900">{p.partName}</span>
                        <span className="text-zinc-500 ml-2">
                          ({p.quantity} pcs @ {formatRupiah(p.price)})
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-zinc-900">
                          {formatRupiah(p.price * p.quantity)}
                        </span>
                        <button
                          onClick={() => handleRemovePart(p.partId)}
                          className="p-1 text-zinc-400 hover:text-rose-600 transition-colors"
                          title="Hapus part"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right Col: Summary & Switch Job Selector */}
          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4 text-xs">
              <h3 className="font-bold text-zinc-900 uppercase tracking-wider text-[11px]">
                Ringkasan Biaya Motor Ini
              </h3>

              <div className="space-y-2 border-b border-zinc-100 pb-3">
                <div className="flex justify-between text-zinc-600">
                  <span>Jasa Servis Mekanik:</span>
                  <span className="font-mono">{formatRupiah(activeJob.serviceFee)}</span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Total Sparepart:</span>
                  <span className="font-mono">
                    {formatRupiah(activeJob.partsUsed.reduce((s, p) => s + p.price * p.quantity, 0))}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-sm text-zinc-900 pt-1">
                  <span>Total Biaya:</span>
                  <span className="font-mono">{formatRupiah(activeJob.totalCost)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-zinc-800">Status Pembayaran Kasir:</p>
                {activeJob.isPaid ? (
                  <span className="inline-block px-2.5 py-1 rounded bg-zinc-900 text-white font-bold text-[11px]">
                    ✓ Lunas via {activeJob.paymentMethod}
                  </span>
                ) : (
                  <span className="inline-block px-2.5 py-1 rounded bg-zinc-100 text-zinc-700 font-medium text-[11px]">
                    Belum Dibayar (Kasir Billing)
                  </span>
                )}
              </div>
            </div>

            {/* Switch Active Workorder */}
            <div className="p-5 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-3">
              <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                Ganti Pilihan Motor di Pit
              </h4>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {inProgressJobs.map((j) => {
                  const m = motorcycles.find((moto) => moto.id === j.motorcycleId);
                  const isSelected = j.id === activeJob.id;
                  return (
                    <button
                      key={j.id}
                      onClick={() => handleSelectJob(j)}
                      className={`w-full text-left p-2.5 rounded-xl border text-xs transition-all ${
                        isSelected
                          ? 'border-zinc-900 bg-zinc-50 font-bold'
                          : 'border-zinc-100 hover:border-zinc-300'
                      }`}
                    >
                      <div className="flex justify-between">
                        <span className="font-mono">{m?.plateNumber}</span>
                        <span className="text-[10px] text-zinc-500">Pit {j.bayNumber || 1}</span>
                      </div>
                      <p className="text-[11px] text-zinc-500 truncate">{m?.model}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CEK STOK GUDANG */}
      {activeTab === 'inventory' && (
        <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">
                Pencarian Suku Cadang & Ketersediaan Stok
              </h3>
              <p className="text-xs text-zinc-500">
                Cek stok oli, filter, vanbelt, kampas rem secara instan saat diagnosa motor.
              </p>
            </div>

            <div className="relative max-w-xs w-full">
              <input
                type="text"
                placeholder="Cari sparepart..."
                value={partSearch}
                onChange={(e) => setPartSearch(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-zinc-200 bg-zinc-50 text-xs focus:ring-1 focus:ring-zinc-900"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-zinc-200 rounded-xl overflow-hidden divide-y divide-zinc-200">
              <thead className="bg-zinc-100 text-zinc-700 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">Nama Suku Cadang</th>
                  <th className="py-2.5 px-3">Kategori</th>
                  <th className="py-2.5 px-3 text-right">Harga Satuan</th>
                  <th className="py-2.5 px-3 text-center">Sisa Stok</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 bg-white">
                {filteredParts.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50">
                    <td className="py-2.5 px-3 font-mono font-medium text-zinc-500">{p.sku}</td>
                    <td className="py-2.5 px-3 font-bold text-zinc-900">{p.name}</td>
                    <td className="py-2.5 px-3 text-zinc-600">{p.category}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{formatRupiah(p.price)}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          p.stock <= p.minStock
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-zinc-100 text-zinc-800'
                        }`}
                      >
                        {p.stock} pcs
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* TAB: TERKIRIM KE KASIR */}
      {activeTab === 'cashierQueue' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-600" />
                  <span>Daftar Motor Selesai Pengerjaan Pit (Menunggu Kasir & Selesai Bayar)</span>
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Unit yang telah Anda selesaikan dan diserahkan ke kasir untuk penagihan & pengambilan motor oleh pelanggan.
                </p>
              </div>
              <span className="text-xs font-bold text-zinc-700 bg-zinc-100 px-2.5 py-1 rounded-md">
                {waitingCashierJobs.length} Menunggu Kasir
              </span>
            </div>

            {waitingCashierJobs.length === 0 ? (
              <div className="py-8 text-center text-zinc-400 text-xs">
                <CheckCircle2 className="w-8 h-8 mx-auto text-zinc-300 mb-2" />
                <p className="font-semibold text-zinc-700">Tidak ada motor yang sedang antre di kasir.</p>
                <p>Semua motor selesai sudah lunas dibayar atau belum ada unit yang dikirim ke kasir.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {waitingCashierJobs.map((job) => {
                  const moto = motorcycles.find((m) => m.id === job.motorcycleId);
                  const cust = users.find((u) => u.id === job.userId);

                  return (
                    <div
                      key={job.id}
                      className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 shadow-xs space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-xs text-zinc-900 bg-white px-2 py-0.5 rounded border border-emerald-300">
                          {moto?.plateNumber}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                          Siap di Meja Kasir
                        </span>
                      </div>

                      <div>
                        <h4 className="text-xs font-bold text-zinc-900">
                          {moto?.brand} {moto?.model}
                        </h4>
                        <p className="text-[11px] text-zinc-600 mt-0.5">
                          Pemilik: {cust?.name} ({cust?.phone})
                        </p>
                      </div>

                      <div className="p-2 rounded-lg bg-white/80 border border-emerald-100 text-[11px] space-y-1">
                        <div className="flex justify-between text-zinc-600">
                          <span>Jasa + Part ({job.partsUsed.length}):</span>
                          <span className="font-mono font-bold text-zinc-900">{formatRupiah(job.totalCost)}</span>
                        </div>
                        {job.mechanicNotes && (
                          <p className="text-[10px] text-zinc-500 truncate">
                            Catatan: {job.mechanicNotes}
                          </p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-emerald-100 flex items-center justify-between text-[10px] text-zinc-500">
                        <span>Mekanik: {job.mechanicName}</span>
                        <span className="text-emerald-700 font-semibold">Terkirim ke Front Desk</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. MODAL: Konfirmasi Selesai & Kirim ke Kasir */}
      {isCashierModalOpen && jobForCashier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-lg my-8 bg-white border border-zinc-200 rounded-2xl shadow-2xl text-zinc-900 overflow-hidden">
            {/* Header Modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-emerald-50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                  <Check className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-zinc-900">Konfirmasi Selesai & Kirim ke Kasir</h3>
                  <p className="text-xs text-zinc-600">Mekanik menandai pekerjaan beres dan meneruskan ke billing kasir</p>
                </div>
              </div>
              <button
                onClick={() => setIsCashierModalOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-700 rounded-lg hover:bg-zinc-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleConfirmSendToCashier} className="p-6 space-y-4">
              {/* Unit Summary */}
              {(() => {
                const moto = motorcycles.find((m) => m.id === jobForCashier.motorcycleId);
                const cust = users.find((u) => u.id === jobForCashier.userId);
                const partsCost = jobForCashier.partsUsed.reduce((s, p) => s + p.price * p.quantity, 0);

                return (
                  <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 text-xs space-y-2.5">
                    <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
                      <div>
                        <span className="font-mono font-bold text-zinc-900 text-sm">{moto?.plateNumber}</span>
                        <p className="text-[11px] text-zinc-600">{moto?.brand} {moto?.model} ({moto?.year})</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-zinc-500">Pelanggan:</span>
                        <p className="font-semibold text-zinc-800">{cust?.name}</p>
                      </div>
                    </div>

                    <div className="space-y-1 text-zinc-600 text-[11px]">
                      <div className="flex justify-between">
                        <span>Ongkos Jasa Servis:</span>
                        <span className="font-mono">{formatRupiah(jobForCashier.serviceFee)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Sparepart Dipasang ({jobForCashier.partsUsed.length} item):</span>
                        <span className="font-mono">{formatRupiah(partsCost)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-zinc-900 text-xs pt-1 border-t border-zinc-200">
                        <span>Total Tagihan ke Kasir:</span>
                        <span className="font-mono">{formatRupiah(jobForCashier.totalCost)}</span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Catatan untuk Kasir / Pelanggan */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Catatan Pekerjaan & Anjuran untuk Kasir / Struk Pelanggan *
                </label>
                <textarea
                  rows={3}
                  required
                  value={cashierSendNotes}
                  onChange={(e) => setCashierSendNotes(e.target.value)}
                  placeholder="Contoh: Servis CVT beres, roller diganti, oli MPX2 baru, tarikan halus siap diambil..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs focus:ring-1 focus:ring-zinc-900 focus:bg-white"
                />
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Setelah tombol ditekan, status motor akan otomatis berubah menjadi <strong>"Selesai"</strong> dan seketika masuk ke antrean kasir front desk untuk cetak struk pembayaran.
                </span>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCashierModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-zinc-600 text-xs font-semibold hover:bg-zinc-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Kirim ke Kasir Sekarang</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
