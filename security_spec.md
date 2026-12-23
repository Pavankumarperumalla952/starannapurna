# Security Spec — Star Annapurna Shared Customer & Admin Firestore Database

## 1. Data Invariants
- Every order (`orders/{orderId}`) must belong to an authenticated, email-verified user (`ownerId == request.auth.uid`).
- New orders always start with `status == 'Placed'`, `refundStatus == 'None'`, `cancelledAt == null`, and server timestamps (`request.time`).
- Customers may read/list **only their own orders and reservations**; admins (verified email `pavankumarperumalla952@gmail.com` or UID in `/admins/{uid}`) may read/list all orders, reservations, and notifications.
- Customers may cancel an order **only** while `existing().status` is `'Placed'` or `'Confirmed'` (before `'Preparing'`).
- Order cancellation enforces exact refund rules:
  - `'Online Payment'` → `paymentStatus == 'Refund Initiated'`, `refundStatus == 'Pending'`.
  - `'Cash on Delivery'` → `paymentStatus == 'Void'`, `refundStatus == 'None'`.
- Duplicate order or reservation cancellation is impossible via Firestore `runTransaction` and security rules (`existing().status` guard + unique `/adminNotifications/{docId}` creation).
- Order cancellation and reservation cancellation each atomically create `/adminNotifications/{docId}` in the same transaction, enforced by `existsAfter` / `getAfter`.
- Cancelled orders and cancelled reservations cannot be re-opened or modified by customers (terminal state locking). Deletion of orders, reservations, and notifications is disabled (`allow delete: if false`) to preserve history.
- Only admins may create, update, or delete `/menuCategories/{categoryId}` and `/menuItems/{itemId}`. Customers and unauthenticated visitors have public read-only access to the menu catalog.
- Creating a menu item enforces referential integrity via `existsAfter(/databases/$(database)/documents/menuCategories/$(incoming().categoryId))`.
- `/appMeta/menuSeed` is a one-time immutable sentinel (`create` only by admin, `update`/`delete` forbidden) so initial seeding never overwrites later Admin Panel edits.

## 2. Adversarial Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated order create**: Missing `request.auth`.
2. **Spoofed ownerId on create**: `ownerId: "victim-uid"` when caller is `"attacker-uid"`.
3. **Self-assigned refund on create**: `refundStatus: "Refunded"` or `status: "Cancelled"` on initial order creation.
4. **Shadow field injection**: Adding `isVerified: true` or `discount: 999` on create or update for orders, reservations, categories, or menu items.
5. **Cancel order already in Preparing**: Updating `status: "Cancelled"` when `existing().status == "Preparing"`.
6. **Duplicate cancellation**: Updating `status: "Cancelled"` when `existing().status == "Cancelled"` (orders or reservations).
7. **COD refund fraud**: Cancelling a `"Cash on Delivery"` order with `refundStatus: "Pending"`.
8. **Online refund bypass**: Cancelling an `"Online Payment"` order with `refundStatus: "Refunded"` (only `"Pending"` allowed).
9. **Missing admin notification on cancel**: Cancelling an order or reservation without creating `/adminNotifications/{docId}` atomically in the same transaction.
10. **Non-admin reading another customer's order or reservation (PII leak)**: `get` or unscoped `list` on `/orders` or `/reservations` without `ownerId == request.auth.uid`.
11. **Client timestamp forgery**: Setting `createdAt`, `updatedAt`, `cancelledAt`, or `seededAt` to a past/future timestamp instead of `request.time`.
12. **Customer writing menu data or resetting menuSeed**: Any `create`, `update`, or `delete` on `/menuCategories`, `/menuItems`, or `/appMeta/menuSeed` by a non-admin.
13. **Orphaned menu item creation**: Creating `/menuItems/{id}` referencing a non-existent `categoryId`.
14. **Admin email spoofing**: Caller with `email: "pavankumarperumalla952@gmail.com"` and `email_verified: false`.
15. **Re-seeding overwrite attempt**: Admin attempting `update` or `delete` on `/appMeta/menuSeed`.
