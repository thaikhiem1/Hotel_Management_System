/**
 * Cấu hình môi trường, tài khoản seed (V4__seedAccount.sql & V7__seed_sample_data.sql)
 * và định tuyến khớp hoàn toàn với frontend/src/routes/AppRoutes.jsx.
 */
export const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
export const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8080";
export const API_BASE = `${BACKEND_URL}/api`;

export const ROLES = {
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  RECEPTIONIST: "RECEPTIONIST",
};

export const CREDENTIALS = {
  ADMIN: {
    username: process.env.E2E_ADMIN_USER || "admin",
    password: process.env.E2E_ADMIN_PASS || "123456",
    role: ROLES.ADMIN,
  },
  MANAGER: {
    username: process.env.E2E_MANAGER_USER || "manager",
    password: process.env.E2E_MANAGER_PASS || "123456",
    role: ROLES.MANAGER,
  },
  MANAGER2: {
    username: "manager2",
    password: "123456",
    role: ROLES.MANAGER,
  },
  RECEPTIONIST: {
    username: process.env.E2E_RECEPTIONIST_USER || "receptionist",
    password: process.env.E2E_RECEPTIONIST_PASS || "123456",
    role: ROLES.RECEPTIONIST,
  },
  LETAN01: {
    username: "letan01",
    password: "123456",
    role: ROLES.RECEPTIONIST,
  },
  LETAN02: {
    username: "letan02",
    password: "123456",
    role: ROLES.RECEPTIONIST,
  },
};

export const ROUTES = {
  LOGIN: "/login",
  RESET_PASSWORD: "/reset-password",
  DASHBOARD: "/dashboard",
  BOOKINGS: "/bookings",
  ROOMS: "/rooms",
  ROOM_TYPES: "/roomtypes",
  CUSTOMERS: "/customers",
  INVOICES: "/payments",
  SERVICES: "/services",
  PROFILE: "/profile",
  EMPLOYEES: "/employees",
  REPORTS: "/reports",
  ACCOUNTS: "/accounts",
};
