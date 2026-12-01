import React, { useState } from 'react';
import {
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  AlertTriangle,
  Check,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Sparepart } from '../../types';
import { workshopService } from '../../services/workshopService';
import { formatRupiah } from '../../utils/formatters';

interface AdminSparepartManagerProps {
  spareparts: Sparepart[];
  onRefresh: () => void;
}

const CATEGORIES: Sparepart['category'][] = [
  'Oli & Pelumas',
  'Ban & Velg',
  'Pengereman',
  'CVT & Rantai',
  'Mesin & Busi',
  'Kelistrikan & Aki',
  'Aksesoris',
];

export const AdminSparepartManager: React.FC<AdminSparepartManagerProps> = ({
  spareparts,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<Sparepart | null>(null);

  // Form Fields
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Sparepart['category']>('Oli & Pelumas');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState<number>(50000);
  const [stock, setStock] = useState<number>(10);
  const [minStock, setMinStock] = useState<number>(5);
  const [compatibleStr, setCompatibleStr] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');

  const openAddModal = () => {
    setEditingPart(null);
    setSku(`PRT-${Date.now().toString().slice(-4)}`);
    setName('');
    setCategory('Oli & Pelumas');
    setBrand('AHM');
    setPrice(65000);
    setStock(15);
    setMinStock(5);
    setCompatibleStr('Honda Beat, Vario, Scoopy');
    setImageUrl(
      'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=500&auto=format&fit=crop&q=80'
    );
    setDescription('');
    setIsModalOpen(true);
  };

  const openEditModal = (part: Sparepart) => {
    setEditingPart(part);
    setSku(part.sku);
    setName(part.name);
    setCategory(part.category);
    setBrand(part.brand || '');
    setPrice(part.price);
    setStock(part.stock);
    setMinStock(part.minStock);
    setCompatibleStr(part.compatibleModels.join(', '));
    setImageUrl(part.imageUrl);
    setDescription(part.description || '');
    setIsModalOpen(true);
  };

  const handleSavePart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !sku.trim()) {
      alert('Nama barang dan SKU wajib diisi.');
      return;
    }

    const compatibleList = compatibleStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingPart) {
      workshopService.updateSparepart(editingPart.id, {
        name,
        category,
        brand,
        price: Number(price),
        stock: Number(stock),
        minStock: Number(minStock),
        compatibleModels: compatibleList,
        imageUrl: imageUrl || 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=500&auto=format&fit=crop&q=80',
        description,
      });
    } else {
      workshopService.addSparepart({
        sku,
        name,
        category,
        brand,
        price: Number(price),
        stock: Number(stock),
        minStock: Number(minStock),
        compatibleModels: compatibleList,
        imageUrl: imageUrl || 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=500&auto=format&fit=crop&q=80',
        description,
      });
    }

    setIsModalOpen(false);
    onRefresh();
  };

  const handleDelete = (part: Sparepart) => {
    if (confirm(`Apakah Anda yakin ingin menghapus suku cadang ${part.name}?`)) {
      workshopService.deleteSparepart(part.id);
      onRefresh();
    }
  };

  const handleStockAdjust = (partId: string, delta: number) => {
    workshopService.updateSparepartStock(partId, delta);
    onRefresh();
  };

  const filteredParts = spareparts.filter((p) => {
    const matchesCat = categoryFilter === 'all' || p.category === categoryFilter;
    const matchesQuery =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.compatibleModels.some((m) => m.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCat && matchesQuery;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-zinc-700" />
            Manajemen Inventaris Suku Cadang & Sparepart
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Kelola katalog suku cadang, monitor stok menipis, perbarui harga dan kompatibilitas motor
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs flex items-center gap-1.5 shadow-xs transition-colors self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Sparepart Baru</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-zinc-200 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama, SKU, atau model motor..."
            className="w-full pl-9 pr-3 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-xs text-zinc-800 focus:outline-none focus:border-zinc-400"
          >
            <option value="all">Semua Kategori</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table CRUD */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-50 text-zinc-600 border-b border-zinc-200">
            <tr>
              <th className="py-3 px-4 font-semibold">Nama Sparepart / SKU</th>
              <th className="py-3 px-4 font-semibold">Kategori & Brand</th>
              <th className="py-3 px-4 font-semibold">Kecocokan Motor</th>
              <th className="py-3 px-4 font-semibold text-right">Harga</th>
              <th className="py-3 px-4 font-semibold text-center">Stok</th>
              <th className="py-3 px-4 font-semibold text-center">Aksi Cepat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {filteredParts.map((part) => {
              const isLow = part.stock <= part.minStock;

              return (
                <tr key={part.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={part.imageUrl}
                        alt={part.name}
                        className="w-10 h-10 rounded-lg object-cover bg-zinc-100 border border-zinc-200 shrink-0"
                      />
                      <div>
                        <p className="font-semibold text-zinc-900 text-xs">{part.name}</p>
                        <p className="font-mono text-[11px] text-zinc-500">{part.sku}</p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <span className="font-medium text-zinc-800 block">{part.category}</span>
                    <span className="text-[11px] text-zinc-500">{part.brand || 'Original'}</span>
                  </td>

                  <td className="py-3 px-4 max-w-xs">
                    <div className="flex flex-wrap gap-1">
                      {part.compatibleModels.slice(0, 2).map((m, i) => (
                        <span
                          key={i}
                          className="text-[10px] bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-200 text-zinc-700"
                        >
                          {m}
                        </span>
                      ))}
                      {part.compatibleModels.length > 2 && (
                        <span className="text-[10px] text-zinc-400">
                          +{part.compatibleModels.length - 2} lagi
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="py-3 px-4 text-right">
                    <span className="font-bold text-zinc-900 text-xs">
                      {formatRupiah(part.price)}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => handleStockAdjust(part.id, -1)}
                        className="w-5 h-5 rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-700 flex items-center justify-center font-bold text-xs transition-colors"
                        title="Kurang 1"
                      >
                        -
                      </button>
                      <span
                        className={`font-mono font-bold text-xs px-2 py-0.5 rounded ${
                          isLow
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'text-zinc-800'
                        }`}
                      >
                        {part.stock}
                      </span>
                      <button
                        onClick={() => handleStockAdjust(part.id, 1)}
                        className="w-5 h-5 rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-700 flex items-center justify-center font-bold text-xs transition-colors"
                        title="Tambah 1"
                      >
                        +
                      </button>
                    </div>
                    {isLow && (
                      <span className="block text-[10px] text-rose-600 mt-0.5 font-medium">
                        Min. {part.minStock}
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => openEditModal(part)}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
                        title="Edit data"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(part)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Hapus sparepart"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-lg my-8 bg-white border border-zinc-200 rounded-2xl p-6 space-y-4 text-zinc-900 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-zinc-700" />
                {editingPart ? 'Edit Data Sparepart' : 'Tambah Sparepart Baru'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePart} className="space-y-3 text-xs max-h-[70vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-700 mb-1 font-medium">SKU / Kode Part *</label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-900 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-zinc-700 mb-1 font-medium">Merek / Pabrikan</label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="misal: AHM, Yamaha, Motul, Nissin"
                    className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Nama Suku Cadang *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="misal: Kampas Rem Depan Nissin Samurai"
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-zinc-700 mb-1 font-medium">Kategori *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Sparepart['category'])}
                    className="w-full px-2 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-700 mb-1 font-medium">Harga Jual (Rp) *</label>
                  <input
                    type="number"
                    required
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-zinc-700 mb-1 font-medium">Stok Saat Ini *</label>
                  <input
                    type="number"
                    required
                    value={stock}
                    onChange={(e) => setStock(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-zinc-700 mb-1 font-medium">
                  Kecocokan Tipe Motor (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={compatibleStr}
                  onChange={(e) => setCompatibleStr(e.target.value)}
                  placeholder="Honda Vario 160, PCX 160, ADV 160"
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900"
                />
              </div>

              <div>
                <label className="block text-zinc-700 mb-1 font-medium">URL Foto Gambar Barang</label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900"
                />
              </div>

              <div>
                <label className="block text-zinc-700 mb-1 font-medium">Deskripsi / Spesifikasi</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Keterangan bahan, kualitas, dan manfaat..."
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-zinc-900"
                ></textarea>
              </div>

              <div className="flex gap-2.5 pt-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white shadow-xs transition-colors"
                >
                  {editingPart ? 'Simpan Perubahan' : 'Tambahkan Sparepart'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
