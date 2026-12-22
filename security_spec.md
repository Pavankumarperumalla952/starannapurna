# Security Spec — Star Annapurna Order Cancellation & Admin Dashboard

## 1. Data Invariants
- Every order (`orders/{orderId}`) must belong to an authenticated, email-verified user (`ownerId == request.auth.uid`).
- New orders always start with `status == 'Placed'`, `refundStatus == 'None'`, `cancelledAt == null`, and server timestamps (`request.time`).
- Customers may read/list **only their own orders**; admins (verified email `pavankumarperumalla952@gmail.com` or UID in `/admins/{uid}`) may read/list all orders and notifications.
- Customers may cancel an order **only** while `existing().status` is `'Placed'` or `'Confirmed'` (before `'Preparing'`).
- Cancellation enforces exact refund rules:
  - `'Online Payment'` → `paymentStatus == 'Refund Initiated'`, `refundStatus == 'Pending'`.
  - `'Cash on Delivery'` → `paymentStatus == 'Void'`, `refundStatus == 'None'`.
- Duplicate cancellation is impossible both via Firestore `runTransaction` and security rules (`existing().status in ['Placed', 'Confirmed']` + unique `/adminNotifications/{orderId}` doc creation).
- Order cancellation atomically creates `/adminNotifications/{orderId}` in the same transaction, enforced by `existsAfter` / `getAfter`.
- Cancelled orders cannot be re-opened or modified by customers (terminal state locking). Order deletion is disabled to preserve history.
- Only admins may modify `status` progression (`Placed` → `Confirmed` → `Preparing` → `Ready` → `Completed`), advance online `refundStatus` (`Pending` → `Processing` → `Refunded`), or acknowledge notifications.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated order create**: Missing `request.auth`.
2. **Spoofed ownerId on create**: `ownerId: "victim-uid"` when caller is `"attacker-uid"`.
3. **Self-assigned refund on create**: `refundStatus: "Refunded"` or `status: "Cancelled"` on initial order creation.
4. **Shadow field injection**: Adding `isVerified: true` or `discount: 999` on create or update.
5. **Cancel order already in Preparing**: Updating `status: "Cancelled"` when `existing().status == "Preparing"`.
6. **Duplicate cancellation**: Updating `status: "Cancelled"` when `existing().status == "Cancelled"`.
7. **COD refund fraud**: Cancelling a `"Cash on Delivery"` order with `refundStatus: "Pending"`.
8. **Online refund bypass**: Cancelling an `"Online Payment"` order with `refundStatus: "Refunded"` (only `"Pending"` allowed).
9. **Missing admin notification**: Cancelling an order without creating `/adminNotifications/{orderId}` atomically in the same transaction.
10. **Non-admin reading another customer's order (PII leak)**: `get` or unscoped `list` on `/orders` without `ownerId == request.auth.uid`.
11. **Client timestamp forgery**: Setting `cancelledAt` or `updatedAt` to a past/future timestamp instead of `request.time`.
12. **Customer forging admin role or notification**: Writing to `/admins/{uid}` or reading `/adminNotifications` as a non-admin.
