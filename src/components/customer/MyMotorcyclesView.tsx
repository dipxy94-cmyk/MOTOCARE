import React, { useState } from 'react';
import { Bike, Plus, Calendar, Gauge, Edit3, Check, X } from 'lucide-react';
import { Motorcycle, User } from '../../types';
import { workshopService } from '../../services/workshopService';
import { formatDateIndo } from '../../utils/formatters';

interface MyMotorcyclesViewProps {
  motorcycles: Motorcycle[];
  customer: User;
  onRefresh: () => void;
  onOpenBooking: (motoId: string) => void;
}

export const MyMotorcyclesView: React.FC<MyMotorcyclesViewProps> = ({
  motorcycles,
  customer,
  onRefresh,
  onOpenBooking,
}) => {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [brand, setBrand] = useState('Honda');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [plateNumber, setPlateNumber] = useState('');
  const [color, setColor] = useState('');
  const [currentKm, setCurrentKm] = useState(3000);

  const [editingKmId, setEditingKmId] = useState<string | null>(null);
  const [editingKmValue, setEditingKmValue] = useState<number>(0);

  const handleAddMotorcycle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!model || !plateNumber) {
      alert('Mohon isi model dan plat nomor kendaraan.');
      return;
    }

    workshopService.addMotorcycle({
      userId: customer.id,
      brand,
      model,
      year: Number(year) || 2023,
      plateNumber,
      color: color || 'Standar',
      currentKm: Number(currentKm) || 1000,
      lastServiceDate: new Date().toISOString().split('T')[0],
      lastServiceKm: Number(currentKm) || 1000,
    });

    setIsAddOpen(false);
    setModel('');
    setPlateNumber('');
    setColor('');
    onRefresh();
  };

  const handleSaveKm = (motoId: string) => {
    workshopService.updateMotorcycleKm(motoId, Number(editingKmValue));
    setEditingKmId(null);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
            <Bike className="w-5 h-5 text-zinc-700" />
            Garasi Kendaraan Saya
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Daftar motor Anda untuk kemudahan booking servis berkala di bengkel PBHTech
          </p>
        </div>

        <button
          onClick={() => setIsAddOpen(true)}
          className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs flex items-center gap-1.5 shadow-xs transition-colors self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Motor Baru</span>
        </button>
      </div>

      {/* Grid of Motorcycles */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {motorcycles.map((moto) => (
          <div
            key={moto.id}
            className="p-5 rounded-xl bg-white border border-zinc-200 space-y-4 hover:border-zinc-300 transition-all flex flex-col justify-between shadow-xs"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-zinc-100 text-zinc-900 border border-zinc-200">
                    {moto.plateNumber}
                  </span>
                  <h3 className="text-sm font-bold text-zinc-900 mt-2">
                    {moto.brand} {moto.model}
                  </h3>
                </div>
                <div className="w-9 h-9 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-800 shrink-0">
                  <Bike className="w-4.5 h-4.5" />
                </div>
              </div>

              <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-zinc-500">Kilometer:</span>
                  {editingKmId === moto.id ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={editingKmValue}
                        onChange={(e) => setEditingKmValue(Number(e.target.value))}
                        className="w-20 px-1.5 py-0.5 bg-white border border-zinc-300 rounded text-xs text-zinc-900"
                      />
                      <button
                        onClick={() => handleSaveKm(moto.id)}
                        className="p-1 bg-zinc-900 text-white rounded text-[10px]"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => setEditingKmId(null)}
                        className="p-1 bg-zinc-200 text-zinc-700 rounded text-[10px]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-zinc-900">
                        {moto.currentKm.toLocaleString('id-ID')} KM
                      </span>
                      <button
                        onClick={() => {
                          setEditingKmId(moto.id);
                          setEditingKmValue(moto.currentKm);
                        }}
                        className="text-zinc-400 hover:text-zinc-800 p-0.5"
                        title="Perbarui KM"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex justify-between text-zinc-500">
                  <span>Tahun Perakitan:</span>
                  <span className="text-zinc-800 font-medium">{moto.year}</span>
                </div>

                <div className="flex justify-between text-zinc-500">
                  <span>Warna Motor:</span>
                  <span className="text-zinc-800 font-medium">{moto.color || '-'}</span>
                </div>

                <div className="flex justify-between text-zinc-500">
                  <span>Servis Terakhir:</span>
                  <span className="text-zinc-800 font-medium">
                    {moto.lastServiceDate ? formatDateIndo(moto.lastServiceDate) : 'Belum tercatat'}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => onOpenBooking(moto.id)}
              className="w-full py-2 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs"
            >
              <span>Booking Servis untuk Motor Ini</span>
            </button>
          </div>
        ))}
      </div>

      {/* Add Motorcycle Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl p-6 space-y-4 text-zinc-900 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900">Tambah Motor ke Garasi</h3>
              <button
                onClick={() => setIsAddOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddMotorcycle} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Merek Motor *</label>
                <select
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-zinc-400"
                >
                  <option value="Honda">Honda</option>
                  <option value="Yamaha">Yamaha</option>
                  <option value="Suzuki">Suzuki</option>
                  <option value="Kawasaki">Kawasaki</option>
                  <option value="Vespa">Vespa / Piaggio</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Model / Tipe Motor *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Aerox 155 Connected / Beat Street"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-700 mb-1 font-medium">Tahun Perakitan *</label>
                  <input
                    type="number"
                    required
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-zinc-400"
                  />
                </div>
                <div>
                  <label className="block text-zinc-700 mb-1 font-medium">Nomor Plat Polisi *</label>
                  <input
                    type="text"
                    required
                    placeholder="B 5555 ABC"
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 font-mono font-bold uppercase placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-700 mb-1 font-medium">Warna</label>
                  <input
                    type="text"
                    placeholder="Hitam / Merah"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
                  />
                </div>
                <div>
                  <label className="block text-zinc-700 mb-1 font-medium">KM Saat Ini</label>
                  <input
                    type="number"
                    value={currentKm}
                    onChange={(e) => setCurrentKm(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-zinc-400"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white shadow-xs transition-colors"
                >
                  Simpan Motor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
