import React, { useState } from 'react';
import {
  Users,
  Search,
  Bike,
  Phone,
  Mail,
  Calendar,
  FileText,
  Plus,
  Wrench,
  CheckCircle2,
} from 'lucide-react';
import { User, Motorcycle, ServiceJob } from '../../types';
import { workshopService } from '../../services/workshopService';
import { formatRupiah, formatDateTimeIndo } from '../../utils/formatters';

interface AdminCustomerManagerProps {
  users: User[];
  motorcycles: Motorcycle[];
  jobs: ServiceJob[];
  onRefresh: () => void;
  onOpenInvoice: (job: ServiceJob) => void;
}

export const AdminCustomerManager: React.FC<AdminCustomerManagerProps> = ({
  users,
  motorcycles,
  jobs,
  onRefresh,
  onOpenInvoice,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    users.find((u) => u.role === 'customer')?.id || null
  );

  // New Note Modal
  const [isAddNoteModalOpen, setIsAddNoteModalOpen] = useState(false);
  const [noteMotoId, setNoteMotoId] = useState('');
  const [serviceFee, setServiceFee] = useState(70000);
  const [mechanicNotes, setMechanicNotes] = useState('');

  const customerList = users.filter((u) => u.role === 'customer');

  const filteredCustomers = customerList.filter((c) => {
    const q = searchTerm.toLowerCase();
    const custMotos = motorcycles.filter((m) => m.userId === c.id);
    const motoPlates = custMotos.map((m) => m.plateNumber.toLowerCase()).join(' ');
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      motoPlates.includes(q)
    );
  });

  const activeCustomer =
    users.find((u) => u.id === selectedCustomerId) || customerList[0];
  const activeCustomerMotos = activeCustomer
    ? motorcycles.filter((m) => m.userId === activeCustomer.id)
    : [];
  const activeCustomerJobs = activeCustomer
    ? jobs.filter((j) => j.userId === activeCustomer.id)
    : [];

  const handleCreateServiceRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomer || !noteMotoId) {
      alert('Pilih motor terlebih dahulu.');
      return;
    }

    const newJob = workshopService.createServiceJob({
      userId: activeCustomer.id,
      motorcycleId: noteMotoId,
      bayNumber: 1,
      mechanicName: 'Rudi Hartono (Mekanik)',
      serviceFee: Number(serviceFee),
      notes: mechanicNotes || 'Catatan servis selesai',
    });

    // Mark as completed right away
    workshopService.updateJobStatus(
      newJob.id,
      'Selesai',
      'Pengerjaan dan pencatatan riwayat selesai oleh admin',
      'Admin Workshop'
    );
    workshopService.updateJobMechanicDetails(newJob.id, {
      isPaid: true,
      paymentMethod: 'Tunai',
    });

    setIsAddNoteModalOpen(false);
    setMechanicNotes('');
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-zinc-700" />
            Database Pelanggan & Garasi Motor
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Kontak pelanggan, daftar motor, riwayat servis lengkap, dan input catatan servis langsung
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama, no HP, plat motor..."
            className="w-full pl-9 pr-3.5 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400 shadow-xs"
          />
        </div>
      </div>

      {/* Grid: Left Customers List & Right Detail Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Customer Cards (4 cols) */}
        <div className="lg:col-span-4 space-y-2.5 max-h-[750px] overflow-y-auto pr-1">
          {filteredCustomers.map((cust) => {
            const isSelected = activeCustomer?.id === cust.id;
            const cMotos = motorcycles.filter((m) => m.userId === cust.id);

            return (
              <div
                key={cust.id}
                onClick={() => setSelectedCustomerId(cust.id)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-zinc-50 border-zinc-900 ring-1 ring-zinc-900/10 shadow-xs'
                    : 'bg-white border-zinc-200 hover:border-zinc-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-800 font-bold text-xs shrink-0">
                    {cust.name.charAt(0)}
                  </div>
                  <div className="overflow-hidden">
                    <h3 className="text-xs font-bold text-zinc-900 truncate">
                      {cust.name}
                    </h3>
                    <p className="text-[11px] text-zinc-500 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-zinc-400" />
                      {cust.phone}
                    </p>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-zinc-100 flex items-center justify-between text-[11px]">
                  <span className="text-zinc-500">
                    {cMotos.length} Motor
                  </span>
                  <div className="flex gap-1">
                    {cMotos.map((m) => (
                      <span
                        key={m.id}
                        className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-800 border border-zinc-200"
                      >
                        {m.plateNumber}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Detailed Customer Portfolio (8 cols) */}
        {activeCustomer ? (
          <div className="lg:col-span-8 space-y-5">
            {/* Customer Summary Card */}
            <div className="p-5 md:p-6 rounded-xl bg-white border border-zinc-200 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-100">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-900 font-extrabold text-lg">
                    {activeCustomer.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-zinc-900">
                      {activeCustomer.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 mt-0.5">
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-zinc-400" />
                        {activeCustomer.phone}
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-zinc-400" />
                        {activeCustomer.email}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={`https://wa.me/62${activeCustomer.phone.replace(/[^0-9]/g, '').replace(/^0/, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-zinc-800 text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-zinc-600" />
                    <span>WhatsApp</span>
                  </a>

                  <button
                    onClick={() => {
                      if (activeCustomerMotos.length > 0) {
                        setNoteMotoId(activeCustomerMotos[0].id);
                      }
                      setIsAddNoteModalOpen(true);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Catatan Servis</span>
                  </button>
                </div>
              </div>

              {/* Registered Motorcycles */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-zinc-700 flex items-center gap-2">
                  <Bike className="w-4 h-4 text-zinc-500" />
                  Garasi Motor Terdaftar ({activeCustomerMotos.length})
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeCustomerMotos.map((moto) => (
                    <div
                      key={moto.id}
                      className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-white text-zinc-900 border border-zinc-200">
                          {moto.plateNumber}
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          Tahun {moto.year}
                        </span>
                      </div>
                      <p className="font-semibold text-zinc-900 text-sm">
                        {moto.brand} {moto.model}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        KM Terakhir: <strong className="text-zinc-800 font-medium">{moto.currentKm.toLocaleString('id-ID')} KM</strong>
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Service History of this Customer */}
              <div className="space-y-3 pt-3 border-t border-zinc-100">
                <h4 className="text-xs font-semibold text-zinc-700 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-zinc-500" />
                  Riwayat Servis Pelanggan Ini ({activeCustomerJobs.length})
                </h4>

                {activeCustomerJobs.length === 0 ? (
                  <div className="p-6 rounded-lg bg-zinc-50 text-center text-xs text-zinc-500 border border-zinc-200">
                    Belum ada riwayat servis untuk pelanggan ini.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {activeCustomerJobs.map((job) => {
                      const moto = activeCustomerMotos.find((m) => m.id === job.motorcycleId);

                      return (
                        <div
                          key={job.id}
                          className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] font-bold text-zinc-900">
                                {moto?.plateNumber || 'Plat'}
                              </span>
                              <span className="text-zinc-300">·</span>
                              <span className="text-[11px] text-zinc-500">
                                {formatDateTimeIndo(job.startedAt)}
                              </span>
                            </div>
                            <p className="font-semibold text-zinc-800">
                              {job.mechanicNotes || 'Servis berkala rutin'}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              Mekanik: {job.mechanicName || 'Mekanik'} · {job.partsUsed.length} suku cadang
                            </p>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-right">
                              <span className="font-bold text-zinc-900 text-sm block">
                                {formatRupiah(job.totalCost)}
                              </span>
                              <span className="text-[10px] text-emerald-700 font-medium">
                                {job.isPaid ? 'Lunas' : 'Belum Lunas'}
                              </span>
                            </div>

                            <button
                              onClick={() => onOpenInvoice(job)}
                              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-zinc-100 text-zinc-700 font-medium text-xs border border-zinc-200 transition-colors"
                            >
                              Nota
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Add Manual Service Note Modal */}
      {isAddNoteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl p-6 space-y-4 text-zinc-900 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                <Wrench className="w-4 h-4 text-zinc-700" />
                Tambah Catatan Servis untuk {activeCustomer?.name}
              </h3>
              <button
                onClick={() => setIsAddNoteModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateServiceRecord} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Pilih Motor *</label>
                <select
                  value={noteMotoId}
                  onChange={(e) => setNoteMotoId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-zinc-400"
                >
                  {activeCustomerMotos.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.plateNumber} — {m.brand} {m.model}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Ongkos Jasa Servis (Rp) *</label>
                <input
                  type="number"
                  required
                  value={serviceFee}
                  onChange={(e) => setServiceFee(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 font-bold focus:outline-none focus:border-zinc-400"
                />
              </div>

              <div>
                <label className="block text-zinc-700 mb-1 font-medium">
                  Catatan Servis / Pengerjaan Selesai *
                </label>
                <textarea
                  rows={3}
                  required
                  value={mechanicNotes}
                  onChange={(e) => setMechanicNotes(e.target.value)}
                  placeholder="Contoh: Service rutin 15.000 KM, pembersihan injeksi, ganti oli dan kampas rem depan selesai dengan baik."
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
                ></textarea>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddNoteModalOpen(false)}
                  className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white shadow-xs transition-colors"
                >
                  Simpan Catatan Servis
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
