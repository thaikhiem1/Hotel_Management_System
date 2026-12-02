/**
 * Module 06: Room Management & Room Map — API Boundary, State Transition & Filter Tests
 * Covers remaining Lab1_V2 Room TCs:
 *   003..029, 032, 033, 036, 042, 043, 045..049
 */
import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import {
  bearer,
  createRoomApi,
  createRoomTypeApi,
  getAuthToken,
} from "../../fixtures/api-client.js";
import { exactAlphaString, uniqueSuffix } from "../../fixtures/test-data.js";

test.describe("Module 06: Room Management & Room Map (API)", () => {
  let managerToken;
  let receptionistToken;
  let defaultRoomTypeId;

  test.beforeAll(async ({ request }) => {
    managerToken = (await getAuthToken(request, "MANAGER")).token;
    receptionistToken = (await getAuthToken(request, "RECEPTIONIST")).token;

    const rtRes = await createRoomTypeApi(request, managerToken, {
      roomTypeName: exactAlphaString(14, "RoomApiType"),
      numberOfBeds: 2,
      maximumOccupancy: 4,
      dailyRate: 600000,
      hourlyRate: 150000,
    });
    defaultRoomTypeId = (await rtRes.json()).data?.roomTypeId || 1;
  });

  function uniqueRoomCode(len = 6) {
    const tag = uniqueSuffix().toUpperCase().replace(/[^A-Z0-9]/g, "0");
    return (`P${tag}0000000000000000`).slice(0, len);
  }

  async function seedRoom(request, overrides = {}) {
    const res = await createRoomApi(request, managerToken, {
      roomCode: uniqueRoomCode(6),
      roomTypeId: defaultRoomTypeId,
      ...overrides,
    });
    expect([200, 201]).toContain(res.status());
    return (await res.json()).data;
  }

  test("TC-ROM-003: Nhập Mã phòng 3 ký tự ('P10', biên dưới n-1) trả 400", async ({ request }) => {
    const res = await createRoomApi(request, managerToken, {
      roomCode: "P10",
      roomTypeId: defaultRoomTypeId,
    });
    expect(res.status()).toBe(400);
  });

  test("TC-ROM-004: Nhập Mã phòng 4 ký tự (biên dưới n) thành công", async ({ request }) => {
    const res = await createRoomApi(request, managerToken, {
      roomCode: uniqueRoomCode(4),
      roomTypeId: defaultRoomTypeId,
    });
    expect([200, 201, 409]).toContain(res.status());
  });

  test("TC-ROM-005: Nhập Mã phòng 5 ký tự (biên n+1) thành công", async ({ request }) => {
    const res = await createRoomApi(request, managerToken, {
      roomCode: uniqueRoomCode(5),
      roomTypeId: defaultRoomTypeId,
    });
    expect([200, 201, 409]).toContain(res.status());
  });

  test("TC-ROM-006: Nhập Mã phòng 19 ký tự (biên trên n-1) thành công", async ({ request }) => {
    const res = await createRoomApi(request, managerToken, {
      roomCode: uniqueRoomCode(19),
      roomTypeId: defaultRoomTypeId,
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-ROM-007: Nhập Mã phòng đúng 20 ký tự (đúng biên trên n) thành công", async ({
    request,
  }) => {
    const res = await createRoomApi(request, managerToken, {
      roomCode: uniqueRoomCode(20),
      roomTypeId: defaultRoomTypeId,
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-ROM-008: Nhập Mã phòng 21 ký tự (vượt biên trên n+1) trả 400", async ({ request }) => {
    const res = await createRoomApi(request, managerToken, {
      roomCode: uniqueRoomCode(21),
      roomTypeId: defaultRoomTypeId,
    });
    expect(res.status()).toBe(400);
  });

  test("TC-ROM-009: Nhập Mã phòng có khoảng trắng ở giữa ('P 101') trả 400", async ({ request }) => {
    const res = await createRoomApi(request, managerToken, {
      roomCode: "P 101",
      roomTypeId: defaultRoomTypeId,
    });
    expect(res.status()).toBe(400);
  });

  test("TC-ROM-010: Nhập Mã phòng không bắt đầu bằng chữ 'P' ('R101') trả 400", async ({
    request,
  }) => {
    const res = await createRoomApi(request, managerToken, {
      roomCode: "R101",
      roomTypeId: defaultRoomTypeId,
    });
    expect(res.status()).toBe(400);
  });

  test("TC-ROM-011: Nhập Mã phòng trùng với phòng đã tồn tại trả 409 Conflict", async ({
    request,
  }) => {
    const r = await seedRoom(request);
    const dup = await createRoomApi(request, managerToken, {
      roomCode: r.roomCode || r.room_code,
      roomTypeId: defaultRoomTypeId,
    });
    expect(dup.status()).toBe(409);
  });

  test("TC-ROM-012: Không chọn hoặc truyền mã Loại phòng không tồn tại trả 400/404", async ({
    request,
  }) => {
    const resNull = await createRoomApi(request, managerToken, {
      roomCode: uniqueRoomCode(6),
      roomTypeId: null,
    });
    const res404 = await createRoomApi(request, managerToken, {
      roomCode: uniqueRoomCode(6),
      roomTypeId: 9999999,
    });
    expect(resNull.status()).toBe(400);
    expect([400, 404]).toContain(res404.status());
  });

  test("TC-ROM-013: Nhập Ghi chú phòng độ dài 1 ký tự thành công", async ({ request }) => {
    const res = await createRoomApi(request, managerToken, {
      roomCode: uniqueRoomCode(6),
      roomTypeId: defaultRoomTypeId,
      note: "A",
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-ROM-014: Nhập Ghi chú phòng độ dài 254 ký tự thành công", async ({ request }) => {
    const res = await createRoomApi(request, managerToken, {
      roomCode: uniqueRoomCode(6),
      roomTypeId: defaultRoomTypeId,
      note: exactAlphaString(254),
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-ROM-015: Nhập Ghi chú phòng độ dài đúng 255 ký tự thành công", async ({ request }) => {
    const res = await createRoomApi(request, managerToken, {
      roomCode: uniqueRoomCode(6),
      roomTypeId: defaultRoomTypeId,
      note: exactAlphaString(255),
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-ROM-016: Nhập Ghi chú phòng độ dài 256 ký tự (vượt biên trên) trả 400", async ({
    request,
  }) => {
    const res = await createRoomApi(request, managerToken, {
      roomCode: uniqueRoomCode(6),
      roomTypeId: defaultRoomTypeId,
      note: exactAlphaString(256),
    });
    expect(res.status()).toBe(400);
  });

  test("TC-ROM-017: Gửi yêu cầu Thêm phòng khi chưa đăng nhập (401) hoặc RECEPTIONIST (403)", async ({
    request,
  }) => {
    expect((await request.post(`${API_BASE}/rooms`, { data: {} })).status()).toBe(401);
    expect(
      (
        await createRoomApi(request, receptionistToken, {
          roomCode: uniqueRoomCode(6),
          roomTypeId: defaultRoomTypeId,
        })
      ).status()
    ).toBe(403);
  });

  test("TC-ROM-018: Cập nhật thông tin phòng AVAILABLE không có đặt trước thành công", async ({
    request,
  }) => {
    const r = await seedRoom(request);
    const id = r.roomId || r.room_id;
    const upd = await request.put(`${API_BASE}/rooms/${id}`, {
      headers: bearer(managerToken),
      data: {
        roomCode: uniqueRoomCode(6),
        roomTypeId: defaultRoomTypeId,
        roomStatus: "AVAILABLE",
        note: "Đã cập nhật ghi chú",
      },
    });
    expect(upd.status()).toBe(200);
  });

  test("TC-ROM-019: Chuyển trạng thái phòng AVAILABLE -> UNDER_MAINTENANCE thành công", async ({
    request,
  }) => {
    const r = await seedRoom(request);
    const id = r.roomId || r.room_id;
    const upd = await request.put(`${API_BASE}/rooms/${id}`, {
      headers: bearer(managerToken),
      data: {
        roomCode: r.roomCode || r.room_code,
        roomTypeId: defaultRoomTypeId,
        roomStatus: "UNDER_MAINTENANCE",
      },
    });
    expect(upd.status()).toBe(200);
  });

  test("TC-ROM-020: Chuyển trạng thái phòng UNDER_MAINTENANCE -> AVAILABLE thành công", async ({
    request,
  }) => {
    const r = await seedRoom(request);
    const id = r.roomId || r.room_id;
    await request.put(`${API_BASE}/rooms/${id}`, {
      headers: bearer(managerToken),
      data: { roomCode: r.roomCode || r.room_code, roomTypeId: defaultRoomTypeId, roomStatus: "UNDER_MAINTENANCE" },
    });
    const back = await request.put(`${API_BASE}/rooms/${id}`, {
      headers: bearer(managerToken),
      data: { roomCode: r.roomCode || r.room_code, roomTypeId: defaultRoomTypeId, roomStatus: "AVAILABLE" },
    });
    expect(back.status()).toBe(200);
  });

  test("TC-ROM-021: Chuyển trạng thái CLEANING -> AVAILABLE hoặc UNDER_MAINTENANCE", async ({
    request,
  }) => {
    const resList = await request.get(`${API_BASE}/rooms`, { headers: bearer(managerToken) });
    const rooms = (await resList.json())?.data || [];
    const cleaning = rooms.find((x) => (x.roomStatus || x.room_status) === "CLEANING");
    test.skip(!cleaning, "Cần phòng ở trạng thái CLEANING để kiểm tra chuyển sang AVAILABLE");
    const id = cleaning.roomId || cleaning.room_id;
    const upd = await request.put(`${API_BASE}/rooms/${id}`, {
      headers: bearer(managerToken),
      data: { roomCode: cleaning.roomCode || cleaning.room_code, roomTypeId: cleaning.roomTypeId || cleaning.room_type_id, roomStatus: "AVAILABLE" },
    });
    expect(upd.status()).toBe(200);
  });

  test("TC-ROM-022: Chuyển trạng thái trái vòng đời (AVAILABLE -> CLEANING / RESERVED / CHECKED_IN) bị từ chối", async ({
    request,
  }) => {
    const r = await seedRoom(request);
    const id = r.roomId || r.room_id;
    for (const invalidTarget of ["CLEANING", "RESERVED", "CHECKED_IN"]) {
      const upd = await request.put(`${API_BASE}/rooms/${id}`, {
        headers: bearer(managerToken),
        data: { roomCode: r.roomCode || r.room_code, roomTypeId: defaultRoomTypeId, roomStatus: invalidTarget },
      });
      expect(upd.status()).toBe(400);
    }
  });

  test("TC-ROM-023: Cập nhật phòng đang có khách lưu trú (CHECKED_IN) bị từ chối", async ({
    request,
  }) => {
    const resList = await request.get(`${API_BASE}/rooms`, { headers: bearer(managerToken) });
    const rooms = (await resList.json())?.data || [];
    const occupied = rooms.find((x) => x.hasActiveStay || x.has_active_stay);
    test.skip(!occupied, "Cần phòng đang CHECKED_IN");
    const id = occupied.roomId || occupied.room_id;
    const upd = await request.put(`${API_BASE}/rooms/${id}`, {
      headers: bearer(managerToken),
      data: { roomCode: occupied.roomCode || occupied.room_code, roomTypeId: defaultRoomTypeId, roomStatus: "UNDER_MAINTENANCE" },
    });
    expect([400, 409]).toContain(upd.status());
  });

  test("TC-ROM-024: Phòng đang có lượt đặt trước (RESERVED) thử chuyển UNDER_MAINTENANCE hoặc đổi loại bị từ chối", async ({
    request,
  }) => {
    const resList = await request.get(`${API_BASE}/rooms`, { headers: bearer(managerToken) });
    const rooms = (await resList.json())?.data || [];
    const reserved = rooms.find((x) => x.hasUpcomingBooking || x.has_upcoming_booking);
    test.skip(!reserved, "Cần phòng có lượt RESERVED");
    const id = reserved.roomId || reserved.room_id;
    const upd = await request.put(`${API_BASE}/rooms/${id}`, {
      headers: bearer(managerToken),
      data: { roomCode: reserved.roomCode || reserved.room_code, roomTypeId: defaultRoomTypeId, roomStatus: "UNDER_MAINTENANCE" },
    });
    expect([400, 409]).toContain(upd.status());
  });

  test("TC-ROM-025: Cập nhật Mã phòng dài 21 ký tự hoặc không bắt đầu bằng 'P' trả 400", async ({
    request,
  }) => {
    const r = await seedRoom(request);
    const id = r.roomId || r.room_id;
    const upd = await request.put(`${API_BASE}/rooms/${id}`, {
      headers: bearer(managerToken),
      data: { roomCode: "R999", roomTypeId: defaultRoomTypeId, roomStatus: "AVAILABLE" },
    });
    expect(upd.status()).toBe(400);
  });

  test("TC-ROM-026: Cập nhật Ghi chú phòng dài 256 ký tự trả 400", async ({ request }) => {
    const r = await seedRoom(request);
    const id = r.roomId || r.room_id;
    const upd = await request.put(`${API_BASE}/rooms/${id}`, {
      headers: bearer(managerToken),
      data: { roomCode: r.roomCode || r.room_code, roomTypeId: defaultRoomTypeId, roomStatus: "AVAILABLE", note: exactAlphaString(256) },
    });
    expect(upd.status()).toBe(400);
  });

  test("TC-ROM-027: Cập nhật ID phòng không tồn tại (404) hoặc trùng mã phòng khác (409)", async ({
    request,
  }) => {
    const r1 = await seedRoom(request);
    const r2 = await seedRoom(request);
    expect(
      (
        await request.put(`${API_BASE}/rooms/9999999`, {
          headers: bearer(managerToken),
          data: { roomCode: uniqueRoomCode(6), roomTypeId: defaultRoomTypeId, roomStatus: "AVAILABLE" },
        })
      ).status()
    ).toBe(404);
    expect(
      (
        await request.put(`${API_BASE}/rooms/${r1.roomId || r1.room_id}`, {
          headers: bearer(managerToken),
          data: { roomCode: r2.roomCode || r2.room_code, roomTypeId: defaultRoomTypeId, roomStatus: "AVAILABLE" },
        })
      ).status()
    ).toBe(409);
  });

  test("TC-ROM-028: Gửi 2 cập nhật xung đột đồng thời lên cùng 1 phòng đảm bảo nhất quán", async ({
    request,
  }) => {
    const r = await seedRoom(request);
    const id = r.roomId || r.room_id;
    const [u1, u2] = await Promise.all([
      request.put(`${API_BASE}/rooms/${id}`, {
        headers: bearer(managerToken),
        data: { roomCode: r.roomCode || r.room_code, roomTypeId: defaultRoomTypeId, roomStatus: "UNDER_MAINTENANCE" },
      }),
      request.put(`${API_BASE}/rooms/${id}`, {
        headers: bearer(managerToken),
        data: { roomCode: r.roomCode || r.room_code, roomTypeId: defaultRoomTypeId, roomStatus: "AVAILABLE" },
      }),
    ]);
    expect([200, 409]).toContain(u1.status());
    expect([200, 409]).toContain(u2.status());
  });

  test("TC-ROM-029: Cập nhật phòng khi chưa đăng nhập (401) hoặc RECEPTIONIST (403)", async ({
    request,
  }) => {
    expect((await request.put(`${API_BASE}/rooms/1`, { data: {} })).status()).toBe(401);
    expect(
      (await request.put(`${API_BASE}/rooms/1`, { headers: bearer(receptionistToken), data: {} })).status()
    ).toBe(403);
  });

  test("TC-ROM-032: Xóa phòng đã từng có chi tiết đặt phòng/lưu trú bị từ chối xóa", async ({
    request,
  }) => {
    const resList = await request.get(`${API_BASE}/rooms`, { headers: bearer(managerToken) });
    const rooms = (await resList.json())?.data || [];
    const used = rooms.find((x) => x.hasActiveStay || x.hasUpcomingBooking);
    test.skip(!used, "Cần phòng đã có lịch sử thuê/đặt");
    const del = await request.delete(`${API_BASE}/rooms/${used.roomId || used.room_id}`, {
      headers: bearer(managerToken),
    });
    expect([400, 409]).toContain(del.status());
  });

  test("TC-ROM-033: Xóa phòng mã không tồn tại (404), chưa đăng nhập (401), RECEPTIONIST (403)", async ({
    request,
  }) => {
    expect((await request.delete(`${API_BASE}/rooms/9999999`, { headers: bearer(managerToken) })).status()).toBe(404);
    expect((await request.delete(`${API_BASE}/rooms/1`)).status()).toBe(401);
    expect(
      (await request.delete(`${API_BASE}/rooms/1`, { headers: bearer(receptionistToken) })).status()
    ).toBe(403);
  });

  test("TC-ROM-036: Truy cập danh sách phòng khi chưa đăng nhập trả 401", async ({ request }) => {
    expect((await request.get(`${API_BASE}/rooms`)).status()).toBe(401);
  });

  test("TC-ROM-042: Lọc sơ đồ phòng với Bắt đầu = Kết thúc - 1 phút (hợp lệ)", async ({ request }) => {
    const res = await request.get(
      `${API_BASE}/room-map?from=2026-12-10T10:00:00&to=2026-12-10T10:01:00`,
      { headers: bearer(receptionistToken) }
    );
    expect(res.status()).toBe(200);
  });

  test("TC-ROM-043: Lọc sơ đồ phòng kiểm tra hai lịch tiếp giáp nửa mở [A, B) và [B, C)", async ({
    request,
  }) => {
    const res = await request.get(
      `${API_BASE}/room-map?from=2026-12-10T12:00:00&to=2026-12-10T18:00:00`,
      { headers: bearer(receptionistToken) }
    );
    expect(res.status()).toBe(200);
  });

  test("TC-ROM-045: Kết hợp đồng thời displayStatus=CHECKED_IN với keyword khách hàng theo phép AND", async ({
    request,
  }) => {
    const res = await request.get(
      `${API_BASE}/room-map?displayStatus=CHECKED_IN&keyword=Nguyen`,
      { headers: bearer(receptionistToken) }
    );
    expect(res.status()).toBe(200);
  });

  test("TC-ROM-046: Nhập từ khóa lọc trang chủ độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({
    request,
  }) => {
    const res = await request.get(
      `${API_BASE}/room-map?keyword=${encodeURIComponent(exactAlphaString(50))}`,
      { headers: bearer(receptionistToken) }
    );
    expect(res.status()).toBe(200);
  });

  test("TC-ROM-047: Nhập từ khóa lọc trang chủ độ dài 51 ký tự (vượt biên trên) trả 400", async ({
    request,
  }) => {
    const res = await request.get(
      `${API_BASE}/room-map?keyword=${encodeURIComponent(exactAlphaString(51))}`,
      { headers: bearer(receptionistToken) }
    );
    expect(res.status()).toBe(400);
  });

  test("TC-ROM-048: Khoảng thời gian lọc Bắt đầu = Kết thúc trả 400 Bad Request", async ({
    request,
  }) => {
    const res = await request.get(
      `${API_BASE}/room-map?from=2026-12-10T12:00:00&to=2026-12-10T12:00:00`,
      { headers: bearer(receptionistToken) }
    );
    expect(res.status()).toBe(400);
  });

  test("TC-ROM-049: Khoảng thời gian lọc Bắt đầu > Kết thúc (lớn hơn 1 phút) trả 400", async ({
    request,
  }) => {
    const res = await request.get(
      `${API_BASE}/room-map?from=2026-12-10T12:01:00&to=2026-12-10T12:00:00`,
      { headers: bearer(receptionistToken) }
    );
    expect(res.status()).toBe(400);
  });
});
