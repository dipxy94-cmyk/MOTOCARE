import React, { useState } from 'react';
import {
  X,
  User as UserIcon,
  Bike,
  Check,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';
import { workshopService } from '../../services/workshopService';
import { User } from '../../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
  initialMode?: 'login' | 'register';
  purpose?: 'booking' | 'general';
}

function mapFirebaseAuthError(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = String((err as { code?: unknown }).code || '');
    switch (code) {
      case 'auth/operation-not-allowed':
        return 'Login Email/Password belum diaktifkan di Firebase Console. Silakan gunakan tombol "Masuk dengan Google".';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Email atau kata sandi tidak sesuai. Silakan periksa kembali.';
      case 'auth/email-already-in-use':
        return 'Email sudah terdaftar. Silakan masuk dengan akun Anda.';
      case 'auth/weak-password':
        return 'Kata sandi minimal 6 karakter.';
      case 'auth/popup-closed-by-user':
        return 'Login Google dibatalkan sebelum selesai.';
      case 'auth/popup-blocked':
        return 'Popup browser diblokir. Izinkan popup untuk melanjutkan login Google.';
      case 'auth/too-many-requests':
        return 'Terlalu banyak percobaan login. Silakan coba beberapa saat lagi.';
      default:
        break;
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Terjadi kesalahan saat proses autentikasi.';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'login',
  purpose = 'general',
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useEffect(() => {
    setMode(initialMode);
    setError(null);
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

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const user = await workshopService.loginWithGoogle();
      onSuccess(user);
      onClose();
    } catch (err: unknown) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = (demoRole: 'owner' | 'admin' | 'teknisi' | 'kasir' | 'customer') => {
    setError(null);
    const user = workshopService.switchDemoRole(demoRole);
    onSuccess(user);
    onClose();
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      // First check local/demo accounts (owner@pbhtech.id, admin@pbhtech.id, teknisi@pbhtech.id, kasir@pbhtech.id, budi@gmail.com)
      const localUser = workshopService.login(email, password);
      if (localUser) {
        setEmail('');
        setPassword('');
        onSuccess(localUser);
        onClose();
        return;
      }

      // Otherwise authenticate with Firebase Auth
      const user = await workshopService.loginWithEmailPassword(email, password);
      setEmail('');
      setPassword('');
      onSuccess(user);
      onClose();
    } catch (err: unknown) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!regName || !regPhone || !regEmail || !regPassword || !motoModel || !motoPlate) {
      setError('Mohon lengkapi semua kolom wajib (Nama, No HP, Email, Password, Model Motor, dan Plat Nomor).');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await workshopService.registerCustomerWithFirebase({
        name: regName,
        phone: regPhone,
        email: regEmail,
        password: regPassword,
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
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/operation-not-allowed') {
        try {
          const fallbackResult = workshopService.registerCustomer({
            name: regName,
            phone: regPhone,
            email: regEmail,
            password: regPassword,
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
          onSuccess(fallbackResult.user);
          onClose();
          return;
        } catch (fallbackErr: unknown) {
          setError(mapFirebaseAuthError(fallbackErr));
          return;
        }
      }
      setError(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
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
                  ? 'Silakan daftar akun Anda terlebih dahulu agar data motor dan jadwal servis dapat dicatat ke sistem.'
                  : 'Silakan masuk ke akun Anda untuk melanjutkan booking servis.'}
              </p>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <div className="space-y-4">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleGoogleSignIn}
                className="w-full py-2.5 px-4 bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-800 font-semibold text-xs rounded-lg shadow-xs transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-zinc-500" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                <span>Masuk dengan Google</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-zinc-200" />
                <span className="shrink mx-3 text-[11px] font-medium text-zinc-400">
                  atau masuk dengan email
                </span>
                <div className="flex-grow border-t border-zinc-200" />
              </div>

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
                    placeholder="Masukkan alamat email akun"
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Kata Sandi (Password)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:border-zinc-400 placeholder:text-zinc-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700"
                      tabIndex={-1}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <span>Masuk Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="pt-3 border-t border-zinc-100 space-y-2">
                <p className="text-[11px] font-semibold text-zinc-600">
                  Login Cepat Akun Demo (1 Klik):
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {[
                    { role: 'owner' as const, label: 'Owner', cred: 'owner@pbhtech.id / owner' },
                    { role: 'admin' as const, label: 'Admin', cred: 'admin@pbhtech.id / admin' },
                    { role: 'teknisi' as const, label: 'Teknisi', cred: 'teknisi@pbhtech.id / tech' },
                    { role: 'kasir' as const, label: 'Kasir', cred: 'kasir@pbhtech.id / kasir' },
                    { role: 'customer' as const, label: 'Pelanggan', cred: 'budi@gmail.com / user' },
                  ].map((demo) => (
                    <button
                      key={demo.role}
                      type="button"
                      onClick={() => handleDemoLogin(demo.role)}
                      title={demo.cred}
                      className="px-2.5 py-2 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-900 hover:text-white hover:border-zinc-900 text-left transition-colors cursor-pointer group"
                    >
                      <div className="text-[11px] font-bold">{demo.label}</div>
                      <div className="text-[10px] text-zinc-500 group-hover:text-zinc-300 truncate">
                        {demo.cred.split(' / ')[0]}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-center text-[11px] text-zinc-500 pt-2 border-t border-zinc-100">
                Belum punya akun pelanggan?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className="font-semibold text-zinc-900 hover:underline cursor-pointer"
                >
                  Daftar Pelanggan Baru
                </button>
              </p>
            </div>
          ) : (
            /* Register Form: Google Quick Sign-Up + Manual Form */
            <div className="space-y-4">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleGoogleSignIn}
                className="w-full py-2.5 px-4 bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-800 font-semibold text-xs rounded-lg shadow-xs transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-zinc-500" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                <span>Daftar Cepat dengan Google</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-zinc-200" />
                <span className="shrink mx-3 text-[11px] font-medium text-zinc-400">
                  atau daftar dengan formulir lengkap
                </span>
                <div className="flex-grow border-t border-zinc-200" />
              </div>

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
                        minLength={6}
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
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-xs rounded-lg shadow-xs transition-colors flex items-center justify-center gap-2 mt-2 cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>Daftar & Langsung Masuk</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
