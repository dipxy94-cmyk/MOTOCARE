import React from 'react';
import {
  Wrench,
  Clock,
  CheckCircle2,
  Package,
  Bike,
  AlertTriangle,
  FileText,
  Phone,
  UserCheck,
  Check,
} from 'lucide-react';
import { ServiceJob, Motorcycle, ServiceStatus } from '../../types';
import {
  formatRupiah,
  formatDateTimeIndo,
  getServiceStatusColor,
} from '../../utils/formatters';

interface LiveTrackerProps {
  jobs: ServiceJob[];
  motorcycles: Motorcycle[];
  onOpenInvoice?: (job: ServiceJob) => void;
  onRefresh?: () => void;
}

const STAGES: { status: ServiceStatus; label: string; desc: string }[] = [
  {
    status: 'Menunggu Antrean',
    label: 'Menunggu Antrean',
    desc: 'Motor dalam antrean pit mekanik',
  },
  {
    status: 'Sedang Dikerjakan',
    label: 'Sedang Dikerjakan',
    desc: 'Mekanik sedang melakukan pembongkaran & servis',
  },
  {
    status: 'Menunggu Sparepart',
    label: 'Menunggu Sparepart',
    desc: 'Menunggu ketersediaan suku cadang',
  },
  {
    status: 'Selesai',
    label: 'Selesai Dikerjakan',
    desc: 'QC test ride & pembersihan selesai',
  },
  {
    status: 'Bisa Diambil',
    label: 'Bisa Diambil',
    desc: 'Kendaraan siap diambil di kasir',
  },
];

