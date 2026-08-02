import { storage } from "@/src/utils/storage";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

export type User = {
  id: string;
  email: string;
  full_name: string;
  role: "customer" | "salon_owner" | "admin";
  phone?: string;
  avatar?: string | null;
};

const TOKEN_KEY = "rs_token";
const USER_KEY = "rs_user";

export async function saveAuth(token: string, user: User) {
  await storage.secureSet(TOKEN_KEY, token);
  await storage.setItem(USER_KEY, user as any);
}

export async function loadAuth(): Promise<{ token: string | null; user: User | null }> {
  const [token, user] = await Promise.all([
    storage.secureGet<string>(TOKEN_KEY, null as any),
    storage.getItem<User>(USER_KEY, null as any),
  ]);
  return { token: token || null, user: (user as User) || null };
}

export async function clearAuth() {
  await Promise.all([storage.secureRemove(TOKEN_KEY), storage.removeItem(USER_KEY)]);
}

async function req(path: string, opts: RequestInit = {}, needAuth = false) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts.headers as Record<string, string> || {}),
  };
  if (needAuth) {
    const token = await storage.secureGet<string>(TOKEN_KEY, null as any);
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${BASE}/api${path}`, { ...opts, headers });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const msg = (data && data.detail) || `Request failed (${res.status})`;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return data;
}

export const api = {
  register: (b: { email: string; password: string; full_name: string; role: string; phone?: string }) =>
    req("/auth/register", { method: "POST", body: JSON.stringify(b) }),
  login: (b: { email: string; password: string }) =>
    req("/auth/login", { method: "POST", body: JSON.stringify(b) }),
  me: () => req("/auth/me", {}, true),

  seed: () => req("/seed", { method: "POST" }),

  listSalons: (q?: string) => req(`/salons${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  getSalon: (id: string) => req(`/salons/${id}`),
  listServices: (salonId: string) => req(`/salons/${salonId}/services`),
  getService: (serviceId: string) => req(`/services/${serviceId}`),
  listCategories: (salonId: string) => req(`/salons/${salonId}/categories`),
  listReviews: (salonId: string) => req(`/salons/${salonId}/reviews`),

  mySalon: () => req("/salons/mine/current", {}, true),
  updateMySalon: (b: any) => req("/salons/mine/current", { method: "PUT", body: JSON.stringify(b) }, true),
  createCategory: (b: any) => req("/salons/mine/categories", { method: "POST", body: JSON.stringify(b) }, true),
  deleteCategory: (id: string) => req(`/salons/mine/categories/${id}`, { method: "DELETE" }, true),
  createService: (b: any) => req("/salons/mine/services", { method: "POST", body: JSON.stringify(b) }, true),
  updateService: (id: string, b: any) => req(`/salons/mine/services/${id}`, { method: "PUT", body: JSON.stringify(b) }, true),
  deleteService: (id: string) => req(`/salons/mine/services/${id}`, { method: "DELETE" }, true),

  createBooking: (b: any) => req("/bookings", { method: "POST", body: JSON.stringify(b) }, true),
  customerBookings: () => req("/bookings/customer", {}, true),
  ownerBookings: () => req("/bookings/owner", {}, true),
  updateBookingStatus: (id: string, status: string) =>
    req(`/bookings/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) }, true),

  createReview: (b: any) => req("/reviews", { method: "POST", body: JSON.stringify(b) }, true),

  notifications: () => req("/notifications", {}, true),
  markNotifRead: (id: string) => req(`/notifications/${id}/read`, { method: "PUT" }, true),

  checkout: (bookingId: string) =>
    req("/payments/checkout", { method: "POST", body: JSON.stringify({ booking_id: bookingId }) }, true),
  devConfirm: (bookingId: string) =>
    req(`/payments/dev-confirm/${bookingId}`, { method: "POST" }, true),
  verifyPayment: (bookingId: string) =>
    req(`/payments/verify/${bookingId}`, { method: "POST" }, true),

  ownerDashboard: () => req("/dashboard/owner", {}, true),
  ownerTransactions: () => req("/transactions/owner", {}, true),
};
