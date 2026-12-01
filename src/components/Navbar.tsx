import React, { useState } from 'react';
import {
  Wrench,
  Bike,
  Shield,
  User as UserIcon,
  LogOut,
  RotateCcw,
  Menu,
  X,
  Bell,
  Calendar,
  Package,
  History,
  Users,
  ChevronDown,
  BarChart3,
  Receipt,
  Crown,
  Globe,
  Sparkles,
} from 'lucide-react';
import { User, UserRole } from '../types';

interface NavbarProps {
  currentUser: User | null;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onOpenAuth: (mode?: 'login' | 'register', purpose?: 'booking' | 'general') => void;
  onSwitchUser: (userId: string | null) => void;
  onResetData: () => void;
  pendingBookingsCount: number;
  inProgressJobsCount: number;
  dueRemindersCount: number;
  unpaidJobsCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  activeTab,
  onSelectTab,
  onOpenAuth,
  onSwitchUser,
  onResetData,
  pendingBookingsCount,
  inProgressJobsCount,
  dueRemindersCount,
  unpaidJobsCount = 0,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const role = currentUser?.role;

  // Role labels and badges helper
  const getRoleBadge = (userRole?: UserRole) => {
    switch (userRole) {
      case 'owner':
        return { label: 'Owner Bengkel', color: 'bg-zinc-900 text-white' };
      case 'admin':
        return { label: 'Admin Bengkel', color: 'bg-zinc-100 text-zinc-900 border border-zinc-200' };
      case 'teknisi':
        return { label: 'Teknisi Pit', color: 'bg-zinc-100 text-zinc-900 border border-zinc-200' };
      case 'kasir':
        return { label: 'Kasir Billing', color: 'bg-zinc-100 text-zinc-900 border border-zinc-200' };
      case 'customer':
        return { label: 'Pelanggan', color: 'bg-zinc-100 text-zinc-700 border border-zinc-200' };
      default:
        return { label: 'Pengunjung', color: 'bg-zinc-100 text-zinc-600' };
    }
  };

  // Nav items per role
  const getNavItems = () => {
    // 1. OWNER
    if (role === 'owner') {
      return [
        { id: 'dashboard', label: 'Rekap & Grafik Transaksi', icon: BarChart3 },
        { id: 'landing', label: 'Profil Bengkel (Landing)', icon: Globe },
      ];
    }

    // 2. TEKNISI
    if (role === 'teknisi') {
      return [
        {
          id: 'dashboard',
          label: 'Antrean Pit & Work Order',
          icon: Wrench,
          badge: inProgressJobsCount > 0 ? inProgressJobsCount : null,
          badgeColor: 'bg-zinc-900 text-white',
        },
        { id: 'landing', label: 'Profil Bengkel (Landing)', icon: Globe },
      ];
    }

    // 3. KASIR
    if (role === 'kasir') {
      return [
        {
          id: 'dashboard',
          label: 'Kasir & Billing Siap Bayar',
          icon: Receipt,
          badge: unpaidJobsCount > 0 ? unpaidJobsCount : null,
          badgeColor: 'bg-zinc-900 text-white',
        },
        { id: 'landing', label: 'Profil Bengkel (Landing)', icon: Globe },
      ];
    }

    // 4. ADMIN
    if (role === 'admin') {
      return [
        { id: 'dashboard', label: 'Ringkasan', icon: Shield },
        {
          id: 'workshop',
          label: 'Antrean & Workshop',
          icon: Wrench,
          badge: inProgressJobsCount > 0 ? inProgressJobsCount : null,
          badgeColor: 'bg-zinc-900 text-white',
        },
        {
          id: 'bookings',
          label: 'Manajemen Booking',
          icon: Calendar,
          badge: pendingBookingsCount > 0 ? pendingBookingsCount : null,
          badgeColor: 'bg-zinc-200 text-zinc-800',
        },
        { id: 'spareparts', label: 'Inventaris Sparepart', icon: Package },
        { id: 'users', label: 'Manajemen User', icon: Users },
        { id: 'customers', label: 'Database Pelanggan', icon: Users },
        { id: 'landing', label: 'Profil Bengkel (Landing)', icon: Globe },
      ];
    }

    // 5. CUSTOMER
    if (role === 'customer') {
      return [
        { id: 'dashboard', label: 'Beranda Saya', icon: Bike },
        { id: 'booking', label: 'Booking Servis', icon: Calendar },
        {
          id: 'tracker',
          label: 'Lacak Realtime',
          icon: Wrench,
          badge: inProgressJobsCount > 0 ? 'Live' : null,
          badgeColor: 'bg-zinc-900 text-white',
        },
        { id: 'history', label: 'Riwayat & Nota', icon: History },
        {
          id: 'reminders',
          label: 'Pengingat Servis',
          icon: Bell,
          badge: dueRemindersCount > 0 ? dueRemindersCount : null,
          badgeColor: 'bg-zinc-200 text-zinc-800',
        },
        { id: 'catalog', label: 'Katalog Sparepart', icon: Package },
        { id: 'motorcycles', label: 'Garasi Motor', icon: Bike },
        { id: 'landing', label: 'Profil Bengkel (Landing)', icon: Globe },
      ];
    }

    // 6. GUEST (Not logged in)
    return [
      { id: 'landing', label: 'Profil & Fasilitas', icon: Globe },
      { id: 'catalog', label: 'Katalog Sparepart', icon: Package },
      { id: 'booking', label: 'Booking Servis', icon: Calendar },
    ];
  };

