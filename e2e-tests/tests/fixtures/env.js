/**
 * Environment configuration, default test accounts, role matrices,
 * and route definitions aligned with frontend/src/routes/AppRoutes.jsx
 * and frontend/src/utils/permissions.js.
 */

export const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
export const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8080";
export const API_BASE = `${BACKEND_URL}/api`;

export const ROLES = {
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  RECEPTIONIST: "RECEPTIONIST",
};

export const ROLE_LABELS = {
  ADMIN: "Quản trị viên",
  MANAGER: "Quản lý",
  RECEPTIONIST: "Lễ tân",
};

export const NO_PERMISSION_MESSAGE = "Bạn không có quyền thực hiện thao tác này";

export const CREDENTIALS = {
  ADMIN: {
    username: process.env.E2E_ADMIN_USER || "admin",
    password: process.env.E2E_ADMIN_PASS || "admin123",
    role: ROLES.ADMIN,
  },
  MANAGER: {
    username: process.env.E2E_MANAGER_USER || "manager",
    password: process.env.E2E_MANAGER_PASS || "manager123",
    role: ROLES.MANAGER,
  },
  RECEPTIONIST: {
    username: process.env.E2E_RECEPTIONIST_USER || "receptionist",
    password: process.env.E2E_RECEPTIONIST_PASS || "receptionist123",
    role: ROLES.RECEPTIONIST,
  },
  LOCKED: {
    username: process.env.E2E_LOCKED_USER || "locked_user",
    password: process.env.E2E_LOCKED_PASS || "locked123",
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
