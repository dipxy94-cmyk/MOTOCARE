/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { workshopService } from './services/workshopService';
import {
  User,
  Motorcycle,
  Booking,
  ServiceJob,
  Sparepart,
  ServiceReminder,
} from './types';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/auth/AuthModal';
import { InvoiceModal } from './components/shared/InvoiceModal';

// Landing Page Component
import { LandingPage } from './components/landing/LandingPage';

// Owner Component
import { OwnerDashboard } from './components/owner/OwnerDashboard';

// Technician Component
import { TechnicianDashboard } from './components/teknisi/TechnicianDashboard';

// Cashier Component
import { CashierDashboard } from './components/kasir/CashierDashboard';

// Admin Components
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminWorkshopManager } from './components/admin/AdminWorkshopManager';
import { AdminBookingManager } from './components/admin/AdminBookingManager';
import { AdminSparepartManager } from './components/admin/AdminSparepartManager';
import { AdminCustomerManager } from './components/admin/AdminCustomerManager';
import { AdminUserManager } from './components/admin/AdminUserManager';

// Customer Components
import { CustomerDashboard } from './components/customer/CustomerDashboard';
import { BookingServiceModal } from './components/customer/BookingServiceModal';
import { LiveTracker } from './components/customer/LiveTracker';
import { CustomerHistory } from './components/customer/CustomerHistory';
import { ServiceReminderView } from './components/customer/ServiceReminderView';
import { CustomerCatalog } from './components/customer/CustomerCatalog';
import { MyMotorcyclesView } from './components/customer/MyMotorcyclesView';

