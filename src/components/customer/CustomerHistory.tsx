import React, { useState } from 'react';
import { History, FileText, CheckCircle2, Bike, Calendar, Wrench, Search } from 'lucide-react';
import { ServiceJob, Motorcycle } from '../../types';
import { formatRupiah, formatDateTimeIndo } from '../../utils/formatters';

interface CustomerHistoryProps {
  jobs: ServiceJob[];
  motorcycles: Motorcycle[];
  onOpenInvoice: (job: ServiceJob) => void;
}

export const CustomerHistory: React.FC<CustomerHistoryProps> = ({
  jobs,
  motorcycles,
  onOpenInvoice,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredJobs = jobs.filter((job) => {
    const moto = motorcycles.find((m) => m.id === job.motorcycleId);
    const text = `${moto?.plateNumber || ''} ${moto?.model || ''} ${job.mechanicNotes || ''} ${job.id}`.toLowerCase();
    return text.includes(searchTerm.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
            <History className="w-5 h-5 text-zinc-700" />
            Riwayat Servis & Rekam Medis Motor
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Daftar lengkap servis berkala, riwayat penggantian suku cadang, dan nota pembayaran
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari plat, model, catatan..."
            className="w-full pl-9 pr-3.5 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400 shadow-xs"
          />
        </div>
      </div>

      {/* Table / List */}
      {filteredJobs.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white border border-zinc-200 space-y-2 shadow-xs">
          <History className="w-8 h-8 text-zinc-400 mx-auto" />
          <p className="text-sm font-semibold text-zinc-800">Belum Ada Riwayat Servis</p>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            Semua riwayat servis setelah pengerjaan selesai akan tercatat rapi di sini lengkap dengan nota digital.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 border-b border-zinc-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Tgl & Kendaraan</th>
                <th className="py-3 px-4 font-semibold">Catatan Servis</th>
                <th className="py-3 px-4 font-semibold">Sparepart Terpasang</th>
                <th className="py-3 px-4 font-semibold text-right">Total Biaya</th>
                <th className="py-3 px-4 font-semibold text-center">Status</th>
                <th className="py-3 px-4 font-semibold text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredJobs.map((job) => {
                const moto = motorcycles.find((m) => m.id === job.motorcycleId);
                return (
                  <tr key={job.id} className="hover:bg-zinc-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-zinc-100 text-zinc-900 border border-zinc-200">
                          {moto?.plateNumber || 'B 0000 XXX'}
                        </span>
                        <span className="font-semibold text-zinc-900">
                          {moto?.brand} {moto?.model}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-zinc-400" />
                        {formatDateTimeIndo(job.startedAt)}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="text-zinc-800 font-medium line-clamp-2">
                        {job.mechanicNotes || 'Servis berkala rutin'}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        Mekanik: {job.mechanicName || 'Mekanik PBHTech'} · Pit {job.bayNumber || 1}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      {job.partsUsed.length === 0 ? (
                        <span className="text-[11px] text-zinc-400 italic">Hanya Jasa Servis</span>
                      ) : (
                        <div className="space-y-1">
                          {job.partsUsed.slice(0, 2).map((part, i) => (
                            <span
                              key={i}
                              className="inline-block bg-zinc-100 border border-zinc-200 px-2 py-0.5 rounded text-[10px] text-zinc-700 mr-1"
                            >
                              {part.partName} ({part.quantity}x)
                            </span>
                          ))}
                          {job.partsUsed.length > 2 && (
                            <span className="text-[10px] text-zinc-500">
                              +{job.partsUsed.length - 2} lainnya
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <span className="font-bold text-zinc-900 text-xs">
                        {formatRupiah(job.totalCost)}
                      </span>
                      <p className="text-[10px] text-zinc-500">
                        Jasa: {formatRupiah(job.serviceFee)}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      {job.isPaid ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Lunas
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                          {job.currentStatus}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => onOpenInvoice(job)}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-800 text-xs font-medium flex items-center gap-1.5 mx-auto transition-colors shadow-xs"
                      >
                        <FileText className="w-3.5 h-3.5 text-zinc-500" />
                        <span>Lihat Nota</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
