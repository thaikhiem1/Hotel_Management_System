/**
 * Reusable Backend REST API helpers for Playwright API & setup/teardown steps.
 * Endpoints match frontend/src/services/api.js and Spring Boot controllers.
 */
import { API_BASE, CREDENTIALS } from "./env.js";

export async function loginApi(
  request,
  username = CREDENTIALS.ADMIN.username,
  password = CREDENTIALS.ADMIN.password
) {
  const res = await request.post(`${API_BASE}/auth/login`, {
    data: { username, password },
  });
  return res;
}

export async function getAuthToken(request, role = "ADMIN") {
  const cred = CREDENTIALS[role];
  const res = await loginApi(request, cred.username, cred.password);
  const body = await res.json();
  const data = body?.data ?? body;
  return {
    token: data?.accessToken,
    user: data?.user,
    raw: body,
    status: res.status(),
  };
}

export function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

export async function createEmployeeApi(request, token, overrides = {}) {
  const payload = {
    fullName: overrides.fullName ?? `Nhan Vien Test`,
    position: overrides.position ?? "Lễ tân",
    email: overrides.email ?? `emp.${Date.now()}@grandpalace.vn`,
    phone: overrides.phone ?? `09${String(Date.now()).slice(-8)}`,
    citizenId: overrides.citizenId ?? `0${String(Date.now()).slice(-11).padStart(11, "0")}`,
    dateOfBirth: overrides.dateOfBirth ?? "1996-05-15",
    gender: overrides.gender ?? "Nam",
    salary: overrides.salary ?? 8000000,
    address: overrides.address ?? "123 Đường Lê Lợi, TP.HCM",
    isActive: overrides.isActive ?? true,
    ...overrides,
  };
  return request.post(`${API_BASE}/employees`, {
    headers: bearer(token),
    data: payload,
  });
}

export async function createAccountApi(request, token, payload) {
  return request.post(`${API_BASE}/accounts`, {
    headers: bearer(token),
    data: payload,
  });
}

export async function createCustomerApi(request, token, overrides = {}) {
  const payload = {
    fullName: "Nguyễn Văn Khách",
    phone: `09${String(Date.now()).slice(-8)}`,
    citizenId: `079${String(Date.now()).slice(-9).padStart(9, "0")}`,
    nationality: "Việt Nam",
    gender: "Nam",
    ...overrides,
  };
  return request.post(`${API_BASE}/customers`, {
    headers: bearer(token),
    data: payload,
  });
}

export async function createRoomTypeApi(request, token, overrides = {}) {
  const payload = {
    roomTypeName: `Deluxe ${Date.now()}`,
    numberOfBeds: 2,
    maximumOccupancy: 2,
    dailyRate: 1200000,
    hourlyRate: 250000,
    ...overrides,
  };
  return request.post(`${API_BASE}/room-types`, {
    headers: bearer(token),
    data: payload,
  });
}

export async function createRoomApi(request, token, overrides = {}) {
  const payload = {
    roomCode: `P${String(Date.now()).slice(-4)}`,
    roomTypeId: overrides.roomTypeId ?? 1,
    roomStatus: overrides.roomStatus ?? "AVAILABLE",
    note: overrides.note ?? "Phòng kiểm thử tự động",
    ...overrides,
  };
  return request.post(`${API_BASE}/rooms`, {
    headers: bearer(token),
    data: payload,
  });
}

export async function createCategoryApi(request, token, overrides = {}) {
  const payload = {
    categoryName: `Danh mục ${Date.now()}`,
    ...overrides,
  };
  return request.post(`${API_BASE}/service-categories`, {
    headers: bearer(token),
    data: payload,
  });
}

export async function createServiceApi(request, token, overrides = {}) {
  const payload = {
    serviceName: `Dịch vụ ${Date.now()}`,
    categoryId: overrides.categoryId ?? 1,
    unitPrice: 100000,
    unit: "lần",
    stockQuantity: 50,
    isAvailable: true,
    ...overrides,
  };
  return request.post(`${API_BASE}/services`, {
    headers: bearer(token),
    data: payload,
  });
}

export async function createRentalApi(request, token, payload) {
  return request.post(`${API_BASE}/rental-receipts`, {
    headers: bearer(token),
    data: payload,
  });
}

export function buildPagePayload(items, page = 0, size = 16, totalElements = items.length) {
  const totalPages = totalElements === 0 ? 0 : Math.ceil(totalElements / size);
  return {
    success: true,
    message: "Thành công",
    data: {
      content: items,
      page,
      size,
      totalElements,
      totalPages,
      first: page === 0,
      last: page >= totalPages - 1,
    },
  };
}