export const LiveTracker: React.FC<LiveTrackerProps> = ({
  jobs,
  motorcycles,
  onOpenInvoice,
}) => {
  const [selectedJobId, setSelectedJobId] = React.useState<string>(
    jobs.length > 0 ? jobs[0].id : ''
  );

  const currentJob = jobs.find((j) => j.id === selectedJobId) || jobs[0];
  const moto = currentJob
    ? motorcycles.find((m) => m.id === currentJob.motorcycleId)
    : undefined;

  if (jobs.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-white border border-zinc-200 text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 mx-auto rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500">
          <Wrench className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-zinc-900">Belum Ada Motor yang Sedang Diservis</h3>
          <p className="text-xs text-zinc-500 max-w-md mx-auto mt-1">
            Saat motor Anda di-check-in di bengkel PBHTech, Anda dapat memantau setiap langkah pengerjaan secara realtime di halaman ini.
          </p>
        </div>
      </div>
    );
  }

  const getStageIndex = (status: ServiceStatus) => {
    switch (status) {
      case 'Menunggu Antrean':
        return 0;
      case 'Sedang Dikerjakan':
        return 1;
      case 'Menunggu Sparepart':
        return 2;
      case 'Selesai':
        return 3;
      case 'Bisa Diambil':
        return 4;
      default:
        return 0;
    }
  };

  const currentStageIndex = currentJob ? getStageIndex(currentJob.currentStatus) : 0;
  const statusColor = currentJob ? getServiceStatusColor(currentJob.currentStatus) : null;

  return (
    <div className="space-y-6">
      {/* Job Selector if multiple active jobs */}
      {jobs.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-medium text-zinc-500 whitespace-nowrap">
            Pilih Pengerjaan:
          </span>
          {jobs.map((j) => {
            const jMoto = motorcycles.find((m) => m.id === j.motorcycleId);
            const isSelected = currentJob?.id === j.id;
            return (
              <button
                key={j.id}
                onClick={() => setSelectedJobId(j.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all whitespace-nowrap flex items-center gap-2 ${
                  isSelected
                    ? 'bg-zinc-900 text-white font-bold border-zinc-900 shadow-xs'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300'
                }`}
              >
                <Bike className="w-3.5 h-3.5" />
                <span>{jMoto?.plateNumber || j.id}</span>
                <span className="text-[11px] opacity-75">({j.currentStatus})</span>
              </button>
            );
          })}
        </div>
      )}

      {currentJob && (
        <div className="space-y-6">
          {/* Main Hero Card for Job Progress */}
          <div className="p-6 md:p-8 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-6">
            {/* Top Bar: Plate, Status, Pit Bay */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-200">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-800 shrink-0">
                  <Bike className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-bold px-2 py-0.5 rounded bg-zinc-100 text-zinc-900 border border-zinc-200">
                      {moto?.plateNumber || 'B 0000 XXX'}
                    </span>
                    <h2 className="text-base font-bold text-zinc-900">
                      {moto?.brand} {moto?.model} ({moto?.year})
                    </h2>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">
                    Dimulai: {formatDateTimeIndo(currentJob.startedAt)} · Pit Bay {currentJob.bayNumber || 1}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {statusColor && (
                  <div
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium ${statusColor.bg} ${statusColor.text} ${statusColor.border}`}
                  >
                    <span className={`w-2 h-2 rounded-full ${statusColor.dot}`}></span>
                    <span>{currentJob.currentStatus}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Visual Stepper (5 Stages) */}
            <div className="space-y-2 pt-1">
              <span className="text-xs font-semibold text-zinc-500">
                Tahapan Progres Realtime
              </span>
              <div className="relative">
                {/* Horizontal Step Bar */}
                <div className="grid grid-cols-5 gap-2 pt-3">
                  {STAGES.map((step, idx) => {
                    const isPassed = currentStageIndex > idx;
                    const isCurrent = currentStageIndex === idx;
                    const isSpecialWarning =
                      step.status === 'Menunggu Sparepart' && isCurrent;

                    return (
                      <div key={step.status} className="flex flex-col items-center text-center">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all relative ${
                            isCurrent
                              ? isSpecialWarning
                                ? 'bg-rose-600 text-white'
                                : 'bg-zinc-900 text-white shadow-xs'
                              : isPassed
                              ? 'bg-zinc-800 text-white'
                              : 'bg-zinc-100 text-zinc-400 border border-zinc-200'
                          }`}
                        >
                          {isPassed ? (
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          ) : isCurrent ? (
                            isSpecialWarning ? (
                              <AlertTriangle className="w-3.5 h-3.5" />
                            ) : (
                              <Wrench className="w-3.5 h-3.5" />
                            )
                          ) : (
                            idx + 1
                          )}
                        </div>
                        <span
                          className={`text-xs mt-2 font-medium line-clamp-1 ${
                            isCurrent
                              ? 'text-zinc-900 font-bold'
                              : isPassed
                              ? 'text-zinc-700'
                              : 'text-zinc-400'
                          }`}
                        >
                          {step.label}
                        </span>
                        <span className="hidden md:block text-[10px] text-zinc-500 mt-0.5 line-clamp-2 px-1">
                          {step.desc}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Quick Status Notice Box */}
            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-800">
                  <UserCheck className="w-4 h-4 text-zinc-600" />
                  <span>Mekanik: {currentJob.mechanicName || 'Mekanik PBHTech'}</span>
                  <span className="text-zinc-300">·</span>
                  <Clock className="w-4 h-4 text-zinc-600" />
                  <span>Estimasi: {currentJob.estimatedCompletionTime || '± 1 - 2 Jam'}</span>
                </div>
                <p className="text-xs text-zinc-600">
                  Catatan: <span className="text-zinc-900">{currentJob.mechanicNotes || 'Sedang proses pengerjaan berkala.'}</span>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href="https://wa.me/6281298765432"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Tanya Bengkel via WA</span>
                </a>

                {onOpenInvoice && (
                  <button
                    onClick={() => onOpenInvoice(currentJob)}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-800 text-xs font-medium flex items-center gap-1.5 transition-colors shadow-xs"
                  >
                    <FileText className="w-3.5 h-3.5 text-zinc-600" />
                    <span>Lihat Nota</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Grid: Sparepart Used & Timeline Logs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Sparepart Transparansi */}
            <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-zinc-700" />
                  <h3 className="text-sm font-bold text-zinc-900">Suku Cadang yang Digunakan</h3>
                </div>
                <span className="text-xs text-zinc-500">
                  {currentJob.partsUsed.length} Komponen
                </span>
              </div>

              <div className="space-y-2">
                {currentJob.partsUsed.length === 0 ? (
                  <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/80 text-center text-xs text-zinc-500">
                    Belum ada sparepart yang ditambahkan atau servis hanya membutuhkan jasa pengerjaan.
                  </div>
                ) : (
                  currentJob.partsUsed.map((part, i) => (
                    <div
                      key={`${part.partId}-${i}`}
                      className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-semibold text-zinc-900">{part.partName}</p>
                        <p className="text-[11px] text-zinc-500">
                          {part.quantity} unit @ {formatRupiah(part.price)}
                        </p>
                      </div>
                      <span className="font-bold text-zinc-900">
                        {formatRupiah(part.price * part.quantity)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              {/* Cost summary card */}
              <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1.5 text-xs">
                <div className="flex justify-between text-zinc-600">
                  <span>Biaya Jasa Mekanik:</span>
                  <span>{formatRupiah(currentJob.serviceFee)}</span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Biaya Sparepart:</span>
                  <span>
                    {formatRupiah(
                      currentJob.partsUsed.reduce(
                        (acc, cur) => acc + cur.price * cur.quantity,
                        0
                      )
                    )}
                  </span>
                </div>
                <div className="pt-2 border-t border-zinc-200 flex justify-between font-bold text-sm">
                  <span className="text-zinc-900">Estimasi Total Saat Ini:</span>
                  <span className="text-zinc-900 font-extrabold">{formatRupiah(currentJob.totalCost)}</span>
                </div>
              </div>
            </div>

            {/* Riwayat Catatan Pengerjaan (Activity Log) */}
            <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-zinc-700" />
                <h3 className="text-sm font-bold text-zinc-900">Log Aktivitas & Catatan Pengerjaan</h3>
              </div>

              <div className="space-y-4 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-zinc-200">
                {currentJob.statusHistory.map((history, idx) => (
                  <div key={idx} className="relative flex items-start gap-4 pl-8">
                    <div className="absolute left-2 top-1.5 w-3 h-3 rounded-full bg-zinc-900 ring-4 ring-white"></div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-zinc-900">
                          {history.status}
                        </span>
                        <span className="text-[11px] text-zinc-400 font-mono">
                          {formatDateTimeIndo(history.timestamp)}
                        </span>
                      </div>
                      {history.note && (
                        <p className="text-xs text-zinc-600">{history.note}</p>
                      )}
                      {history.updatedBy && (
                        <p className="text-[10px] text-zinc-400">Oleh: {history.updatedBy}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