  const navItems = getNavItems();
  const currentBadge = getRoleBadge(role);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-zinc-200">
      {/* Top Bar: Multi-Role Simulator Strip */}
      <div className="bg-zinc-100/90 border-b border-zinc-200/90 px-4 sm:px-6 py-1.5 text-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto py-0.5 no-scrollbar">
            <span className="text-[11px] font-semibold text-zinc-500 whitespace-nowrap">
              Simulasi Role:
            </span>
            <div className="inline-flex rounded-lg bg-zinc-200/80 p-0.5 border border-zinc-200 text-xs shrink-0">
              {/* Owner */}
              <button
                onClick={() => onSwitchUser('usr-owner-1')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all flex items-center gap-1.5 ${
                  role === 'owner'
                    ? 'bg-white text-zinc-950 font-bold shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
                title="Role Owner"
              >
                <Crown className="w-3 h-3 text-zinc-800" />
                <span>Owner</span>
              </button>

              {/* Admin */}
              <button
                onClick={() => onSwitchUser('usr-admin-1')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all flex items-center gap-1.5 ${
                  role === 'admin'
                    ? 'bg-white text-zinc-950 font-bold shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
                title="Role Admin"
              >
                <Shield className="w-3 h-3 text-zinc-800" />
                <span>Admin</span>
              </button>

              {/* Teknisi */}
              <button
                onClick={() => onSwitchUser('usr-tech-1')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all flex items-center gap-1.5 ${
                  role === 'teknisi'
                    ? 'bg-white text-zinc-950 font-bold shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
                title="Role Teknisi"
              >
                <Wrench className="w-3 h-3 text-zinc-800" />
                <span>Teknisi</span>
              </button>

              {/* Kasir */}
              <button
                onClick={() => onSwitchUser('usr-cashier-1')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all flex items-center gap-1.5 ${
                  role === 'kasir'
                    ? 'bg-white text-zinc-950 font-bold shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
                title="Role Kasir"
              >
                <Receipt className="w-3 h-3 text-zinc-800" />
                <span>Kasir</span>
              </button>

              {/* Pelanggan */}
              <button
                onClick={() => onSwitchUser('usr-cust-1')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all flex items-center gap-1.5 ${
                  role === 'customer'
                    ? 'bg-white text-zinc-950 font-bold shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
                title="Role Pelanggan"
              >
                <UserIcon className="w-3 h-3 text-zinc-800" />
                <span>Pelanggan</span>
              </button>

              {/* Landing Page */}
              <button
                onClick={() => {
                  onSwitchUser(null);
                  onSelectTab('landing');
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all flex items-center gap-1.5 ${
                  !currentUser || activeTab === 'landing'
                    ? 'bg-white text-zinc-950 font-bold shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
                title="Halaman Landing Publik"
              >
                <Globe className="w-3 h-3 text-zinc-800" />
                <span>Landing Page</span>
              </button>
            </div>
          </div>

          <div className="flex items-center shrink-0">
            <button
              onClick={() => {
                if (confirm('Kembalikan semua transaksi dan data simulasi ke kondisi demo awal?')) {
                  onResetData();
                }
              }}
              className="text-[11px] text-zinc-500 hover:text-zinc-900 flex items-center gap-1 transition-colors font-medium"
              title="Reset dataset demo"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => onSelectTab(currentUser ? 'dashboard' : 'landing')}
              className="flex items-center gap-2.5 text-left focus:outline-none group"
            >
              <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white font-bold flex items-center justify-center shadow-xs">
                <Wrench className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-bold tracking-tight text-zinc-900 leading-none">
                  PBH<span className="text-zinc-500 font-medium">Tech</span>
                </span>
                <span className="text-[10px] tracking-wider text-zinc-400 uppercase font-medium">
                  Workshop
                </span>
              </div>
            </button>

            {/* Current Role Badge */}
            <span
              className={`hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${currentBadge.color}`}
            >
              <span>{currentBadge.label}</span>
            </span>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all relative ${
                    isActive
                      ? 'bg-zinc-900 text-white shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-0.5 ${item.badgeColor}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right User Actions */}
          <div className="flex items-center gap-2.5">
            {currentUser ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-zinc-100 border border-zinc-200 transition-colors"
                >
                  <div className="w-7 h-7 rounded-md bg-zinc-200 text-zinc-800 flex items-center justify-center font-bold text-xs">
                    {currentUser.name.charAt(0)}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-xs font-semibold text-zinc-900 leading-tight">
                      {currentUser.name}
                    </p>
                    <p className="text-[10px] text-zinc-500 leading-tight">
                      {currentBadge.label}
                    </p>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>

                {/* Dropdown Menu */}
                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-zinc-200 shadow-lg p-1.5 space-y-1 text-xs z-50">
                    <div className="px-3 py-2 border-b border-zinc-100">
                      <p className="font-semibold text-zinc-900">{currentUser.name}</p>
                      <p className="text-[11px] text-zinc-500 truncate">{currentUser.email}</p>
                      <span className="inline-block mt-1 text-[10px] font-medium text-zinc-500">
                        {currentUser.specialization || currentBadge.label}
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onOpenAuth('login');
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-zinc-700 hover:bg-zinc-100 flex items-center gap-2"
                    >
                      <UserIcon className="w-4 h-4 text-zinc-500" />
                      <span>Masuk Akun Lain</span>
                    </button>

                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onOpenAuth('register');
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-zinc-700 hover:bg-zinc-100 flex items-center gap-2"
                    >
                      <Bike className="w-4 h-4 text-zinc-500" />
                      <span>Daftar Pelanggan Baru</span>
                    </button>

                    <div className="pt-1 border-t border-zinc-100">
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          onSwitchUser(null);
                          onSelectTab('landing');
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-zinc-700 hover:bg-zinc-100 flex items-center gap-2"
                      >
                        <LogOut className="w-4 h-4 text-zinc-400" />
                        <span>Keluar (Mode Tamu)</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenAuth('login')}
                  className="px-3 py-2 rounded-lg border border-zinc-200 hover:bg-zinc-100 text-zinc-800 font-medium text-xs transition-colors"
                >
                  Masuk
                </button>
                <button
                  onClick={() => onOpenAuth('register', 'booking')}
                  className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs shadow-xs transition-colors"
                >
                  Daftar
                </button>
              </div>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 border border-zinc-200"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden px-4 pt-2 pb-4 bg-white border-b border-zinc-200 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                  isActive
                    ? 'bg-zinc-900 text-white font-semibold'
                    : 'text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${item.badgeColor}`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
