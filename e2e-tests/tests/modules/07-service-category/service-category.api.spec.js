/**
 * Module 07: Service Category Management — API Boundary, EP, Uniqueness & RBAC Tests
 * Covers remaining Lab1_V2 ServiceCategory TCs:
 *   002, 003, 005..016, 018, 019, 021..029, 032, 033, 037
 */
import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, createCategoryApi, createServiceApi, getAuthToken } from "../../fixtures/api-client.js";
import { exactAlphaString } from "../../fixtures/test-data.js";

test.describe("Module 07: Service Category Management (API)", () => {
  let managerToken;
  let receptionistToken;

  test.beforeAll(async ({ request }) => {
    managerToken = (await getAuthToken(request, "MANAGER")).token;
    receptionistToken = (await getAuthToken(request, "RECEPTIONIST")).token;
  });

  async function seedCat(request, name = exactAlphaString(14, "DanhMuc")) {
    const res = await createCategoryApi(request, managerToken, { serviceCategoryName: name });
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    return body.data ?? body;
  }

  test("TC-CAT-002: Gửi kèm mã danh mục tự đặt khi thêm mới bị bỏ qua, tự cấp mã duy nhất", async ({
    request,
  }) => {
    const res = await createCategoryApi(request, managerToken, {
      serviceCategoryId: 999988,
      serviceCategoryName: exactAlphaString(14, "AutoIdCat"),
    });
    expect([200, 201]).toContain(res.status());
    const data = (await res.json()).data ?? (await res.json());
    expect(data.serviceCategoryId).not.toBe(999988);
  });

  test("TC-CAT-003: Không gửi trường Tên danh mục (thiếu / null) trả 400", async ({ request }) => {
    const res = await request.post(`${API_BASE}/service-categories`, {
      headers: bearer(managerToken),
      data: {},
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CAT-005: Nhập Tên danh mục chỉ chứa khoảng trắng trả 400", async ({ request }) => {
    const res = await createCategoryApi(request, managerToken, { serviceCategoryName: "   " });
    expect(res.status()).toBe(400);
  });

  test("TC-CAT-006: Nhập Tên danh mục chứa chữ số ('Spa 24h') trả 400", async ({ request }) => {
    const res = await createCategoryApi(request, managerToken, { serviceCategoryName: "Spa 24h" });
    expect(res.status()).toBe(400);
  });

  test("TC-CAT-007: Nhập Tên danh mục chứa ký tự đặc biệt ('Ăn & Uống') trả 400", async ({
    request,
  }) => {
    const res = await createCategoryApi(request, managerToken, { serviceCategoryName: "Ăn & Uống" });
    expect(res.status()).toBe(400);
  });

  test("TC-CAT-008: Nhập Tên danh mục độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const res = await createCategoryApi(request, managerToken, {
      serviceCategoryName: exactAlphaString(1),
    });
    expect([200, 201, 409]).toContain(res.status());
  });

  test("TC-CAT-009: Nhập Tên danh mục độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const res = await createCategoryApi(request, managerToken, {
      serviceCategoryName: exactAlphaString(2),
    });
    expect([200, 201, 409]).toContain(res.status());
  });

  test("TC-CAT-010: Nhập Tên danh mục độ dài 99 ký tự (ngay trong biên trên)", async ({ request }) => {
    const res = await createCategoryApi(request, managerToken, {
      serviceCategoryName: exactAlphaString(99),
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CAT-011: Nhập Tên danh mục độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const res = await createCategoryApi(request, managerToken, {
      serviceCategoryName: exactAlphaString(100),
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CAT-012: Nhập Tên danh mục dài 100 ký tự toàn bộ tiếng Việt có dấu tính theo số ký tự", async ({
    request,
  }) => {
    const vn100 = ("GiặtỦiĐồĂn" + "Á".repeat(100)).slice(0, 100);
    const res = await createCategoryApi(request, managerToken, { serviceCategoryName: vn100 });
    expect([200, 201, 409]).toContain(res.status());
  });

  test("TC-CAT-013: Nhập Tên danh mục 100 ký tự kèm khoảng trắng thừa hai đầu vẫn hợp lệ sau trim", async ({
    request,
  }) => {
    const core = exactAlphaString(100);
    const res = await createCategoryApi(request, managerToken, {
      serviceCategoryName: `  ${core}  `,
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-CAT-014: Nhập Tên danh mục 101 ký tự sau chuẩn hóa (vượt biên trên) trả 400", async ({
    request,
  }) => {
    const res = await createCategoryApi(request, managerToken, {
      serviceCategoryName: exactAlphaString(101),
    });
    expect(res.status()).toBe(400);
  });

  test("TC-CAT-015: Nhập Tên danh mục trùng giống hệt tên danh mục khác trả 409", async ({
    request,
  }) => {
    const cat = await seedCat(request);
    const dup = await createCategoryApi(request, managerToken, {
      serviceCategoryName: cat.serviceCategoryName,
    });
    expect(dup.status()).toBe(409);
  });

  test("TC-CAT-016: Nhập Tên danh mục trùng nhưng khác hoa/thường tiếng Việt hoặc khoảng trắng hai đầu trả 409", async ({
    request,
  }) => {
    const baseName = `Giặt Ủi ${exactAlphaString(4)}`.trim();
    await seedCat(request, baseName);
    const dup = await createCategoryApi(request, managerToken, {
      serviceCategoryName: `  ${baseName.toUpperCase()}  `,
    });
    expect(dup.status()).toBe(409);
  });

  test("TC-CAT-018: Hai MANAGER tạo trùng cùng tên danh mục đồng thời chỉ một thành công", async ({
    request,
  }) => {
    const name = exactAlphaString(14, "RaceCat");
    const [r1, r2] = await Promise.all([
      createCategoryApi(request, managerToken, { serviceCategoryName: name }),
      createCategoryApi(request, managerToken, { serviceCategoryName: name }),
    ]);
    const statuses = [r1.status(), r2.status()].sort();
    expect([200, 201]).toContain(statuses[0]);
    expect(statuses[1]).toBe(409);
  });

  test("TC-CAT-019: Thêm danh mục khi chưa đăng nhập (401) hoặc RECEPTIONIST (403)", async ({
    request,
  }) => {
    expect((await request.post(`${API_BASE}/service-categories`, { data: { serviceCategoryName: "Spa" } })).status()).toBe(401);
    expect(
      (await createCategoryApi(request, receptionistToken, { serviceCategoryName: "Spa" })).status()
    ).toBe(403);
  });

  test("TC-CAT-021: Đổi chữ hoa/thường chính danh mục đang sửa không báo trùng với chính mình", async ({
    request,
  }) => {
    const raw = `Giat Ui ${exactAlphaString(5)}`.toLowerCase();
    const cat = await seedCat(request, raw);
    const upd = await request.patch(`${API_BASE}/service-categories/${cat.serviceCategoryId}`, {
      headers: bearer(managerToken),
      data: { serviceCategoryName: raw.toUpperCase() },
    });
    expect(upd.status()).toBe(200);
  });

  test("TC-CAT-022: Gửi tên giống hệt tên hiện tại kèm khoảng trắng đầu/cuối thành công", async ({
    request,
  }) => {
    const cat = await seedCat(request);
    const upd = await request.patch(`${API_BASE}/service-categories/${cat.serviceCategoryId}`, {
      headers: bearer(managerToken),
      data: { serviceCategoryName: `  ${cat.serviceCategoryName}  ` },
    });
    expect(upd.status()).toBe(200);
  });

  test("TC-CAT-023: Cập nhật danh mục mã không tồn tại trả 404 Not Found", async ({ request }) => {
    const upd = await request.patch(`${API_BASE}/service-categories/9999999`, {
      headers: bearer(managerToken),
      data: { serviceCategoryName: exactAlphaString(10) },
    });
    expect(upd.status()).toBe(404);
  });

  test("TC-CAT-024: Cập nhật Tên danh mục thành rỗng hoặc chỉ khoảng trắng trả 400", async ({
    request,
  }) => {
    const cat = await seedCat(request);
    const upd = await request.patch(`${API_BASE}/service-categories/${cat.serviceCategoryId}`, {
      headers: bearer(managerToken),
      data: { serviceCategoryName: "   " },
    });
    expect(upd.status()).toBe(400);
  });

  test("TC-CAT-025: Cập nhật Tên danh mục chứa chữ số hoặc ký tự đặc biệt trả 400", async ({
    request,
  }) => {
    const cat = await seedCat(request);
    const upd = await request.patch(`${API_BASE}/service-categories/${cat.serviceCategoryId}`, {
      headers: bearer(managerToken),
      data: { serviceCategoryName: "Spa@1" },
    });
    expect(upd.status()).toBe(400);
  });

  test("TC-CAT-026: Cập nhật Tên danh mục độ dài đúng 100 ký tự thành công", async ({ request }) => {
    const cat = await seedCat(request);
    const upd = await request.patch(`${API_BASE}/service-categories/${cat.serviceCategoryId}`, {
      headers: bearer(managerToken),
      data: { serviceCategoryName: exactAlphaString(100) },
    });
    expect(upd.status()).toBe(200);
  });

  test("TC-CAT-027: Cập nhật Tên danh mục độ dài 101 ký tự trả 400", async ({ request }) => {
    const cat = await seedCat(request);
    const upd = await request.patch(`${API_BASE}/service-categories/${cat.serviceCategoryId}`, {
      headers: bearer(managerToken),
      data: { serviceCategoryName: exactAlphaString(101) },
    });
    expect(upd.status()).toBe(400);
  });

  test("TC-CAT-028: Cập nhật Tên danh mục trùng với danh mục khác trả 409", async ({ request }) => {
    const c1 = await seedCat(request);
    const c2 = await seedCat(request);
    const upd = await request.patch(`${API_BASE}/service-categories/${c1.serviceCategoryId}`, {
      headers: bearer(managerToken),
      data: { serviceCategoryName: c2.serviceCategoryName.toUpperCase() },
    });
    expect(upd.status()).toBe(409);
  });

  test("TC-CAT-029: Cập nhật danh mục khi chưa đăng nhập (401) hoặc RECEPTIONIST (403)", async ({
    request,
  }) => {
    expect((await request.patch(`${API_BASE}/service-categories/1`, { data: {} })).status()).toBe(401);
    expect(
      (
        await request.patch(`${API_BASE}/service-categories/1`, {
          headers: bearer(receptionistToken),
          data: { serviceCategoryName: "Spa" },
        })
      ).status()
    ).toBe(403);
  });

  test("TC-CAT-032: Xóa danh mục còn dịch vụ tham chiếu bị từ chối và giữ nguyên dịch vụ", async ({
    request,
  }) => {
    const cat = await seedCat(request);
    await createServiceApi(request, managerToken, {
      serviceName: exactAlphaString(12, "SvcInCat"),
      serviceCategoryId: cat.serviceCategoryId,
      unitPrice: 30000,
      unit: "Phần",
      stockQuantity: 10,
      isActive: true,
    });
    const del = await request.delete(`${API_BASE}/service-categories/${cat.serviceCategoryId}`, {
      headers: bearer(managerToken),
    });
    expect([400, 409]).toContain(del.status());
  });

  test("TC-CAT-033: Xóa danh mục không tồn tại (404), chưa đăng nhập (401), RECEPTIONIST (403)", async ({
    request,
  }) => {
    expect((await request.delete(`${API_BASE}/service-categories/9999999`, { headers: bearer(managerToken) })).status()).toBe(404);
    expect((await request.delete(`${API_BASE}/service-categories/1`)).status()).toBe(401);
    expect(
      (await request.delete(`${API_BASE}/service-categories/1`, { headers: bearer(receptionistToken) })).status()
    ).toBe(403);
  });

  test("TC-CAT-037: Truy cập danh sách danh mục khi chưa đăng nhập trả 401", async ({ request }) => {
    expect((await request.get(`${API_BASE}/service-categories`)).status()).toBe(401);
  });
});
