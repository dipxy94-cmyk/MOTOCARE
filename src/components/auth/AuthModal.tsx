import React, { useState } from 'react';
import { X, Wrench, Shield, User as UserIcon, Bike, Check, ArrowRight } from 'lucide-react';
import { workshopService } from '../../services/workshopService';
import { User } from '../../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
  initialMode?: 'login' | 'register';
  purpose?: 'booking' | 'general';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'login',
  purpose = 'general',
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  // Sync mode if initialMode changes
  React.useEffect(() => {
    setMode(initialMode);
  }, [initialMode, isOpen]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Register Form State
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regAddress, setRegAddress] = useState('');
  
  // Motorcycle State
  const [motoBrand, setMotoBrand] = useState('Honda');
  const [motoModel, setMotoModel] = useState('');
  const [motoYear, setMotoYear] = useState(new Date().getFullYear());
  const [motoPlate, setMotoPlate] = useState('');
  const [motoColor, setMotoColor] = useState('');
  const [motoKm, setMotoKm] = useState(5000);

  if (!isOpen) return null;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const user = workshopService.login(email, password);
      if (user) {
        onSuccess(user);
        onClose();
      } else {
        setError('Email atau password tidak sesuai. Coba tombol akun demo di bawah.');
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Terjadi kesalahan saat masuk.');
      }
    }
  };

  const handleQuickLogin = (demoEmail: string, demoPass: string = 'user') => {
    setError(null);
    const user = workshopService.login(demoEmail, demoPass);
    if (user) {
      onSuccess(user);
      onClose();
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!regName || !regPhone || !regEmail || !motoModel || !motoPlate) {
      setError('Mohon lengkapi semua kolom wajib (Nama, No HP, Email, Model Motor, dan Plat Nomor).');
      return;
    }

    try {
      const result = workshopService.registerCustomer({
        name: regName,
        phone: regPhone,
        email: regEmail,
        password: regPassword || 'user123',
        address: regAddress,
        motorcycle: {
          brand: motoBrand,
          model: motoModel,
          year: Number(motoYear) || 2023,
          plateNumber: motoPlate,
          color: motoColor || 'Standar Pabrik',
          currentKm: Number(motoKm) || 1000,
        },
      });

      onSuccess(result.user);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Gagal mendaftar. Silakan coba lagi.');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-lg my-8 bg-white border border-zinc-200 rounded-2xl shadow-xl text-zinc-900 overflow-hidden">
        {/* Header Tabs */}
        <div className="flex border-b border-zinc-100 bg-zinc-50/50">
          <button
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 py-3.5 text-xs font-semibold text-center border-b-2 transition-colors ${
              mode === 'login'
                ? 'border-zinc-900 text-zinc-900 bg-white'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            Masuk ke Akun
          </button>
          <button
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex-1 py-3.5 text-xs font-semibold text-center border-b-2 transition-colors ${
              mode === 'register'
                ? 'border-zinc-900 text-zinc-900 bg-white'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            Daftar Pelanggan Baru
          </button>
          <button
            onClick={onClose}
            className="px-4 text-zinc-400 hover:text-zinc-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {purpose === 'booking' && (
            <div className="mb-4 p-3.5 rounded-xl bg-zinc-900 text-white text-xs space-y-1 shadow-xs">
              <div className="flex items-center gap-1.5 font-bold">
                <Bike className="w-4 h-4 text-white" />
                <span>Alur Booking Servis Motor Online</span>
              </div>
              <p className="text-zinc-300 text-[11px] leading-relaxed">
                {mode === 'register'
                  ? 'Silakan daftar akun Anda terlebih dahulu agar data motor dan jadwal servis dapat dicatat. Setelah mendaftar, form booking akan langsung terbuka otomatis!'
                  : 'Jika Anda sudah terdaftar sebelumnya, silakan masuk ke akun Anda untuk langsung melanjutkan booking servis.'}
              </p>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <div className="space-y-6">
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Alamat Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contoh: budi@gmail.com"
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Kata Sandi (Password)
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs rounded-lg shadow-xs transition-colors flex items-center justify-center gap-2"
                >
                  Masuk Sekarang
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Demo Quick Logins */}
              <div className="pt-4 border-t border-zinc-100 space-y-2.5">
                <span className="block text-xs font-medium text-zinc-500 text-center">
                  Atau Akses Cepat Akun Demo (1-Klik)
                </span>
                
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('admin@pbhtech.id', 'admin')}
                    className="w-full p-2.5 rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-left flex items-center justify-between group transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center font-bold">
                        <Shield className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-zinc-900">Admin PBHTech (Pak Bambang)</p>
                        <p className="text-[11px] text-zinc-500">admin@pbhtech.id · Pengelolaan Bengkel Penuh</p>
                      </div>
                    </div>
                    <span className="text-xs text-zinc-400 group-hover:text-zinc-900 transition-colors">
                      Masuk &rarr;
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('budi@gmail.com', 'user')}
                    className="w-full p-2.5 rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-left flex items-center justify-between group transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-zinc-200 text-zinc-800 flex items-center justify-center font-bold">
                        <UserIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-zinc-900">Pelanggan 1: Budi Santoso</p>
                        <p className="text-[11px] text-zinc-500">budi@gmail.com · Honda Vario 160 (Sedang Dikerjakan)</p>
                      </div>
                    </div>
                    <span className="text-xs text-zinc-400 group-hover:text-zinc-900 transition-colors">
                      Masuk &rarr;
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('dimas@gmail.com', 'user')}
                    className="w-full p-2.5 rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-left flex items-center justify-between group transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-zinc-200 text-zinc-800 flex items-center justify-center font-bold">
                        <Bike className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-zinc-900">Pelanggan 2: Dimas Pratama</p>
                        <p className="text-[11px] text-zinc-500">dimas@gmail.com · Vespa Sprint S (Antrean Pit 2)</p>
                      </div>
                    </div>
                    <span className="text-xs text-zinc-400 group-hover:text-zinc-900 transition-colors">
                      Masuk &rarr;
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Register Form: Data Diri & Data Motor */
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800 pb-1 border-b border-zinc-100">
                  <UserIcon className="w-4 h-4 text-zinc-600" />
                  Bagian 1: Data Diri Pelanggan
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Nama Lengkap *
                    </label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="misal: Hendra Pratama"
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      No. WhatsApp / HP *
                    </label>
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="misal: 0812-3456-7890"
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="hendra@gmail.com"
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Password *
                    </label>
                    <input
                      type="password"
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Alamat Domisili
                  </label>
                  <input
                    type="text"
                    value={regAddress}
                    onChange={(e) => setRegAddress(e.target.value)}
                    placeholder="misal: Tebet Barat, Jakarta Selatan"
                    className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400"
                  />
                </div>
              </div>

              {/* Data Motor */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800 pb-1 border-b border-zinc-100">
                  <Bike className="w-4 h-4 text-zinc-600" />
                  Bagian 2: Data Motor Pelanggan
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Merek Motor *
                    </label>
                    <select
                      value={motoBrand}
                      onChange={(e) => setMotoBrand(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400"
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
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Tipe / Model Motor *
                    </label>
                    <input
                      type="text"
                      required
                      value={motoModel}
                      onChange={(e) => setMotoModel(e.target.value)}
                      placeholder="misal: Vario 160 CBS / NMAX 155"
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Tahun *
                    </label>
                    <input
                      type="number"
                      required
                      min={2000}
                      max={2026}
                      value={motoYear}
                      onChange={(e) => setMotoYear(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Nomor Plat Polisi *
                    </label>
                    <input
                      type="text"
                      required
                      value={motoPlate}
                      onChange={(e) => setMotoPlate(e.target.value)}
                      placeholder="B 1234 XYZ"
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs font-mono font-bold text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400 uppercase"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Warna Motor
                    </label>
                    <input
                      type="text"
                      value={motoColor}
                      onChange={(e) => setMotoColor(e.target.value)}
                      placeholder="misal: Hitam Doff"
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Kilometer (KM) Saat Ini
                    </label>
                    <input
                      type="number"
                      value={motoKm}
                      onChange={(e) => setMotoKm(Number(e.target.value))}
                      placeholder="5000"
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs rounded-lg shadow-xs transition-colors flex items-center justify-center gap-2 mt-2"
              >
                <Check className="w-4 h-4" />
                Daftar & Langsung Masuk
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
