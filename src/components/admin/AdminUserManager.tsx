import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Shield,
  Wrench,
  Receipt,
  Crown,
  Bike,
  Search,
  Filter,
  CheckCircle2,
  Trash2,
  Edit2,
  Phone,
  Mail,
  MapPin,
  Lock,
  X,
  AlertCircle,
  Briefcase,
  ChevronDown,
} from 'lucide-react';
import { User, UserRole } from '../../types';
import { workshopService } from '../../services/workshopService';
import { formatDateIndo } from '../../utils/formatters';

interface AdminUserManagerProps {
  users: User[];
  onRefresh: () => void;
}

export const AdminUserManager: React.FC<AdminUserManagerProps> = ({
  users,
  onRefresh,
}) => {
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Add User Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newRole, setNewRole] = useState<UserRole>('teknisi');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('pbh123');
  const [newSpecialization, setNewSpecialization] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Edit User Modal
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('customer');
  const [editSpecialization, setEditSpecialization] = useState('');
  const [editAddress, setEditAddress] = useState('');

  // Counts by role
  const counts = useMemo(() => {
    return {
      all: users.length,
      teknisi: users.filter((u) => u.role === 'teknisi').length,
      kasir: users.filter((u) => u.role === 'kasir').length,
      admin: users.filter((u) => u.role === 'admin').length,
      owner: users.filter((u) => u.role === 'owner').length,
      customer: users.filter((u) => u.role === 'customer').length,
    };
  }, [users]);

  // Filtered users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchRole = roleFilter === 'all' || u.role === roleFilter;
      const q = searchQuery.toLowerCase();
      const matchQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.includes(q) ||
        (u.specialization && u.specialization.toLowerCase().includes(q));
      return matchRole && matchQuery;
    });
  }, [users, roleFilter, searchQuery]);

  const handleOpenAdd = (presetRole: UserRole = 'teknisi') => {
    setNewRole(presetRole);
    setNewName('');
    setNewPhone('');
    setNewEmail('');
    setNewPassword('pbh123');
    setNewSpecialization(
      presetRole === 'teknisi'
        ? 'Mekanik Servis Pit Injeksi'
        : presetRole === 'kasir'
        ? 'Kasir & Front Office Billing'
        : presetRole === 'admin'
        ? 'Admin Operasional'
        : ''
    );
    setNewAddress('Jakarta Timur');
    setFormError(null);
    setFormSuccess(null);
    setIsAddModalOpen(true);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || !newPhone.trim()) {
      setFormError('Nama lengkap, nomor telepon, dan email wajib diisi.');
      return;
    }

    try {
      const created = workshopService.addUser({
        role: newRole,
        name: newName,
        phone: newPhone,
        email: newEmail,
        password: newPassword,
        specialization: newSpecialization,
        address: newAddress,
      });

      setFormSuccess(`Pengguna baru "${created.name}" (${created.role.toUpperCase()}) berhasil ditambahkan!`);
      setFormError(null);
      onRefresh();

      setTimeout(() => {
        setIsAddModalOpen(false);
        setFormSuccess(null);
      }, 1500);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setFormError(err.message);
      } else {
        setFormError('Gagal menambahkan pengguna baru.');
      }
    }
  };

  const handleOpenEdit = (user: User) => {
    setEditingUser(user);
    setEditName(user.name);
    setEditPhone(user.phone);
    setEditRole(user.role);
    setEditSpecialization(user.specialization || '');
    setEditAddress(user.address || '');
    setFormError(null);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    try {
      workshopService.updateUser(editingUser.id, {
        name: editName,
        phone: editPhone,
        role: editRole,
        specialization: editSpecialization,
        address: editAddress,
      });

      setEditingUser(null);
      onRefresh();
    } catch {
      setFormError('Gagal memperbarui data pengguna.');
    }
  };

  // Delete User Confirmation Modal state
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteSuccess, setDeleteSuccess] = useState<string | null>(null);

  const currentUser = workshopService.getCurrentUser();

  const handleOpenDelete = (user: User) => {
    setUserToDelete(user);
    setDeleteError(null);
  };

  const handleConfirmDelete = () => {
    if (!userToDelete) return;

    if (currentUser && currentUser.id === userToDelete.id) {
      setDeleteError('Anda tidak dapat menghapus akun Anda sendiri yang sedang aktif digunakan saat ini.');
      return;
    }

    try {
      const success = workshopService.deleteUser(userToDelete.id);
      if (success) {
        setDeleteSuccess(`Pengguna "${userToDelete.name}" (${userToDelete.role.toUpperCase()}) telah berhasil dihapus dari sistem bengkel.`);
        setUserToDelete(null);
        setDeleteError(null);
        onRefresh();
        setTimeout(() => setDeleteSuccess(null), 4500);
      } else {
        setDeleteError('Pengguna tidak ditemukan atau gagal dihapus.');
      }
    } catch {
      setDeleteError('Terjadi kesalahan saat menghapus pengguna.');
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'teknisi':
        return {
          label: 'Teknisi Pit',
          bg: 'bg-amber-50 text-amber-800 border-amber-200',
          icon: Wrench,
        };
      case 'kasir':
        return {
          label: 'Kasir & Billing',
          bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          icon: Receipt,
        };
      case 'admin':
        return {
          label: 'Administrator',
          bg: 'bg-blue-50 text-blue-800 border-blue-200',
          icon: Shield,
        };
      case 'owner':
        return {
          label: 'Owner Bengkel',
          bg: 'bg-purple-50 text-purple-800 border-purple-200',
          icon: Crown,
        };
      case 'customer':
      default:
        return {
          label: 'Pelanggan',
          bg: 'bg-zinc-100 text-zinc-700 border-zinc-200',
          icon: Bike,
        };
    }
  };

  return (
    <div className="space-y-6">
      {/* Deletion Success Banner */}
      {deleteSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{deleteSuccess}</span>
          </div>
          <button
            onClick={() => setDeleteSuccess(null)}
            className="text-emerald-700 hover:text-emerald-900 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 1. Header & Actions */}
      <div className="p-6 rounded-2xl bg-zinc-950 text-white border border-zinc-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700">
              Admin Control Center
            </span>
            <span className="text-xs text-zinc-400">· {users.length} Total Pengguna Terdaftar</span>
          </div>
          <h1 className="text-xl font-extrabold text-white mt-1">
            Manajemen User & Karyawan Bengkel
          </h1>
          <p className="text-xs text-zinc-400 mt-1 max-w-xl">
            Kelola data staf bengkel PBHTech: tambahkan teknisi mekanik baru, kasir kasir front desk, admin operasional, maupun tinjau akun pelanggan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => handleOpenAdd('teknisi')}
            className="px-3.5 py-2 rounded-xl bg-white text-zinc-950 font-bold text-xs hover:bg-zinc-100 transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Tambah Teknisi</span>
          </button>
          <button
            onClick={() => handleOpenAdd('kasir')}
            className="px-3.5 py-2 rounded-xl bg-zinc-800 text-white font-bold text-xs hover:bg-zinc-700 border border-zinc-700 transition-colors flex items-center gap-1.5"
          >
            <Receipt className="w-4 h-4 text-emerald-400" />
            <span>+ Tambah Kasir</span>
          </button>
          <button
            onClick={() => handleOpenAdd('admin')}
            className="px-3 py-2 rounded-xl bg-zinc-900 text-zinc-300 hover:text-white font-medium text-xs hover:bg-zinc-800 border border-zinc-800 transition-colors"
          >
            + Staf Lainnya
          </button>
        </div>
      </div>

      {/* 2. KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div
          onClick={() => setRoleFilter('teknisi')}
          className={`p-4 rounded-xl border cursor-pointer transition-all ${
            roleFilter === 'teknisi'
              ? 'bg-amber-50/60 border-amber-300 ring-1 ring-amber-300 shadow-xs'
              : 'bg-white border-zinc-200 hover:border-zinc-300'
          }`}
        >
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span className="font-semibold text-zinc-700">Teknisi (Mekanik)</span>
            <Wrench className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-zinc-900">{counts.teknisi}</span>
            <span className="text-[11px] text-zinc-500">Mekanik Pit</span>
          </div>
        </div>

        <div
          onClick={() => setRoleFilter('kasir')}
          className={`p-4 rounded-xl border cursor-pointer transition-all ${
            roleFilter === 'kasir'
              ? 'bg-emerald-50/60 border-emerald-300 ring-1 ring-emerald-300 shadow-xs'
              : 'bg-white border-zinc-200 hover:border-zinc-300'
          }`}
        >
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span className="font-semibold text-zinc-700">Kasir Billing</span>
            <Receipt className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-zinc-900">{counts.kasir}</span>
            <span className="text-[11px] text-zinc-500">Kasir Staf</span>
          </div>
        </div>

        <div
          onClick={() => setRoleFilter('admin')}
          className={`p-4 rounded-xl border cursor-pointer transition-all ${
            roleFilter === 'admin'
              ? 'bg-blue-50/60 border-blue-300 ring-1 ring-blue-300 shadow-xs'
              : 'bg-white border-zinc-200 hover:border-zinc-300'
          }`}
        >
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span className="font-semibold text-zinc-700">Administrator</span>
            <Shield className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-zinc-900">{counts.admin}</span>
            <span className="text-[11px] text-zinc-500">Service Advisor</span>
          </div>
        </div>

        <div
          onClick={() => setRoleFilter('owner')}
          className={`p-4 rounded-xl border cursor-pointer transition-all ${
            roleFilter === 'owner'
              ? 'bg-purple-50/60 border-purple-300 ring-1 ring-purple-300 shadow-xs'
              : 'bg-white border-zinc-200 hover:border-zinc-300'
          }`}
        >
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span className="font-semibold text-zinc-700">Owner Bengkel</span>
            <Crown className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-zinc-900">{counts.owner}</span>
            <span className="text-[11px] text-zinc-500">Pimpinan</span>
          </div>
        </div>

        <div
          onClick={() => setRoleFilter('customer')}
          className={`p-4 rounded-xl border cursor-pointer transition-all ${
            roleFilter === 'customer'
              ? 'bg-zinc-100 border-zinc-300 ring-1 ring-zinc-300 shadow-xs'
              : 'bg-white border-zinc-200 hover:border-zinc-300'
          }`}
        >
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span className="font-semibold text-zinc-700">Pelanggan</span>
            <Bike className="w-4 h-4 text-zinc-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-zinc-900">{counts.customer}</span>
            <span className="text-[11px] text-zinc-500">Member</span>
          </div>
        </div>
      </div>

      {/* 3. Search & Role Filter Tabs */}
      <div className="p-4 rounded-2xl bg-white border border-zinc-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Role Tab Buttons */}
        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          {[
            { id: 'all', label: `Semua (${counts.all})` },
            { id: 'teknisi', label: `Teknisi (${counts.teknisi})` },
            { id: 'kasir', label: `Kasir (${counts.kasir})` },
            { id: 'admin', label: `Admin (${counts.admin})` },
            { id: 'owner', label: `Owner (${counts.owner})` },
            { id: 'customer', label: `Pelanggan (${counts.customer})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setRoleFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                roleFilter === tab.id
                  ? 'bg-zinc-900 text-white shadow-xs'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, email, no hp..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-zinc-200 bg-zinc-50 text-xs focus:ring-1 focus:ring-zinc-900 focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* 4. Users Grid Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredUsers.length === 0 ? (
          <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-zinc-200 text-zinc-500">
            <Users className="w-8 h-8 mx-auto text-zinc-400 mb-2" />
            <p className="font-semibold text-zinc-800">Tidak ada pengguna yang cocok</p>
            <p className="text-xs text-zinc-500">Coba ubah filter role atau kata kunci pencarian Anda.</p>
          </div>
        ) : (
          filteredUsers.map((user) => {
            const badge = getRoleBadge(user.role);
            const RoleIcon = badge.icon;

            return (
              <div
                key={user.id}
                className="p-5 rounded-2xl bg-white border border-zinc-200 shadow-xs flex flex-col justify-between hover:border-zinc-300 transition-all space-y-4"
              >
                <div>
                  {/* Top Bar with Avatar, Name & Role Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                        alt={user.name}
                        className="w-12 h-12 rounded-xl object-cover border border-zinc-200 shadow-2xs"
                      />
                      <div>
                        <h3 className="text-sm font-bold text-zinc-900">{user.name}</h3>
                        <span
                          className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.bg}`}
                        >
                          <RoleIcon className="w-3 h-3" />
                          <span>{badge.label}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEdit(user)}
                        className="p-1.5 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors"
                        title="Edit data user"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleOpenDelete(user)}
                        className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Hapus user"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Specialization / Notes */}
                  {user.specialization && (
                    <div className="mt-3 p-2.5 rounded-lg bg-zinc-50 border border-zinc-100 text-[11px] text-zinc-700">
                      <span className="font-semibold text-zinc-900">Spesialisasi / Tugas: </span>
                      {user.specialization}
                    </div>
                  )}

                  {/* Contact Info */}
                  <div className="mt-3.5 space-y-1.5 text-xs text-zinc-600">
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="font-mono text-[11px] truncate">{user.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="text-[11px]">{user.phone}</span>
                    </div>
                    {user.address && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <span className="text-[11px] text-zinc-500 truncate">{user.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer with Join Date */}
                <div className="pt-3 border-t border-zinc-100 flex items-center justify-between text-[11px]">
                  <span className="text-zinc-400">
                    Dibuat: {user.createdAt ? formatDateIndo(user.createdAt.split('T')[0]) : 'Baru'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 5. MODAL: Tambah Pengguna Baru (Teknisi, Kasir, Admin, Owner, Pelanggan) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-lg my-8 bg-white border border-zinc-200 rounded-2xl shadow-2xl text-zinc-900 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-zinc-900 text-white flex items-center justify-center font-bold">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-zinc-900">Tambah Pengguna Baru</h3>
                  <p className="text-xs text-zinc-500">Daftarkan teknisi mekanik, kasir billing, atau admin baru</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-700 rounded-lg hover:bg-zinc-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreateUser} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {formError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{formSuccess}</span>
                </div>
              )}

              {/* Pilih Role Pengguna */}
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1.5">
                  Pilih Role / Jabatan Akun *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { role: 'teknisi', label: 'Teknisi (Mekanik)', icon: Wrench },
                    { role: 'kasir', label: 'Kasir (Billing)', icon: Receipt },
                    { role: 'admin', label: 'Admin (Operasional)', icon: Shield },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isSelected = newRole === item.role;
                    return (
                      <button
                        type="button"
                        key={item.role}
                        onClick={() => {
                          setNewRole(item.role as UserRole);
                          if (item.role === 'teknisi') {
                            setNewSpecialization('Senior Mekanik Injeksi & Mesin');
                          } else if (item.role === 'kasir') {
                            setNewSpecialization('Kasir Shift Front Desk');
                          } else if (item.role === 'admin') {
                            setNewSpecialization('Kepala Bengkel & SA');
                          }
                        }}
                        className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center gap-1.5 transition-all ${
                          isSelected
                            ? 'bg-zinc-900 text-white border-zinc-900 shadow-xs'
                            : 'bg-white border-zinc-200 text-zinc-700 hover:border-zinc-300'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="text-xs font-bold">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewRole('owner');
                      setNewSpecialization('Owner & Direktur Bengkel');
                    }}
                    className={`flex-1 py-1.5 px-3 rounded-lg border text-xs font-medium transition-all ${
                      newRole === 'owner'
                        ? 'bg-purple-900 text-white border-purple-900 font-bold'
                        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                    }`}
                  >
                    👑 Role Owner
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewRole('customer');
                      setNewSpecialization('Pelanggan PBHTech');
                    }}
                    className={`flex-1 py-1.5 px-3 rounded-lg border text-xs font-medium transition-all ${
                      newRole === 'customer'
                        ? 'bg-zinc-800 text-white border-zinc-800 font-bold'
                        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                    }`}
                  >
                    🛵 Role Pelanggan
                  </button>
                </div>
              </div>

              {/* Nama Lengkap */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: Budi Santoso / Siti Rahayu"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs focus:ring-1 focus:ring-zinc-900 focus:bg-white"
                />
              </div>

              {/* No WhatsApp / Handphone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    No. WhatsApp / HP *
                  </label>
                  <input
                    type="tel"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="Contoh: 0812-3456-7890"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs focus:ring-1 focus:ring-zinc-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Email Pengguna (Untuk Login) *
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="Contoh: staf@pbhtech.id"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs focus:ring-1 focus:ring-zinc-900 focus:bg-white"
                  />
                </div>
              </div>

              {/* Password & Spesialisasi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Kata Sandi (Password) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Default: pbh123"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs focus:ring-1 focus:ring-zinc-900 focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Spesialisasi / Deskripsi Tugas
                  </label>
                  <input
                    type="text"
                    value={newSpecialization}
                    onChange={(e) => setNewSpecialization(e.target.value)}
                    placeholder="Contoh: Mekanik CVT & Mesin / Kasir Shift Pagi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs focus:ring-1 focus:ring-zinc-900 focus:bg-white"
                  />
                </div>
              </div>

              {/* Alamat */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Alamat Domisili
                </label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="Contoh: Jl. Otista Raya No. 12, Jakarta Timur"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs focus:ring-1 focus:ring-zinc-900 focus:bg-white"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-zinc-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-zinc-600 hover:bg-zinc-100 text-xs font-semibold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Simpan & Buat Akun</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. MODAL: Edit Pengguna */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white border border-zinc-200 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-900">Edit Data Pengguna</h3>
                <p className="text-xs text-zinc-500">{editingUser.email} · {editingUser.role.toUpperCase()}</p>
              </div>
              <button
                onClick={() => setEditingUser(null)}
                className="p-1 text-zinc-400 hover:text-zinc-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-xs focus:ring-1 focus:ring-zinc-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Nomor WhatsApp / HP</label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-xs focus:ring-1 focus:ring-zinc-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Peran / Role Akun</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-xs focus:ring-1 focus:ring-zinc-900 bg-white"
                >
                  <option value="customer">Pelanggan</option>
                  <option value="teknisi">Teknisi Pit</option>
                  <option value="kasir">Kasir</option>
                  <option value="admin">Admin</option>
                  <option value="owner">Owner</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Spesialisasi / Jabatan</label>
                <input
                  type="text"
                  value={editSpecialization}
                  onChange={(e) => setEditSpecialization(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-xs focus:ring-1 focus:ring-zinc-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Alamat</label>
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-xs focus:ring-1 focus:ring-zinc-900"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-3.5 py-2 rounded-xl text-zinc-600 text-xs font-semibold hover:bg-zinc-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. MODAL: Konfirmasi Hapus Pengguna */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-md bg-white border border-zinc-200 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2.5 text-rose-600 font-bold text-sm">
                <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center">
                  <Trash2 className="w-4 h-4" />
                </div>
                <span>Konfirmasi Hapus Pengguna</span>
              </div>
              <button
                onClick={() => setUserToDelete(null)}
                className="text-zinc-400 hover:text-zinc-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {deleteError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="space-y-3">
              <p className="text-xs text-zinc-600 leading-relaxed">
                Apakah Anda yakin ingin menghapus akun pengguna berikut dari sistem bengkel? Data yang sudah dihapus tidak dapat dipulihkan kembali.
              </p>

              {/* User Preview Box */}
              <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 flex items-center gap-3">
                <img
                  src={userToDelete.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                  alt={userToDelete.name}
                  className="w-11 h-11 rounded-xl object-cover border border-zinc-200"
                />
                <div className="overflow-hidden">
                  <h4 className="text-xs font-bold text-zinc-900 truncate">{userToDelete.name}</h4>
                  <p className="text-[11px] text-zinc-500 font-mono truncate">{userToDelete.email}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-zinc-200 text-zinc-800">
                    Role: {userToDelete.role}
                  </span>
                </div>
              </div>

              {currentUser && currentUser.id === userToDelete.id && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                  ⚠️ Akun ini adalah akun yang sedang Anda gunakan saat ini. Sistem tidak mengizinkan penghapusan akun aktif.
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => {
                  setUserToDelete(null);
                  setDeleteError(null);
                }}
                className="px-4 py-2 rounded-xl border border-zinc-200 text-zinc-700 text-xs font-semibold hover:bg-zinc-100 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={currentUser?.id === userToDelete.id}
                onClick={handleConfirmDelete}
                className="px-4.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ya, Hapus Pengguna</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
