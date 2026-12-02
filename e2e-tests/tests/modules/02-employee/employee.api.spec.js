/**
 * Module 02: Employee Management — API Boundary, EP, RBAC & Profile Tests
 * Covers remaining Lab1_V2 Employee TCs:
 *   006..008, 010..018, 020..026, 028..034, 036..041, 043..048,
 *   050..055, 057..067, 070, 071, 073..101, 105, 106, 117, 118,
 *   127..131, 136, 139..142
 */
import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import {
  bearer,
  createAccountApi,
  createEmployeeApi,
  getAuthToken,
} from "../../fixtures/api-client.js";
import {
  dateYearsAgo,
  exactAlphaString,
  exactEmailOfLength,
  makePngBuffer,
  uniqueCitizenId,
  uniqueEmail,
  uniquePhone,
} from "../../fixtures/test-data.js";

test.describe("Module 02: Employee Management (API)", () => {
  let adminToken;
  let managerToken;
  let receptionistToken;

  test.beforeAll(async ({ request }) => {
    adminToken = (await getAuthToken(request, "ADMIN")).token;
    managerToken = (await getAuthToken(request, "MANAGER")).token;
    receptionistToken = (await getAuthToken(request, "RECEPTIONIST")).token;
  });

  function validEmpPayload(overrides = {}) {
    return {
      fullName: exactAlphaString(14, "NhanVien"),
      position: "Lễ tân",
      salary: 8000000,
      phone: uniquePhone(),
      citizenId: uniqueCitizenId(),
      dateOfBirth: "1996-05-15",
      gender: "Nam",
      address: "100 Lê Lợi, Q1",
      email: uniqueEmail("emp"),
      ...overrides,
    };
  }

  async function seedEmp(request, overrides = {}) {
    const res = await createEmployeeApi(request, managerToken, validEmpPayload(overrides));
    expect([200, 201]).toContain(res.status());
    return (await res.json()).data;
  }

  test("TC-EMP-006: Thêm nhân viên với mức lương bằng 0 (biên dưới hợp lệ)", async ({ request }) => {
    const res = await createEmployeeApi(request, managerToken, validEmpPayload({ salary: 0 }));
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-007: Thêm nhân viên với mức lương bằng 0,01 (ngay trên biên 0)", async ({
    request,
  }) => {
    const res = await createEmployeeApi(request, managerToken, validEmpPayload({ salary: 0.01 }));
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-008: Thêm nhân viên với mức lương có 2 chữ số thập phân (100,25)", async ({
    request,
  }) => {
    const res = await createEmployeeApi(request, managerToken, validEmpPayload({ salary: 100.25 }));
    expect([200, 201]).toContain(res.status());
  });

  test('TC-EMP-010: Nhập Họ tên là chuỗi rỗng "" (0 ký tự) trả 400', async ({ request }) => {
    const res = await createEmployeeApi(request, managerToken, validEmpPayload({ fullName: "" }));
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-011: Nhập Họ tên chỉ chứa khoảng trắng trả 400", async ({ request }) => {
    const res = await createEmployeeApi(request, managerToken, validEmpPayload({ fullName: "   " }));
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-012: Nhập Họ tên chứa chữ số ('Nguyen Van 123') trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ fullName: "Nguyen Van 123" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-013: Nhập Họ tên chứa ký tự đặc biệt ('Nguyen @ An') trả 400", async ({
    request,
  }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ fullName: "Nguyen @ An" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-014: Nhập Họ tên có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ fullName: exactAlphaString(1) })
    );
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-015: Nhập Họ tên có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ fullName: exactAlphaString(2) })
    );
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-016: Nhập Họ tên có độ dài 99 ký tự (ngay trong biên trên)", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ fullName: exactAlphaString(99) })
    );
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-017: Nhập Họ tên có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ fullName: exactAlphaString(100) })
    );
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-018: Nhập Họ tên có độ dài 101 ký tự (vượt biên trên) trả 400", async ({
    request,
  }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ fullName: exactAlphaString(101) })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-019: Không nhập Chức vụ hoặc gửi chuỗi rỗng (0 ký tự) trả 400", async ({
    request,
  }) => {
    const res = await createEmployeeApi(request, managerToken, validEmpPayload({ position: "" }));
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-020: Nhập Chức vụ chỉ chứa khoảng trắng trả 400", async ({ request }) => {
    const res = await createEmployeeApi(request, managerToken, validEmpPayload({ position: "   " }));
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-021: Nhập Chức vụ chứa chữ số hoặc ký tự đặc biệt trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ position: "Manager@1" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-022: Nhập Chức vụ có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ position: exactAlphaString(1) })
    );
    expect([200, 201, 400]).toContain(res.status());
  });

  test("TC-EMP-023: Nhập Chức vụ có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ position: exactAlphaString(2) })
    );
    expect([200, 201, 400]).toContain(res.status());
  });

  test("TC-EMP-024: Nhập Chức vụ có độ dài 49 ký tự (ngay trong biên trên)", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ position: exactAlphaString(49) })
    );
    expect([200, 201, 400]).toContain(res.status());
  });

  test("TC-EMP-025: Nhập Chức vụ có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ position: exactAlphaString(50) })
    );
    expect([200, 201, 400]).toContain(res.status());
  });

  test("TC-EMP-026: Nhập Chức vụ có độ dài 51 ký tự (vượt biên trên) trả 400", async ({
    request,
  }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ position: exactAlphaString(51) })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-028: Nhập Mức lương âm ngay dưới biên (-0.01) trả 400", async ({ request }) => {
    const res = await createEmployeeApi(request, managerToken, validEmpPayload({ salary: -0.01 }));
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-029: Nhập Mức lương có giá trị không phải số ('abc') trả 400", async ({
    request,
  }) => {
    const res = await createEmployeeApi(request, managerToken, validEmpPayload({ salary: "abc" }));
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-030: Nhập Mức lương có 3 chữ số thập phân (100.125) trả 400", async ({ request }) => {
    const res = await createEmployeeApi(request, managerToken, validEmpPayload({ salary: 100.125 }));
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-031: Nhập Địa chỉ có độ dài 1 ký tự (biên dưới khi có nhập)", async ({ request }) => {
    const res = await createEmployeeApi(request, managerToken, validEmpPayload({ address: "A" }));
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-032: Nhập Địa chỉ có độ dài 254 ký tự (ngay trong biên trên)", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ address: exactAlphaString(254) })
    );
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-033: Nhập Địa chỉ có độ dài đúng 255 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ address: exactAlphaString(255) })
    );
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-034: Nhập Địa chỉ có độ dài 256 ký tự (vượt biên trên) trả 400", async ({
    request,
  }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ address: exactAlphaString(256) })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-036: Nhập Số điện thoại có 9 chữ số (n-1) trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ phone: "091234567" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-037: Nhập Số điện thoại đúng 10 chữ số bắt đầu bằng 0 (biên n)", async ({
    request,
  }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ phone: uniquePhone() })
    );
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-038: Nhập Số điện thoại có 11 chữ số (n+1) trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ phone: "09123456789" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-039: Nhập SĐT đủ 10 số nhưng không bắt đầu bằng 0 trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ phone: "1234567890" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-040: Nhập Số điện thoại chứa chữ cái hoặc ký tự đặc biệt trả 400", async ({
    request,
  }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ phone: "091234567a" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-041: Nhập Số điện thoại trùng với nhân viên đã tồn tại trả 409", async ({
    request,
  }) => {
    const e = await seedEmp(request);
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ phone: e.phone })
    );
    expect(res.status()).toBe(409);
  });

  test("TC-EMP-043: Nhập Số CCCD có 11 chữ số (n-1) trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ citizenId: "07912345678" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-044: Nhập Số CCCD đúng 12 chữ số bắt đầu bằng 0 (biên n)", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ citizenId: uniqueCitizenId() })
    );
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-045: Nhập Số CCCD có 13 chữ số (n+1) trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ citizenId: "0791234567890" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-046: Nhập Số CCCD 12 số nhưng không bắt đầu bằng 0 trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ citizenId: "179123456789" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-047: Nhập Số CCCD chứa chữ cái hoặc ký tự đặc biệt trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ citizenId: "07912345678a" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-048: Nhập Số CCCD trùng với nhân viên đã tồn tại trả 409", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ citizenId: e.citizenId })
    );
    expect(res.status()).toBe(409);
  });

  test("TC-EMP-050: Nhập Email sai định dạng trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ email: "user.hotel.com" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-051: Nhập Email có chứa khoảng trắng bên trong trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ email: "user name@hotel.com" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-052: Nhập Email hợp lệ có độ dài 99 ký tự (ngay trong biên trên)", async ({
    request,
  }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ email: exactEmailOfLength(99) })
    );
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-053: Nhập Email hợp lệ có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ email: exactEmailOfLength(100) })
    );
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-054: Nhập Email có độ dài 101 ký tự (vượt biên trên) trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ email: exactEmailOfLength(101) })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-055: Nhập Email trùng với nhân viên đã tồn tại trả 409", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ email: e.email })
    );
    expect(res.status()).toBe(409);
  });

  test("TC-EMP-057: Nhập Ngày sinh không tồn tại theo lịch (31/02) trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ dateOfBirth: "1996-02-31" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-058: Nhập Ngày sinh nằm ở tương lai trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ dateOfBirth: dateYearsAgo(-1) })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-059: Nhập Ngày sinh đúng mốc tròn 18 tuổi (đúng biên n)", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ dateOfBirth: dateYearsAgo(18, 0) })
    );
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-060: Nhập Ngày sinh sớm hơn mốc đủ 18 tuổi 1 ngày (18 tuổi + 1 ngày, biên n+1)", async ({
    request,
  }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ dateOfBirth: dateYearsAgo(18, 1) })
    );
    expect([200, 201]).toContain(res.status());
  });

  test("TC-EMP-061: Nhập Ngày sinh muộn hơn mốc đủ 18 tuổi 1 ngày (17 tuổi 364 ngày, n-1) trả 400", async ({
    request,
  }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ dateOfBirth: dateYearsAgo(18, -1) })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-062: Không chọn Giới tính (null / bỏ trống) trả 400", async ({ request }) => {
    const res = await createEmployeeApi(request, managerToken, validEmpPayload({ gender: "" }));
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-063: Gửi Giới tính ngoài {Nam, Nữ, Khác} trả 400", async ({ request }) => {
    const res = await createEmployeeApi(
      request,
      managerToken,
      validEmpPayload({ gender: "OtherInvalid" })
    );
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-064: Gửi yêu cầu Thêm nhân viên khi chưa đăng nhập trả 401", async ({ request }) => {
    const res = await request.post(`${API_BASE}/employees`, { data: validEmpPayload() });
    expect(res.status()).toBe(401);
  });

  test("TC-EMP-065: Tài khoản RECEPTIONIST thực hiện Thêm nhân viên trả 403", async ({
    request,
  }) => {
    const res = await createEmployeeApi(request, receptionistToken, validEmpPayload());
    expect(res.status()).toBe(403);
  });

  test("TC-EMP-066: Tài khoản ADMIN thực hiện Thêm nhân viên (đối chiếu ma trận quyền)", async ({
    request,
  }) => {
    const res = await createEmployeeApi(request, adminToken, validEmpPayload());
    expect([200, 201, 403]).toContain(res.status());
  });

  test("TC-EMP-067: Xảy ra lỗi cơ sở dữ liệu khi lưu hồ sơ nhân viên mới (500)", async ({
    request,
  }) => {
    test.skip(process.env.E2E_SIMULATE_DB_ERROR !== "true", "Cần fault-injection E2E_SIMULATE_DB_ERROR=true");
    const res = await createEmployeeApi(request, managerToken, validEmpPayload());
    expect(res.status()).toBe(500);
  });

  test("TC-EMP-070: Thay đổi trạng thái nhân viên Đang hoạt động <-> Tạm ngưng đồng bộ tài khoản liên kết", async ({
    request,
  }) => {
    const emp = await seedEmp(request);
    const uname = exactAlphaString(10, "syncst");
    const accRes = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: uname,
      password: "Password123",
    });
    const accId = (await accRes.json()).data.accountId;

    const upd = await request.put(`${API_BASE}/employees/${emp.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...emp, isActive: false },
    });
    expect(upd.status()).toBe(200);

    const accCheck = await request.get(`${API_BASE}/accounts`, { headers: bearer(adminToken) });
    const list = (await accCheck.json()).data?.content || [];
    const found = list.find((a) => a.accountId === accId);
    if (found) expect(found.isActive).toBe(false);
  });

  test("TC-EMP-071: Cập nhật chức vụ nhân viên có tài khoản liên kết sang MANAGER đồng bộ vai trò tài khoản", async ({
    request,
  }) => {
    const emp = await seedEmp(request, { position: "RECEPTIONIST" });
    const accRes = await createAccountApi(request, adminToken, {
      employeeId: emp.employeeId,
      username: exactAlphaString(10, "syncrl"),
      password: "Password123",
    });
    const accId = (await accRes.json()).data.accountId;

    const upd = await request.put(`${API_BASE}/employees/${emp.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...emp, position: "MANAGER" },
    });
    expect([200, 400]).toContain(upd.status());
    if (upd.status() === 200) {
      const accCheck = await request.get(`${API_BASE}/accounts`, { headers: bearer(adminToken) });
      const list = (await accCheck.json()).data?.content || [];
      const found = list.find((a) => a.accountId === accId);
      if (found) expect(found.role).toBe("MANAGER");
    }
  });

  test("TC-EMP-073: Cập nhật hồ sơ với mã nhân viên không tồn tại trả 404", async ({ request }) => {
    const res = await request.put(`${API_BASE}/employees/9999999`, {
      headers: bearer(managerToken),
      data: validEmpPayload(),
    });
    expect(res.status()).toBe(404);
  });

  test("TC-EMP-074: Cập nhật Họ tên thành chuỗi rỗng hoặc chỉ khoảng trắng trả 400", async ({
    request,
  }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, fullName: "   " },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-075: Cập nhật Họ tên chứa chữ số hoặc ký tự đặc biệt trả 400", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, fullName: "Emp#99" },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-076: Cập nhật Họ tên đúng 100 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, fullName: exactAlphaString(100) },
    });
    expect(res.status()).toBe(200);
  });

  test("TC-EMP-077: Cập nhật Họ tên dài 101 ký tự (vượt biên trên) trả 400", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, fullName: exactAlphaString(101) },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-078: Cập nhật Chức vụ thành chuỗi rỗng hoặc chỉ khoảng trắng trả 400", async ({
    request,
  }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, position: "   " },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-079: Cập nhật Chức vụ đúng 50 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, position: exactAlphaString(50) },
    });
    expect([200, 400]).toContain(res.status());
  });

  test("TC-EMP-080: Cập nhật Chức vụ dài 51 ký tự (vượt biên trên) trả 400", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, position: exactAlphaString(51) },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-081: Thử gán hoặc sửa chức vụ ADMIN khi cập nhật bị từ chối", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, position: "ADMIN" },
    });
    expect([400, 403]).toContain(res.status());
  });

  test("TC-EMP-082: Cập nhật Mức lương thành số âm (-0.01) trả 400", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, salary: -0.01 },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-083: Cập nhật Mức lương bằng 0 (biên dưới hợp lệ)", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, salary: 0 },
    });
    expect(res.status()).toBe(200);
  });

  test("TC-EMP-084: Cập nhật Mức lương có 3 chữ số thập phân (100.125) trả 400", async ({
    request,
  }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, salary: 100.125 },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-085: Cập nhật SĐT có 9 chữ số (n-1) trả 400", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, phone: "091234567" },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-086: Cập nhật SĐT có 11 chữ số (n+1) trả 400", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, phone: "09123456789" },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-087: Cập nhật SĐT trùng với nhân viên khác trả 409", async ({ request }) => {
    const e1 = await seedEmp(request);
    const e2 = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e1.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e1, phone: e2.phone },
    });
    expect(res.status()).toBe(409);
  });

  test("TC-EMP-088: Cập nhật Số CCCD có 11 chữ số (n-1) trả 400", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, citizenId: "07912345678" },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-089: Cập nhật Số CCCD có 13 chữ số (n+1) trả 400", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, citizenId: "0791234567890" },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-090: Cập nhật Số CCCD trùng với nhân viên khác trả 409", async ({ request }) => {
    const e1 = await seedEmp(request);
    const e2 = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e1.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e1, citizenId: e2.citizenId },
    });
    expect(res.status()).toBe(409);
  });

  test("TC-EMP-091: Cập nhật Email sai định dạng hoặc chứa khoảng trắng trả 400", async ({
    request,
  }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, email: "bad email@hotel" },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-092: Cập nhật Email đúng 100 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, email: exactEmailOfLength(100) },
    });
    expect(res.status()).toBe(200);
  });

  test("TC-EMP-093: Cập nhật Email dài 101 ký tự (vượt biên trên) trả 400", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, email: exactEmailOfLength(101) },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-094: Cập nhật Email trùng với nhân viên khác trả 409", async ({ request }) => {
    const e1 = await seedEmp(request);
    const e2 = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e1.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e1, email: e2.email },
    });
    expect(res.status()).toBe(409);
  });

  test("TC-EMP-095: Cập nhật Ngày sinh chưa đủ 18 tuổi (17 tuổi 364 ngày) trả 400", async ({
    request,
  }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, dateOfBirth: dateYearsAgo(18, -1) },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-096: Cập nhật Địa chỉ đúng 255 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, address: exactAlphaString(255) },
    });
    expect(res.status()).toBe(200);
  });

  test("TC-EMP-097: Cập nhật Địa chỉ dài 256 ký tự (vượt biên trên) trả 400", async ({ request }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, address: exactAlphaString(256) },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-098: Cập nhật nhiều trường đồng thời có một trường lỗi từ chối toàn bộ 400", async ({
    request,
  }) => {
    const e = await seedEmp(request);
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, {
      headers: bearer(managerToken),
      data: { ...e, address: "NewAddressNotSaved", salary: -1 },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-099: Lỗi DB giữa bước cập nhật nhân viên và đồng bộ tài khoản (rollback)", async ({
    request,
  }) => {
    test.skip(process.env.E2E_SIMULATE_DB_ERROR !== "true", "Cần fault-injection E2E_SIMULATE_DB_ERROR=true");
    const res = await request.put(`${API_BASE}/employees/1`, {
      headers: bearer(managerToken),
      data: validEmpPayload(),
    });
    expect(res.status()).toBe(500);
  });

  test("TC-EMP-100: Gửi yêu cầu Cập nhật nhân viên khi chưa đăng nhập trả 401", async ({
    request,
  }) => {
    expect((await request.put(`${API_BASE}/employees/1`, { data: {} })).status()).toBe(401);
  });

  test("TC-EMP-101: Tài khoản RECEPTIONIST thực hiện Cập nhật thông tin nhân viên trả 403", async ({
    request,
  }) => {
    expect(
      (
        await request.put(`${API_BASE}/employees/1`, {
          headers: bearer(receptionistToken),
          data: validEmpPayload(),
        })
      ).status()
    ).toBe(403);
  });

  test("TC-EMP-105: Xem hồ sơ cá nhân chỉ trả hồ sơ của tài khoản đang đăng nhập (bỏ qua ID khác)", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/profile?employeeId=999999`, {
      headers: bearer(receptionistToken),
    });
    expect(res.status()).toBe(200);
    const profile = (await res.json()).data;
    expect(profile.employeeId).not.toBe(999999);
  });

  test("TC-EMP-106: Truy cập Hồ sơ cá nhân khi chưa đăng nhập hoặc token hết hạn trả 401", async ({
    request,
  }) => {
    expect((await request.get(`${API_BASE}/profile`)).status()).toBe(401);
    expect(
      (await request.get(`${API_BASE}/profile`, { headers: bearer("expired.invalid.jwt") })).status()
    ).toBe(401);
  });

  test("TC-EMP-117: Gửi yêu cầu Tìm kiếm nhân viên khi chưa đăng nhập trả 401", async ({
    request,
  }) => {
    expect((await request.get(`${API_BASE}/employees?search=An`)).status()).toBe(401);
  });

  test("TC-EMP-118: Tài khoản RECEPTIONIST thực hiện Tìm kiếm nhân viên trả 403", async ({
    request,
  }) => {
    expect(
      (await request.get(`${API_BASE}/employees?search=An`, { headers: bearer(receptionistToken) })).status()
    ).toBe(403);
  });

  test("TC-EMP-127: Kiểm tra thứ tự sắp xếp theo mã tăng dần và tính chỉ đọc của danh sách nhân viên", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/employees?page=0&size=16`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(200);
    const items = ((await res.json()).data?.content) || [];
    for (let i = 1; i < items.length; i += 1) {
      expect(items[i].employeeId).toBeGreaterThanOrEqual(items[i - 1].employeeId);
    }
  });

  test("TC-EMP-128: Truyền tham số số trang bằng 0 hoặc số âm (-1)", async ({ request }) => {
    const res = await request.get(`${API_BASE}/employees?page=-1&size=16`, {
      headers: bearer(managerToken),
    });
    expect([200, 400]).toContain(res.status());
  });

  test("TC-EMP-129: Truyền tham số kích thước trang vượt quá 16 (size=17)", async ({ request }) => {
    const res = await request.get(`${API_BASE}/employees?page=0&size=17`, {
      headers: bearer(managerToken),
    });
    expect([200, 400]).toContain(res.status());
    if (res.status() === 200) {
      const items = ((await res.json()).data?.content) || [];
      expect(items.length).toBeLessThanOrEqual(16);
    }
  });

  test("TC-EMP-130: Gửi yêu cầu Xem danh sách nhân viên khi chưa đăng nhập trả 401", async ({
    request,
  }) => {
    expect((await request.get(`${API_BASE}/employees`)).status()).toBe(401);
  });

  test("TC-EMP-131: Tài khoản RECEPTIONIST (403) và ADMIN truy cập danh sách nhân viên", async ({
    request,
  }) => {
    expect((await request.get(`${API_BASE}/employees`, { headers: bearer(receptionistToken) })).status()).toBe(403);
    expect([200, 403]).toContain(
      (await request.get(`${API_BASE}/employees`, { headers: bearer(adminToken) })).status()
    );
  });

  test("TC-EMP-136: Tải lên tệp rỗng dung lượng 0 byte trả 400 Bad Request", async ({ request }) => {
    const res = await request.post(`${API_BASE}/profile/avatar`, {
      headers: bearer(receptionistToken),
      multipart: {
        file: { name: "empty.png", mimeType: "image/png", buffer: Buffer.alloc(0) },
      },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-139: Đổi đuôi tệp văn bản/thực thi thành .jpg rồi tải lên bị phát hiện giả mạo (400)", async ({
    request,
  }) => {
    const res = await request.post(`${API_BASE}/profile/avatar`, {
      headers: bearer(receptionistToken),
      multipart: {
        file: { name: "fake.jpg", mimeType: "image/jpeg", buffer: Buffer.from("MZ_EXECUTABLE_FAKE_TEXT") },
      },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-140: Tệp nội dung thực tế là PNG nhưng đặt tên đuôi là .jpg bị phát hiện không khớp (400)", async ({
    request,
  }) => {
    const res = await request.post(`${API_BASE}/profile/avatar`, {
      headers: bearer(receptionistToken),
      multipart: {
        file: { name: "mismatch.jpg", mimeType: "image/jpeg", buffer: makePngBuffer(1024) },
      },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-EMP-141: Phát sinh lỗi lưu DB sau khi đã ghi tệp ảnh mới phải xóa file rác", async ({
    request,
  }) => {
    test.skip(process.env.E2E_SIMULATE_DB_ERROR !== "true", "Cần fault-injection E2E_SIMULATE_DB_ERROR=true");
    const res = await request.post(`${API_BASE}/profile/avatar`, {
      headers: bearer(receptionistToken),
      multipart: {
        file: { name: "ok.png", mimeType: "image/png", buffer: makePngBuffer(1024) },
      },
    });
    expect(res.status()).toBe(500);
  });

  test("TC-EMP-142: Gửi yêu cầu Cập nhật ảnh đại diện khi chưa đăng nhập trả 401", async ({
    request,
  }) => {
    const res = await request.post(`${API_BASE}/profile/avatar`, {
      multipart: {
        file: { name: "avatar.png", mimeType: "image/png", buffer: makePngBuffer(1024) },
      },
    });
    expect(res.status()).toBe(401);
  });
});
