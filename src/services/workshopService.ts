/**
 * Workshop Management Service Layer (Repository Pattern + Cloud Firestore & Firebase Auth)
 *
 * Menyediakan sinkronisasi real-time dengan Cloud Firestore (`onSnapshot`) serta cache lokal
 * agar seluruh komponen dashboard tetap reaktif dan persisten lintas perangkat.
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  User,
  UserRole,
  Motorcycle,
  Booking,
  ServiceJob,
  Sparepart,
  ServiceStatus,
  BookingStatus,
  ServiceReminder,
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_MOTORCYCLES,
  INITIAL_SPAREPARTS,
  INITIAL_BOOKINGS,
  INITIAL_SERVICE_JOBS,
} from '../data/mockData';

const BOOTSTRAP_ADMIN_EMAIL = 'dipxy94@gmail.com';

const STORAGE_KEYS = {
  USERS: 'pbhtech_users_v5',
  MOTORCYCLES: 'pbhtech_motorcycles_v5',
  SPAREPARTS: 'pbhtech_spareparts_v5',
  BOOKINGS: 'pbhtech_bookings_v5',
  JOBS: 'pbhtech_service_jobs_v5',
  ACTIVE_USER: 'pbhtech_active_user_v5',
  QUEUE_LIMIT: 'pbhtech_queue_limit_v5',
};

function cleanForFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => cleanForFirestore(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        result[k] = cleanForFirestore(v);
      }
    }
    return result as T;
  }
  return value;
}

function stripPasswordFromUser(user: User): Omit<User, 'password'> {
  const { password: _password, ...rest } = user;
  return cleanForFirestore(rest);
}

class WorkshopService {
  private protectedUnsubs: Unsubscribe[] = [];
  private publicUnsubs: Unsubscribe[] = [];
  private authUnsub: Unsubscribe | null = null;
  private inFlightWrites = new Map<string, Promise<void>>();
  private onDataChangeCallback: (() => void) | null = null;
  private isAuthReady = false;
  private seededInSession = false;

  private get<T>(key: string, defaultValue: T): T {
    try {
      const data = localStorage.getItem(key);
      if (!data) return defaultValue;
      return JSON.parse(data) as T;
    } catch {
      return defaultValue;
    }
  }

  private set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }

  private notifyUpdate(): void {
    if (this.onDataChangeCallback) {
      this.onDataChangeCallback();
    }
  }

  private trackWrite(key: string, promise: Promise<void>): Promise<void> {
    const wrapped = promise.finally(() => {
      if (this.inFlightWrites.get(key) === wrapped) {
        this.inFlightWrites.delete(key);
      }
    });
    this.inFlightWrites.set(key, wrapped);
    return wrapped;
  }

  private persistSet(
    collectionName: string,
    docId: string,
    data: Record<string, unknown>,
    op: OperationType = OperationType.WRITE
  ): void {
    if (!auth.currentUser) return;
    const path = `${collectionName}/${docId}`;
    const cleanData = cleanForFirestore(data);
    this.trackWrite(
      path,
      setDoc(doc(db, collectionName, docId), cleanData).catch((err) => {
        handleFirestoreError(err, op, path);
      })
    );
  }

  private persistUpdate(
    collectionName: string,
    docId: string,
    updates: Record<string, unknown>
  ): void {
    if (!auth.currentUser) return;
    const path = `${collectionName}/${docId}`;
    const cleanUpdates = cleanForFirestore(updates);
    this.trackWrite(
      path,
      updateDoc(doc(db, collectionName, docId), cleanUpdates).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, path);
      })
    );
  }

  private persistDelete(collectionName: string, docId: string): void {
    if (!auth.currentUser) return;
    const path = `${collectionName}/${docId}`;
    this.trackWrite(
      path,
      deleteDoc(doc(db, collectionName, docId)).catch((err) => {
        handleFirestoreError(err, OperationType.DELETE, path);
      })
    );
  }

  public getAuthReady(): boolean {
    return this.isAuthReady;
  }

  // Ensure local demo data is populated when not signed into a Firebase user
  private ensureLocalDemoData(): void {
    if (!localStorage.getItem(STORAGE_KEYS.USERS) || this.get<User[]>(STORAGE_KEYS.USERS, []).length === 0) {
      this.set(STORAGE_KEYS.USERS, INITIAL_USERS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.MOTORCYCLES) || this.get<Motorcycle[]>(STORAGE_KEYS.MOTORCYCLES, []).length === 0) {
      this.set(STORAGE_KEYS.MOTORCYCLES, INITIAL_MOTORCYCLES);
    }
    if (!localStorage.getItem(STORAGE_KEYS.SPAREPARTS) || this.get<Sparepart[]>(STORAGE_KEYS.SPAREPARTS, []).length === 0) {
      this.set(STORAGE_KEYS.SPAREPARTS, INITIAL_SPAREPARTS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.BOOKINGS) || this.get<Booking[]>(STORAGE_KEYS.BOOKINGS, []).length === 0) {
      this.set(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.JOBS) || this.get<ServiceJob[]>(STORAGE_KEYS.JOBS, []).length === 0) {
      this.set(STORAGE_KEYS.JOBS, INITIAL_SERVICE_JOBS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.QUEUE_LIMIT)) {
      this.set(STORAGE_KEYS.QUEUE_LIMIT, 5);
    }
    this.ensureTomorrowIsFull();
  }

  private ensureTomorrowIsFull(): void {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const currentBookings = this.getBookings();
    const activeTomorrow = currentBookings.filter(
      (b) => b.scheduledDate === tomorrowStr && b.status !== 'cancelled' && b.status !== 'rejected'
    );

    if (activeTomorrow.length < 5) {
      const times = ['08:30', '10:00', '11:30', '13:30', '15:00'];
      const packages = [
        'Service Berkala & Tune Up Injeksi',
        'Service Lengkap CVT Matic',
        'Service Sistem Pengereman & Ban',
        'Kelistrikan, Lampu & Penggantian Aki',
        'Ganti Ban & Cek Komstir',
      ];
      const custIds = ['usr-cust-1', 'usr-cust-2', 'usr-cust-3', 'usr-cust-1', 'usr-cust-2'];
      const motoIds = ['moto-1', 'moto-3', 'moto-4', 'moto-2', 'moto-1'];

      for (let i = activeTomorrow.length; i < 5; i++) {
        currentBookings.push({
          id: `bkg-full-${tomorrowStr}-${i + 1}`,
          bookingCode: `PBH-${new Date().getFullYear()}-${String(currentBookings.length + 1).padStart(3, '0')}`,
          userId: custIds[i % custIds.length],
          motorcycleId: motoIds[i % motoIds.length],
          serviceType: packages[i % packages.length],
          complaint: 'Slot antrean reservasi harian pelanggan.',
          scheduledDate: tomorrowStr,
          scheduledTime: times[i],
          status: 'confirmed',
          pitAssigned: `Pit ${(i % 3) + 1}`,
          mechanicName: i % 2 === 0 ? 'Rudi Hartono' : 'Agus Santoso',
          adminNote: 'Antrean terjadwal penuh.',
          createdAt: new Date().toISOString(),
        });
      }
      this.set(STORAGE_KEYS.BOOKINGS, currentBookings);
    }
  }

  // Initialize local cache defaults
  public init(): void {
    this.ensureLocalDemoData();
  }

  private clearProtectedSubscriptions(): void {
    for (const unsub of this.protectedUnsubs) {
      unsub();
    }
    this.protectedUnsubs = [];
  }

  private clearPublicSubscriptions(): void {
    for (const unsub of this.publicUnsubs) {
      unsub();
    }
    this.publicUnsubs = [];
  }

  private attachPublicSubscriptions(): void {
    this.clearPublicSubscriptions();

    // Public spareparts catalog (allow list: if true)
    const sparepartsUnsub = onSnapshot(
      collection(db, 'spareparts'),
      (snap) => {
        if (!snap.empty) {
          const items = snap.docs.map((d) => d.data() as Sparepart);
          this.set(STORAGE_KEYS.SPAREPARTS, items);
          this.notifyUpdate();
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'spareparts');
      }
    );
    this.publicUnsubs.push(sparepartsUnsub);

    // Public workshop queue settings (allow get: if isValidId(settingId))
    const settingsUnsub = onSnapshot(
      doc(db, 'settings', 'workshop'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { dailyQueueLimit?: number };
          if (typeof data.dailyQueueLimit === 'number') {
            this.set(STORAGE_KEYS.QUEUE_LIMIT, data.dailyQueueLimit);
            this.notifyUpdate();
          }
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'settings/workshop');
      }
    );
    this.publicUnsubs.push(settingsUnsub);
  }

  private async ensureBootstrappedUser(firebaseUser: FirebaseUser): Promise<User> {
    const uid = firebaseUser.uid;
    const email = (firebaseUser.email || '').trim().toLowerCase();
    const isBootstrapAdmin = email === BOOTSTRAP_ADMIN_EMAIL;
    const userDocRef = doc(db, 'users', uid);

    let existingUser: User | null = null;
    try {
      const userSnap = await getDoc(userDocRef);
      if (userSnap.exists()) {
        existingUser = userSnap.data() as User;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }

    let staffRole: UserRole | null = null;
    try {
      const staffSnap = await getDoc(doc(db, 'staff', uid));
      if (staffSnap.exists()) {
        const data = staffSnap.data() as { role?: UserRole };
        if (data.role) {
          staffRole = data.role;
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `staff/${uid}`);
    }

    if (!existingUser) {
      const defaultRole: UserRole = isBootstrapAdmin ? 'admin' : staffRole || 'customer';
      const newUser: User = {
        id: uid,
        uid,
        role: defaultRole,
        name:
          firebaseUser.displayName ||
          (email ? email.split('@')[0] : 'Pengguna PBHTech'),
        phone: isBootstrapAdmin ? '0812-9876-5432' : '',
        email: firebaseUser.email || '',
        avatar:
          firebaseUser.photoURL ||
          (isBootstrapAdmin
            ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
            : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'),
        address: 'Jakarta',
        specialization: isBootstrapAdmin
          ? 'Kepala Bengkel & Admin Utama'
          : 'Pelanggan PBHTech',
        createdAt: new Date().toISOString(),
      };

      try {
        await setDoc(userDocRef, stripPasswordFromUser(newUser));
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
      }

      if (isBootstrapAdmin) {
        try {
          await setDoc(doc(db, 'staff', uid), {
            uid,
            email: newUser.email,
            role: 'admin',
            createdAt: newUser.createdAt,
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `staff/${uid}`);
        }
      }

      return newUser;
    }

    // Ensure bootstrapped admin has staff grant & admin role
    if (isBootstrapAdmin) {
      if (!staffRole) {
        try {
          await setDoc(doc(db, 'staff', uid), {
            uid,
            email: existingUser.email || firebaseUser.email || BOOTSTRAP_ADMIN_EMAIL,
            role: existingUser.role === 'owner' ? 'owner' : 'admin',
            createdAt: existingUser.createdAt || new Date().toISOString(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `staff/${uid}`);
        }
      }
      if (existingUser.role === 'customer') {
        existingUser = { ...existingUser, role: 'admin' };
        try {
          await updateDoc(userDocRef, { role: 'admin' });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
        }
      }
    } else if (staffRole && existingUser.role !== staffRole) {
      existingUser = { ...existingUser, role: staffRole };
    }

    return existingUser;
  }

  private async seedInitialFirestoreIfEmpty(): Promise<void> {
    if (this.seededInSession || !auth.currentUser) return;
    this.seededInSession = true;

    try {
      const settingsRef = doc(db, 'settings', 'workshop');
      const settingsSnap = await getDoc(settingsRef);
      if (settingsSnap.exists()) {
        return;
      }

      // Seed settings/workshop
      await setDoc(settingsRef, {
        dailyQueueLimit: 5,
        updatedAt: new Date().toISOString(),
      });

      // Seed initial spareparts
      const existingSpareparts = await getDocs(collection(db, 'spareparts'));
      if (existingSpareparts.empty) {
        await Promise.all(
          INITIAL_SPAREPARTS.map((part) =>
            setDoc(doc(db, 'spareparts', part.id), cleanForFirestore(part))
          )
        );
      }

      // Seed initial workshop users (without password field)
      await Promise.all(
        INITIAL_USERS.map((u) =>
          setDoc(doc(db, 'users', u.id), stripPasswordFromUser(u))
        )
      );

      // Seed motorcycles
      await Promise.all(
        INITIAL_MOTORCYCLES.map((m) =>
          setDoc(doc(db, 'motorcycles', m.id), cleanForFirestore(m))
        )
      );

      // Seed bookings + tomorrow full queue demo
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toISOString().split('T')[0];

      const times = ['08:30', '10:00', '11:30', '13:30', '15:00'];
      const packages = [
        'Service Berkala & Tune Up Injeksi',
        'Service Lengkap CVT Matic',
        'Service Sistem Pengereman & Ban',
        'Kelistrikan, Lampu & Penggantian Aki',
        'Ganti Ban & Cek Komstir',
      ];
      const custIds = ['usr-cust-1', 'usr-cust-2', 'usr-cust-3', 'usr-cust-1', 'usr-cust-2'];
      const motoIds = ['moto-1', 'moto-3', 'moto-4', 'moto-2', 'moto-1'];

      const seededBookings: Booking[] = [...INITIAL_BOOKINGS];
      for (let i = 0; i < 5; i++) {
        seededBookings.push({
          id: `bkg-full-${tomorrowStr}-${i + 1}`,
          bookingCode: `PBH-${new Date().getFullYear()}-${String(seededBookings.length + 1).padStart(3, '0')}`,
          userId: custIds[i % custIds.length],
          motorcycleId: motoIds[i % motoIds.length],
          serviceType: packages[i % packages.length],
          complaint: 'Slot antrean reservasi harian pelanggan.',
          scheduledDate: tomorrowStr,
          scheduledTime: times[i],
          status: 'confirmed',
          pitAssigned: `Pit ${(i % 3) + 1}`,
          mechanicName: i % 2 === 0 ? 'Rudi Hartono' : 'Agus Santoso',
          adminNote: 'Antrean terjadwal penuh.',
          createdAt: new Date().toISOString(),
        });
      }

      await Promise.all(
        seededBookings.map((b) =>
          setDoc(doc(db, 'bookings', b.id), cleanForFirestore(b))
        )
      );

      // Seed service jobs
      await Promise.all(
        INITIAL_SERVICE_JOBS.map((j) =>
          setDoc(doc(db, 'serviceJobs', j.id), cleanForFirestore(j))
        )
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seed_initial_workshop');
    }
  }

  private attachProtectedSubscriptions(user: User, isBootstrapAdmin: boolean): void {
    this.clearProtectedSubscriptions();
    const uid = user.id;
    const isStaffMember =
      isBootstrapAdmin ||
      ['owner', 'admin', 'teknisi', 'kasir'].includes(user.role);

    if (isStaffMember) {
      this.protectedUnsubs.push(
        onSnapshot(
          collection(db, 'users'),
          (snap) => {
            const list = snap.docs.map((d) => d.data() as User);
            this.set(STORAGE_KEYS.USERS, list);
            const updatedMe = list.find((u) => u.id === uid);
            if (updatedMe) {
              this.setCurrentUser(updatedMe);
            }
            this.notifyUpdate();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'users')
        )
      );

      this.protectedUnsubs.push(
        onSnapshot(
          collection(db, 'motorcycles'),
          (snap) => {
            this.set(
              STORAGE_KEYS.MOTORCYCLES,
              snap.docs.map((d) => d.data() as Motorcycle)
            );
            this.notifyUpdate();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'motorcycles')
        )
      );

      this.protectedUnsubs.push(
        onSnapshot(
          collection(db, 'bookings'),
          (snap) => {
            const list = snap.docs
              .map((d) => d.data() as Booking)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
            this.set(STORAGE_KEYS.BOOKINGS, list);
            this.notifyUpdate();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
        )
      );

      this.protectedUnsubs.push(
        onSnapshot(
          collection(db, 'serviceJobs'),
          (snap) => {
            const list = snap.docs
              .map((d) => d.data() as ServiceJob)
              .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
            this.set(STORAGE_KEYS.JOBS, list);
            this.notifyUpdate();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'serviceJobs')
        )
      );
    } else {
      // Customer: strictly scoped queries matching firestore.rules
      this.protectedUnsubs.push(
        onSnapshot(
          doc(db, 'users', uid),
          (snap) => {
            if (snap.exists()) {
              const u = snap.data() as User;
              this.set(STORAGE_KEYS.USERS, [u]);
              this.setCurrentUser(u);
              this.notifyUpdate();
            }
          },
          (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
        )
      );

      this.protectedUnsubs.push(
        onSnapshot(
          query(collection(db, 'motorcycles'), where('userId', '==', uid)),
          (snap) => {
            this.set(
              STORAGE_KEYS.MOTORCYCLES,
              snap.docs.map((d) => d.data() as Motorcycle)
            );
            this.notifyUpdate();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'motorcycles')
        )
      );

      this.protectedUnsubs.push(
        onSnapshot(
          query(collection(db, 'bookings'), where('userId', '==', uid)),
          (snap) => {
            const list = snap.docs
              .map((d) => d.data() as Booking)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
            this.set(STORAGE_KEYS.BOOKINGS, list);
            this.notifyUpdate();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
        )
      );

      this.protectedUnsubs.push(
        onSnapshot(
          query(collection(db, 'serviceJobs'), where('userId', '==', uid)),
          (snap) => {
            const list = snap.docs
              .map((d) => d.data() as ServiceJob)
              .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
            this.set(STORAGE_KEYS.JOBS, list);
            this.notifyUpdate();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'serviceJobs')
        )
      );
    }
  }

  public subscribeToRealtime(onUpdate: () => void): () => void {
    this.onDataChangeCallback = onUpdate;
    this.attachPublicSubscriptions();

    this.authUnsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        this.clearProtectedSubscriptions();
        this.ensureLocalDemoData();
        this.isAuthReady = true;
        this.notifyUpdate();
        return;
      }

      const email = (firebaseUser.email || '').trim().toLowerCase();
      const isBootstrapAdmin = email === BOOTSTRAP_ADMIN_EMAIL;

      const resolvedUser = await this.ensureBootstrappedUser(firebaseUser);
      this.setCurrentUser(resolvedUser);

      if (isBootstrapAdmin) {
        await this.seedInitialFirestoreIfEmpty();
      }

      this.attachProtectedSubscriptions(resolvedUser, isBootstrapAdmin);
      this.isAuthReady = true;
      this.notifyUpdate();
    });

    return () => {
      this.clearPublicSubscriptions();
      this.clearProtectedSubscriptions();
      if (this.authUnsub) {
        this.authUnsub();
        this.authUnsub = null;
      }
      this.onDataChangeCallback = null;
    };
  }

  public resetAllData(): void {
    this.set(STORAGE_KEYS.USERS, INITIAL_USERS);
    this.set(STORAGE_KEYS.MOTORCYCLES, INITIAL_MOTORCYCLES);
    this.set(STORAGE_KEYS.SPAREPARTS, INITIAL_SPAREPARTS);
    this.set(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    this.set(STORAGE_KEYS.JOBS, INITIAL_SERVICE_JOBS);
    this.set(STORAGE_KEYS.QUEUE_LIMIT, 5);
    this.ensureTomorrowIsFull();
    this.notifyUpdate();
  }

  public switchDemoRole(role: UserRole): User {
    if (!auth.currentUser) {
      this.ensureLocalDemoData();
    }
    const users = this.getUsers();
    const targetUser =
      users.find((u) => u.role === role) ||
      INITIAL_USERS.find((u) => u.role === role) ||
      INITIAL_USERS[0];
    this.setCurrentUser(targetUser);
    this.notifyUpdate();
    return targetUser;
  }

  // --- DAILY QUEUE LIMIT & DATE CAPACITY ---
  public getDailyQueueLimit(): number {
    return this.get<number>(STORAGE_KEYS.QUEUE_LIMIT, 5);
  }

  public setDailyQueueLimit(limit: number): void {
    const safeLimit = Math.min(100, Math.max(1, limit));
    this.set(STORAGE_KEYS.QUEUE_LIMIT, safeLimit);
    this.persistSet(
      'settings',
      'workshop',
      {
        dailyQueueLimit: safeLimit,
        updatedAt: new Date().toISOString(),
      },
      OperationType.WRITE
    );
  }

  public getBookingCountForDate(dateStr: string): number {
    const bookings = this.getBookings();
    return bookings.filter(
      (b) => b.scheduledDate === dateStr && b.status !== 'cancelled' && b.status !== 'rejected'
    ).length;
  }

  public isDateFull(dateStr: string): boolean {
    const count = this.getBookingCountForDate(dateStr);
    const limit = this.getDailyQueueLimit();
    return count >= limit;
  }

  public getDateQueueInfo(dateStr: string): {
    date: string;
    count: number;
    limit: number;
    isFull: boolean;
    remainingSlots: number;
  } {
    const count = this.getBookingCountForDate(dateStr);
    const limit = this.getDailyQueueLimit();
    return {
      date: dateStr,
      count,
      limit,
      isFull: count >= limit,
      remainingSlots: Math.max(0, limit - count),
    };
  }

  // --- AUTHENTICATION & USERS ---
  public getUsers(): User[] {
    return this.get<User[]>(STORAGE_KEYS.USERS, []);
  }

  public getCurrentUser(): User | null {
    return this.get<User | null>(STORAGE_KEYS.ACTIVE_USER, null);
  }

  public setCurrentUser(user: User | null): void {
    this.set(STORAGE_KEYS.ACTIVE_USER, user);
  }

  public async loginWithGoogle(): Promise<User> {
    const cred = await signInWithPopup(auth, googleProvider);
    const resolvedUser = await this.ensureBootstrappedUser(cred.user);
    this.setCurrentUser(resolvedUser);
    return resolvedUser;
  }

  public async loginWithEmailPassword(email: string, password: string): Promise<User> {
    const cleanEmail = email.trim();
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    if (!cred.user.emailVerified) {
      throw new Error(
        'Email akun Anda belum terverifikasi. Silakan verifikasi email terlebih dahulu atau masuk menggunakan Google.'
      );
    }
    const resolvedUser = await this.ensureBootstrappedUser(cred.user);
    this.setCurrentUser(resolvedUser);
    return resolvedUser;
  }

  public async registerCustomerWithFirebase(params: {
    name: string;
    phone: string;
    email: string;
    password: string;
    address?: string;
    motorcycle: {
      brand: string;
      model: string;
      year: number;
      plateNumber: string;
      color?: string;
      currentKm?: number;
    };
  }): Promise<{ user: User; motorcycle: Motorcycle }> {
    const cred = await createUserWithEmailAndPassword(
      auth,
      params.email.trim(),
      params.password
    );
    await updateProfile(cred.user, { displayName: params.name.trim() });

    const uid = cred.user.uid;
    const newUser: User = {
      id: uid,
      uid,
      role: 'customer',
      name: params.name.trim(),
      phone: params.phone.trim(),
      email: params.email.trim(),
      address: params.address?.trim() || 'Jakarta',
      avatar:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      specialization: 'Pelanggan PBHTech',
      createdAt: new Date().toISOString(),
    };

    const newMotorcycle: Motorcycle = {
      id: `moto-${Date.now()}`,
      userId: uid,
      brand: params.motorcycle.brand,
      model: params.motorcycle.model,
      year: params.motorcycle.year,
      plateNumber: params.motorcycle.plateNumber.toUpperCase(),
      color: params.motorcycle.color || 'Standar',
      currentKm: params.motorcycle.currentKm || 5000,
      lastServiceDate: new Date().toISOString().split('T')[0],
      lastServiceKm: params.motorcycle.currentKm || 5000,
    };

    if (cred.user.emailVerified) {
      try {
        await setDoc(doc(db, 'users', uid), stripPasswordFromUser(newUser));
        await setDoc(
          doc(db, 'motorcycles', newMotorcycle.id),
          cleanForFirestore(newMotorcycle)
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
      }
    }

    const users = this.getUsers();
    users.push(newUser);
    this.set(STORAGE_KEYS.USERS, users);

    const motorcycles = this.getMotorcycles();
    motorcycles.push(newMotorcycle);
    this.set(STORAGE_KEYS.MOTORCYCLES, motorcycles);

    this.setCurrentUser(newUser);
    return { user: newUser, motorcycle: newMotorcycle };
  }

  public async logoutFirebase(): Promise<void> {
    this.clearProtectedSubscriptions();
    this.setCurrentUser(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
    this.ensureLocalDemoData();
    this.notifyUpdate();
  }

  public login(
    email: string,
    password: string,
    expectedRole?: UserRole
  ): User | null {
    this.ensureLocalDemoData();
    const users = this.getUsers();
    const cleanEmail = email.trim().toLowerCase();
    const user =
      users.find((u) => u.email.toLowerCase() === cleanEmail) ||
      INITIAL_USERS.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) return null;

    const demoMatch = INITIAL_USERS.find(
      (iu) => iu.email.toLowerCase() === cleanEmail
    );
    const expectedPassword = user.password ?? demoMatch?.password;

    if (!password || !expectedPassword || expectedPassword !== password) {
      return null;
    }

    if (expectedRole && user.role !== expectedRole) {
      throw new Error(`Akun ini terdaftar sebagai ${user.role}.`);
    }
    this.setCurrentUser(user);
    this.notifyUpdate();
    return user;
  }

  public registerCustomer(params: {
    name: string;
    phone: string;
    email: string;
    password?: string;
    address?: string;
    motorcycle: {
      brand: string;
      model: string;
      year: number;
      plateNumber: string;
      color?: string;
      currentKm?: number;
    };
  }): { user: User; motorcycle: Motorcycle } {
    const users = this.getUsers();
    const existing = users.find(
      (u) => u.email.toLowerCase() === params.email.toLowerCase()
    );
    if (existing) {
      throw new Error('Email sudah terdaftar. Silakan gunakan email lain atau login.');
    }

    const uid = auth.currentUser?.uid;
    const userId = uid || `usr-cust-${Date.now()}`;

    const newUser: User = {
      id: userId,
      uid,
      role: 'customer',
      name: params.name,
      phone: params.phone,
      email: params.email,
      address: params.address || 'Jakarta',
      avatar:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    this.set(STORAGE_KEYS.USERS, users);
    this.persistSet('users', newUser.id, stripPasswordFromUser(newUser), OperationType.CREATE);

    const motorcycles = this.getMotorcycles();
    const newMotorcycle: Motorcycle = {
      id: `moto-${Date.now()}`,
      userId: newUser.id,
      brand: params.motorcycle.brand,
      model: params.motorcycle.model,
      year: params.motorcycle.year,
      plateNumber: params.motorcycle.plateNumber.toUpperCase(),
      color: params.motorcycle.color || 'Standar',
      currentKm: params.motorcycle.currentKm || 5000,
      lastServiceDate: new Date().toISOString().split('T')[0],
      lastServiceKm: params.motorcycle.currentKm || 5000,
    };

    motorcycles.push(newMotorcycle);
    this.set(STORAGE_KEYS.MOTORCYCLES, motorcycles);
    this.persistSet(
      'motorcycles',
      newMotorcycle.id,
      newMotorcycle as unknown as Record<string, unknown>,
      OperationType.CREATE
    );

    this.setCurrentUser(newUser);
    return { user: newUser, motorcycle: newMotorcycle };
  }

  // Admin User Management: Add new user (teknisi, kasir, admin, owner, customer)
  public addUser(userData: {
    role: UserRole;
    name: string;
    phone: string;
    email: string;
    password?: string;
    specialization?: string;
    address?: string;
    avatar?: string;
  }): User {
    const users = this.getUsers();
    const existing = users.find(
      (u) => u.email.toLowerCase() === userData.email.toLowerCase()
    );
    if (existing) {
      throw new Error(`Email "${userData.email}" sudah terdaftar dalam sistem.`);
    }

    const defaultAvatars: Record<string, string> = {
      teknisi:
        'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80',
      kasir:
        'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
      admin:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      owner:
        'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
      customer:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    };

    const newUser: User = {
      id: `usr-${userData.role}-${Date.now()}`,
      role: userData.role,
      name: userData.name.trim(),
      phone: userData.phone.trim(),
      email: userData.email.trim(),
      specialization:
        userData.specialization ||
        (userData.role === 'teknisi'
          ? 'Mekanik Servis Motor'
          : userData.role === 'kasir'
          ? 'Kasir Billing'
          : ''),
      address: userData.address || 'Jakarta',
      avatar:
        userData.avatar || defaultAvatars[userData.role] || defaultAvatars.customer,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    this.set(STORAGE_KEYS.USERS, users);
    this.persistSet('users', newUser.id, stripPasswordFromUser(newUser), OperationType.CREATE);
    return newUser;
  }

  public updateUser(id: string, updates: Partial<User>): User | null {
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return null;

    const allowedKeys = [
      'name',
      'phone',
      'role',
      'specialization',
      'address',
      'avatar',
      'uid',
    ] as const;
    const safeUpdates: Record<string, unknown> = {};
    for (const key of allowedKeys) {
      if (updates[key] !== undefined) {
        safeUpdates[key] = updates[key];
      }
    }

    users[idx] = { ...users[idx], ...safeUpdates } as User;
    this.set(STORAGE_KEYS.USERS, users);
    this.persistUpdate('users', id, safeUpdates);

    // Sync /staff/{uid} role grant if this user has a Firebase UID
    const targetUid = users[idx].uid || (id.startsWith('usr-') ? undefined : id);
    if (updates.role !== undefined && targetUid) {
      if (updates.role === 'customer') {
        this.persistDelete('staff', targetUid);
      } else {
        this.persistSet(
          'staff',
          targetUid,
          {
            uid: targetUid,
            email: users[idx].email,
            role: updates.role,
            createdAt: users[idx].createdAt || new Date().toISOString(),
          },
          OperationType.WRITE
        );
      }
    }

    const active = this.getCurrentUser();
    if (active && active.id === id) {
      this.setCurrentUser(users[idx]);
    }

    return users[idx];
  }

  public deleteUser(id: string): boolean {
    const users = this.getUsers();
    const target = users.find((u) => u.id === id);
    const filtered = users.filter((u) => u.id !== id);
    if (filtered.length !== users.length) {
      this.set(STORAGE_KEYS.USERS, filtered);
      this.persistDelete('users', id);
      const targetUid = target?.uid || (id.startsWith('usr-') ? undefined : id);
      if (targetUid && targetUid !== auth.currentUser?.uid) {
        this.persistDelete('staff', targetUid);
      }
      return true;
    }
    return false;
  }

  // --- MOTORCYCLES ---
  public getMotorcycles(): Motorcycle[] {
    return this.get<Motorcycle[]>(STORAGE_KEYS.MOTORCYCLES, []);
  }

  public getMotorcyclesByUserId(userId: string): Motorcycle[] {
    return this.getMotorcycles().filter((m) => m.userId === userId);
  }

  public getMotorcycleById(id: string): Motorcycle | undefined {
    return this.getMotorcycles().find((m) => m.id === id);
  }

  public addMotorcycle(motorcycle: Omit<Motorcycle, 'id'>): Motorcycle {
    const list = this.getMotorcycles();
    const newMoto: Motorcycle = {
      ...motorcycle,
      id: `moto-${Date.now()}`,
      plateNumber: motorcycle.plateNumber.toUpperCase(),
    };
    list.push(newMoto);
    this.set(STORAGE_KEYS.MOTORCYCLES, list);
    this.persistSet(
      'motorcycles',
      newMoto.id,
      newMoto as unknown as Record<string, unknown>,
      OperationType.CREATE
    );
    return newMoto;
  }

  public updateMotorcycleKm(id: string, newKm: number): void {
    const list = this.getMotorcycles();
    const index = list.findIndex((m) => m.id === id);
    if (index !== -1) {
      list[index].currentKm = newKm;
      this.set(STORAGE_KEYS.MOTORCYCLES, list);
      this.persistUpdate('motorcycles', id, { currentKm: newKm });
    }
  }

  // --- BOOKINGS ---
  public getBookings(): Booking[] {
    return this.get<Booking[]>(STORAGE_KEYS.BOOKINGS, []);
  }

  public getBookingsByUserId(userId: string): Booking[] {
    return this.getBookings().filter((b) => b.userId === userId);
  }

  public createBooking(data: {
    userId: string;
    motorcycleId: string;
    serviceType: string;
    complaint: string;
    scheduledDate: string;
    scheduledTime: string;
  }): Booking {
    if (this.isDateFull(data.scheduledDate)) {
      throw new Error(
        `Antrean pada tanggal ${data.scheduledDate} sudah PENUH (Limit ${this.getDailyQueueLimit()} antrean motor per hari telah tercapai). Silakan pilih tanggal lain yang masih tersedia.`
      );
    }

    const bookings = this.getBookings();
    const codeNumber = bookings.length + 1;
    const newBooking: Booking = {
      id: `bkg-${Date.now()}`,
      bookingCode: `PBH-${new Date().getFullYear()}-${String(codeNumber).padStart(3, '0')}`,
      userId: data.userId,
      motorcycleId: data.motorcycleId,
      serviceType: data.serviceType,
      complaint: data.complaint.trim(),
      scheduledDate: data.scheduledDate,
      scheduledTime: data.scheduledTime,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    bookings.unshift(newBooking);
    this.set(STORAGE_KEYS.BOOKINGS, bookings);

    const motoInFlight = this.inFlightWrites.get(`motorcycles/${data.motorcycleId}`);
    if (motoInFlight && auth.currentUser) {
      const path = `bookings/${newBooking.id}`;
      this.trackWrite(
        path,
        motoInFlight
          .then(() => setDoc(doc(db, 'bookings', newBooking.id), cleanForFirestore(newBooking)))
          .catch((err) => handleFirestoreError(err, OperationType.CREATE, path))
      );
    } else {
      this.persistSet(
        'bookings',
        newBooking.id,
        newBooking as unknown as Record<string, unknown>,
        OperationType.CREATE
      );
    }

    return newBooking;
  }

  public updateBookingStatus(
    bookingId: string,
    status: BookingStatus,
    options?: {
      pitAssigned?: string;
      mechanicName?: string;
      adminNote?: string;
      rejectionReason?: string;
    }
  ): Booking | null {
    const bookings = this.getBookings();
    const idx = bookings.findIndex((b) => b.id === bookingId);
    if (idx === -1) return null;

    const updates: Record<string, unknown> = { status };
    bookings[idx].status = status;
    if (options?.pitAssigned) {
      bookings[idx].pitAssigned = options.pitAssigned;
      updates.pitAssigned = options.pitAssigned;
    }
    if (options?.mechanicName) {
      bookings[idx].mechanicName = options.mechanicName;
      updates.mechanicName = options.mechanicName;
    }
    if (options?.adminNote) {
      bookings[idx].adminNote = options.adminNote;
      updates.adminNote = options.adminNote;
    }
    if (options?.rejectionReason) {
      bookings[idx].rejectionReason = options.rejectionReason;
      updates.rejectionReason = options.rejectionReason;
    }

    this.set(STORAGE_KEYS.BOOKINGS, bookings);
    this.persistUpdate('bookings', bookingId, updates);

    if (status === 'confirmed') {
      const b = bookings[idx];
      const jobs = this.getServiceJobs();
      const existingJob = jobs.find((j) => j.bookingId === b.id);
      if (!existingJob) {
        this.createServiceJob({
          bookingId: b.id,
          userId: b.userId,
          motorcycleId: b.motorcycleId,
          bayNumber: options?.pitAssigned?.includes('1')
            ? 1
            : options?.pitAssigned?.includes('2')
            ? 2
            : 3,
          mechanicName: options?.mechanicName || 'Mekanik Bertugas',
          serviceFee: 75000,
          notes: b.complaint,
        });
      }
    }

    return bookings[idx];
  }

  // --- SERVICE JOBS (WORKSHOP REALTIME PROGRESS) ---
  public getServiceJobs(): ServiceJob[] {
    return this.get<ServiceJob[]>(STORAGE_KEYS.JOBS, []);
  }

  public getJobById(id: string): ServiceJob | undefined {
    return this.getServiceJobs().find((j) => j.id === id);
  }

  public getJobsByUserId(userId: string): ServiceJob[] {
    return this.getServiceJobs().filter((j) => j.userId === userId);
  }

  public getActiveJobForMotorcycle(motorcycleId: string): ServiceJob | undefined {
    return this.getServiceJobs().find(
      (j) => j.motorcycleId === motorcycleId && j.currentStatus !== 'Bisa Diambil'
    );
  }

  public createServiceJob(params: {
    bookingId?: string;
    userId: string;
    motorcycleId: string;
    bayNumber?: number;
    mechanicName?: string;
    serviceFee?: number;
    notes?: string;
  }): ServiceJob {
    const jobs = this.getServiceJobs();
    const newJob: ServiceJob = {
      id: `job-${Date.now()}`,
      ...(params.bookingId ? { bookingId: params.bookingId } : {}),
      userId: params.userId,
      motorcycleId: params.motorcycleId,
      currentStatus: 'Menunggu Antrean',
      statusHistory: [
        {
          status: 'Menunggu Antrean',
          timestamp: new Date().toISOString(),
          note: params.notes || 'Kendaraan siap di area bengkel',
          updatedBy: 'Sistem Admin',
        },
      ],
      partsUsed: [],
      serviceFee: params.serviceFee || 75000,
      totalCost: params.serviceFee || 75000,
      mechanicNotes: params.notes || '',
      bayNumber: params.bayNumber || 1,
      mechanicName: params.mechanicName || 'Mekanik PBHTech',
      estimatedCompletionTime: '2 Jam',
      isPaid: false,
      startedAt: new Date().toISOString(),
    };

    jobs.unshift(newJob);
    this.set(STORAGE_KEYS.JOBS, jobs);
    this.persistSet(
      'serviceJobs',
      newJob.id,
      newJob as unknown as Record<string, unknown>,
      OperationType.CREATE
    );
    return newJob;
  }

  public updateJobStatus(
    jobId: string,
    newStatus: ServiceStatus,
    note?: string,
    updatedBy: string = 'Admin Workshop'
  ): ServiceJob | null {
    const jobs = this.getServiceJobs();
    const idx = jobs.findIndex((j) => j.id === jobId);
    if (idx === -1) return null;

    const job = jobs[idx];
    job.currentStatus = newStatus;
    job.statusHistory.push({
      status: newStatus,
      timestamp: new Date().toISOString(),
      note: note || `Status diperbarui menjadi ${newStatus}`,
      updatedBy,
    });

    const updates: Record<string, unknown> = {
      currentStatus: job.currentStatus,
      statusHistory: job.statusHistory,
    };

    if (newStatus === 'Selesai' || newStatus === 'Bisa Diambil') {
      job.completedAt = new Date().toISOString();
      updates.completedAt = job.completedAt;

      const moto = this.getMotorcycleById(job.motorcycleId);
      if (moto) {
        const lastServiceDate = new Date().toISOString().split('T')[0];
        const lastServiceKm = moto.currentKm;
        moto.lastServiceDate = lastServiceDate;
        moto.lastServiceKm = lastServiceKm;
        const motos = this.getMotorcycles();
        const mIdx = motos.findIndex((m) => m.id === moto.id);
        if (mIdx !== -1) {
          motos[mIdx] = moto;
          this.set(STORAGE_KEYS.MOTORCYCLES, motos);
          this.persistUpdate('motorcycles', moto.id, {
            lastServiceDate,
            lastServiceKm,
          });
        }
      }
    }

    this.set(STORAGE_KEYS.JOBS, jobs);
    this.persistUpdate('serviceJobs', jobId, updates);
    return job;
  }

  public addPartToJob(
    jobId: string,
    partId: string,
    quantity: number = 1
  ): ServiceJob | null {
    const jobs = this.getServiceJobs();
    const jIdx = jobs.findIndex((j) => j.id === jobId);
    if (jIdx === -1) return null;

    const spareparts = this.getSpareparts();
    const pIdx = spareparts.findIndex((p) => p.id === partId);
    if (pIdx === -1) return null;

    const part = spareparts[pIdx];
    if (part.stock < quantity) {
      throw new Error(`Stok ${part.name} tidak mencukupi (sisa ${part.stock})`);
    }

    part.stock -= quantity;
    this.set(STORAGE_KEYS.SPAREPARTS, spareparts);
    this.persistUpdate('spareparts', part.id, { stock: part.stock });

    const job = jobs[jIdx];
    const existingPartIdx = job.partsUsed.findIndex((p) => p.partId === partId);
    if (existingPartIdx !== -1) {
      job.partsUsed[existingPartIdx].quantity += quantity;
    } else {
      job.partsUsed.push({
        partId: part.id,
        partName: part.name,
        price: part.price,
        quantity,
      });
    }

    const partsTotal = job.partsUsed.reduce(
      (sum, p) => sum + p.price * p.quantity,
      0
    );
    job.totalCost = job.serviceFee + partsTotal;

    this.set(STORAGE_KEYS.JOBS, jobs);
    this.persistUpdate('serviceJobs', jobId, {
      partsUsed: job.partsUsed,
      totalCost: job.totalCost,
    });
    return job;
  }

  public removePartFromJob(jobId: string, partId: string): ServiceJob | null {
    const jobs = this.getServiceJobs();
    const jIdx = jobs.findIndex((j) => j.id === jobId);
    if (jIdx === -1) return null;

    const job = jobs[jIdx];
    const partIdx = job.partsUsed.findIndex((p) => p.partId === partId);
    if (partIdx === -1) return job;

    const removed = job.partsUsed[partIdx];
    const spareparts = this.getSpareparts();
    const sp = spareparts.find((p) => p.id === partId);
    if (sp) {
      sp.stock += removed.quantity;
      this.set(STORAGE_KEYS.SPAREPARTS, spareparts);
      this.persistUpdate('spareparts', sp.id, { stock: sp.stock });
    }

    job.partsUsed.splice(partIdx, 1);
    const partsTotal = job.partsUsed.reduce(
      (sum, p) => sum + p.price * p.quantity,
      0
    );
    job.totalCost = job.serviceFee + partsTotal;

    this.set(STORAGE_KEYS.JOBS, jobs);
    this.persistUpdate('serviceJobs', jobId, {
      partsUsed: job.partsUsed,
      totalCost: job.totalCost,
    });
    return job;
  }

  public updateJobMechanicDetails(
    jobId: string,
    details: {
      mechanicNotes?: string;
      serviceFee?: number;
      estimatedCompletionTime?: string;
      bayNumber?: number;
      isPaid?: boolean;
      paymentMethod?: 'Tunai' | 'QRIS' | 'Transfer Bank' | 'Kartu Debit';
    }
  ): ServiceJob | null {
    const jobs = this.getServiceJobs();
    const idx = jobs.findIndex((j) => j.id === jobId);
    if (idx === -1) return null;

    const job = jobs[idx];
    const updates: Record<string, unknown> = {};

    if (details.mechanicNotes !== undefined) {
      job.mechanicNotes = details.mechanicNotes;
      updates.mechanicNotes = details.mechanicNotes;
    }
    if (details.serviceFee !== undefined) {
      job.serviceFee = details.serviceFee;
      const partsTotal = job.partsUsed.reduce(
        (sum, p) => sum + p.price * p.quantity,
        0
      );
      job.totalCost = job.serviceFee + partsTotal;
      updates.serviceFee = job.serviceFee;
      updates.totalCost = job.totalCost;
    }
    if (details.estimatedCompletionTime !== undefined) {
      job.estimatedCompletionTime = details.estimatedCompletionTime;
      updates.estimatedCompletionTime = details.estimatedCompletionTime;
    }
    if (details.bayNumber !== undefined) {
      job.bayNumber = details.bayNumber;
      updates.bayNumber = details.bayNumber;
    }
    if (details.isPaid !== undefined) {
      job.isPaid = details.isPaid;
      updates.isPaid = details.isPaid;
    }
    if (details.paymentMethod !== undefined) {
      job.paymentMethod = details.paymentMethod;
      updates.paymentMethod = details.paymentMethod;
    }

    this.set(STORAGE_KEYS.JOBS, jobs);
    this.persistUpdate('serviceJobs', jobId, updates);
    return job;
  }

  // Mechanic: Confirm service completion and send job directly to Cashier
  public sendJobToCashier(
    jobId: string,
    params: {
      mechanicName: string;
      notes?: string;
      serviceFee?: number;
    }
  ): ServiceJob | null {
    const jobs = this.getServiceJobs();
    const idx = jobs.findIndex((j) => j.id === jobId);
    if (idx === -1) return null;

    const job = jobs[idx];
    job.currentStatus = 'Selesai';
    job.completedAt = new Date().toISOString();
    if (params.mechanicName) job.mechanicName = params.mechanicName;
    if (params.notes) job.mechanicNotes = params.notes;
    if (params.serviceFee !== undefined) {
      job.serviceFee = params.serviceFee;
      const partsTotal = job.partsUsed.reduce(
        (sum, p) => sum + p.price * p.quantity,
        0
      );
      job.totalCost = job.serviceFee + partsTotal;
    }

    job.statusHistory.push({
      status: 'Selesai',
      timestamp: new Date().toISOString(),
      note:
        params.notes ||
        `Pengerjaan servis telah diselesaikan oleh Teknisi ${params.mechanicName} dan dikirim ke Kasir untuk billing pembayaran`,
      updatedBy: `Teknisi ${params.mechanicName}`,
    });

    const moto = this.getMotorcycleById(job.motorcycleId);
    if (moto) {
      const lastServiceDate = new Date().toISOString().split('T')[0];
      const lastServiceKm = moto.currentKm;
      moto.lastServiceDate = lastServiceDate;
      moto.lastServiceKm = lastServiceKm;
      const motos = this.getMotorcycles();
      const mIdx = motos.findIndex((m) => m.id === moto.id);
      if (mIdx !== -1) {
        motos[mIdx] = moto;
        this.set(STORAGE_KEYS.MOTORCYCLES, motos);
        this.persistUpdate('motorcycles', moto.id, {
          lastServiceDate,
          lastServiceKm,
        });
      }
    }

    this.set(STORAGE_KEYS.JOBS, jobs);
    this.persistUpdate('serviceJobs', jobId, {
      currentStatus: job.currentStatus,
      completedAt: job.completedAt,
      mechanicName: job.mechanicName,
      mechanicNotes: job.mechanicNotes,
      serviceFee: job.serviceFee,
      totalCost: job.totalCost,
      statusHistory: job.statusHistory,
    });
    return job;
  }

  // Cashier: Process payment for completed job
  public processPayment(
    jobId: string,
    params: {
      paymentMethod: 'Tunai' | 'QRIS' | 'Transfer Bank' | 'Kartu Debit';
      cashierName: string;
      cashierId?: string;
      discount?: number;
      notes?: string;
    }
  ): ServiceJob | null {
    const jobs = this.getServiceJobs();
    const idx = jobs.findIndex((j) => j.id === jobId);
    if (idx === -1) return null;

    const job = jobs[idx];
    const discount = params.discount || 0;
    const finalTotal = Math.max(0, job.totalCost - discount);

    job.isPaid = true;
    job.paymentMethod = params.paymentMethod;
    job.cashierName = params.cashierName;
    if (params.cashierId) job.cashierId = params.cashierId;
    job.paidAt = new Date().toISOString();
    job.discount = discount;
    job.totalCost = finalTotal;
    job.currentStatus = 'Bisa Diambil';
    job.invoiceNumber = `INV-PBH-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(idx + 1).padStart(3, '0')}`;

    job.statusHistory.push({
      status: 'Bisa Diambil',
      timestamp: new Date().toISOString(),
      note: `Lunas via ${params.paymentMethod} oleh Kasir ${params.cashierName}${params.notes ? ` (${params.notes})` : ''}`,
      updatedBy: `Kasir ${params.cashierName}`,
    });

    this.set(STORAGE_KEYS.JOBS, jobs);
    this.persistUpdate('serviceJobs', jobId, {
      isPaid: job.isPaid,
      paymentMethod: job.paymentMethod,
      cashierName: job.cashierName,
      ...(job.cashierId ? { cashierId: job.cashierId } : {}),
      paidAt: job.paidAt,
      discount: job.discount,
      totalCost: job.totalCost,
      currentStatus: job.currentStatus,
      invoiceNumber: job.invoiceNumber,
      statusHistory: job.statusHistory,
    });
    return job;
  }

  // Technician: Update work order status, diagnostics, and Bay
  public updateTechnicianWork(
    jobId: string,
    params: {
      status: ServiceStatus;
      mechanicNotes?: string;
      bayNumber?: number;
      mechanicName?: string;
      estimatedCompletionTime?: string;
    }
  ): ServiceJob | null {
    const jobs = this.getServiceJobs();
    const idx = jobs.findIndex((j) => j.id === jobId);
    if (idx === -1) return null;

    const job = jobs[idx];
    const oldStatus = job.currentStatus;
    job.currentStatus = params.status;

    const updates: Record<string, unknown> = {
      currentStatus: params.status,
    };

    if (params.mechanicNotes !== undefined) {
      job.mechanicNotes = params.mechanicNotes;
      updates.mechanicNotes = params.mechanicNotes;
    }
    if (params.bayNumber !== undefined) {
      job.bayNumber = params.bayNumber;
      updates.bayNumber = params.bayNumber;
    }
    if (params.mechanicName !== undefined) {
      job.mechanicName = params.mechanicName;
      updates.mechanicName = params.mechanicName;
    }
    if (params.estimatedCompletionTime !== undefined) {
      job.estimatedCompletionTime = params.estimatedCompletionTime;
      updates.estimatedCompletionTime = params.estimatedCompletionTime;
    }

    if (oldStatus !== params.status) {
      job.statusHistory.push({
        status: params.status,
        timestamp: new Date().toISOString(),
        note: params.mechanicNotes || `Status pengerjaan diubah menjadi ${params.status}`,
        updatedBy: params.mechanicName || 'Teknisi Pit',
      });
      updates.statusHistory = job.statusHistory;
    }

    if (params.status === 'Selesai') {
      job.completedAt = new Date().toISOString();
      updates.completedAt = job.completedAt;
      const moto = this.getMotorcycleById(job.motorcycleId);
      if (moto) {
        const lastServiceDate = new Date().toISOString().split('T')[0];
        const lastServiceKm = moto.currentKm;
        moto.lastServiceDate = lastServiceDate;
        moto.lastServiceKm = lastServiceKm;
        const motos = this.getMotorcycles();
        const mIdx = motos.findIndex((m) => m.id === moto.id);
        if (mIdx !== -1) {
          motos[mIdx] = moto;
          this.set(STORAGE_KEYS.MOTORCYCLES, motos);
          this.persistUpdate('motorcycles', moto.id, {
            lastServiceDate,
            lastServiceKm,
          });
        }
      }
    }

    this.set(STORAGE_KEYS.JOBS, jobs);
    this.persistUpdate('serviceJobs', jobId, updates);
    return job;
  }

  // --- SPAREPARTS CRUD ---
  public getSpareparts(): Sparepart[] {
    return this.get<Sparepart[]>(STORAGE_KEYS.SPAREPARTS, INITIAL_SPAREPARTS);
  }

  public addSparepart(part: Omit<Sparepart, 'id'>): Sparepart {
    const list = this.getSpareparts();
    const newPart: Sparepart = {
      ...part,
      id: `prt-${Date.now()}`,
    };
    list.unshift(newPart);
    this.set(STORAGE_KEYS.SPAREPARTS, list);
    this.persistSet(
      'spareparts',
      newPart.id,
      newPart as unknown as Record<string, unknown>,
      OperationType.CREATE
    );
    return newPart;
  }

  public updateSparepart(id: string, updates: Partial<Sparepart>): Sparepart | null {
    const list = this.getSpareparts();
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) return null;

    const allowedKeys = [
      'sku',
      'name',
      'category',
      'compatibleModels',
      'price',
      'stock',
      'minStock',
      'imageUrl',
      'description',
      'brand',
    ] as const;
    const safeUpdates: Record<string, unknown> = {};
    for (const key of allowedKeys) {
      if (updates[key] !== undefined) {
        safeUpdates[key] = updates[key];
      }
    }

    list[idx] = { ...list[idx], ...safeUpdates } as Sparepart;
    this.set(STORAGE_KEYS.SPAREPARTS, list);
    this.persistUpdate('spareparts', id, safeUpdates);
    return list[idx];
  }

  public updateSparepartStock(id: string, delta: number): Sparepart | null {
    const list = this.getSpareparts();
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) return null;

    const newStock = Math.max(0, list[idx].stock + delta);
    list[idx].stock = newStock;
    this.set(STORAGE_KEYS.SPAREPARTS, list);
    this.persistUpdate('spareparts', id, { stock: newStock });
    return list[idx];
  }

  public deleteSparepart(id: string): boolean {
    const list = this.getSpareparts();
    const filtered = list.filter((p) => p.id !== id);
    if (filtered.length !== list.length) {
      this.set(STORAGE_KEYS.SPAREPARTS, filtered);
      this.persistDelete('spareparts', id);
      return true;
    }
    return false;
  }

  // --- SERVICE REMINDER CALCULATION ---
  public calculateRemindersForUser(userId: string): ServiceReminder[] {
    const motorcycles = this.getMotorcyclesByUserId(userId);
    const reminders: ServiceReminder[] = [];
    const now = new Date();

    for (const moto of motorcycles) {
      const lastKm = moto.lastServiceKm || moto.currentKm;
      const targetKm = lastKm + 2500;
      const kmRemaining = targetKm - moto.currentKm;

      let lastDate = new Date();
      if (moto.lastServiceDate) {
        lastDate = new Date(moto.lastServiceDate);
      } else {
        lastDate.setMonth(now.getMonth() - 2);
      }

      const dueDate = new Date(lastDate);
      dueDate.setMonth(dueDate.getMonth() + 3);

      const diffTime = dueDate.getTime() - now.getTime();
      const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      const isDue = daysRemaining <= 7 || kmRemaining <= 200;

      reminders.push({
        id: `rem-${moto.id}`,
        motorcycleId: moto.id,
        userId: moto.userId,
        serviceType: 'Service Rutin Berkala & Ganti Oli Mesin',
        dueDate: dueDate.toISOString().split('T')[0],
        dueKm: targetKm,
        currentKm: moto.currentKm,
        isDue,
        daysRemaining,
        kmRemaining,
        recommendedAction: isDue
          ? 'Sudah saatnya melakukan Tune Up & Ganti Oli untuk menjaga performa optimal mesin.'
          : 'Kondisi mesin terpantau prima. Pastikan rutin cek tekanan ban dan oli berkala.',
      });
    }

    return reminders;
  }
}

export const workshopService = new WorkshopService();
workshopService.init();
