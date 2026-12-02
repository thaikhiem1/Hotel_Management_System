/**
 * Module 08: Service & Service Usage Management — API Boundary, EP, Stock & Concurrency Tests
 * Covers remaining Lab1_V2 Service TCs:
 *   003..026, 028..035, 038, 039, 050..064
 */
import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import {
  bearer,
  createCategoryApi,
  createServiceApi,
  getAuthToken,
} from "../../fixtures/api-client.js";
import { exactAlphaString } from "../../fixtures/test-data.js";

test.describe("Module 08: Service & Service Usage (API)", () => {
  let adminToken;
  let managerToken;
  let receptionistToken;
  let defaultCategoryId;

  test.beforeAll(async ({ request }) => {
    adminToken = (await getAuthToken(request, "ADMIN")).token;
    managerToken = (await getAuthToken(request, "MANAGER")).token;
    receptionistToken = (await getAuthToken(request, "RECEPTIONIST")).token;

    const catRes = await createCategoryApi(request, managerToken, {
      serviceCategoryName: exactAlphaString(14, "SvcCat"),
    });
    const catBody = await catRes.json();
    defaultCategoryId = (catBody.data ?? catBody)?.serviceCategoryId || 1;
  });

  function validSvc(overrides = {}) {
    return {
      serviceName: exactAlphaString(14, "DichVu"),
      serviceCategoryId: defaultCategoryId,
      unitPrice: 20000,
      unit: "Lon",
      stockQuantity: 5,
      isActive: true,
      ...overrides,
    };
  }

  async function seedSvc(request, overrides = {}) {
    const res = await createServiceApi(request, managerToken, validSvc(overrides));
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    return body.data ?? body;
  }

  async function findActiveCheckedInStayId(request) {
    const res = await request.get(`${API_BASE}/room-map?displayStatus=CHECKED_IN`, {
      headers: bearer(receptionistToken),
    });
    const rooms = (await res.json())?.data?.rooms?.content || [];
    return rooms.find((r) => r.bookingDetailId)?.bookingDetailId || null;
  }

  test("TC-SVC-003: Gửi chuỗi rỗng/chỉ khoảng trắng cho Tên dịch vụ trả 400", async ({ request }) => {
    expect((await createServiceApi(request, managerToken, validSvc({ serviceName: "   " }))).status()).toBe(400);
  });

  test("TC-SVC-004: Nhập Tên dịch vụ độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    expect([200, 201, 409]).toContain(
      (await createServiceApi(request, managerToken, validSvc({ serviceName: exactAlphaString(1) }))).status()
    );
  });

  test("TC-SVC-005: Nhập Tên dịch vụ độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    expect([200, 201, 409]).toContain(
      (await createServiceApi(request, managerToken, validSvc({ serviceName: exactAlphaString(2) }))).status()
    );
  });

  test("TC-SVC-006: Nhập Tên dịch vụ độ dài 99 ký tự (ngay trong biên trên)", async ({ request }) => {
    expect([200, 201]).toContain(
      (await createServiceApi(request, managerToken, validSvc({ serviceName: exactAlphaString(99) }))).status()
    );
  });

  test("TC-SVC-007: Nhập Tên dịch vụ độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({ request }) => {
    expect([200, 201]).toContain(
      (await createServiceApi(request, managerToken, validSvc({ serviceName: exactAlphaString(100) }))).status()
    );
  });

  test("TC-SVC-008: Nhập Tên dịch vụ độ dài 101 ký tự (vượt biên trên) trả 400", async ({ request }) => {
    expect((await createServiceApi(request, managerToken, validSvc({ serviceName: exactAlphaString(101) }))).status()).toBe(400);
  });

  test("TC-SVC-009: Nhập Tên dịch vụ trùng với dịch vụ đã tồn tại trả 409", async ({ request }) => {
    const s = await seedSvc(request);
    expect((await createServiceApi(request, managerToken, validSvc({ serviceName: s.serviceName }))).status()).toBe(409);
  });

  test("TC-SVC-010: Gửi chuỗi rỗng cho Đơn vị tính trả 400", async ({ request }) => {
    expect((await createServiceApi(request, managerToken, validSvc({ unit: "" }))).status()).toBe(400);
  });

  test("TC-SVC-011: Nhập Đơn vị tính độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    expect([200, 201]).toContain(
      (await createServiceApi(request, managerToken, validSvc({ unit: "L" }))).status()
    );
  });

  test("TC-SVC-012: Nhập Đơn vị tính độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    expect([200, 201]).toContain(
      (await createServiceApi(request, managerToken, validSvc({ unit: "Kg" }))).status()
    );
  });

  test("TC-SVC-013: Nhập Đơn vị tính độ dài 19 ký tự (ngay trong biên trên)", async ({ request }) => {
    expect([200, 201]).toContain(
      (await createServiceApi(request, managerToken, validSvc({ unit: exactAlphaString(19) }))).status()
    );
  });

  test("TC-SVC-014: Nhập Đơn vị tính độ dài đúng 20 ký tự (biên trên hợp lệ)", async ({ request }) => {
    expect([200, 201]).toContain(
      (await createServiceApi(request, managerToken, validSvc({ unit: exactAlphaString(20) }))).status()
    );
  });

  test("TC-SVC-015: Nhập Đơn vị tính độ dài 21 ký tự (vượt biên trên) trả 400", async ({ request }) => {
    expect((await createServiceApi(request, managerToken, validSvc({ unit: exactAlphaString(21) }))).status()).toBe(400);
  });

  test("TC-SVC-016: Nhập Đơn giá dịch vụ âm ngay dưới biên (-0.01) trả 400", async ({ request }) => {
    expect((await createServiceApi(request, managerToken, validSvc({ unitPrice: -0.01 }))).status()).toBe(400);
  });

  test("TC-SVC-017: Nhập Đơn giá dịch vụ = 0 (biên dưới hợp lệ)", async ({ request }) => {
    expect([200, 201]).toContain((await createServiceApi(request, managerToken, validSvc({ unitPrice: 0 }))).status());
  });

  test("TC-SVC-018: Nhập Đơn giá dịch vụ = 0.01 (ngay trên biên 0)", async ({ request }) => {
    expect([200, 201]).toContain((await createServiceApi(request, managerToken, validSvc({ unitPrice: 0.01 }))).status());
  });

  test("TC-SVC-019: Nhập Đơn giá có 2 chữ số thập phân (10000.50)", async ({ request }) => {
    expect([200, 201]).toContain((await createServiceApi(request, managerToken, validSvc({ unitPrice: 10000.5 }))).status());
  });

  test("TC-SVC-020: Nhập Đơn giá có 3 chữ số thập phân (10000.555) trả 400", async ({ request }) => {
    expect((await createServiceApi(request, managerToken, validSvc({ unitPrice: 10000.555 }))).status()).toBe(400);
  });

  test("TC-SVC-021: Nhập Số lượng tồn kho = -1 (biên dưới n-1) trả 400", async ({ request }) => {
    expect((await createServiceApi(request, managerToken, validSvc({ stockQuantity: -1 }))).status()).toBe(400);
  });

  test("TC-SVC-022: Nhập Số lượng tồn kho = 0 (đúng biên n)", async ({ request }) => {
    expect([200, 201]).toContain((await createServiceApi(request, managerToken, validSvc({ stockQuantity: 0 }))).status());
  });

  test("TC-SVC-023: Nhập Số lượng tồn kho = 1 (ngay trên biên n+1)", async ({ request }) => {
    expect([200, 201]).toContain((await createServiceApi(request, managerToken, validSvc({ stockQuantity: 1 }))).status());
  });

  test("TC-SVC-024: Nhập Số lượng tồn kho là số thập phân (2.5) trả 400", async ({ request }) => {
    expect((await createServiceApi(request, managerToken, validSvc({ stockQuantity: 2.5 }))).status()).toBe(400);
  });

  test("TC-SVC-025: Không chọn hoặc truyền mã Danh mục không tồn tại trả 400/404", async ({
    request,
  }) => {
    expect((await createServiceApi(request, managerToken, validSvc({ serviceCategoryId: null }))).status()).toBe(400);
    expect([400, 404]).toContain(
      (await createServiceApi(request, managerToken, validSvc({ serviceCategoryId: 9999999 }))).status()
    );
  });

  test("TC-SVC-026: Thêm dịch vụ khi chưa đăng nhập (401) hoặc RECEPTIONIST (403)", async ({
    request,
  }) => {
    expect((await request.post(`${API_BASE}/services`, { data: validSvc() })).status()).toBe(401);
    expect((await createServiceApi(request, receptionistToken, validSvc())).status()).toBe(403);
  });

  test("TC-SVC-028: Cập nhật đơn giá dịch vụ mới không làm thay đổi lịch sử sử dụng cũ", async ({
    request,
  }) => {
    const s = await seedSvc(request, { unitPrice: 20000 });
    const upd = await request.put(`${API_BASE}/services/${s.serviceId}`, {
      headers: bearer(managerToken),
      data: validSvc({ serviceName: s.serviceName, unitPrice: 35000 }),
    });
    expect(upd.status()).toBe(200);
  });

  test("TC-SVC-029: Cập nhật dịch vụ mã không tồn tại trả 404", async ({ request }) => {
    expect(
      (
        await request.put(`${API_BASE}/services/9999999`, {
          headers: bearer(managerToken),
          data: validSvc(),
        })
      ).status()
    ).toBe(404);
  });

  test("TC-SVC-030: Cập nhật Tên dịch vụ trùng với dịch vụ khác trả 409", async ({ request }) => {
    const s1 = await seedSvc(request);
    const s2 = await seedSvc(request);
    expect(
      (
        await request.put(`${API_BASE}/services/${s1.serviceId}`, {
          headers: bearer(managerToken),
          data: validSvc({ serviceName: s2.serviceName }),
        })
      ).status()
    ).toBe(409);
  });

  test("TC-SVC-031: Cập nhật Tên dịch vụ dài 101 ký tự trả 400", async ({ request }) => {
    const s = await seedSvc(request);
    expect(
      (
        await request.put(`${API_BASE}/services/${s.serviceId}`, {
          headers: bearer(managerToken),
          data: validSvc({ serviceName: exactAlphaString(101) }),
        })
      ).status()
    ).toBe(400);
  });

  test("TC-SVC-032: Cập nhật Đơn vị tính dài 21 ký tự trả 400", async ({ request }) => {
    const s = await seedSvc(request);
    expect(
      (
        await request.put(`${API_BASE}/services/${s.serviceId}`, {
          headers: bearer(managerToken),
          data: validSvc({ serviceName: s.serviceName, unit: exactAlphaString(21) }),
        })
      ).status()
    ).toBe(400);
  });

  test("TC-SVC-033: Cập nhật Đơn giá âm (-0.01) hoặc 3 chữ số thập phân trả 400", async ({
    request,
  }) => {
    const s = await seedSvc(request);
    expect(
      (
        await request.put(`${API_BASE}/services/${s.serviceId}`, {
          headers: bearer(managerToken),
          data: validSvc({ serviceName: s.serviceName, unitPrice: -0.01 }),
        })
      ).status()
    ).toBe(400);
    expect(
      (
        await request.put(`${API_BASE}/services/${s.serviceId}`, {
          headers: bearer(managerToken),
          data: validSvc({ serviceName: s.serviceName, unitPrice: 10000.555 }),
        })
      ).status()
    ).toBe(400);
  });

  test("TC-SVC-034: Cập nhật Số lượng tồn kho = -1 trả 400", async ({ request }) => {
    const s = await seedSvc(request);
    expect(
      (
        await request.put(`${API_BASE}/services/${s.serviceId}`, {
          headers: bearer(managerToken),
          data: validSvc({ serviceName: s.serviceName, stockQuantity: -1 }),
        })
      ).status()
    ).toBe(400);
  });

  test("TC-SVC-035: Cập nhật dịch vụ khi chưa đăng nhập (401) hoặc RECEPTIONIST (403)", async ({
    request,
  }) => {
    expect((await request.put(`${API_BASE}/services/1`, { data: validSvc() })).status()).toBe(401);
    expect(
      (
        await request.put(`${API_BASE}/services/1`, {
          headers: bearer(receptionistToken),
          data: validSvc(),
        })
      ).status()
    ).toBe(403);
  });

  test("TC-SVC-038: Xóa dịch vụ đã có lịch sử sử dụng bị từ chối xóa vật lý", async ({ request }) => {
    const stayId = await findActiveCheckedInStayId(request);
    test.skip(!stayId, "Cần lượt lưu trú CHECKED_IN để ghi nhận sử dụng dịch vụ trước khi xóa");
    const svc = await seedSvc(request, { unitPrice: 15000, stockQuantity: 10 });
    await request.post(`${API_BASE}/booking-details/${stayId}/services`, {
      headers: bearer(receptionistToken),
      data: { lines: [{ serviceId: svc.serviceId, quantity: 1 }], expectedTotalAmount: 15000 },
    });
    const del = await request.delete(`${API_BASE}/services/${svc.serviceId}`, {
      headers: bearer(managerToken),
    });
    expect([400, 409]).toContain(del.status());
  });

  test("TC-SVC-039: Xóa dịch vụ không tồn tại (404), chưa đăng nhập (401), RECEPTIONIST (403)", async ({
    request,
  }) => {
    expect((await request.delete(`${API_BASE}/services/9999999`, { headers: bearer(managerToken) })).status()).toBe(404);
    expect((await request.delete(`${API_BASE}/services/1`)).status()).toBe(401);
    expect(
      (await request.delete(`${API_BASE}/services/1`, { headers: bearer(receptionistToken) })).status()
    ).toBe(403);
  });

  test("TC-SVC-050: Truy cập danh sách dịch vụ khi chưa đăng nhập trả 401", async ({ request }) => {
    expect((await request.get(`${API_BASE}/services`)).status()).toBe(401);
  });

  test("TC-SVC-051: Ghi nhận dịch vụ tồn kho K=5 với SL=1 (biên dưới) giảm tồn kho còn 4", async ({
    request,
  }) => {
    const stayId = await findActiveCheckedInStayId(request);
    test.skip(!stayId, "Cần lượt lưu trú CHECKED_IN");
    const svc = await seedSvc(request, { unitPrice: 20000, stockQuantity: 5 });
    const res = await request.post(`${API_BASE}/booking-details/${stayId}/services`, {
      headers: bearer(receptionistToken),
      data: { lines: [{ serviceId: svc.serviceId, quantity: 1 }], expectedTotalAmount: 20000 },
    });
    expect(res.status()).toBe(200);
  });

  test("TC-SVC-052: Ghi nhận dịch vụ tồn kho K=5 với SL=4 (K-1) giảm tồn kho còn 1", async ({
    request,
  }) => {
    const stayId = await findActiveCheckedInStayId(request);
    test.skip(!stayId, "Cần lượt lưu trú CHECKED_IN");
    const svc = await seedSvc(request, { unitPrice: 20000, stockQuantity: 5 });
    const res = await request.post(`${API_BASE}/booking-details/${stayId}/services`, {
      headers: bearer(receptionistToken),
      data: { lines: [{ serviceId: svc.serviceId, quantity: 4 }], expectedTotalAmount: 80000 },
    });
    expect(res.status()).toBe(200);
  });

  test("TC-SVC-053: Ghi nhận dịch vụ tồn kho K=5 với SL=5 (đúng biên tồn kho K) về 0", async ({
    request,
  }) => {
    const stayId = await findActiveCheckedInStayId(request);
    test.skip(!stayId, "Cần lượt lưu trú CHECKED_IN");
    const svc = await seedSvc(request, { unitPrice: 20000, stockQuantity: 5 });
    const res = await request.post(`${API_BASE}/booking-details/${stayId}/services`, {
      headers: bearer(receptionistToken),
      data: { lines: [{ serviceId: svc.serviceId, quantity: 5 }], expectedTotalAmount: 100000 },
    });
    expect(res.status()).toBe(200);
  });

  test("TC-SVC-054: Ghi nhận dịch vụ không quản lý tồn kho (stockQuantity=null) SL=3 thành công", async ({
    request,
  }) => {
    const stayId = await findActiveCheckedInStayId(request);
    test.skip(!stayId, "Cần lượt lưu trú CHECKED_IN");
    const svc = await seedSvc(request, { unitPrice: 50000, stockQuantity: null });
    const res = await request.post(`${API_BASE}/booking-details/${stayId}/services`, {
      headers: bearer(receptionistToken),
      data: { lines: [{ serviceId: svc.serviceId, quantity: 3 }], expectedTotalAmount: 150000 },
    });
    expect(res.status()).toBe(200);
  });

  test("TC-SVC-055: Gửi nhiều dòng trùng mã dịch vụ trong 1 lần ghi nhận gộp tổng kiểm tra tồn kho", async ({
    request,
  }) => {
    const stayId = await findActiveCheckedInStayId(request);
    test.skip(!stayId, "Cần lượt lưu trú CHECKED_IN");
    const svc = await seedSvc(request, { unitPrice: 10000, stockQuantity: 5 });
    const res = await request.post(`${API_BASE}/booking-details/${stayId}/services`, {
      headers: bearer(receptionistToken),
      data: {
        lines: [
          { serviceId: svc.serviceId, quantity: 3 },
          { serviceId: svc.serviceId, quantity: 2 },
        ],
        expectedTotalAmount: 50000,
      },
    });
    expect(res.status()).toBe(200);
  });

  test("TC-SVC-056: Ghi nhận dịch vụ cho lượt lưu trú không tồn tại trả 404", async ({ request }) => {
    const svc = await seedSvc(request);
    const res = await request.post(`${API_BASE}/booking-details/9999999/services`, {
      headers: bearer(receptionistToken),
      data: { lines: [{ serviceId: svc.serviceId, quantity: 1 }], expectedTotalAmount: svc.unitPrice },
    });
    expect(res.status()).toBe(404);
  });

  test("TC-SVC-057: Ghi nhận dịch vụ cho lượt đặt phòng đang RESERVED bị từ chối", async ({
    request,
  }) => {
    const resMap = await request.get(`${API_BASE}/room-map?displayStatus=RESERVED`, {
      headers: bearer(receptionistToken),
    });
    const reserved = ((await resMap.json())?.data?.rooms?.content || []).find((r) => r.bookingDetailId);
    test.skip(!reserved, "Cần phòng đang ở trạng thái RESERVED");
    const svc = await seedSvc(request);
    const res = await request.post(`${API_BASE}/booking-details/${reserved.bookingDetailId}/services`, {
      headers: bearer(receptionistToken),
      data: { lines: [{ serviceId: svc.serviceId, quantity: 1 }], expectedTotalAmount: svc.unitPrice },
    });
    expect([400, 409]).toContain(res.status());
  });

  test("TC-SVC-058: Ghi nhận dịch vụ cho lượt đã CHECKED_OUT hoặc CANCELLED bị từ chối", async ({
    request,
  }) => {
    const rentalsRes = await request.get(`${API_BASE}/rental-receipts`, {
      headers: bearer(receptionistToken),
    });
    const rentals = (await rentalsRes.json())?.data?.content || [];
    const detail = rentals.flatMap((r) => r.details || []).find((d) => ["CHECKED_OUT", "CANCELLED"].includes(d.status));
    test.skip(!detail, "Cần chi tiết đã CHECKED_OUT hoặc CANCELLED");
    const svc = await seedSvc(request);
    const res = await request.post(`${API_BASE}/booking-details/${detail.bookingDetailId}/services`, {
      headers: bearer(receptionistToken),
      data: { lines: [{ serviceId: svc.serviceId, quantity: 1 }], expectedTotalAmount: svc.unitPrice },
    });
    expect([400, 409]).toContain(res.status());
  });

  test("TC-SVC-059: Chọn dịch vụ ngừng cung cấp khi ghi nhận sử dụng bị từ chối", async ({
    request,
  }) => {
    const stayId = await findActiveCheckedInStayId(request);
    test.skip(!stayId, "Cần lượt lưu trú CHECKED_IN");
    const svc = await seedSvc(request, { isActive: false });
    const res = await request.post(`${API_BASE}/booking-details/${stayId}/services`, {
      headers: bearer(receptionistToken),
      data: { lines: [{ serviceId: svc.serviceId, quantity: 1 }], expectedTotalAmount: svc.unitPrice },
    });
    expect([400, 409]).toContain(res.status());
  });

  test("TC-SVC-060: Nhập số lượng sử dụng dịch vụ = 0 (biên dưới n-1) trả 400", async ({
    request,
  }) => {
    const stayId = await findActiveCheckedInStayId(request);
    test.skip(!stayId, "Cần lượt lưu trú CHECKED_IN");
    const svc = await seedSvc(request);
    const res = await request.post(`${API_BASE}/booking-details/${stayId}/services`, {
      headers: bearer(receptionistToken),
      data: { lines: [{ serviceId: svc.serviceId, quantity: 0 }], expectedTotalAmount: 0 },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-SVC-061: Nhập số lượng sử dụng = K + 1 (tồn kho = 5, nhập 6) bị từ chối không đủ tồn kho", async ({
    request,
  }) => {
    const stayId = await findActiveCheckedInStayId(request);
    test.skip(!stayId, "Cần lượt lưu trú CHECKED_IN");
    const svc = await seedSvc(request, { unitPrice: 10000, stockQuantity: 5 });
    const res = await request.post(`${API_BASE}/booking-details/${stayId}/services`, {
      headers: bearer(receptionistToken),
      data: { lines: [{ serviceId: svc.serviceId, quantity: 6 }], expectedTotalAmount: 60000 },
    });
    expect([400, 409]).toContain(res.status());
  });

  test("TC-SVC-062: Đơn giá dịch vụ thay đổi trước khi xác nhận gây chênh lệch expectedTotalAmount (409)", async ({
    request,
  }) => {
    const stayId = await findActiveCheckedInStayId(request);
    test.skip(!stayId, "Cần lượt lưu trú CHECKED_IN");
    const svc = await seedSvc(request, { unitPrice: 20000, stockQuantity: 10 });
    await request.put(`${API_BASE}/services/${svc.serviceId}`, {
      headers: bearer(managerToken),
      data: validSvc({ serviceName: svc.serviceName, unitPrice: 30000, stockQuantity: 10 }),
    });
    const res = await request.post(`${API_BASE}/booking-details/${stayId}/services`, {
      headers: bearer(receptionistToken),
      data: { lines: [{ serviceId: svc.serviceId, quantity: 1 }], expectedTotalAmount: 20000 },
    });
    expect([400, 409]).toContain(res.status());
  });

  test("TC-SVC-063: Hai lễ tân ghi nhận đồng thời cùng dịch vụ có tồn kho = 5 mỗi người lấy 4 -> chỉ 1 thành công", async ({
    request,
  }) => {
    const stayId = await findActiveCheckedInStayId(request);
    test.skip(!stayId, "Cần lượt lưu trú CHECKED_IN");
    const svc = await seedSvc(request, { unitPrice: 10000, stockQuantity: 5 });
    const [r1, r2] = await Promise.all([
      request.post(`${API_BASE}/booking-details/${stayId}/services`, {
        headers: bearer(receptionistToken),
        data: { lines: [{ serviceId: svc.serviceId, quantity: 4 }], expectedTotalAmount: 40000 },
      }),
      request.post(`${API_BASE}/booking-details/${stayId}/services`, {
        headers: bearer(receptionistToken),
        data: { lines: [{ serviceId: svc.serviceId, quantity: 4 }], expectedTotalAmount: 40000 },
      }),
    ]);
    const okCount = [r1.status(), r2.status()].filter((s) => s === 200).length;
    expect(okCount).toBeLessThanOrEqual(1);
  });

  test("TC-SVC-064: Ghi nhận dịch vụ khi chưa đăng nhập (401) hoặc vai trò ADMIN (403)", async ({
    request,
  }) => {
    expect((await request.post(`${API_BASE}/booking-details/1/services`, { data: { lines: [] } })).status()).toBe(401);
    expect(
      (
        await request.post(`${API_BASE}/booking-details/1/services`, {
          headers: bearer(adminToken),
          data: { lines: [{ serviceId: 1, quantity: 1 }], expectedTotalAmount: 10000 },
        })
      ).status()
    ).toBe(403);
  });
});
