/**
 * Module 04: Customer Management — API Boundary, EP, RBAC & Pagination Tests
 * Covers remaining Lab1_V2 Customer TCs:
 *   002, 004..011, 013..034, 037..050, 057, 066, 067, 071..073
 */
import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, createCustomerApi, getAuthToken } from "../../fixtures/api-client.js";
import { exactAlphaString, uniquePhone, uniqueSuffix } from "../../fixtures/test-data.js";

test.describe("Module 04: Customer Management (API)", () => {
  let recToken;
  let adminToken;

  test.beforeAll(async ({ request }) => {
    recToken = (await getAuthToken(request, "RECEPTIONIST")).token;
    adminToken = (await getAuthToken(request, "ADMIN")).token;
  });

  async function seedCustomer(request, overrides = {}) {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(14, "Khach"),
      phone: uniquePhone(),
      citizenId: `CCCD${uniqueSuffix().toUpperCase()}`,
      nationality: "Việt Nam",
      gender: "Nam",
      ...overrides,
    });
    expect([200, 201]).toContain(res.status());
    return (await res.json()).data;
  }

  test("TC-CUS-002: Gửi kèm mã khách hàng tự đặt bị bỏ qua, hệ thống tự sinh mã duy nhất", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      customerId: 999888,
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect([200, 201]).toContain(res.status());
    const data = (await res.json()).data;
    expect(data.customerId).not.toBe(999888);
  });

  test('TC-CUS-004: Nhập Họ tên khách hàng là chuỗi rỗng "" (0 ký tự) trả 400', async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: "",
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-005: Nhập Họ tên khách hàng chỉ chứa khoảng trắng trả 400", async ({ request }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: "   ",
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-006: Nhập Họ tên khách hàng chứa chữ số hoặc ký tự đặc biệt trả 400", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: "Khach@99",
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-007: Nhập Họ tên khách hàng có độ dài 1 ký tự (biên dưới hợp lệ)", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(1),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CUS-008: Nhập Họ tên khách hàng có độ dài 2 ký tự (ngay trong biên dưới)", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(2),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CUS-009: Nhập Họ tên khách hàng có độ dài 99 ký tự (ngay trong biên trên)", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(99),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CUS-010: Nhập Họ tên khách hàng có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(100),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CUS-011: Nhập Họ tên khách hàng có độ dài 101 ký tự (vượt biên trên) trả 400", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(101),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-013: Nhập SĐT khách hàng có 9 chữ số (n-1) trả 400", async ({ request }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: "091234567",
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-014: Nhập SĐT khách hàng đúng 10 chữ số bắt đầu bằng 0 (đúng biên n)", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CUS-015: Nhập SĐT khách hàng có 11 chữ số (n+1) trả 400", async ({ request }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: "09123456789",
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-016: Nhập SĐT không bắt đầu bằng 0 hoặc chứa chữ trả 400", async ({ request }) => {
    const res1 = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: "1234567890",
      citizenId: `DOC${uniqueSuffix()}`,
    });
    const res2 = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: "091234567a",
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect(res1.status()).toBe(400);
    expect(res2.status()).toBe(400);
  });

  test("TC-CUS-017: Nhập SĐT trùng với khách hàng đã tồn tại trả 409", async ({ request }) => {
    const c = await seedCustomer(request);
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: c.phone,
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect(res.status()).toBe(409);
  });

  test("TC-CUS-018: Nhập rỗng/khoảng trắng cho Số giấy tờ tùy thân trả 400", async ({ request }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: "   ",
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-019: Nhập Số giấy tờ chứa ký tự đặc biệt trả 400", async ({ request }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: "PP@123!",
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-020: Nhập Số giấy tờ có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: exactAlphaString(1),
    });
    expect([200, 201, 409]).toContain(res.status());
  });

  test("TC-CUS-021: Nhập Số giấy tờ có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: exactAlphaString(2),
    });
    expect([200, 201, 409]).toContain(res.status());
  });

  test("TC-CUS-022: Nhập Số giấy tờ có độ dài 29 ký tự (ngay trong biên trên)", async ({ request }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: `ID${exactAlphaString(27)}`,
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CUS-023: Nhập Số giấy tờ có độ dài đúng 30 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: `ID${exactAlphaString(28)}`,
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CUS-024: Nhập Số giấy tờ có độ dài 31 ký tự (vượt biên trên) trả 400", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: `ID${exactAlphaString(29)}`,
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-025: Nhập Số giấy tờ trùng với khách hàng đã tồn tại trả 409", async ({ request }) => {
    const c = await seedCustomer(request);
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: c.citizenId,
    });
    expect(res.status()).toBe(409);
  });

  test("TC-CUS-026: Nhập rỗng/khoảng trắng cho Quốc tịch trả 400", async ({ request }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
      nationality: "   ",
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-027: Nhập Quốc tịch có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
      nationality: "A",
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CUS-028: Nhập Quốc tịch có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
      nationality: "VN",
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CUS-029: Nhập Quốc tịch có độ dài 49 ký tự (ngay trong biên trên)", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
      nationality: exactAlphaString(49),
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CUS-030: Nhập Quốc tịch có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
      nationality: exactAlphaString(50),
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CUS-031: Nhập Quốc tịch có độ dài 51 ký tự (vượt biên trên) trả 400", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
      nationality: exactAlphaString(51),
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-032: Không chọn Giới tính hoặc gửi giá trị ngoài {Nam, Nữ, Khác} trả 400", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, recToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
      gender: "Unknown",
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-033: Gửi yêu cầu Thêm khách hàng khi chưa đăng nhập trả 401", async ({ request }) => {
    const res = await request.post(`${API_BASE}/customers`, { data: { fullName: "Guest" } });
    expect(res.status()).toBe(401);
  });

  test("TC-CUS-034: Tài khoản ADMIN thực hiện Thêm khách hàng trả 403 Forbidden", async ({
    request,
  }) => {
    const res = await createCustomerApi(request, adminToken, {
      fullName: exactAlphaString(10),
      phone: uniquePhone(),
      citizenId: `DOC${uniqueSuffix()}`,
    });
    expect(res.status()).toBe(403);
  });

  test("TC-CUS-037: Cập nhật thông tin với mã khách hàng không tồn tại trả 404", async ({
    request,
  }) => {
    const res = await request.put(`${API_BASE}/customers/9999999`, {
      headers: bearer(recToken),
      data: { fullName: "NotFound", phone: uniquePhone(), citizenId: `D${uniqueSuffix()}`, nationality: "Việt Nam", gender: "Nam" },
    });
    expect(res.status()).toBe(404);
  });

  test("TC-CUS-038: Cập nhật SĐT mới trùng với khách hàng khác trả 409", async ({ request }) => {
    const a = await seedCustomer(request);
    const b = await seedCustomer(request);
    const res = await request.put(`${API_BASE}/customers/${a.customerId}`, {
      headers: bearer(recToken),
      data: { fullName: a.fullName, phone: b.phone, citizenId: a.citizenId, nationality: a.nationality, gender: a.gender },
    });
    expect(res.status()).toBe(409);
  });

  test("TC-CUS-039: Cập nhật Số giấy tờ mới trùng với khách hàng khác trả 409", async ({
    request,
  }) => {
    const a = await seedCustomer(request);
    const b = await seedCustomer(request);
    const res = await request.put(`${API_BASE}/customers/${a.customerId}`, {
      headers: bearer(recToken),
      data: { fullName: a.fullName, phone: a.phone, citizenId: b.citizenId, nationality: a.nationality, gender: a.gender },
    });
    expect(res.status()).toBe(409);
  });

  test("TC-CUS-040: Cập nhật Họ tên khách hàng thành chuỗi rỗng / chỉ khoảng trắng trả 400", async ({
    request,
  }) => {
    const a = await seedCustomer(request);
    const res = await request.put(`${API_BASE}/customers/${a.customerId}`, {
      headers: bearer(recToken),
      data: { ...a, fullName: "   " },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-041: Cập nhật Họ tên khách hàng có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const a = await seedCustomer(request);
    const res = await request.put(`${API_BASE}/customers/${a.customerId}`, {
      headers: bearer(recToken),
      data: { ...a, fullName: exactAlphaString(100) },
    });
    expect(res.status()).toBe(200);
  });

  test("TC-CUS-042: Cập nhật Họ tên khách hàng có độ dài 101 ký tự (vượt biên trên) trả 400", async ({
    request,
  }) => {
    const a = await seedCustomer(request);
    const res = await request.put(`${API_BASE}/customers/${a.customerId}`, {
      headers: bearer(recToken),
      data: { ...a, fullName: exactAlphaString(101) },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-043: Cập nhật SĐT khách hàng có 9 chữ số (n-1) trả 400", async ({ request }) => {
    const a = await seedCustomer(request);
    const res = await request.put(`${API_BASE}/customers/${a.customerId}`, {
      headers: bearer(recToken),
      data: { ...a, phone: "091234567" },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-044: Cập nhật SĐT khách hàng có 11 chữ số (n+1) trả 400", async ({ request }) => {
    const a = await seedCustomer(request);
    const res = await request.put(`${API_BASE}/customers/${a.customerId}`, {
      headers: bearer(recToken),
      data: { ...a, phone: "09123456789" },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-045: Cập nhật Số giấy tờ có độ dài đúng 30 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const a = await seedCustomer(request);
    const res = await request.put(`${API_BASE}/customers/${a.customerId}`, {
      headers: bearer(recToken),
      data: { ...a, citizenId: `C${exactAlphaString(29)}` },
    });
    expect(res.status()).toBe(200);
  });

  test("TC-CUS-046: Cập nhật Số giấy tờ có độ dài 31 ký tự (vượt biên trên) trả 400", async ({
    request,
  }) => {
    const a = await seedCustomer(request);
    const res = await request.put(`${API_BASE}/customers/${a.customerId}`, {
      headers: bearer(recToken),
      data: { ...a, citizenId: `C${exactAlphaString(30)}` },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-047: Cập nhật Quốc tịch có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const a = await seedCustomer(request);
    const res = await request.put(`${API_BASE}/customers/${a.customerId}`, {
      headers: bearer(recToken),
      data: { ...a, nationality: exactAlphaString(50) },
    });
    expect(res.status()).toBe(200);
  });

  test("TC-CUS-048: Cập nhật Quốc tịch có độ dài 51 ký tự (vượt biên trên) trả 400", async ({
    request,
  }) => {
    const a = await seedCustomer(request);
    const res = await request.put(`${API_BASE}/customers/${a.customerId}`, {
      headers: bearer(recToken),
      data: { ...a, nationality: exactAlphaString(51) },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CUS-049: Cập nhật nhiều trường đồng thời có một trường lỗi từ chối toàn bộ (không partial update)", async ({
    request,
  }) => {
    const a = await seedCustomer(request);
    const res = await request.put(`${API_BASE}/customers/${a.customerId}`, {
      headers: bearer(recToken),
      data: { ...a, nationality: "Pháp", phone: "091234567" },
    });
    expect(res.status()).toBe(400);
    const checkRes = await request.get(`${API_BASE}/customers/${a.customerId}`, {
      headers: bearer(recToken),
    });
    expect((await checkRes.json()).data.nationality).toBe(a.nationality);
  });

  test("TC-CUS-050: Cập nhật khách hàng khi chưa đăng nhập trả 401 hoặc ADMIN trả 403", async ({
    request,
  }) => {
    expect((await request.put(`${API_BASE}/customers/1`, { data: {} })).status()).toBe(401);
    expect(
      (
        await request.put(`${API_BASE}/customers/1`, {
          headers: bearer(adminToken),
          data: { fullName: "Test" },
        })
      ).status()
    ).toBe(403);
  });

  test("TC-CUS-057: Tra cứu khách hàng khi chưa đăng nhập trả 401 hoặc ADMIN trả 403", async ({
    request,
  }) => {
    expect((await request.get(`${API_BASE}/customers?search=An`)).status()).toBe(401);
    expect(
      (await request.get(`${API_BASE}/customers?search=An`, { headers: bearer(adminToken) })).status()
    ).toBe(403);
  });

  test("TC-CUS-066: Truyền tham số số trang bằng 0/vượt tổng trang hoặc kích thước trang > 16", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/customers?page=-1&size=17`, {
      headers: bearer(recToken),
    });
    expect([200, 400]).toContain(res.status());
    if (res.status() === 200) {
      const pageData = (await res.json()).data ?? (await res.json());
      expect(pageData.content.length).toBeLessThanOrEqual(16);
    }
  });

  test("TC-CUS-067: Xem danh sách không đổi dữ liệu; 401 khi chưa đăng nhập và 403 với ADMIN", async ({
    request,
  }) => {
    expect((await request.get(`${API_BASE}/customers`)).status()).toBe(401);
    expect((await request.get(`${API_BASE}/customers`, { headers: bearer(adminToken) })).status()).toBe(403);
  });

  test("TC-CUS-071: Xóa khách hàng với mã không tồn tại trả 404", async ({ request }) => {
    const res = await request.delete(`${API_BASE}/customers/9999999`, {
      headers: bearer(recToken),
    });
    expect(res.status()).toBe(404);
  });

  test("TC-CUS-072: Gửi yêu cầu Xóa khách hàng khi chưa đăng nhập trả 401", async ({ request }) => {
    expect((await request.delete(`${API_BASE}/customers/1`)).status()).toBe(401);
  });

  test("TC-CUS-073: Tài khoản ADMIN thực hiện Xóa khách hàng trả 403 Forbidden", async ({
    request,
  }) => {
    const res = await request.delete(`${API_BASE}/customers/1`, {
      headers: bearer(adminToken),
    });
    expect(res.status()).toBe(403);
  });
});
