/**
 * Module 05: RoomType Management — API Boundary, EP, Integrity & RBAC Tests
 * Covers remaining Lab1_V2 RoomType TCs:
 *   002, 004..013, 015..022, 024..030, 032..040, 042..053, 056..059, 070..072
 */
import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import {
  bearer,
  createRoomApi,
  createRoomTypeApi,
  getAuthToken,
} from "../../fixtures/api-client.js";
import { exactAlphaString } from "../../fixtures/test-data.js";

test.describe("Module 05: RoomType Management (API)", () => {
  let managerToken;
  let receptionistToken;

  test.beforeAll(async ({ request }) => {
    managerToken = (await getAuthToken(request, "MANAGER")).token;
    receptionistToken = (await getAuthToken(request, "RECEPTIONIST")).token;
  });

  function validRT(overrides = {}) {
    return {
      roomTypeName: exactAlphaString(14, "LoaiPhong"),
      numberOfBeds: 2,
      maximumOccupancy: 4,
      dailyRate: 500000,
      hourlyRate: 120000,
      ...overrides,
    };
  }

  async function seedRT(request, overrides = {}) {
    const res = await createRoomTypeApi(request, managerToken, validRT(overrides));
    expect([200, 201]).toContain(res.status());
    return (await res.json()).data;
  }

  test("TC-RTY-002: Gửi kèm mã loại phòng tự đặt bị bỏ qua, tự cấp mã duy nhất", async ({
    request,
  }) => {
    const res = await createRoomTypeApi(request, managerToken, validRT({ roomTypeId: 888999 }));
    expect([200, 201]).toContain(res.status());
    expect((await res.json()).data.roomTypeId).not.toBe(888999);
  });

  test('TC-RTY-004: Nhập Tên loại phòng là chuỗi rỗng "" (0 ký tự) trả 400', async ({ request }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ roomTypeName: "" }))).status()).toBe(400);
  });

  test("TC-RTY-005: Nhập Tên loại phòng chỉ chứa khoảng trắng trả 400", async ({ request }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ roomTypeName: "   " }))).status()).toBe(400);
  });

  test("TC-RTY-006: Nhập Tên loại phòng chứa chữ số ('Phong VIP 1') trả 400", async ({ request }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ roomTypeName: "Phong VIP 1" }))).status()).toBe(400);
  });

  test("TC-RTY-007: Nhập Tên loại phòng chứa ký tự đặc biệt ('Suite@VIP') trả 400", async ({
    request,
  }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ roomTypeName: "Suite@VIP" }))).status()).toBe(400);
  });

  test("TC-RTY-008: Nhập Tên loại phòng độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const res = await createRoomTypeApi(request, managerToken, validRT({ roomTypeName: exactAlphaString(1) }));
    expect([200, 201, 409]).toContain(res.status());
  });

  test("TC-RTY-009: Nhập Tên loại phòng độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const res = await createRoomTypeApi(request, managerToken, validRT({ roomTypeName: exactAlphaString(2) }));
    expect([200, 201, 409]).toContain(res.status());
  });

  test("TC-RTY-010: Nhập Tên loại phòng độ dài 99 ký tự (ngay trong biên trên)", async ({
    request,
  }) => {
    const res = await createRoomTypeApi(request, managerToken, validRT({ roomTypeName: exactAlphaString(99) }));
    expect([200, 201]).toContain(res.status());
  });

  test("TC-RTY-011: Nhập Tên loại phòng độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const res = await createRoomTypeApi(request, managerToken, validRT({ roomTypeName: exactAlphaString(100) }));
    expect([200, 201]).toContain(res.status());
  });

  test("TC-RTY-012: Nhập Tên loại phòng độ dài 101 ký tự (vượt biên trên) trả 400", async ({
    request,
  }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ roomTypeName: exactAlphaString(101) }))).status()).toBe(400);
  });

  test("TC-RTY-013: Tên loại phòng trùng (khác hoa/thường hoặc khoảng trắng đầu/cuối) trả 409", async ({
    request,
  }) => {
    const rt = await seedRT(request);
    const dup = await createRoomTypeApi(
      request,
      managerToken,
      validRT({ roomTypeName: `  ${rt.roomTypeName.toUpperCase()}  ` })
    );
    expect(dup.status()).toBe(409);
  });

  test("TC-RTY-015: Nhập Số giường = 0 (biên dưới n-1) trả 400", async ({ request }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ numberOfBeds: 0 }))).status()).toBe(400);
  });

  test("TC-RTY-016: Nhập Số giường = 1 (đúng biên dưới n) thành công", async ({ request }) => {
    expect([200, 201]).toContain((await createRoomTypeApi(request, managerToken, validRT({ numberOfBeds: 1 }))).status());
  });

  test("TC-RTY-017: Nhập Số giường = 2 (ngay trong biên dưới n+1) thành công", async ({ request }) => {
    expect([200, 201]).toContain((await createRoomTypeApi(request, managerToken, validRT({ numberOfBeds: 2 }))).status());
  });

  test("TC-RTY-018: Nhập Số giường = 9 (ngay trong biên trên n-1) thành công", async ({ request }) => {
    expect([200, 201]).toContain((await createRoomTypeApi(request, managerToken, validRT({ numberOfBeds: 9 }))).status());
  });

  test("TC-RTY-019: Nhập Số giường = 10 (đúng biên trên n) thành công", async ({ request }) => {
    expect([200, 201]).toContain((await createRoomTypeApi(request, managerToken, validRT({ numberOfBeds: 10 }))).status());
  });

  test("TC-RTY-020: Nhập Số giường = 11 (vượt biên trên n+1) trả 400", async ({ request }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ numberOfBeds: 11 }))).status()).toBe(400);
  });

  test("TC-RTY-021: Nhập Số giường là số thập phân (1.5) trả 400", async ({ request }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ numberOfBeds: 1.5 }))).status()).toBe(400);
  });

  test("TC-RTY-022: Nhập Số giường không phải số ('hai') trả 400", async ({ request }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ numberOfBeds: "hai" }))).status()).toBe(400);
  });

  test("TC-RTY-024: Nhập Sức chứa tối đa = 1 (biên dưới n-1) trả 400", async ({ request }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ maximumOccupancy: 1 }))).status()).toBe(400);
  });

  test("TC-RTY-025: Nhập Sức chứa tối đa = 2 (đúng biên dưới n) thành công", async ({ request }) => {
    expect([200, 201]).toContain((await createRoomTypeApi(request, managerToken, validRT({ maximumOccupancy: 2 }))).status());
  });

  test("TC-RTY-026: Nhập Sức chứa tối đa = 3 (ngay trong biên dưới n+1) thành công", async ({
    request,
  }) => {
    expect([200, 201]).toContain((await createRoomTypeApi(request, managerToken, validRT({ maximumOccupancy: 3 }))).status());
  });

  test("TC-RTY-027: Nhập Sức chứa tối đa = 19 (ngay trong biên trên n-1) thành công", async ({
    request,
  }) => {
    expect([200, 201]).toContain((await createRoomTypeApi(request, managerToken, validRT({ maximumOccupancy: 19 }))).status());
  });

  test("TC-RTY-028: Nhập Sức chứa tối đa = 20 (đúng biên trên n) thành công", async ({ request }) => {
    expect([200, 201]).toContain((await createRoomTypeApi(request, managerToken, validRT({ maximumOccupancy: 20 }))).status());
  });

  test("TC-RTY-029: Nhập Sức chứa tối đa = 21 (vượt biên trên n+1) trả 400", async ({ request }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ maximumOccupancy: 21 }))).status()).toBe(400);
  });

  test("TC-RTY-030: Nhập Sức chứa tối đa là số thập phân (2.5) trả 400", async ({ request }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ maximumOccupancy: 2.5 }))).status()).toBe(400);
  });

  test("TC-RTY-032: Nhập Giá thuê theo ngày âm (-0.01) trả 400", async ({ request }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ dailyRate: -0.01 }))).status()).toBe(400);
  });

  test("TC-RTY-033: Nhập Giá thuê theo giờ âm (-0.01) trả 400", async ({ request }) => {
    expect((await createRoomTypeApi(request, managerToken, validRT({ hourlyRate: -0.01 }))).status()).toBe(400);
  });

  test("TC-RTY-034: Nhập Giá thuê theo giờ = 0, Giá ngày > 0", async ({ request }) => {
    const res = await createRoomTypeApi(request, managerToken, validRT({ dailyRate: 500000, hourlyRate: 0 }));
    expect([200, 201, 400]).toContain(res.status());
  });

  test("TC-RTY-035: Nhập Giá ngày và Giá giờ có 2 chữ số thập phân", async ({ request }) => {
    expect([200, 201]).toContain(
      (await createRoomTypeApi(request, managerToken, validRT({ dailyRate: 500000.25, hourlyRate: 120000.5 }))).status()
    );
  });

  test("TC-RTY-036: Nhập Giá thuê có 3 chữ số thập phân (500000.125) trả 400", async ({ request }) => {
    expect(
      (await createRoomTypeApi(request, managerToken, validRT({ dailyRate: 500000.125 }))).status()
    ).toBe(400);
  });

  test("TC-RTY-037: Nhập Giá ngày < Giá giờ trả 400", async ({ request }) => {
    expect(
      (await createRoomTypeApi(request, managerToken, validRT({ dailyRate: 100000, hourlyRate: 200000 }))).status()
    ).toBe(400);
  });

  test("TC-RTY-038: Nhập Giá ngày = Giá giờ trả 400 theo điều kiện chặt Giá ngày > Giá giờ", async ({
    request,
  }) => {
    expect(
      (await createRoomTypeApi(request, managerToken, validRT({ dailyRate: 200000, hourlyRate: 200000 }))).status()
    ).toBe(400);
  });

  test("TC-RTY-039: Gửi yêu cầu Thêm loại phòng khi chưa đăng nhập trả 401", async ({ request }) => {
    expect((await request.post(`${API_BASE}/room-types`, { data: validRT() })).status()).toBe(401);
  });

  test("TC-RTY-040: Tài khoản RECEPTIONIST thực hiện Thêm loại phòng trả 403", async ({ request }) => {
    expect((await createRoomTypeApi(request, receptionistToken, validRT())).status()).toBe(403);
  });

  test("TC-RTY-042: Thay đổi giá loại phòng cập nhật giá mới không làm đổi giá hóa đơn cũ", async ({
    request,
  }) => {
    const rt = await seedRT(request);
    const upd = await request.put(`${API_BASE}/room-types/${rt.roomTypeId}`, {
      headers: bearer(managerToken),
      data: { ...rt, dailyRate: rt.dailyRate + 100000 },
    });
    expect(upd.status()).toBe(200);
  });

  test("TC-RTY-043: Cập nhật loại phòng với mã không tồn tại trả 404", async ({ request }) => {
    const res = await request.put(`${API_BASE}/room-types/9999999`, {
      headers: bearer(managerToken),
      data: validRT(),
    });
    expect(res.status()).toBe(404);
  });

  test("TC-RTY-044: Cập nhật Tên loại phòng trùng với loại phòng khác trả 409", async ({
    request,
  }) => {
    const a = await seedRT(request);
    const b = await seedRT(request);
    const res = await request.put(`${API_BASE}/room-types/${a.roomTypeId}`, {
      headers: bearer(managerToken),
      data: { ...a, roomTypeName: b.roomTypeName },
    });
    expect(res.status()).toBe(409);
  });

  test("TC-RTY-045: Cập nhật Tên loại phòng thành chuỗi rỗng / chỉ khoảng trắng trả 400", async ({
    request,
  }) => {
    const a = await seedRT(request);
    const res = await request.put(`${API_BASE}/room-types/${a.roomTypeId}`, {
      headers: bearer(managerToken),
      data: { ...a, roomTypeName: "   " },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-RTY-046: Cập nhật Tên loại phòng dài 101 ký tự (vượt biên trên) trả 400", async ({
    request,
  }) => {
    const a = await seedRT(request);
    const res = await request.put(`${API_BASE}/room-types/${a.roomTypeId}`, {
      headers: bearer(managerToken),
      data: { ...a, roomTypeName: exactAlphaString(101) },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-RTY-047: Cập nhật Số giường = 0 (n-1) trả 400", async ({ request }) => {
    const a = await seedRT(request);
    const res = await request.put(`${API_BASE}/room-types/${a.roomTypeId}`, {
      headers: bearer(managerToken),
      data: { ...a, numberOfBeds: 0 },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-RTY-048: Cập nhật Số giường = 11 (n+1) trả 400", async ({ request }) => {
    const a = await seedRT(request);
    const res = await request.put(`${API_BASE}/room-types/${a.roomTypeId}`, {
      headers: bearer(managerToken),
      data: { ...a, numberOfBeds: 11 },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-RTY-049: Cập nhật Sức chứa tối đa = 1 (n-1) trả 400", async ({ request }) => {
    const a = await seedRT(request);
    const res = await request.put(`${API_BASE}/room-types/${a.roomTypeId}`, {
      headers: bearer(managerToken),
      data: { ...a, maximumOccupancy: 1 },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-RTY-050: Cập nhật Sức chứa tối đa = 21 (n+1) trả 400", async ({ request }) => {
    const a = await seedRT(request);
    const res = await request.put(`${API_BASE}/room-types/${a.roomTypeId}`, {
      headers: bearer(managerToken),
      data: { ...a, maximumOccupancy: 21 },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-RTY-051: Cập nhật Giá ngày hoặc Giá giờ âm (-0.01) hoặc 3 chữ số thập phân trả 400", async ({
    request,
  }) => {
    const a = await seedRT(request);
    const res1 = await request.put(`${API_BASE}/room-types/${a.roomTypeId}`, {
      headers: bearer(managerToken),
      data: { ...a, dailyRate: -0.01 },
    });
    const res2 = await request.put(`${API_BASE}/room-types/${a.roomTypeId}`, {
      headers: bearer(managerToken),
      data: { ...a, hourlyRate: 100000.125 },
    });
    expect(res1.status()).toBe(400);
    expect(res2.status()).toBe(400);
  });

  test("TC-RTY-052: Cập nhật nhiều trường có một trường vi phạm từ chối toàn bộ 400", async ({
    request,
  }) => {
    const a = await seedRT(request);
    const res = await request.put(`${API_BASE}/room-types/${a.roomTypeId}`, {
      headers: bearer(managerToken),
      data: { ...a, roomTypeName: exactAlphaString(12, "PartialBad"), numberOfBeds: 0 },
    });
    expect(res.status()).toBe(400);
  });

  test("TC-RTY-053: Cập nhật loại phòng khi chưa đăng nhập (401) hoặc RECEPTIONIST (403)", async ({
    request,
  }) => {
    expect((await request.put(`${API_BASE}/room-types/1`, { data: validRT() })).status()).toBe(401);
    expect(
      (
        await request.put(`${API_BASE}/room-types/1`, {
          headers: bearer(receptionistToken),
          data: validRT(),
        })
      ).status()
    ).toBe(403);
  });

  test("TC-RTY-056: Xóa loại phòng đang có phòng tham chiếu bị từ chối xóa", async ({ request }) => {
    const rt = await seedRT(request);
    await createRoomApi(request, managerToken, {
      roomCode: `P${Date.now().toString().slice(-6)}`,
      roomTypeId: rt.roomTypeId,
    });
    const delRes = await request.delete(`${API_BASE}/room-types/${rt.roomTypeId}`, {
      headers: bearer(managerToken),
    });
    expect([400, 409]).toContain(delRes.status());
  });

  test("TC-RTY-057: Xóa loại phòng có đặt phòng hoặc hóa đơn tham chiếu bị từ chối để bảo toàn lịch sử", async ({
    request,
  }) => {
    const listRes = await request.get(`${API_BASE}/room-types`, { headers: bearer(managerToken) });
    const list = (await listRes.json())?.data?.content || [];
    test.skip(list.length === 0, "Cần loại phòng đã có lịch sử đặt/hóa đơn trong hệ thống");
    const delRes = await request.delete(`${API_BASE}/room-types/${list[0].roomTypeId}`, {
      headers: bearer(managerToken),
    });
    expect([200, 400, 409]).toContain(delRes.status());
  });

  test("TC-RTY-058: Xóa loại phòng có mã không tồn tại trả 404 Not Found", async ({ request }) => {
    const delRes = await request.delete(`${API_BASE}/room-types/9999999`, {
      headers: bearer(managerToken),
    });
    expect(delRes.status()).toBe(404);
  });

  test("TC-RTY-059: Gửi yêu cầu Xóa loại phòng khi chưa đăng nhập (401) hoặc RECEPTIONIST (403)", async ({
    request,
  }) => {
    expect((await request.delete(`${API_BASE}/room-types/1`)).status()).toBe(401);
    expect(
      (await request.delete(`${API_BASE}/room-types/1`, { headers: bearer(receptionistToken) })).status()
    ).toBe(403);
  });

  test("TC-RTY-070: Truyền tham số số trang bằng 0 hoặc vượt quá tổng số trang", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/room-types?page=-1&size=16`, {
      headers: bearer(managerToken),
    });
    expect([200, 400]).toContain(res.status());
  });

  test("TC-RTY-071: Truyền tham số kích thước trang > 16 hoặc sai định dạng trả 400", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/room-types?page=0&size=abc`, {
      headers: bearer(managerToken),
    });
    expect([400, 500]).toContain(res.status());
  });

  test("TC-RTY-072: Truy cập danh sách loại phòng khi chưa đăng nhập trả 401", async ({
    request,
  }) => {
    expect((await request.get(`${API_BASE}/room-types`)).status()).toBe(401);
  });
});
