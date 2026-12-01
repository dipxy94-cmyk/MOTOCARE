import React, { useState } from 'react';
import { Bell, Calendar, Gauge, AlertCircle, CheckCircle, Wrench, ArrowRight, Edit3 } from 'lucide-react';
import { Motorcycle, ServiceReminder } from '../../types';
import { workshopService } from '../../services/workshopService';
import { formatDateIndo } from '../../utils/formatters';

interface ServiceReminderViewProps {
  reminders: ServiceReminder[];
  motorcycles: Motorcycle[];
  onOpenBooking: (motorcycleId?: string) => void;
  onRefresh: () => void;
}

export const ServiceReminderView: React.FC<ServiceReminderViewProps> = ({
  reminders,
  motorcycles,
  onOpenBooking,
  onRefresh,
}) => {
  const [editingMotoId, setEditingMotoId] = useState<string | null>(null);
  const [newKmInput, setNewKmInput] = useState<number>(0);

  const handleStartEditKm = (moto: Motorcycle) => {
    setEditingMotoId(moto.id);
    setNewKmInput(moto.currentKm);
  };

  const handleSaveKm = (motoId: string) => {
    workshopService.updateMotorcycleKm(motoId, Number(newKmInput));
    setEditingMotoId(null);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
          <Bell className="w-5 h-5 text-zinc-700" />
          Pengingat Servis Berkala (Service Reminder)
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          Sistem otomatis mengkalkulasi jadwal servis berdasarkan interval pabrikan (setiap 2.500 KM atau 3 Bulan)
        </p>
      </div>

      {/* Reminders List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {reminders.map((rem) => {
          const moto = motorcycles.find((m) => m.id === rem.motorcycleId);
          if (!moto) return null;

          const isDue = rem.isDue;
          const isKmDue = rem.kmRemaining <= 100;
          const isDateDue = rem.daysRemaining <= 7;

          return (
            <div
              key={rem.id}
              className={`p-6 rounded-xl border transition-all space-y-4 relative overflow-hidden bg-white shadow-xs ${
                isDue
                  ? 'border-zinc-900 ring-1 ring-zinc-900/10'
                  : 'border-zinc-200'
              }`}
            >
              {/* Highlight badge if due */}
              {isDue && (
                <div className="absolute top-0 right-0 px-2.5 py-1 bg-zinc-900 text-white text-[10px] font-semibold tracking-wide rounded-bl-lg flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Waktunya Servis
                </div>
              )}

              {/* Moto Header */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-zinc-100 text-zinc-900 border border-zinc-200">
                      {moto.plateNumber}
                    </span>
                    <span className="text-xs text-zinc-500">{moto.brand}</span>
                  </div>
                  <h3 className="text-base font-bold text-zinc-900 mt-1">
                    {moto.model} ({moto.year})
                  </h3>
                </div>
              </div>

              {/* Stats Grid: Current KM & Target */}
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/80 text-xs">
                <div>
                  <span className="text-zinc-500 block text-[11px]">Kilometer Saat Ini:</span>
                  {editingMotoId === moto.id ? (
                    <div className="flex items-center gap-1 mt-1">
                      <input
                        type="number"
                        value={newKmInput}
                        onChange={(e) => setNewKmInput(Number(e.target.value))}
                        className="w-24 px-2 py-1 bg-white border border-zinc-300 rounded text-xs text-zinc-900"
                      />
                      <button
                        onClick={() => handleSaveKm(moto.id)}
                        className="px-2 py-1 bg-zinc-900 text-white font-medium rounded text-[10px]"
                      >
                        Simpan
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="font-bold text-zinc-900 text-sm">
                        {moto.currentKm.toLocaleString('id-ID')} KM
                      </span>
                      <button
                        onClick={() => handleStartEditKm(moto)}
                        className="text-zinc-400 hover:text-zinc-900 p-0.5"
                        title="Update Kilometer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-zinc-500 block text-[11px]">Target Servis Berikutnya:</span>
                  <p className="font-bold text-zinc-900 text-sm mt-0.5">
                    {rem.dueKm.toLocaleString('id-ID')} KM
                  </p>
                </div>
              </div>

              {/* Countdown Bars */}
              <div className="space-y-3 text-xs">
                {/* KM Remaining */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-zinc-500 flex items-center gap-1">
                      <Gauge className="w-3.5 h-3.5 text-zinc-600" />
                      Sisa Jarak Tempuh
                    </span>
                    <span className={`font-semibold ${isKmDue ? 'text-zinc-900 font-bold' : 'text-zinc-700'}`}>
                      {rem.kmRemaining > 0
                        ? `${rem.kmRemaining.toLocaleString('id-ID')} KM lagi`
                        : 'Jarak sudah terlampaui!'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-zinc-900 transition-all"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, 100 - (rem.kmRemaining / 2500) * 100)
                        )}%`,
                      }}
                    ></div>
                  </div>
                </div>

                {/* Days Remaining */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-zinc-500 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-zinc-600" />
                      Estimasi Tanggal Jatuh Tempo
                    </span>
                    <span className={`font-semibold ${isDateDue ? 'text-zinc-900 font-bold' : 'text-zinc-700'}`}>
                      {formatDateIndo(rem.dueDate)} ({rem.daysRemaining} hari lagi)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-zinc-900 transition-all"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, 100 - (rem.daysRemaining / 90) * 100)
                        )}%`,
                      }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Recommendation note */}
              <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-700 flex items-start gap-2">
                <Wrench className="w-3.5 h-3.5 text-zinc-600 shrink-0 mt-0.5" />
                <span>{rem.recommendedAction}</span>
              </div>

              {/* Action Button */}
              <button
                onClick={() => onOpenBooking(moto.id)}
                className={`w-full py-2.5 px-4 rounded-lg font-medium text-xs flex items-center justify-center gap-2 transition-all ${
                  isDue
                    ? 'bg-zinc-900 hover:bg-zinc-800 text-white shadow-xs'
                    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border border-zinc-200'
                }`}
              >
                <span>Booking Servis untuk Motor Ini</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
