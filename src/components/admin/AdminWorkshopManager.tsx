import React, { useState } from 'react';
import {
  Wrench,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Package,
  Bike,
  User as UserIcon,
  FileText,
  Trash2,
  DollarSign,
  ChevronRight,
  ShieldCheck,
  Send,
} from 'lucide-react';
import {
  ServiceJob,
  ServiceStatus,
  Motorcycle,
  User,
  Sparepart,
} from '../../types';
import { workshopService } from '../../services/workshopService';
import {
  formatRupiah,
  formatDateTimeIndo,
  getServiceStatusColor,
} from '../../utils/formatters';

interface AdminWorkshopManagerProps {
  jobs: ServiceJob[];
  motorcycles: Motorcycle[];
  users: User[];
  spareparts: Sparepart[];
  onRefresh: () => void;
  onOpenInvoice: (job: ServiceJob) => void;
}

const ALL_STATUSES: ServiceStatus[] = [
  'Menunggu Antrean',
  'Sedang Dikerjakan',
  'Menunggu Sparepart',
  'Selesai',
  'Bisa Diambil',
];

export const AdminWorkshopManager: React.FC<AdminWorkshopManagerProps> = ({
  jobs,
  motorcycles,
  users,
  spareparts,
  onRefresh,
  onOpenInvoice,
}) => {
  const [selectedJob, setSelectedJob] = useState<ServiceJob | null>(
    jobs.length > 0 ? jobs[0] : null
  );

  // Status Change State
  const [newStatus, setNewStatus] = useState<ServiceStatus>('Sedang Dikerjakan');
  const [statusNote, setStatusNote] = useState('');

  // Add Part State
  const [selectedPartId, setSelectedPartId] = useState<string>(
    spareparts.length > 0 ? spareparts[0].id : ''
  );
  const [partQty, setPartQty] = useState(1);

  // Edit Fee & Mechanic Note
  const [editFee, setEditFee] = useState<number>(75000);
  const [editNotes, setEditNotes] = useState('');
  const [editEstTime, setEditEstTime] = useState('');

  // Walk-in Modal
  const [isWalkInOpen, setIsWalkInOpen] = useState(false);
  const [walkInUserId, setWalkInUserId] = useState(
    users.find((u) => u.role === 'customer')?.id || ''
  );
  const [walkInMotoId, setWalkInMotoId] = useState('');
  const [walkInBay, setWalkInBay] = useState(1);
  const [walkInNotes, setWalkInNotes] = useState('');

  // Keep selectedJob synced with updated jobs
  const activeJob = jobs.find((j) => j.id === selectedJob?.id) || jobs[0] || null;

  const currentMoto = activeJob
    ? motorcycles.find((m) => m.id === activeJob.motorcycleId)
    : undefined;
  const currentCustomer = activeJob
    ? users.find((u) => u.id === activeJob.userId)
    : undefined;

  // Handle Status Update
  const handleUpdateStatus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeJob) return;

    workshopService.updateJobStatus(
      activeJob.id,
      newStatus,
      statusNote || `Mekanik memperbarui status ke ${newStatus}`,
      'Admin Workshop (Pak Bambang)'
    );

    setStatusNote('');
    onRefresh();
  };

  // Handle Add Sparepart to Job
  const handleAddPart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeJob || !selectedPartId) return;

    try {
      workshopService.addPartToJob(activeJob.id, selectedPartId, Number(partQty));
      setPartQty(1);
      onRefresh();
    } catch (err: unknown) {
      if (err instanceof Error) {
        alert(err.message);
      } else {
        alert('Gagal menambahkan sparepart.');
      }
    }
  };

  // Handle Remove Sparepart
  const handleRemovePart = (partId: string) => {
    if (!activeJob) return;
    if (confirm('Hapus sparepart ini dan kembalikan stok ke inventaris?')) {
      workshopService.removePartFromJob(activeJob.id, partId);
      onRefresh();
    }
  };

  // Handle Save Labor Fee & Notes
  const handleSaveDetails = () => {
    if (!activeJob) return;
    workshopService.updateJobMechanicDetails(activeJob.id, {
      serviceFee: Number(editFee),
      mechanicNotes: editNotes,
      estimatedCompletionTime: editEstTime,
    });
    alert('Rincian jasa & catatan teknisi berhasil diperbarui.');
    onRefresh();
  };

  // Handle Payment Toggle
  const handleTogglePayment = (isPaid: boolean, method: 'Tunai' | 'QRIS' | 'Transfer Bank' = 'Tunai') => {
    if (!activeJob) return;
    workshopService.updateJobMechanicDetails(activeJob.id, {
      isPaid,
      paymentMethod: isPaid ? method : undefined,
    });
    onRefresh();
  };

  // Handle Walk-In Check-In
  const handleCreateWalkIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkInUserId || !walkInMotoId) {
      alert('Pilih pelanggan dan motor.');
      return;
    }

    const newJob = workshopService.createServiceJob({
      userId: walkInUserId,
      motorcycleId: walkInMotoId,
      bayNumber: Number(walkInBay),
      mechanicName: 'Rudi Hartono (Mekanik Bertugas)',
      serviceFee: 80000,
      notes: walkInNotes || 'Pelanggan datang langsung (Walk-In Service)',
    });

    setIsWalkInOpen(false);
    setWalkInNotes('');
    setSelectedJob(newJob);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
            <Wrench className="w-5 h-5 text-zinc-700" />
            Manajemen Pengerjaan Bengkel (Workshop Bay)
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Ubah status realtime pengerjaan motor pelanggan, tambahkan suku cadang, dan kelola tagihan nota
          </p>
        </div>

        <button
          onClick={() => setIsWalkInOpen(true)}
          className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs flex items-center gap-1.5 shadow-xs transition-colors self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Input Service Walk-In</span>
        </button>
      </div>

      {/* Main Layout: Left Jobs List & Right Management Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Active Jobs List (5 Cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-zinc-600">
              Daftar Antrean & Pengerjaan ({jobs.length})
            </span>
            <span className="text-[11px] text-zinc-400">Pilih untuk mengelola</span>
          </div>

          <div className="space-y-2.5 max-h-[750px] overflow-y-auto pr-1">
            {jobs.map((job) => {
              const moto = motorcycles.find((m) => m.id === job.motorcycleId);
              const cust = users.find((u) => u.id === job.userId);
              const isSelected = activeJob?.id === job.id;
              const statusCol = getServiceStatusColor(job.currentStatus);

              return (
                <div
                  key={job.id}
                  onClick={() => {
                    setSelectedJob(job);
                    setNewStatus(job.currentStatus);
                    setEditFee(job.serviceFee);
                    setEditNotes(job.mechanicNotes);
                    setEditEstTime(job.estimatedCompletionTime || '± 1 Jam');
                  }}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-zinc-50 border-zinc-900 shadow-xs ring-1 ring-zinc-900/10'
                      : 'bg-white border-zinc-200 hover:border-zinc-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-zinc-100 text-zinc-900 border border-zinc-200">
                          {moto?.plateNumber || 'B 0000 XXX'}
                        </span>
                        <span className="text-xs font-bold text-zinc-900">
                          {moto?.brand} {moto?.model}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500">
                        Pemilik: <span className="text-zinc-800 font-medium">{cust?.name}</span> ({cust?.phone})
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200">
                        Pit {job.bayNumber || 1}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-zinc-100 flex items-center justify-between">
                    <div
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium border ${statusCol.bg} ${statusCol.text} ${statusCol.border}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${statusCol.dot}`}></span>
                      <span>{job.currentStatus}</span>
                    </div>

                    <span className="font-bold text-xs text-zinc-900">
                      {formatRupiah(job.totalCost)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Detailed Workshop Job Controller (7 Cols) */}
        {activeJob ? (
          <div className="lg:col-span-7 space-y-5">
            {/* Top Detail Card */}
            <div className="p-5 md:p-6 rounded-xl bg-white border border-zinc-200 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-100">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-zinc-100 text-zinc-900 border border-zinc-200">
                      {currentMoto?.plateNumber}
                    </span>
                    <h3 className="text-base font-bold text-zinc-900">
                      {currentMoto?.brand} {currentMoto?.model} ({currentMoto?.year})
                    </h3>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">
                    Pelanggan: <strong className="text-zinc-800 font-semibold">{currentCustomer?.name}</strong> · Telp: {currentCustomer?.phone}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onOpenInvoice(activeJob)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-800 text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-zinc-600" />
                    <span>Nota / Invoice</span>
                  </button>
                </div>
              </div>

              {/* Status Updater Control */}
              <div className="space-y-3">
                <span className="text-xs font-semibold text-zinc-700 block">
                  Perbarui Status Progres (Tampil Realtime ke Pelanggan)
                </span>

                {/* Status Switcher Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ALL_STATUSES.map((st) => {
                    const isCurrent = activeJob.currentStatus === st;
                    const col = getServiceStatusColor(st);
                    return (
                      <button
                        type="button"
                        key={st}
                        onClick={() => {
                          setNewStatus(st);
                          workshopService.updateJobStatus(
                            activeJob.id,
                            st,
                            `Admin mengupdate status ke ${st}`,
                            'Admin Workshop'
                          );
                          onRefresh();
                        }}
                        className={`p-2.5 rounded-lg text-xs font-medium border text-center transition-all flex items-center justify-center gap-1.5 ${
                          isCurrent
                            ? 'bg-zinc-900 text-white border-zinc-900 shadow-xs'
                            : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isCurrent ? 'bg-white' : col.dot
                          }`}
                        ></span>
                        <span className="line-clamp-1">{st}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Note input for status */}
                <form onSubmit={handleUpdateStatus} className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Tambah catatan pengerjaan (misal: 'Sedang kuras oli & cek CVT')..."
                    className="flex-1 px-3.5 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border border-zinc-200 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5 text-zinc-600" />
                    <span>Kirim Log</span>
                  </button>
                </form>
              </div>

              {/* Spareparts Management inside this Job */}
              <div className="space-y-3 pt-2 border-t border-zinc-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-zinc-600" />
                    <h4 className="text-xs font-semibold text-zinc-800">
                      Suku Cadang yang Digunakan ({activeJob.partsUsed.length})
                    </h4>
                  </div>
                  <span className="text-[11px] text-zinc-400">
                    Otomatis mengurangi stok katalog
                  </span>
                </div>

                {/* Parts Table in this job */}
                <div className="space-y-2">
                  {activeJob.partsUsed.length === 0 ? (
                    <div className="p-3 text-center rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-500 italic">
                      Belum ada suku cadang yang dicatat pada pengerjaan ini.
                    </div>
                  ) : (
                    activeJob.partsUsed.map((part) => (
                      <div
                        key={part.partId}
                        className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-semibold text-zinc-900">{part.partName}</p>
                          <p className="text-[11px] text-zinc-500">
                            {part.quantity} unit @ {formatRupiah(part.price)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-zinc-900">
                            {formatRupiah(part.price * part.quantity)}
                          </span>
                          <button
                            onClick={() => handleRemovePart(part.partId)}
                            className="p-1 text-zinc-400 hover:text-rose-600 transition-colors"
                            title="Hapus dan kembalikan ke stok"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Add Part Form */}
                <form
                  onSubmit={handleAddPart}
                  className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 flex flex-col sm:flex-row items-center gap-2"
                >
                  <select
                    value={selectedPartId}
                    onChange={(e) => setSelectedPartId(e.target.value)}
                    className="flex-1 w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400"
                  >
                    {spareparts.map((sp) => (
                      <option key={sp.id} value={sp.id} disabled={sp.stock <= 0}>
                        {sp.name} — {formatRupiah(sp.price)} (Stok: {sp.stock})
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={partQty}
                      onChange={(e) => setPartQty(Number(e.target.value))}
                      className="w-16 px-2 py-1.5 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 text-center"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs rounded-lg transition-colors whitespace-nowrap flex items-center gap-1 shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Pasang Part</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Labor Fee, Mechanic Notes, and Billing */}
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-600 mb-1 font-medium">
                      Ongkos Jasa Servis Mekanik:
                    </label>
                    <input
                      type="number"
                      value={editFee}
                      onChange={(e) => setEditFee(Number(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-zinc-900 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-600 mb-1 font-medium">
                      Estimasi Waktu Pengerjaan:
                    </label>
                    <input
                      type="text"
                      value={editEstTime}
                      onChange={(e) => setEditEstTime(e.target.value)}
                      placeholder="misal: 10:45 atau ± 1 Jam"
                      className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-zinc-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-zinc-600 mb-1 font-medium">
                    Catatan Teknisi / Rekomendasi:
                  </label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Catatan hasil pengecekan teknisi..."
                    className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-zinc-900"
                  ></textarea>
                </div>

                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pt-2 border-t border-zinc-200">
                  <button
                    onClick={handleSaveDetails}
                    className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs shadow-xs"
                  >
                    Simpan Biaya & Catatan
                  </button>

                  <div className="text-left sm:text-right">
                    <span className="text-zinc-500 text-[11px] block">Total Tagihan Saat Ini:</span>
                    <span className="text-base font-extrabold text-zinc-900">
                      {formatRupiah(activeJob.totalCost)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment Status Controls */}
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-zinc-600 font-medium block">Status Pembayaran:</span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {activeJob.isPaid ? (
                      <span className="font-semibold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Lunas via {activeJob.paymentMethod || 'Tunai'}
                      </span>
                    ) : (
                      <span className="font-semibold text-zinc-700 flex items-center gap-1">
                        <Clock className="w-4 h-4 text-zinc-500" /> Belum Dibayar
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {activeJob.isPaid ? (
                    <button
                      onClick={() => handleTogglePayment(false)}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-200 font-medium"
                    >
                      Tandai Belum Lunas
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => handleTogglePayment(true, 'Tunai')}
                        className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium shadow-xs"
                      >
                        Lunas Tunai
                      </button>
                      <button
                        onClick={() => handleTogglePayment(true, 'QRIS')}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 text-zinc-800 border border-zinc-200 font-medium"
                      >
                        Lunas QRIS
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-7 p-12 text-center rounded-xl bg-white border border-zinc-200 shadow-xs">
            <p className="text-zinc-500 text-xs">Pilih salah satu motor di sebelah kiri untuk mengelola progres.</p>
          </div>
        )}
      </div>

      {/* Walk-In Modal */}
      {isWalkInOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl p-6 space-y-4 text-zinc-900 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                <Bike className="w-4 h-4 text-zinc-700" />
                Input Servis Walk-In (Datang Langsung)
              </h3>
              <button
                onClick={() => setIsWalkInOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateWalkIn} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Pilih Pelanggan Terdaftar *</label>
                <select
                  value={walkInUserId}
                  onChange={(e) => {
                    setWalkInUserId(e.target.value);
                    const userMotos = motorcycles.filter((m) => m.userId === e.target.value);
                    if (userMotos.length > 0) setWalkInMotoId(userMotos[0].id);
                  }}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-zinc-400"
                >
                  {users
                    .filter((u) => u.role === 'customer')
                    .map((cust) => (
                      <option key={cust.id} value={cust.id}>
                        {cust.name} ({cust.phone})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Pilih Motor Pelanggan *</label>
                <select
                  value={walkInMotoId}
                  onChange={(e) => setWalkInMotoId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 font-mono focus:outline-none focus:border-zinc-400"
                >
                  <option value="">-- Pilih Motor --</option>
                  {motorcycles
                    .filter((m) => !walkInUserId || m.userId === walkInUserId)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.plateNumber} — {m.brand} {m.model}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Alokasi Pit Bay</label>
                <select
                  value={walkInBay}
                  onChange={(e) => setWalkInBay(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-zinc-400"
                >
                  <option value={1}>Pit 1 (Quick Service)</option>
                  <option value={2}>Pit 2 (Tune Up / CVT)</option>
                  <option value={3}>Pit 3 (Heavy Overhaul)</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Keluhan / Catatan Awal Servis</label>
                <textarea
                  rows={2}
                  value={walkInNotes}
                  onChange={(e) => setWalkInNotes(e.target.value)}
                  placeholder="Ganti oli rutin, servis CVT dan kampas rem..."
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
                ></textarea>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsWalkInOpen(false)}
                  className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white shadow-xs transition-colors"
                >
                  Buka Order Pengerjaan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
