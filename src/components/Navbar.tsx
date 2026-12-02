import React, { useState } from 'react';
import {
  Wrench,
  Bike,
  Shield,
  User as UserIcon,
  LogOut,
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
  Globe,
  RotateCcw,
} from 'lucide-react';
import { User, UserRole } from '../types';

interface NavbarProps {
  currentUser: User | null;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onOpenAuth: (mode?: 'login' | 'register', purpose?: 'booking' | 'general') => void;
  onLogout: () => void;
  onSwitchDemoRole: (role: UserRole) => void;
  onResetDemo: () => void;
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
  onLogout,
  onSwitchDemoRole,
  onResetDemo,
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

  const demoRoles: { role: UserRole; label: string }[] = [
    { role: 'owner', label: 'Owner' },
    { role: 'admin', label: 'Admin' },
    { role: 'teknisi', label: 'Teknisi' },
    { role: 'kasir', label: 'Kasir' },
    { role: 'customer', label: 'Pelanggan' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-zinc-200">
      {/* Demo Role Simulator Bar */}
      <div className="bg-zinc-900 text-zinc-300 border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-zinc-400 mr-1">Demo Akun:</span>
            {demoRoles.map((item) => {
              const isSelected = currentUser?.role === item.role;
              return (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => onSwitchDemoRole(item.role)}
                  className={`px-2.5 py-0.5 rounded font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white text-zinc-900 font-semibold'
                      : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Demo</span>
          </button>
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
                          onLogout();
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium"
                      >
                        <LogOut className="w-4 h-4 text-rose-500" />
                        <span>Keluar</span>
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
