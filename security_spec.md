# Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Master Auth Gate**: Unauthenticated requests cannot read or write any PII (`users`, `motorcycles`, `bookings`, `serviceJobs`, `staff`). Only verified authenticated sessions (`request.auth != null && request.auth.token.email_verified == true`) may access operational data.
2. **Role Integrity (Anti-Privilege-Escalation)**: Users registering themselves can only create a `users/{userId}` document with `role == 'customer'` and `userId == request.auth.uid`. Non-admin users cannot promote their own `role` or create `/staff/{uid}` records.
3. **Bootstrapped Admin**: `dipxy94@gmail.com` (verified) and verified entries in `/staff/{uid}` with `role in ['admin', 'owner']` act as trusted administrators.
4. **Customer Data Isolation**: Customers can read/create/update ONLY their own `motorcycles` and `bookings`, and read ONLY their own `serviceJobs` (`resource.data.userId == request.auth.uid`).
5. **Terminal State Protection**: Once a `ServiceJob` is paid (`isPaid == true` and `currentStatus == 'Bisa Diambil'`), non-admin writes cannot tamper with payment totals or revert payment state.
6. **Strict Schema & Bounds**: Every document ID matches `^[a-zA-Z0-9_\\-]+$` (<= 128 chars), every string has explicit `.size()` bounds, and every array (`compatibleModels`, `statusHistory`, `partsUsed`) is bounded (`<= 50`).

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated PII Read**: Anonymous read of `/users/usr-cust-1` -> DENIED.
2. **Self-Assigned Admin Role**: Customer `uid-123` creates `/users/uid-123` with `{ role: "admin" }` -> DENIED.
3. **Role Escalation Update**: Customer updates `/users/uid-123` with `{ role: "owner" }` -> DENIED.
4. **Ghost Field Injection**: Customer creates booking with extra field `{ isFree: true }` -> DENIED (`hasOnly` rejects).
5. **Cross-User Motorcycle Hijack**: Customer A reads or creates `/motorcycles/moto-x` with `userId: "customer-B"` -> DENIED.
6. **Cross-User Booking Hijack**: Customer A creates booking with `userId: "customer-B"` -> DENIED.
7. **ID Poisoning**: Creating `/bookings/<2000-char-id>` -> DENIED (`isValidId` rejects).
8. **Oversized String DoS**: Creating booking with 50,000-char `complaint` -> DENIED (`size() <= 1000` rejects).
9. **Unverified Email Spoof**: Request with `email: "dipxy94@gmail.com"` and `email_verified: false` -> DENIED.
10. **Customer Direct Job Cost Tamper**: Customer updates `/serviceJobs/job-1` setting `totalCost: 0, isPaid: true` -> DENIED.
11. **Customer Sparepart Stock Tamper**: Customer updates `/spareparts/prt-1` setting `stock: 999` -> DENIED.
12. **Blanket List Scraping**: Customer runs `getDocs(collection(db, 'bookings'))` without filtering `userId == request.auth.uid` -> DENIED.
