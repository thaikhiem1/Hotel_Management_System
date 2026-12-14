/**
 * Helper gọi trực tiếp REST API Spring Boot cho toàn bộ test API và thiết lập tiền điều kiện.
 * Toàn bộ đường dẫn & field JSON khớp 100% với Controllers & Request DTOs trong backend.
 */
import { API_BASE, CREDENTIALS } from "./env.js";
import { uniqueCitizenId, uniqueEmail, uniqueLetters, uniquePhone, uniqueRoomCode, uniqueSuffix } from "./test-data.js";

export function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

export async function loginApi(request, username, password) {
  return request.post(`${API_BASE}/auth/login`, {
    data: { username, password },
  });
}

export async function getAuthToken(request, credKey = "ADMIN") {
  const cred = CREDENTIALS[credKey];
  const res = await loginApi(request, cred.username, cred.password);
  const body = await res.json();
  const data = body?.data ?? body;
  return {
    status: res.status(),
    token: data?.accessToken,
    user: data?.user,
    raw: body,
  };
}

export async function createEmployeeApi(request, mgrToken, overrides = {}) {
  const payload = {
    fullName: uniqueLetters(14, "NV Test"),
    position: "RECEPTIONIST",
    salary: 12000000,
    phone: uniquePhone(),
    citizenId: uniqueCitizenId(12),
    dateOfBirth: "2001-12-02",
    gender: "Nam",
    address: "12 Lê Lợi, Quận 1",
    email: uniqueEmail("emp"),
    ...overrides,
  };
  return request.post(`${API_BASE}/employees`, {
    headers: bearer(mgrToken),
    data: payload,
  });
}

export async function createAccountApi(request, adminToken, payload) {
  return request.post(`${API_BASE}/accounts`, {
    headers: bearer(adminToken),
    data: payload,
  });
}

export async function createCustomerApi(request, recToken, overrides = {}) {
  const payload = {
    fullName: uniqueLetters(14, "Khach Hang"),
    phone: uniquePhone(),
    citizenId: uniqueCitizenId(12),
    nationality: "Việt Nam",
    gender: "Nữ",
    ...overrides,
  };
  return request.post(`${API_BASE}/customers`, {
    headers: bearer(recToken),
    data: payload,
  });
}

export async function createRoomTypeApi(request, mgrToken, overrides = {}) {
  const payload = {
    roomTypeName: uniqueLetters(16, "Loai Phong"),
    numberOfBeds: 2,
    maximumOccupancy: 4,
    dailyRate: 800000,
    hourlyRate: 160000,
    ...overrides,
  };
  return request.post(`${API_BASE}/roomTypes`, {
    headers: bearer(mgrToken),
    data: payload,
  });
}

export async function createRoomApi(request, mgrToken, roomTypeId, overrides = {}) {
  const payload = {
    room_code: uniqueRoomCode(6, true),
    room_type_id: roomTypeId,
    room_status: "AVAILABLE",
    note: "Phòng kiểm thử",
    ...overrides,
  };
  return request.post(`${API_BASE}/rooms`, {
    headers: bearer(mgrToken),
    data: payload,
  });
}

export async function createCategoryApi(request, mgrToken, name) {
  return request.post(`${API_BASE}/service-categories`, {
    headers: bearer(mgrToken),
    data: { serviceCategoryName: name ?? uniqueLetters(16, "Danh Muc") },
  });
}

export async function createServiceApi(request, mgrToken, serviceCategoryId, overrides = {}) {
  const payload = {
    serviceName: uniqueLetters(14, "Dich Vu") + " " + uniqueLetters(4),
    serviceCategoryId,
    unitPrice: 25000,
    stockQuantity: 10,
    unit: "Lon",
    isActive: true,
    ...overrides,
  };
  return request.post(`${API_BASE}/services`, {
    headers: bearer(mgrToken),
    data: payload,
  });
}

export async function createRentalReceiptApi(request, recToken, customerId, details, expectedTotalAmount) {
  const data = { customerId, details };
  if (expectedTotalAmount !== undefined) data.expectedTotalAmount = expectedTotalAmount;
  return request.post(`${API_BASE}/rental-receipts`, {
    headers: bearer(recToken),
    data,
  });
}

/**
 * Helper tạo nhanh trọn bộ nhân viên chưa có tài khoản (phục vụ UC-ACC-001)
 */
export async function setupUnlinkedEmployee(request, mgrToken) {
  const res = await createEmployeeApi(request, mgrToken);
  const body = await res.json();
  return body.data;
}

/**
 * Helper tạo nhanh nhân viên + tài khoản riêng để sửa/khóa không đụng seed V4/V7
 */
export async function setupStandaloneAccount(request, mgrToken, adminToken, position = "RECEPTIONIST") {
  const empRes = await createEmployeeApi(request, mgrToken, { position });
  const emp = (await empRes.json()).data;
  const uname = `u_${uniqueSuffix()}`;
  const accRes = await createAccountApi(request, adminToken, {
    username: uname,
    password: "MatKhau@123",
    employeeId: emp.employeeId,
  });
  const acc = (await accRes.json()).data;
  return { emp, acc };
}
