import React, { useState } from 'react';
import {
  Wrench,
  Bike,
  ShieldCheck,
  Clock,
  MapPin,
  Phone,
  Calendar,
  Search,
  ArrowRight,
  Package,
  Award,
  Cpu,
  Coffee,
  Smartphone,
  PackageCheck,
  Info,
  Check,
  ChevronRight,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import {
  WORKSHOP_PROFILE,
  WORKSHOP_FACILITIES,
  SERVICE_PACKAGES,
  ServicePackage,
} from '../../data/mockData';
import { Sparepart, ServiceJob, Motorcycle } from '../../types';
import { formatRupiah, getServiceStatusColor } from '../../utils/formatters';

interface LandingPageProps {
  spareparts: Sparepart[];
  jobs: ServiceJob[];
  motorcycles: Motorcycle[];
  onOpenBooking: (prefillServiceType?: string) => void;
  onOpenAuth: (mode?: 'login' | 'register', purpose?: 'booking' | 'general') => void;
  isLoggedIn: boolean;
  hasActiveSession?: boolean;
  onNavigateToCatalog: () => void;
  onOpenInvoice?: (job: ServiceJob) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  spareparts,
  jobs,
  motorcycles,
  onOpenBooking,
  onOpenAuth,
  isLoggedIn,
  hasActiveSession = false,
  onNavigateToCatalog,
  onOpenInvoice,
}) => {
  // Live quick search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchedJob, setSearchedJob] = useState<{
    job: ServiceJob;
    motorcycle?: Motorcycle;
  } | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Category Filter for Service Packages
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');

  const categories = ['Semua', 'Berkala', 'CVT & Transmisi', 'Injeksi & Mesin', 'Spesial & Cepat'];

  const filteredPackages =
    selectedCategory === 'Semua'
      ? SERVICE_PACKAGES
      : SERVICE_PACKAGES.filter((p) => p.category === selectedCategory);

  // Quick lookup handler
  const handleQuickLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError(null);
    setSearchedJob(null);

    const query = searchQuery.trim().toUpperCase();
    if (!query) {
      setSearchError('Masukkan plat nomor motor (contoh: B 4912 KZX) atau ID booking.');
      return;
    }

    // Try finding matching motorcycle
    const matchedMoto = motorcycles.find(
      (m) => m.plateNumber.replace(/\s+/g, '') === query.replace(/\s+/g, '')
    );

    let foundJob: ServiceJob | undefined;

    if (matchedMoto) {
      foundJob = jobs.find((j) => j.motorcycleId === matchedMoto.id);
    } else {
      foundJob = jobs.find(
        (j) =>
          j.id.toUpperCase() === query ||
          (j.bookingId && j.bookingId.toUpperCase() === query)
      );
    }

    if (foundJob) {
      const moto = motorcycles.find((m) => m.id === foundJob?.motorcycleId);
      setSearchedJob({ job: foundJob, motorcycle: moto });
    } else {
      setSearchError(
        `Data servis untuk "${query}" tidak ditemukan atau belum terdaftar dalam antrean aktif.`
      );
    }
  };

  const handleBookingClick = (packageType?: string) => {
    if (!isLoggedIn) {
      onOpenAuth('register', 'booking');
    } else {
      onOpenBooking(packageType);
    }
  };

  const renderFacilityIcon = (iconName: string) => {
    switch (iconName) {
      case 'Wrench':
        return <Wrench className="w-5 h-5 text-zinc-900" />;
      case 'Cpu':
        return <Cpu className="w-5 h-5 text-zinc-900" />;
      case 'Coffee':
        return <Coffee className="w-5 h-5 text-zinc-900" />;
      case 'PackageCheck':
        return <PackageCheck className="w-5 h-5 text-zinc-900" />;
      case 'Smartphone':
        return <Smartphone className="w-5 h-5 text-zinc-900" />;
      case 'ShieldCheck':
      default:
        return <ShieldCheck className="w-5 h-5 text-zinc-900" />;
    }
  };

  return (
    <div className="space-y-16">
      {/* 1. HERO SECTION (Clean 2-Column Desktop Grid) */}
      <section className="relative rounded-2xl bg-zinc-950 text-white p-6 sm:p-10 lg:p-12 border border-zinc-800 shadow-lg overflow-hidden">
        {/* Subtle decorative radial glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-zinc-800/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Headline & Value Prop */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs text-zinc-300 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Buka Setiap Hari: 08.00 - 17.00 WIB</span>
              <span className="text-zinc-600">·</span>
              <span className="text-zinc-400">Rating {WORKSHOP_PROFILE.rating} ★ ({WORKSHOP_PROFILE.reviewCount})</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
                {WORKSHOP_PROFILE.name}
                <span className="block text-zinc-400 font-normal text-xl sm:text-2xl lg:text-3xl mt-1">
                  Servis Motor Presisi & Bergaransi
                </span>
              </h1>
              <p className="text-sm sm:text-base text-zinc-300 max-w-xl leading-relaxed">
                {WORKSHOP_PROFILE.subTagline} Booking jadwal dari ponsel tanpa antre panjang dan pantau pengerjaan secara transparan.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => handleBookingClick()}
                className="px-5 py-3 rounded-xl bg-white text-zinc-950 font-bold text-xs sm:text-sm hover:bg-zinc-100 transition-all flex items-center gap-2 shadow-sm active:scale-98 cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                <span>Booking Servis Online</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {!hasActiveSession && (
                <button
                  onClick={() => onOpenAuth('login', 'general')}
                  className="px-4 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-semibold text-xs sm:text-sm transition-all cursor-pointer"
                >
                  Masuk Akun
                </button>
              )}

              <button
                onClick={() => {
                  const elem = document.getElementById('paket-servis');
                  elem?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-4 py-3 rounded-xl bg-zinc-900/60 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-medium text-xs sm:text-sm transition-all cursor-pointer"
              >
                Lihat Paket Servis
              </button>
            </div>

            {/* Booking registration notice */}
            {!isLoggedIn && (
              <p className="text-xs text-zinc-400 flex items-center gap-1.5 pt-1">
                <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span>Belum punya akun? Klik booking dan Anda akan dipandu untuk mendaftar profil & motor Anda.</span>
              </p>
            )}

            {/* Key stats row */}
            <div className="pt-6 border-t border-zinc-800/80 grid grid-cols-3 gap-4 text-xs">
              <div>
                <p className="text-xl font-extrabold text-white">4 Pit</p>
                <p className="text-zinc-400 text-[11px]">Bike Lift Otomatis</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-white">7 Hari</p>
                <p className="text-zinc-400 text-[11px]">Garansi Servis</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-white">100%</p>
                <p className="text-zinc-400 text-[11px]">Suku Cadang Asli</p>
              </div>
            </div>
          </div>

          {/* Right Column: Embedded Quick Status Check Card */}
          <div className="lg:col-span-5 bg-zinc-900/90 rounded-2xl border border-zinc-800 p-6 space-y-4 shadow-md">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-zinc-200 uppercase tracking-wider">
                <Search className="w-4 h-4 text-white" />
                <span>Cek Status Servis Realtime</span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Lacak status pengerjaan motor Anda yang sedang berada di pit bengkel.
              </p>
            </div>

            <form onSubmit={handleQuickLookup} className="space-y-3">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Ketik Plat Motor: B 4912 KZX"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-zinc-950 text-white font-mono text-xs uppercase placeholder:text-zinc-500 focus:outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-white text-zinc-950 font-bold text-xs hover:bg-zinc-100 transition-colors flex items-center justify-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Cari Status Pengerjaan</span>
              </button>
            </form>

            {searchError && (
              <div className="p-3 rounded-xl bg-zinc-800/80 border border-zinc-700 text-xs text-zinc-300">
                <p className="font-semibold text-white">{searchError}</p>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Coba plat contoh: <code className="text-zinc-200 font-mono">B 4912 KZX</code> atau <code className="text-zinc-200 font-mono">B 6789 BCD</code>
                </p>
              </div>
            )}

            {searchedJob && (
              <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
                  <div>
                    <span className="font-mono font-bold text-white block">
                      {searchedJob.motorcycle?.plateNumber}
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      {searchedJob.motorcycle?.brand} {searchedJob.motorcycle?.model}
                    </span>
                  </div>
                  {(() => {
                    const color = getServiceStatusColor(searchedJob.job.currentStatus);
                    return (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${color.bg} ${color.text} border ${color.border}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${color.dot}`} />
                        {searchedJob.job.currentStatus}
                      </span>
                    );
                  })()}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-zinc-500 block">Pit Bay:</span>
                    <span className="font-bold text-zinc-200">Pit {searchedJob.job.bayNumber || 1}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Mekanik:</span>
                    <span className="font-bold text-zinc-200">{searchedJob.job.mechanicName || 'Mekanik'}</span>
                  </div>
                </div>

                {searchedJob.job.mechanicNotes && (
                  <p className="text-[11px] text-zinc-400 bg-zinc-900 p-2 rounded-lg border border-zinc-800">
                    <strong className="text-zinc-200">Catatan:</strong> {searchedJob.job.mechanicNotes}
                  </p>
                )}

                {onOpenInvoice && searchedJob.job.isPaid && (
                  <button
                    onClick={() => onOpenInvoice(searchedJob.job)}
                    className="w-full py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-medium text-[11px] transition-colors"
                  >
                    Buka Nota Digital
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. PROFIL & KEUNGGULAN BENGKEL */}
      <section className="space-y-6">
        <div className="max-w-xl space-y-1.5">
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
            Standar Mutu Bengkel
          </span>
          <h2 className="text-2xl font-extrabold text-zinc-900 tracking-tight">
            Keunggulan Servis di PBHTech
          </h2>
          <p className="text-xs text-zinc-600">
            Kombinasi ketelitian mekanik terlatih dan transparansi sistem pencatatan digital.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-6 rounded-2xl bg-white border border-zinc-200 space-y-3 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center font-bold text-zinc-900">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-zinc-900">Mekanik Bersertifikat</h3>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Mekanik spesialis matic, injeksi, dan transmisi dengan pelatihan standar pabrikan resmi motor Honda, Yamaha, Suzuki, Kawasaki, dan Vespa.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-zinc-200 space-y-3 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center font-bold text-zinc-900">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-zinc-900">Garansi Pengerjaan 7 Hari</h3>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Jika kendala yang sama masih dirasakan dalam 7 hari atau 500 KM, bawa kembali kendaraan Anda untuk penyetelan ulang tanpa biaya jasa tambahan.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-zinc-200 space-y-3 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center font-bold text-zinc-900">
              <Smartphone className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-zinc-900">Catatan Servis & Nota Digital</h3>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Semua histori penggantian suku cadang, kilometer motor, dan faktur pembayaran tersimpan aman di profil akun Anda tanpa perlu simpan kertas.
            </p>
          </div>
        </div>
      </section>

      {/* 3. FASILITAS BENGKEL */}
      <section className="bg-zinc-100/70 rounded-2xl p-6 sm:p-8 border border-zinc-200/80 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-zinc-200/80 pb-4">
          <div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
              Kenyamanan & Fasilitas
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-900">
              Fasilitas PBHTech Workshop
            </h2>
          </div>
          <span className="text-xs text-zinc-500">
            Kapasitas 40+ Motor / Hari
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {WORKSHOP_FACILITIES.map((facility) => (
            <div
              key={facility.id}
              className="p-5 rounded-xl bg-white border border-zinc-200 shadow-xs space-y-2 hover:border-zinc-300 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-lg bg-zinc-100 flex items-center justify-center">
                  {renderFacilityIcon(facility.icon)}
                </div>
                {facility.badge && (
                  <span className="text-[10px] font-semibold text-zinc-500">
                    {facility.badge}
                  </span>
                )}
              </div>
              <h3 className="text-xs font-bold text-zinc-900">{facility.title}</h3>
              <p className="text-[11px] text-zinc-600 leading-relaxed">
                {facility.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. DAFTAR PAKET & HARGA SERVIS */}
      <section id="paket-servis" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
              Transparansi Biaya
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-900">
              Daftar Paket & Harga Servis
            </h2>
            <p className="text-xs text-zinc-600">
              Biaya jasa jelas di muka tanpa biaya tersembunyi.
            </p>
          </div>

          {/* Segmented Category Filter */}
          <div className="flex flex-wrap gap-1 bg-zinc-100 p-1 rounded-xl border border-zinc-200">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  selectedCategory === cat
                    ? 'bg-white text-zinc-900 font-bold shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPackages.map((pkg) => (
            <div
              key={pkg.id}
              className={`p-6 rounded-2xl bg-white border flex flex-col justify-between transition-all hover:shadow-xs ${
                pkg.isPopular
                  ? 'border-zinc-900 ring-1 ring-zinc-900/10'
                  : 'border-zinc-200'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-500 font-medium">{pkg.category}</span>
                  {pkg.isPopular && (
                    <span className="text-[10px] font-bold text-zinc-900 bg-zinc-100 px-2 py-0.5 rounded">
                      Paling Diminati
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-bold text-zinc-900">{pkg.name}</h3>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-2xl font-extrabold text-zinc-900 font-mono">
                      {formatRupiah(pkg.price)}
                    </span>
                    <span className="text-xs text-zinc-400">/ jasa</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500 mt-1">
                    <Clock className="w-3.5 h-3.5 text-zinc-400" />
                    <span>{pkg.duration}</span>
                    <span>·</span>
                    <span>{pkg.recommendedKm}</span>
                  </div>
                </div>

                <p className="text-xs text-zinc-600 leading-relaxed border-t border-zinc-100 pt-3">
                  {pkg.description}
                </p>

                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-semibold text-zinc-800 uppercase tracking-wide">
                    Cakupan Pengerjaan:
                  </p>
                  <ul className="space-y-1.5 text-xs text-zinc-600">
                    {pkg.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-zinc-900 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-5 mt-4 border-t border-zinc-100">
                <button
                  onClick={() => handleBookingClick(pkg.name)}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                    pkg.isPopular
                      ? 'bg-zinc-900 text-white hover:bg-zinc-800'
                      : 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Pilih & Booking Jadwal</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. PRODUK & SUKU CADANG UNGGULAN */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-zinc-200 pb-3">
          <div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
              Suku Cadang Asli
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-900">
              Produk & Sparepart Unggulan
            </h2>
          </div>

          <button
            onClick={onNavigateToCatalog}
            className="text-xs font-bold text-zinc-900 hover:underline flex items-center gap-1"
          >
            <span>Buka Seluruh Katalog ({spareparts.length} Produk)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {spareparts.slice(0, 4).map((part) => (
            <div
              key={part.id}
              className="p-4 rounded-xl bg-white border border-zinc-200 shadow-xs flex flex-col justify-between space-y-3"
            >
              <div className="aspect-square rounded-lg bg-zinc-100 overflow-hidden relative">
                <img
                  src={part.imageUrl}
                  alt={part.name}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2 left-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-zinc-900/80 text-white">
                  {part.category}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-mono text-zinc-400">{part.sku}</span>
                <h4 className="text-xs font-bold text-zinc-900 line-clamp-2">
                  {part.name}
                </h4>
                <p className="text-xs font-extrabold text-zinc-900 font-mono pt-1">
                  {formatRupiah(part.price)}
                </p>
              </div>

              <button
                onClick={() => handleBookingClick(`Ganti ${part.name}`)}
                className="w-full py-2 rounded-lg border border-zinc-200 hover:border-zinc-900 text-xs font-semibold text-zinc-800 hover:bg-zinc-900 hover:text-white transition-all text-center"
              >
                Booking Pemasangan
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 6. ALUR SERVIS 4 LANGKAH (Clean Horizontal Step Connector) */}
      <section className="bg-white rounded-2xl border border-zinc-200 p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="text-center max-w-lg mx-auto space-y-1.5">
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
            Alur Pelayanan
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-900">
            4 Langkah Mudah Servis di PBHTech
          </h2>
          <p className="text-xs text-zinc-500">
            Cepat, transparan, dan tanpa antrean yang melelahkan.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-2">
            <span className="w-7 h-7 rounded-full bg-zinc-900 text-white font-bold text-xs flex items-center justify-center">
              1
            </span>
            <h3 className="text-xs font-bold text-zinc-900">Daftar & Booking</h3>
            <p className="text-[11px] text-zinc-600 leading-relaxed">
              Daftar akun dan pilih jadwal servis dari ponsel Anda.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-2">
            <span className="w-7 h-7 rounded-full bg-zinc-900 text-white font-bold text-xs flex items-center justify-center">
              2
            </span>
            <h3 className="text-xs font-bold text-zinc-900">Check-in & Diagnosa</h3>
            <p className="text-[11px] text-zinc-600 leading-relaxed">
              Mekanik melakukan scan sensor injeksi dan checklist fisik.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-2">
            <span className="w-7 h-7 rounded-full bg-zinc-900 text-white font-bold text-xs flex items-center justify-center">
              3
            </span>
            <h3 className="text-xs font-bold text-zinc-900">Pantau Realtime</h3>
            <p className="text-[11px] text-zinc-600 leading-relaxed">
              Status pengerjaan di pit dapat dipantau langsung di ponsel.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-2">
            <span className="w-7 h-7 rounded-full bg-zinc-900 text-white font-bold text-xs flex items-center justify-center">
              4
            </span>
            <h3 className="text-xs font-bold text-zinc-900">Bayar & Garansi</h3>
            <p className="text-[11px] text-zinc-600 leading-relaxed">
              Pembayaran mudah via QRIS/Tunai dengan garansi 7 hari.
            </p>
          </div>
        </div>
      </section>

      {/* 7. LOKASI, JAM OPERASIONAL & KONTAK */}
      <section className="bg-zinc-950 text-white rounded-2xl p-6 sm:p-10 border border-zinc-800 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
              Lokasi Bengkel
            </span>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Kunjungi PBHTech Workshop
            </h2>

            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              {WORKSHOP_PROFILE.address}
            </p>

            <div className="space-y-2 text-xs text-zinc-300 pt-1">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-zinc-400" />
                <span>{WORKSHOP_PROFILE.operatingHours}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-zinc-400" />
                <span>{WORKSHOP_PROFILE.phone}</span>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <a
                href={`https://wa.me/${WORKSHOP_PROFILE.whatsapp}?text=Halo%20PBHTech,%20saya%20ingin%20tanya%20jadwal%20servis`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors flex items-center gap-1.5"
              >
                <span>WhatsApp Customer Care</span>
              </a>
              <button
                onClick={() => handleBookingClick()}
                className="px-4 py-2.5 rounded-xl bg-white text-zinc-950 hover:bg-zinc-100 font-bold text-xs transition-colors"
              >
                Booking Online
              </button>
            </div>
          </div>

          <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-5 space-y-3 text-xs">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <Bike className="w-4 h-4 text-white" />
              <span>Akses & Parkir Kendaraan</span>
            </h4>
            <p className="text-zinc-300 leading-relaxed text-[11px]">
              Tepat di jalan raya Otista Raya, Jakarta Timur (seberang halte TransJakarta Kampung Melayu). Dilengkapi area parkir khusus pelanggan berkapasitas 20+ motor dengan petugas keamanan.
            </p>
            <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-400 space-y-1">
              <p className="font-semibold text-zinc-200">Patokan:</p>
              <p>• 200 meter setelah lampu merah Otista Raya menuju arah Cawang.</p>
              <p>• Papan nama hitam "PBHTech Workshop & Service".</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