export default function App() {
  // Global System State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('landing');

  const [users, setUsers] = useState<User[]>([]);
  const [motorcycles, setMotorcycles] = useState<Motorcycle[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [jobs, setJobs] = useState<ServiceJob[]>([]);
  const [spareparts, setSpareparts] = useState<Sparepart[]>([]);
  const [reminders, setReminders] = useState<ServiceReminder[]>([]);

  // Modals & Navigation Intents
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authPurpose, setAuthPurpose] = useState<'booking' | 'general'>('general');

  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingPreselectedMoto, setBookingPreselectedMoto] = useState<string | undefined>();
  const [bookingPreselectedType, setBookingPreselectedType] = useState<string | undefined>();

  // Pending intent to auto-open booking modal right after customer registers/logs in
  const [pendingBookingIntent, setPendingBookingIntent] = useState<{
    autoOpen: boolean;
    serviceType?: string;
    motoId?: string;
  } | null>(null);

  const [selectedInvoiceJob, setSelectedInvoiceJob] = useState<ServiceJob | null>(null);

  // Synchronize state with workshopService
  const refreshAll = useCallback(() => {
    const uList = workshopService.getUsers();
    setUsers(uList);

    const active = workshopService.getCurrentUser();
    setCurrentUser(active);

    const mList = workshopService.getMotorcycles();
    setMotorcycles(mList);

    const bList = workshopService.getBookings();
    setBookings(bList);

    const jList = workshopService.getServiceJobs();
    setJobs(jList);

    const sList = workshopService.getSpareparts();
    setSpareparts(sList);

    if (active && active.role === 'customer') {
      const rList = workshopService.calculateRemindersForUser(active.id);
      setReminders(rList);
    } else {
      setReminders([]);
    }
  }, []);

  useEffect(() => {
    refreshAll();
    const active = workshopService.getCurrentUser();
    setActiveTab(active ? 'dashboard' : 'landing');

    const unsubscribe = workshopService.subscribeToRealtime(() => {
      refreshAll();
      const updatedActive = workshopService.getCurrentUser();
      setActiveTab((prevTab) => {
        if (!updatedActive && prevTab !== 'landing' && prevTab !== 'catalog') {
          return 'landing';
        }
        if (updatedActive && prevTab === 'landing') {
          return 'dashboard';
        }
        return prevTab;
      });
    });

    return () => unsubscribe();
  }, [refreshAll]);

  // Handle Booking Trigger (Redirects non-registered visitors to register first)
  const handleOpenBooking = (serviceType?: string, motoId?: string) => {
    if (!currentUser || currentUser.role !== 'customer') {
      // User is not logged in or not a customer -> Guide to register first!
      setPendingBookingIntent({
        autoOpen: true,
        serviceType,
        motoId,
      });
      setAuthPurpose('booking');
      setAuthMode('register');
      setIsAuthOpen(true);
      return;
    }

    // Customer is already registered / logged in -> open booking modal directly!
    setBookingPreselectedType(serviceType);
    setBookingPreselectedMoto(motoId);
    setIsBookingOpen(true);
  };

  // Handle switching active tab cleanly
  const handleSelectTab = (tab: string) => {
    if (tab === 'booking') {
      handleOpenBooking();
      return;
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Logout cleanly back to public landing page
  const handleLogout = async () => {
    await workshopService.logoutFirebase();
    setCurrentUser(null);
    setActiveTab('landing');
    refreshAll();
  };

  // Open invoice modal
  const handleOpenInvoice = (job: ServiceJob) => {
    setSelectedInvoiceJob(job);
  };

  // Approve a booking from dashboard
  const handleApproveBooking = (bookingId: string) => {
    workshopService.updateBookingStatus(bookingId, 'confirmed', {
      pitAssigned: 'Pit 1 (Quick Service)',
      mechanicName: 'Rudi Hartono',
      adminNote: 'Disetujui dari Dashboard Admin',
    });
    refreshAll();
  };

  // Derived counts
  const pendingBookingsCount = bookings.filter((b) => b.status === 'pending').length;
  const inProgressJobsCount = jobs.filter(
    (j) => j.currentStatus !== 'Selesai' && j.currentStatus !== 'Bisa Diambil'
  ).length;
  const dueRemindersCount = reminders.filter((r) => r.isDue).length;
  const unpaidJobsCount = jobs.filter((j) => !j.isPaid).length;

  const customerMotorcycles = currentUser
    ? motorcycles.filter((m) => m.userId === currentUser.id)
    : [];
  const customerBookings = currentUser
    ? bookings.filter((b) => b.userId === currentUser.id)
    : [];
  const customerJobs = currentUser
    ? jobs.filter((j) => j.userId === currentUser.id)
    : [];

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 flex flex-col font-sans selection:bg-zinc-900 selection:text-white">
      {/* Navigation Header */}
      <Navbar
        currentUser={currentUser}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenAuth={(mode = 'login', purpose = 'general') => {
          setAuthMode(mode);
          setAuthPurpose(purpose);
          setIsAuthOpen(true);
        }}
        onLogout={handleLogout}
        onSwitchDemoRole={(role) => {
          const switched = workshopService.switchDemoRole(role);
          setCurrentUser(switched);
          setActiveTab('dashboard');
          refreshAll();
        }}
        onResetDemo={() => {
          workshopService.resetAllData();
          refreshAll();
        }}
        pendingBookingsCount={pendingBookingsCount}
        inProgressJobsCount={inProgressJobsCount}
        dueRemindersCount={dueRemindersCount}
        unpaidJobsCount={unpaidJobsCount}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        {/* If Active Tab is 'landing' OR user is Guest */}
        {activeTab === 'landing' || (!currentUser && activeTab !== 'catalog') ? (
          <LandingPage
            spareparts={spareparts}
            jobs={jobs}
            motorcycles={motorcycles}
            onOpenBooking={(prefillService) => handleOpenBooking(prefillService)}
            onOpenAuth={(mode = 'login', purpose = 'general') => {
              setAuthMode(mode);
              setAuthPurpose(purpose);
              setIsAuthOpen(true);
            }}
            isLoggedIn={currentUser?.role === 'customer'}
            hasActiveSession={Boolean(currentUser)}
            onNavigateToCatalog={() => setActiveTab('catalog')}
            onOpenInvoice={handleOpenInvoice}
          />
        ) : !currentUser && activeTab === 'catalog' ? (
          <CustomerCatalog
            spareparts={spareparts}
            onOpenBooking={() => handleOpenBooking()}
          />
        ) : currentUser?.role === 'owner' ? (
          /* ================= 1. OWNER VIEWS ================= */
          <OwnerDashboard
            jobs={jobs}
            motorcycles={motorcycles}
            users={users}
            spareparts={spareparts}
            onOpenInvoice={handleOpenInvoice}
          />
        ) : currentUser?.role === 'teknisi' ? (
          /* ================= 2. TEKNISI VIEWS ================= */
          <TechnicianDashboard
            currentTechUser={currentUser}
            jobs={jobs}
            motorcycles={motorcycles}
            users={users}
            spareparts={spareparts}
            onRefresh={refreshAll}
            onOpenInvoice={handleOpenInvoice}
          />
        ) : currentUser?.role === 'kasir' ? (
          /* ================= 3. KASIR VIEWS ================= */
          <CashierDashboard
            currentCashierUser={currentUser}
            jobs={jobs}
            motorcycles={motorcycles}
            users={users}
            onRefresh={refreshAll}
            onOpenInvoice={handleOpenInvoice}
          />
        ) : currentUser?.role === 'admin' ? (
          /* ================= 4. ADMIN VIEWS ================= */
          <div>
            {activeTab === 'dashboard' && (
              <AdminDashboard
                bookings={bookings}
                jobs={jobs}
                spareparts={spareparts}
                users={users}
                motorcycles={motorcycles}
                onNavigate={handleSelectTab}
                onApproveBooking={handleApproveBooking}
              />
            )}

            {activeTab === 'workshop' && (
              <AdminWorkshopManager
                jobs={jobs}
                motorcycles={motorcycles}
                users={users}
                spareparts={spareparts}
                onRefresh={refreshAll}
                onOpenInvoice={handleOpenInvoice}
              />
            )}

            {activeTab === 'bookings' && (
              <AdminBookingManager
                bookings={bookings}
                users={users}
                motorcycles={motorcycles}
                onRefresh={refreshAll}
              />
            )}

            {activeTab === 'spareparts' && (
              <AdminSparepartManager
                spareparts={spareparts}
                onRefresh={refreshAll}
              />
            )}

            {activeTab === 'users' && (
              <AdminUserManager
                users={users}
                onRefresh={refreshAll}
              />
            )}

            {activeTab === 'customers' && (
              <AdminCustomerManager
                users={users}
                motorcycles={motorcycles}
                jobs={jobs}
                onRefresh={refreshAll}
                onOpenInvoice={handleOpenInvoice}
              />
            )}
          </div>
        ) : currentUser ? (
          /* ================= 5. CUSTOMER VIEWS ================= */
          <div>
            {activeTab === 'dashboard' && (
              <CustomerDashboard
                customer={currentUser}
                motorcycles={customerMotorcycles}
                bookings={customerBookings}
                jobs={customerJobs}
                reminders={reminders}
                onNavigate={handleSelectTab}
                onOpenBooking={(motoId) => handleOpenBooking(undefined, motoId)}
                onOpenInvoice={handleOpenInvoice}
              />
            )}

            {activeTab === 'tracker' && (
              <LiveTracker
                jobs={customerJobs}
                motorcycles={customerMotorcycles}
                onOpenInvoice={handleOpenInvoice}
                onRefresh={refreshAll}
              />
            )}

            {activeTab === 'history' && (
              <CustomerHistory
                jobs={customerJobs}
                motorcycles={customerMotorcycles}
                onOpenInvoice={handleOpenInvoice}
              />
            )}

            {activeTab === 'reminders' && (
              <ServiceReminderView
                reminders={reminders}
                motorcycles={customerMotorcycles}
                onOpenBooking={(motoId) => handleOpenBooking(undefined, motoId)}
                onRefresh={refreshAll}
              />
            )}

            {activeTab === 'catalog' && (
              <CustomerCatalog
                spareparts={spareparts}
                onOpenBooking={() => handleOpenBooking()}
              />
            )}

            {activeTab === 'motorcycles' && (
              <MyMotorcyclesView
                motorcycles={customerMotorcycles}
                customer={currentUser}
                onRefresh={refreshAll}
                onOpenBooking={(motoId) => handleOpenBooking(undefined, motoId)}
              />
            )}
          </div>
        ) : null}
      </main>

      {/* Global Modals */}
      {/* 1. Auth Modal with Guided Booking Flow */}
      <AuthModal
        isOpen={isAuthOpen}
        initialMode={authMode}
        purpose={authPurpose}
        onClose={() => {
          setIsAuthOpen(false);
          setPendingBookingIntent(null);
        }}
        onSuccess={(user) => {
          workshopService.setCurrentUser(user);
          setCurrentUser(user);
          setIsAuthOpen(false);
          refreshAll();

          // If user registered/logged in for booking, immediately open booking modal!
          if (pendingBookingIntent?.autoOpen) {
            const prefill = pendingBookingIntent.serviceType;
            const moto = pendingBookingIntent.motoId;
            setPendingBookingIntent(null);
            setTimeout(() => {
              setBookingPreselectedType(prefill);
              setBookingPreselectedMoto(moto);
              setIsBookingOpen(true);
            }, 100);
          } else {
            setActiveTab('dashboard');
          }
        }}
      />

      {/* 2. Booking Modal */}
      {currentUser && (
        <BookingServiceModal
          isOpen={isBookingOpen}
          onClose={() => {
            setIsBookingOpen(false);
            setBookingPreselectedType(undefined);
            setBookingPreselectedMoto(undefined);
          }}
          customer={currentUser}
          motorcycles={customerMotorcycles}
          preselectedMotoId={bookingPreselectedMoto}
          preselectedServiceType={bookingPreselectedType}
          onBookingSuccess={() => {
            refreshAll();
            setActiveTab('dashboard');
          }}
        />
      )}

      {/* 3. Printable Invoice / Nota Modal */}
      {selectedInvoiceJob && (
        <InvoiceModal
          job={selectedInvoiceJob}
          motorcycle={motorcycles.find((m) => m.id === selectedInvoiceJob.motorcycleId)}
          customer={users.find((u) => u.id === selectedInvoiceJob.userId)}
          onClose={() => setSelectedInvoiceJob(null)}
        />
      )}

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-white py-6 px-4 text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="space-y-0.5">
            <p className="font-semibold text-zinc-800">
              PBHTech Workshop & Service © 2026
            </p>
            <p className="text-[11px] text-zinc-500">
              Jl. Otista Raya No. 142, Jakarta Timur · Jam Operasional: 08.00 - 17.00 WIB
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
            <button
              onClick={() => handleSelectTab('landing')}
              className="text-zinc-600 hover:text-zinc-900 font-medium transition-colors"
            >
              Profil Bengkel & Fasilitas
            </button>
            <span className="text-zinc-300">·</span>
            <span className="text-zinc-600 font-medium">
              Sistem Manajemen Bengkel Motor Terpadu
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
