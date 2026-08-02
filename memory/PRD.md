# RuralSalon Management System - PRD

## Overview
Full-stack salon booking marketplace. Customers discover salons, book beauty services, and pay via Stripe. Salon owners manage services, categories, bookings and view revenue.

## Tech Stack
- **Frontend**: Expo React Native (SDK 54), expo-router, TypeScript
- **Backend**: FastAPI, MongoDB (motor), JWT auth (bcrypt)
- **Payments**: Stripe Checkout (hosted) — REAL test keys configured
- **Design**: Editorial Mobile LIGHT — moss green (#2A5741) + warm off-white, Georgia serif + system sans

## Roles
- `customer` — discover salons, book services, pay, review
- `salon_owner` — manage own salon, services, categories, bookings, transactions
- `admin` — reserved (not exposed to public registration)

## Core Flows

### Customer
1. Register/Login → tabs (Home, Bookings, Alerts, Profile)
2. Home: search + category chips + featured salons
3. Salon Details: services / reviews / about tabs
4. Book: date + time picker → review → Stripe Checkout → payment
5. Bookings: view status, retry pending payment
6. Notifications: real-time booking updates

### Salon Owner
1. Register/Login → tabs (Dashboard, Bookings, Services, Profile)
2. Dashboard: KPIs (revenue, appointments), quick actions, upcoming
3. Bookings: filter by status, confirm/cancel/complete
4. Services: CRUD with category selection
5. Categories: CRUD
6. Transactions: paid revenue history

## Backend API (prefix `/api`)
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `POST /seed` (idempotent seed)
- `GET /salons`, `GET /salons/{id}`, `GET /salons/{id}/services|categories|reviews`
- `GET/PUT /salons/mine/current`, `POST/DELETE /salons/mine/categories[/{id}]`
- `POST/PUT/DELETE /salons/mine/services[/{id}]`
- `POST /bookings`, `GET /bookings/customer|owner`, `PUT /bookings/{id}/status`
- `POST /reviews`, `GET /salons/{id}/reviews`
- `GET /notifications`, `PUT /notifications/{id}/read`
- `POST /payments/checkout`, `POST /payments/verify/{id}`
- `POST /stripe/webhook`
- `GET /dashboard/owner`, `GET /transactions/owner`

## Payments
Real Stripe test keys configured. `/payments/checkout` returns a Stripe-hosted Checkout URL that opens in the device browser via `expo-web-browser`. After payment, `/payments/verify/{booking_id}` confirms the session and marks the booking paid. Webhook `/stripe/webhook` provides idempotent fulfillment.

## Seeded Data
- 3 salons, 5 categories × 10 services each = 30 services per salon
- 3 users: customer, 2 salon owners

## Known Limitations
- Web preview (React Native Web) shows the customer app fine; Stripe Checkout opens in a new browser tab in web mode.
- Stripe webhook secret is placeholder — signature verification is skipped in dev mode; fulfillment via `/payments/verify` polling covers this.
