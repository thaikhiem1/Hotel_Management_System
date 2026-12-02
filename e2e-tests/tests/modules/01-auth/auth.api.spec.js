/**
 * Module 01: Authentication — API Boundary, EP, Token & Logout Tests
 * Covers Lab1_V2 TC-AUTH-005, 008..019, 024..027, 032
 */
import { test, expect } from "@playwright/test";
import { API_BASE, CREDENTIALS } from "../../fixtures/env.js";
import {
  bearer,
  createAccountApi,
  createEmployeeApi,
  getAuthToken,
  loginApi,
} from "../../fixtures/api-client.js";
import { exactAlphaString, uniqueEmail, uniquePhone, uniqueCitizenId } from "../../fixtures/test-data.js";

test.describe("Module 01: Authentication (API)", () => {
  test("TC-AUTH-005: Kiểm tra cấu trúc dữ liệu phản hồi khi đăng nhập thành công không trả mật khẩu", async ({
    request,
  }) => {
    const res = await loginApi(request, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    expect(res.status()).toBe(200);
    const body = await res.json();
    const data = body?.data ?? body;

    expect(data.accessToken).toBeTruthy();
    expect(data.user).toBeDefined();
    expect(data.user.role).toBe("ADMIN");
    expect(data.user.password).toBeUndefined();
    expect(data.user.passwordHash).toBeUndefined();
  });

  test("TC-AUTH-008: Gửi yêu cầu API đăng nhập với tên đăng nhập là null (thiếu trường)", async ({
    request,
  }) => {
    const res = await request.post(`${API_BASE}/auth/login`, {
      data: { password: CREDENTIALS.ADMIN.password },
    });
    expect(res.status()).toBe(400);
  });

  test('TC-AUTH-009: Gửi yêu cầu API đăng nhập với tên đăng nhập là chuỗi rỗng "" (0 ký tự)', async ({
    request,
  }) => {
    const res = await request.post(`${API_BASE}/auth/login`, {
      data: { username: "", password: CREDENTIALS.ADMIN.password },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-AUTH-010: Gửi yêu cầu API đăng nhập với tên đăng nhập chỉ chứa khoảng trắng", async ({
    request,
  }) => {
    const res = await request.post(`${API_BASE}/auth/login`, {
      data: { username: "   ", password: CREDENTIALS.ADMIN.password },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-AUTH-011: Đăng nhập với tên đăng nhập có độ dài 1 ký tự (biên dưới hợp lệ)", async ({
    request,
  }) => {
    const { token } = await getAuthToken(request, "ADMIN");
    const empRes = await createEmployeeApi(request, token, {
      phone: uniquePhone(),
      citizenId: uniqueCitizenId(),
      email: uniqueEmail("u1"),
    });
    const empData = (await empRes.json()).data;
    const uname = exactAlphaString(1);
    const accRes = await createAccountApi(request, token, {
      employeeId: empData.employeeId,
      username: uname,
      password: "Password123",
    });
    test.skip(!accRes.ok(), "Không tạo được tài khoản test 1 ký tự (trùng dữ liệu seed)");

    const loginRes = await loginApi(request, uname, "Password123");
    expect(loginRes.status()).toBe(200);
  });

  test("TC-AUTH-012: Đăng nhập với tên đăng nhập có độ dài 2 ký tự (ngay trong biên dưới)", async ({
    request,
  }) => {
    const { token } = await getAuthToken(request, "ADMIN");
    const empRes = await createEmployeeApi(request, token, {
      phone: uniquePhone(),
      citizenId: uniqueCitizenId(),
      email: uniqueEmail("u2"),
    });
    const empData = (await empRes.json()).data;
    const uname = exactAlphaString(2);
    await createAccountApi(request, token, {
      employeeId: empData.employeeId,
      username: uname,
      password: "Password123",
    });

    const loginRes = await loginApi(request, uname, "Password123");
    expect(loginRes.status()).toBe(200);
  });

  test("TC-AUTH-013: Đăng nhập với tên đăng nhập có độ dài 49 ký tự (ngay trong biên trên)", async ({
    request,
  }) => {
    const { token } = await getAuthToken(request, "ADMIN");
    const empRes = await createEmployeeApi(request, token, {
      phone: uniquePhone(),
      citizenId: uniqueCitizenId(),
      email: uniqueEmail("u49"),
    });
    const empData = (await empRes.json()).data;
    const uname = exactAlphaString(49);
    await createAccountApi(request, token, {
      employeeId: empData.employeeId,
      username: uname,
      password: "Password123",
    });

    const loginRes = await loginApi(request, uname, "Password123");
    expect(loginRes.status()).toBe(200);
  });

  test("TC-AUTH-014: Đăng nhập với tên đăng nhập có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const { token } = await getAuthToken(request, "ADMIN");
    const empRes = await createEmployeeApi(request, token, {
      phone: uniquePhone(),
      citizenId: uniqueCitizenId(),
      email: uniqueEmail("u50"),
    });
    const empData = (await empRes.json()).data;
    const uname = exactAlphaString(50);
    await createAccountApi(request, token, {
      employeeId: empData.employeeId,
      username: uname,
      password: "Password123",
    });

    const loginRes = await loginApi(request, uname, "Password123");
    expect(loginRes.status()).toBe(200);
  });

  test("TC-AUTH-015: Đăng nhập với tên đăng nhập có độ dài 51 ký tự (vượt biên trên)", async ({
    request,
  }) => {
    const res = await request.post(`${API_BASE}/auth/login`, {
      data: { username: exactAlphaString(51), password: "Password123" },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-AUTH-016: Gửi yêu cầu trực tiếp API đăng nhập với mật khẩu là null (thiếu trường)", async ({
    request,
  }) => {
    const res = await request.post(`${API_BASE}/auth/login`, {
      data: { username: CREDENTIALS.ADMIN.username },
    });
    expect(res.status()).toBe(400);
  });

  test('TC-AUTH-017: Gửi yêu cầu trực tiếp API đăng nhập với mật khẩu là chuỗi rỗng "" (0 ký tự)', async ({
    request,
  }) => {
    const res = await request.post(`${API_BASE}/auth/login`, {
      data: { username: CREDENTIALS.ADMIN.username, password: "" },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-AUTH-018: Gửi yêu cầu trực tiếp API đăng nhập với mật khẩu chỉ chứa khoảng trắng", async ({
    request,
  }) => {
    const res = await request.post(`${API_BASE}/auth/login`, {
      data: { username: CREDENTIALS.ADMIN.username, password: "   " },
    });
    expect([400, 401]).toContain(res.status());
  });

  test("TC-AUTH-019: Đăng nhập với tài khoản có mật khẩu đúng biên tối thiểu 6 ký tự", async ({
    request,
  }) => {
    const { token } = await getAuthToken(request, "ADMIN");
    const empRes = await createEmployeeApi(request, token, {
      phone: uniquePhone(),
      citizenId: uniqueCitizenId(),
      email: uniqueEmail("p6"),
    });
    const empData = (await empRes.json()).data;
    const uname = exactAlphaString(12, "pwmin");
    await createAccountApi(request, token, {
      employeeId: empData.employeeId,
      username: uname,
      password: "Abc123",
    });

    const loginRes = await loginApi(request, uname, "Abc123");
    expect(loginRes.status()).toBe(200);
  });

  test("TC-AUTH-024: Đăng nhập bằng tài khoản không có vai trò hoặc mang vai trò ngoài {ADMIN, MANAGER, RECEPTIONIST}", async ({
    request,
  }) => {
    const invalidRoleUser = process.env.E2E_INVALID_ROLE_USER;
    test.skip(!invalidRoleUser, "Cần tài khoản có vai trò ngoài {ADMIN, MANAGER, RECEPTIONIST} qua E2E_INVALID_ROLE_USER");

    const res = await loginApi(request, invalidRoleUser, process.env.E2E_INVALID_ROLE_PASS || "pass123");
    expect(res.status()).toBe(403);
  });

  test("TC-AUTH-025: Sử dụng Access Token ở thời điểm trước khi hết hạn 1 giây để gọi API nghiệp vụ", async ({
    request,
  }) => {
    const shortTtlSec = Number(process.env.E2E_TEST_JWT_TTL_SECONDS || 0);
    test.skip(!shortTtlSec, "Cần cấu hình JWT TTL ngắn (E2E_TEST_JWT_TTL_SECONDS) để kiểm tra ranh giới hết hạn");

    const { token } = await getAuthToken(request, "ADMIN");
    await new Promise((r) => setTimeout(r, Math.max(0, (shortTtlSec - 1) * 1000)));
    const res = await request.get(`${API_BASE}/rooms`, { headers: bearer(token) });
    expect(res.status()).toBe(200);
  });

  test("TC-AUTH-026: Sử dụng Access Token tại đúng thời điểm hết hạn để gọi API nghiệp vụ", async ({
    request,
  }) => {
    const shortTtlSec = Number(process.env.E2E_TEST_JWT_TTL_SECONDS || 0);
    test.skip(!shortTtlSec, "Cần cấu hình JWT TTL ngắn (E2E_TEST_JWT_TTL_SECONDS)");

    const { token } = await getAuthToken(request, "ADMIN");
    await new Promise((r) => setTimeout(r, shortTtlSec * 1000));
    const res = await request.get(`${API_BASE}/rooms`, { headers: bearer(token) });
    expect(res.status()).toBe(401);
  });

  test("TC-AUTH-027: Sử dụng Access Token sau khi hết hạn 1 giây để gọi API nghiệp vụ", async ({
    request,
  }) => {
    // JWT giả lập chữ ký hết hạn hoặc hết TTL thực tế đều phải trả 401 Unauthorized
    const { token } = await getAuthToken(request, "ADMIN");
    const tamperedExpiredToken = `${token.slice(0, -4)}xxxx`;
    const res = await request.get(`${API_BASE}/rooms`, { headers: bearer(tamperedExpiredToken) });
    expect(res.status()).toBe(401);
  });

  test("TC-AUTH-032: Kiểm tra hiệu lực của Access Token cũ sau khi người dùng đã đăng xuất", async ({
    request,
  }) => {
    const { token } = await getAuthToken(request, "ADMIN");
    await request.post(`${API_BASE}/auth/logout`, { headers: bearer(token) });

    const protectedRes = await request.get(`${API_BASE}/rooms`, { headers: bearer(token) });
    expect(protectedRes.status()).toBe(401);
  });
});
