/**
 * Module 03: Account Management — API Functional Tests (Lab1_V2 / TestDesignSpecification_V2)
 * Covers TC-ACC-003, 005..012, 014..018, 020..023, 025, 029..041, 044..048, 061
 */
import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import {
  bearer,
  createAccountApi,
  createEmployeeApi,
  getAuthToken,
  loginApi,
} from "../../fixtures/api-client.js";
import { exactAlphaString, uniqueCitizenId, uniqueEmail, uniquePhone } from "../../fixtures/test-data.js";

test.describe("Module 03: Account Management (API)", () => {
  let adminToken;
  let managerToken;
  let receptionistToken;

  test.beforeAll(async ({ request }) => {
    adminToken = (await getAuthToken(request, "ADMIN")).token;
    managerToken = (await getAuthToken(request, "MANAGER")).token;
    receptionistToken = (await getAuthToken(request, "RECEPTIONIST")).token;
  });

  async function newUnlinkedEmployee(request) {
    const res = await createEmployeeApi(request, adminToken, {
      phone: uniquePhone(),
      citizenId: uniqueCitizenId(),
      email: uniqueEmail("acc"),
    });
    return (await res.json()).data;
  }

  test("TC-ACC-003: Tạo tài khoản thành công, mật khẩu được mã hóa băm và không trả mật khẩu gốc", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const uname = exactAlphaString(12, "hash");
    const res = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: uname,
      password: "SecretPassword99",
    });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(JSON.stringify(body)).not.toContain("SecretPassword99");
    expect(body.data.role).toBe("RECEPTIONIST");
    expect(body.data.isActive).toBe(true);
  });

  test("TC-ACC-005: Nhập Tên đăng nhập là chuỗi rỗng (0 ký tự)", async ({ request }) => {
    const emp = await newUnlinkedEmployee(request);
    const res = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: "",
      password: "Password123",
    });
    expect(res.status()).toBe(400);
  });

  test("TC-ACC-006: Nhập Tên đăng nhập chỉ chứa khoảng trắng", async ({ request }) => {
    const emp = await newUnlinkedEmployee(request);
    const res = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: "   ",
      password: "Password123",
    });
    expect(res.status()).toBe(400);
  });

  test("TC-ACC-007: Nhập Tên đăng nhập có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const emp = await newUnlinkedEmployee(request);
    const uname = exactAlphaString(1);
    const res = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: uname,
      password: "Password123",
    });
    expect([200, 201, 409]).toContain(res.status());
  });

  test("TC-ACC-008: Nhập Tên đăng nhập có độ dài 2 ký tự (ngay trong biên dưới)", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const res = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: exactAlphaString(2),
      password: "Password123",
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-ACC-009: Nhập Tên đăng nhập có độ dài 49 ký tự (ngay trong biên trên)", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const res = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: exactAlphaString(49),
      password: "Password123",
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-ACC-010: Nhập Tên đăng nhập có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const res = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: exactAlphaString(50),
      password: "Password123",
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-ACC-011: Nhập Tên đăng nhập có độ dài 51 ký tự (vượt biên trên)", async ({ request }) => {
    const emp = await newUnlinkedEmployee(request);
    const res = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: exactAlphaString(51),
      password: "Password123",
    });
    expect(res.status()).toBe(400);
  });

  test("TC-ACC-012: Nhập Tên đăng nhập đã tồn tại ở tài khoản khác trả 409 Conflict", async ({
    request,
  }) => {
    const emp1 = await newUnlinkedEmployee(request);
    const emp2 = await newUnlinkedEmployee(request);
    const uname = exactAlphaString(12, "dup");
    await createAccountApi(request, adminToken, {
      employeeId: emp1.employeeId,
      username: uname,
      password: "Password123",
    });

    const dupRes = await createAccountApi(request, adminToken, {
      employeeId: emp2.employeeId,
      username: uname,
      password: "Password123",
    });
    expect(dupRes.status()).toBe(409);
  });

  test("TC-ACC-014: Nhập Mật khẩu chỉ chứa khoảng trắng khi tạo tài khoản", async ({ request }) => {
    const emp = await newUnlinkedEmployee(request);
    const res = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: exactAlphaString(10, "wspw"),
      password: "      ",
    });
    expect(res.status()).toBe(400);
  });

  test("TC-ACC-015: Nhập Mật khẩu có độ dài 1 ký tự khi tạo tài khoản", async ({ request }) => {
    const emp = await newUnlinkedEmployee(request);
    const res = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: exactAlphaString(10, "pw1"),
      password: "a",
    });
    expect(res.status()).toBe(400);
  });

  test("TC-ACC-016: Nhập Mật khẩu có độ dài 5 ký tự (biên dưới n-1)", async ({ request }) => {
    const emp = await newUnlinkedEmployee(request);
    const res = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: exactAlphaString(10, "pw5"),
      password: "12345",
    });
    expect(res.status()).toBe(400);
  });

  test("TC-ACC-017: Nhập Mật khẩu có độ dài đúng 6 ký tự (đúng biên n)", async ({ request }) => {
    const emp = await newUnlinkedEmployee(request);
    const res = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: exactAlphaString(10, "pw6"),
      password: "123456",
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-ACC-018: Nhập Mật khẩu có độ dài 7 ký tự (ngay trên biên n+1)", async ({ request }) => {
    const emp = await newUnlinkedEmployee(request);
    const res = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: exactAlphaString(10, "pw7"),
      password: "1234567",
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-ACC-020: Truyền mã nhân viên không tồn tại trả 404 Not Found", async ({ request }) => {
    const res = await createAccountApi(request, adminToken, {
      employeeId: 9999999,
      username: exactAlphaString(10, "noemp"),
      password: "Password123",
    });
    expect(res.status()).toBe(404);
  });

  test("TC-ACC-021: Chọn nhân viên đã được cấp tài khoản trước đó trả 409 Conflict", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: exactAlphaString(10, "first"),
      password: "Password123",
    });

    const secondRes = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: exactAlphaString(10, "second"),
      password: "Password123",
    });
    expect(secondRes.status()).toBe(409);
  });

  test("TC-ACC-022: Gửi yêu cầu Tạo tài khoản khi chưa đăng nhập trả 401", async ({ request }) => {
    const res = await request.post(`${API_BASE}/accounts`, {
      data: { employeeId: 1, username: "unauth", password: "Password123" },
    });
    expect(res.status()).toBe(401);
  });

  test("TC-ACC-023: Tài khoản MANAGER hoặc RECEPTIONIST thực hiện Tạo tài khoản trả 403", async ({
    request,
  }) => {
    const resMgr = await createAccountApi(request, managerToken, {
      employeeId: 1,
      username: "mgrtry",
      password: "Password123",
    });
    const resRec = await createAccountApi(request, receptionistToken, {
      employeeId: 1,
      username: "rectry",
      password: "Password123",
    });
    expect(resMgr.status()).toBe(403);
    expect(resRec.status()).toBe(403);
  });

  test("TC-ACC-025: Cập nhật mật khẩu mới là chuỗi rỗng vẫn giữ nguyên mật khẩu cũ", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const uname = exactAlphaString(10, "keeppw");
    const acc = (
      await (
        await createAccountApi(request, adminToken, {
          employeeId: emp.employeeId,
          username: uname,
          password: "OldPassword1",
        })
      ).json()
    ).data;

    const upd = await request.put(`${API_BASE}/accounts/${acc.accountId}`, {
      headers: bearer(adminToken),
      data: { role: "MANAGER", isActive: true, newPassword: "" },
    });
    expect(upd.status()).toBe(200);
    const loginOld = await loginApi(request, uname, "OldPassword1");
    expect(loginOld.status()).toBe(200);
  });

  test("TC-ACC-029: Cập nhật Mật khẩu mới có độ dài 1 ký tự bị từ chối 400", async ({ request }) => {
    const emp = await newUnlinkedEmployee(request);
    const acc = (
      await (
        await createAccountApi(request, adminToken, {
          employeeId: emp.employeeId,
          username: exactAlphaString(10, "up1"),
          password: "Password123",
        })
      ).json()
    ).data;

    const upd = await request.put(`${API_BASE}/accounts/${acc.accountId}`, {
      headers: bearer(adminToken),
      data: { role: "RECEPTIONIST", isActive: true, newPassword: "a" },
    });
    expect(upd.status()).toBe(400);
  });

  test("TC-ACC-030: Cập nhật Mật khẩu mới có độ dài 5 ký tự (biên dưới n-1) bị từ chối 400", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const acc = (
      await (
        await createAccountApi(request, adminToken, {
          employeeId: emp.employeeId,
          username: exactAlphaString(10, "up5"),
          password: "Password123",
        })
      ).json()
    ).data;

    const upd = await request.put(`${API_BASE}/accounts/${acc.accountId}`, {
      headers: bearer(adminToken),
      data: { role: "RECEPTIONIST", isActive: true, newPassword: "12345" },
    });
    expect(upd.status()).toBe(400);
  });

  test("TC-ACC-031: Cập nhật Mật khẩu mới có độ dài đúng 6 ký tự (đúng biên n) và đăng nhập lại", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const uname = exactAlphaString(10, "up6");
    const acc = (
      await (
        await createAccountApi(request, adminToken, {
          employeeId: emp.employeeId,
          username: uname,
          password: "Password123",
        })
      ).json()
    ).data;

    const upd = await request.put(`${API_BASE}/accounts/${acc.accountId}`, {
      headers: bearer(adminToken),
      data: { role: "RECEPTIONIST", isActive: true, newPassword: "New123" },
    });
    expect(upd.status()).toBe(200);
    expect((await loginApi(request, uname, "New123")).status()).toBe(200);
  });

  test("TC-ACC-032: Cập nhật Mật khẩu mới có độ dài 7 ký tự (ngay trên biên n+1)", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const acc = (
      await (
        await createAccountApi(request, adminToken, {
          employeeId: emp.employeeId,
          username: exactAlphaString(10, "up7"),
          password: "Password123",
        })
      ).json()
    ).data;

    const upd = await request.put(`${API_BASE}/accounts/${acc.accountId}`, {
      headers: bearer(adminToken),
      data: { role: "RECEPTIONIST", isActive: true, newPassword: "New1234" },
    });
    expect(upd.status()).toBe(200);
  });

  test("TC-ACC-033: Cập nhật Tên đăng nhập mới có độ dài 1 ký tự (biên dưới hợp lệ)", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const acc = (
      await (
        await createAccountApi(request, adminToken, {
          employeeId: emp.employeeId,
          username: exactAlphaString(10, "uu1"),
          password: "Password123",
        })
      ).json()
    ).data;

    const upd = await request.put(`${API_BASE}/accounts/${acc.accountId}`, {
      headers: bearer(adminToken),
      data: { username: exactAlphaString(1), role: "RECEPTIONIST", isActive: true },
    });
    expect([200, 409]).toContain(upd.status());
  });

  test("TC-ACC-034: Cập nhật Tên đăng nhập mới có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const acc = (
      await (
        await createAccountApi(request, adminToken, {
          employeeId: emp.employeeId,
          username: exactAlphaString(10, "uu50"),
          password: "Password123",
        })
      ).json()
    ).data;

    const upd = await request.put(`${API_BASE}/accounts/${acc.accountId}`, {
      headers: bearer(adminToken),
      data: { username: exactAlphaString(50), role: "RECEPTIONIST", isActive: true },
    });
    expect(upd.status()).toBe(200);
  });

  test("TC-ACC-035: Cập nhật Tên đăng nhập mới có độ dài 51 ký tự (vượt biên trên)", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const acc = (
      await (
        await createAccountApi(request, adminToken, {
          employeeId: emp.employeeId,
          username: exactAlphaString(10, "uu51"),
          password: "Password123",
        })
      ).json()
    ).data;

    const upd = await request.put(`${API_BASE}/accounts/${acc.accountId}`, {
      headers: bearer(adminToken),
      data: { username: exactAlphaString(51), role: "RECEPTIONIST", isActive: true },
    });
    expect(upd.status()).toBe(400);
  });

  test("TC-ACC-036: Cập nhật Tên đăng nhập mới trùng với tài khoản khác trả 409", async ({
    request,
  }) => {
    const emp1 = await newUnlinkedEmployee(request);
    const emp2 = await newUnlinkedEmployee(request);
    const existingName = exactAlphaString(10, "exn");
    await createAccountApi(request, adminToken, {
      employeeId: emp1.employeeId,
      username: existingName,
      password: "Password123",
    });
    const acc2 = (
      await (
        await createAccountApi(request, adminToken, {
          employeeId: emp2.employeeId,
          username: exactAlphaString(10, "oth"),
          password: "Password123",
        })
      ).json()
    ).data;

    const upd = await request.put(`${API_BASE}/accounts/${acc2.accountId}`, {
      headers: bearer(adminToken),
      data: { username: existingName, role: "RECEPTIONIST", isActive: true },
    });
    expect(upd.status()).toBe(409);
  });

  test("TC-ACC-037: Cập nhật tài khoản có mã không tồn tại trả 404 Not Found", async ({ request }) => {
    const upd = await request.put(`${API_BASE}/accounts/9999999`, {
      headers: bearer(adminToken),
      data: { role: "MANAGER", isActive: true },
    });
    expect(upd.status()).toBe(404);
  });

  test("TC-ACC-038: Cập nhật vai trò nằm ngoài danh sách {ADMIN, MANAGER, RECEPTIONIST} trả 400", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const acc = (
      await (
        await createAccountApi(request, adminToken, {
          employeeId: emp.employeeId,
          username: exactAlphaString(10, "badrole"),
          password: "Password123",
        })
      ).json()
    ).data;

    const upd = await request.put(`${API_BASE}/accounts/${acc.accountId}`, {
      headers: bearer(adminToken),
      data: { role: "SUPERUSER", isActive: true },
    });
    expect(upd.status()).toBe(400);
  });

  test("TC-ACC-039: Phát sinh lỗi cơ sở dữ liệu khi lưu thông tin cập nhật tài khoản (rollback)", async ({
    request,
  }) => {
    const simulateDbError = process.env.E2E_SIMULATE_DB_ERROR === "true";
    test.skip(!simulateDbError, "Cần môi trường fault-injection E2E_SIMULATE_DB_ERROR=true");

    const res = await request.put(`${API_BASE}/accounts/1`, {
      headers: bearer(adminToken),
      data: { role: "MANAGER", isActive: true },
    });
    expect(res.status()).toBe(500);
  });

  test("TC-ACC-040: Gửi yêu cầu Cập nhật tài khoản khi chưa đăng nhập trả 401", async ({
    request,
  }) => {
    const res = await request.put(`${API_BASE}/accounts/1`, {
      data: { role: "MANAGER", isActive: true },
    });
    expect(res.status()).toBe(401);
  });

  test("TC-ACC-041: Tài khoản MANAGER hoặc RECEPTIONIST thực hiện Cập nhật tài khoản trả 403", async ({
    request,
  }) => {
    const resMgr = await request.put(`${API_BASE}/accounts/1`, {
      headers: bearer(managerToken),
      data: { role: "MANAGER", isActive: true },
    });
    const resRec = await request.put(`${API_BASE}/accounts/1`, {
      headers: bearer(receptionistToken),
      data: { role: "MANAGER", isActive: true },
    });
    expect(resMgr.status()).toBe(403);
    expect(resRec.status()).toBe(403);
  });

  test("TC-ACC-044: Đã khóa — Gửi yêu cầu khóa lặp lại giữ nguyên trạng thái Đã khóa", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const acc = (
      await (
        await createAccountApi(request, adminToken, {
          employeeId: emp.employeeId,
          username: exactAlphaString(10, "relock"),
          password: "Password123",
        })
      ).json()
    ).data;

    await request.put(`${API_BASE}/accounts/${acc.accountId}`, {
      headers: bearer(adminToken),
      data: { role: "RECEPTIONIST", isActive: false },
    });
    const relock = await request.put(`${API_BASE}/accounts/${acc.accountId}`, {
      headers: bearer(adminToken),
      data: { role: "RECEPTIONIST", isActive: false },
    });
    expect(relock.status()).toBe(200);
    expect((await relock.json()).data.isActive).toBe(false);
  });

  test("TC-ACC-045: Đang hoạt động — Gửi yêu cầu mở khóa lặp lại giữ nguyên Đang hoạt động", async ({
    request,
  }) => {
    const emp = await newUnlinkedEmployee(request);
    const acc = (
      await (
        await createAccountApi(request, adminToken, {
          employeeId: emp.employeeId,
          username: exactAlphaString(10, "reunlock"),
          password: "Password123",
        })
      ).json()
    ).data;

    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, {
      headers: bearer(adminToken),
      data: { role: "RECEPTIONIST", isActive: true },
    });
    expect(res.status()).toBe(200);
    expect((await res.json()).data.isActive).toBe(true);
  });

  test("TC-ACC-046: ID không tồn tại — Thực hiện Khóa/Mở khóa trả 404", async ({ request }) => {
    const res = await request.put(`${API_BASE}/accounts/9999999`, {
      headers: bearer(adminToken),
      data: { role: "RECEPTIONIST", isActive: false },
    });
    expect(res.status()).toBe(404);
  });

  test("TC-ACC-047: Chưa đăng nhập — Gửi yêu cầu Khóa/Mở khóa trả 401", async ({ request }) => {
    const res = await request.put(`${API_BASE}/accounts/1`, {
      data: { role: "RECEPTIONIST", isActive: false },
    });
    expect(res.status()).toBe(401);
  });

  test("TC-ACC-048: MANAGER/RECEPTIONIST — Thực hiện Khóa/Mở khóa tài khoản trả 403", async ({
    request,
  }) => {
    const resMgr = await request.put(`${API_BASE}/accounts/1`, {
      headers: bearer(managerToken),
      data: { role: "RECEPTIONIST", isActive: false },
    });
    const resRec = await request.put(`${API_BASE}/accounts/1`, {
      headers: bearer(receptionistToken),
      data: { role: "RECEPTIONIST", isActive: false },
    });
    expect(resMgr.status()).toBe(403);
    expect(resRec.status()).toBe(403);
  });

  test("TC-ACC-061: Gửi yêu cầu Xem danh sách tài khoản khi chưa đăng nhập trả 401", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/accounts`);
    expect(res.status()).toBe(401);
  });
});
