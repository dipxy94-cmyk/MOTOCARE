import React, { useState } from 'react';
import { Package, Search, Check, AlertCircle, Wrench, ShieldCheck, Tag } from 'lucide-react';
import { Sparepart } from '../../types';
import { formatRupiah } from '../../utils/formatters';

interface CustomerCatalogProps {
  spareparts: Sparepart[];
  onOpenBooking: () => void;
}

const CATEGORIES = [
  'Semua Kategori',
  'Oli & Pelumas',
  'Ban & Velg',
  'Pengereman',
  'CVT & Rantai',
  'Mesin & Busi',
  'Kelistrikan & Aki',
];

export const CustomerCatalog: React.FC<CustomerCatalogProps> = ({
  spareparts,
  onOpenBooking,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('Semua Kategori');
  const [searchQuery, setSearchQuery] = useState('');
  const [requestItem, setRequestItem] = useState<Sparepart | null>(null);

  const filteredParts = spareparts.filter((part) => {
    const matchesCategory =
      selectedCategory === 'Semua Kategori' || part.category === selectedCategory;

    const query = searchQuery.toLowerCase();
    const matchesSearch =
      part.name.toLowerCase().includes(query) ||
      part.sku.toLowerCase().includes(query) ||
      part.brand?.toLowerCase().includes(query) ||
      part.compatibleModels.some((m) => m.toLowerCase().includes(query));

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Title & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-zinc-700" />
            Katalog Suku Cadang Asli PBHTech
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Oli mesin, v-belt CVT, ban tubeless, kampas rem, busi, dan aki dengan jaminan keaslian 100%
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari part, tipe motor (misal Vario, NMAX)..."
            className="w-full pl-9 pr-3.5 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400 shadow-xs"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-all ${
              selectedCategory === cat
                ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                : 'bg-white text-zinc-600 border border-zinc-200 hover:border-zinc-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      {filteredParts.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-white border border-zinc-200 space-y-2 shadow-xs">
          <Package className="w-8 h-8 text-zinc-400 mx-auto" />
          <p className="text-sm font-semibold text-zinc-800">Tidak ada sparepart yang sesuai</p>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            Coba ubah kata kunci pencarian atau pilih kategori lain.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredParts.map((part) => {
            const isOutOfStock = part.stock <= 0;
            const isLowStock = part.stock > 0 && part.stock <= part.minStock;

            return (
              <div
                key={part.id}
                className="rounded-xl bg-white border border-zinc-200 overflow-hidden flex flex-col justify-between hover:border-zinc-300 transition-all shadow-xs group"
              >
                <div>
                  {/* Image banner */}
                  <div className="relative aspect-video bg-zinc-100 overflow-hidden border-b border-zinc-100">
                    <img
                      src={part.imageUrl}
                      alt={part.name}
                      className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=500&auto=format&fit=crop&q=80';
                      }}
                    />
                    <div className="absolute top-2.5 left-2.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-white/95 text-zinc-800 border border-zinc-200 shadow-xs">
                        {part.category}
                      </span>
                    </div>
                    <div className="absolute top-2.5 right-2.5">
                      {isOutOfStock ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-rose-50 text-rose-700 border border-rose-200">
                          Stok Habis
                        </span>
                      ) : isLowStock ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                          Sisa {part.stock} unit
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-zinc-100 text-zinc-700 border border-zinc-200">
                          Ready ({part.stock})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-4.5 space-y-2.5">
                    <div>
                      <p className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
                        {part.brand || 'Original'} · SKU: {part.sku}
                      </p>
                      <h3 className="text-sm font-semibold text-zinc-900 mt-0.5 group-hover:text-black">
                        {part.name}
                      </h3>
                    </div>

                    <p className="text-xs text-zinc-500 line-clamp-2">
                      {part.description}
                    </p>

                    {/* Compatibility */}
                    <div className="pt-1">
                      <span className="text-[11px] font-medium text-zinc-500 block mb-1">
                        Kesesuaian Tipe Motor:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {part.compatibleModels.map((model, i) => (
                          <span
                            key={i}
                            className="text-[10px] bg-zinc-50 px-1.5 py-0.5 rounded border border-zinc-200 text-zinc-700"
                          >
                            {model}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer with Price and CTA */}
                <div className="p-4.5 pt-0">
                  <div className="pt-3 border-t border-zinc-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-zinc-400 block">Harga Satuan</span>
                      <p className="text-base font-bold text-zinc-900">
                        {formatRupiah(part.price)}
                      </p>
                    </div>

                    <button
                      onClick={() => setRequestItem(part)}
                      disabled={isOutOfStock}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 disabled:opacity-40 bg-zinc-900 hover:bg-zinc-800 text-white shadow-xs"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>Request Pasang</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Request Modal */}
      {requestItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl p-6 space-y-4 text-zinc-900 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900">Pasang Saat Service</h3>
              <button
                onClick={() => setRequestItem(null)}
                className="text-zinc-400 hover:text-zinc-700 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 flex items-center gap-3">
              <img
                src={requestItem.imageUrl}
                alt={requestItem.name}
                className="w-12 h-12 rounded-lg object-cover bg-white border border-zinc-200"
              />
              <div>
                <p className="text-xs font-semibold text-zinc-900">{requestItem.name}</p>
                <p className="text-xs font-bold text-zinc-900">
                  {formatRupiah(requestItem.price)}
                </p>
              </div>
            </div>

            <p className="text-xs text-zinc-600 leading-relaxed">
              Anda dapat memesan suku cadang ini untuk dipasangkan langsung pada motor Anda saat pengerjaan servis berkala di bengkel PBHTech.
            </p>

            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setRequestItem(null)}
                className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  setRequestItem(null);
                  onOpenBooking();
                }}
                className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white shadow-xs transition-colors"
              >
                Lanjut Booking Servis
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
