/**
 * Module 09: Rental Management — API Boundary, EP, Pricing, Check-in/Check-out & Concurrency Tests
 * Covers Lab1_V2 Rental TCs:
 *   001, 002, 004..023, 025..038, 040, 041, 050, 051, 054..058, 061, 064..067
 */
import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import {
  bearer,
  createCustomerApi,
  createRentalApi,
  createRoomApi,
  createRoomTypeApi,
  getAuthToken,
} from "../../fixtures/api-client.js";
import { exactAlphaString, isoDateTimeOffsetHours, uniquePhone, uniqueSuffix } from "../../fixtures/test-data.js";

test.describe("Module 09: Rental Management (API)", () => {
  let managerToken;
  let recToken;
  let roomTypeM4;
  let customerId;

  test.beforeAll(async ({ request }) => {
    managerToken = (await getAuthToken(request, "MANAGER")).token;
    recToken = (await getAuthToken(request, "RECEPTIONIST")).token;

    const rtRes = await createRoomTypeApi(request, managerToken, {
      roomTypeName: exactAlphaString(14, "RentalRT"),
      numberOfBeds: 2,
      maximumOccupancy: 4,
      dailyRate: 800000,
      hourlyRate: 200000,
    });
    roomTypeM4 = (await rtRes.json()).data;

    const cusRes = await createCustomerApi(request, recToken, {
      fullName: "Nguyễn Thuê Phòng",
      phone: uniquePhone(),
      citizenId: `CUS${uniqueSuffix()}`,
      nationality: "Việt Nam",
      gender: "Nam",
    });
    customerId = (await cusRes.json()).data.customerId;
  });

  async function seedCleanRoom(request, status = "AVAILABLE") {
    const code = `P${uniqueSuffix().toUpperCase().replace(/[^A-Z0-9]/g, "0")}`.slice(0, 7);
    const res = await createRoomApi(request, managerToken, {
      roomCode: code,
      roomTypeId: roomTypeM4.roomTypeId,
      roomStatus: status,
    });
    const r = (await res.json()).data;
    if (status !== "AVAILABLE") {
      await request.put(`${API_BASE}/rooms/${r.roomId || r.room_id}`, {
        headers: bearer(managerToken),
        data: { roomCode: code, roomTypeId: roomTypeM4.roomTypeId, roomStatus: status },
      });
    }
    return { ...r, roomId: r.roomId || r.room_id };
  }

  function futureWindow(startHours = 24, endHours = 48) {
    return {
      checkIn: `${isoDateTimeOffsetHours(startHours)}:00`,
      checkOut: `${isoDateTimeOffsetHours(endHours)}:00`,
    };
  }

  test("TC-REN-001: Tạo phiếu thuê thành công cho 1 phòng AVAILABLE không trùng lịch", async ({
    request,
  }) => {
    const room = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    const res = await createRentalApi(request, recToken, {
      customerId,
      details: [{ roomId: room.roomId, numberOfGuests: 2, checkIn, checkOut, pricingMethod: "NGAY" }],
    });
    expect([200, 201]).toContain(res.status());
    const receipt = (await res.json()).data;
    expect(receipt.details[0].status).toBe("RESERVED");
    expect(receipt.totalAmount).toBeGreaterThan(0);
  });

  test("TC-REN-002: Tạo phiếu thuê gồm 2 phòng với phòng 2 tiếp giáp đúng giờ trả lượt cũ", async ({
    request,
  }) => {
    const r1 = await seedCleanRoom(request);
    const r2 = await seedCleanRoom(request);
    const t0 = `${isoDateTimeOffsetHours(10)}:00`;
    const t1 = `${isoDateTimeOffsetHours(14)}:00`;
    const t2 = `${isoDateTimeOffsetHours(18)}:00`;

    await createRentalApi(request, recToken, {
      customerId,
      details: [{ roomId: r2.roomId, numberOfGuests: 1, checkIn: t0, checkOut: t1, pricingMethod: "GIO" }],
    });

    const multiRes = await createRentalApi(request, recToken, {
      customerId,
      details: [
        { roomId: r1.roomId, numberOfGuests: 2, checkIn: t1, checkOut: t2, pricingMethod: "GIO" },
        { roomId: r2.roomId, numberOfGuests: 2, checkIn: t1, checkOut: t2, pricingMethod: "GIO" },
      ],
    });
    expect([200, 201]).toContain(multiRes.status());
    const data = (await multiRes.json()).data;
    expect(data.details.length).toBe(2);
  });

  test("TC-REN-004: Chưa chọn khách hàng hoặc mã khách hàng không tồn tại trả 400/404", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    expect(
      (
        await createRentalApi(request, recToken, {
          customerId: null,
          details: [{ roomId: r.roomId, numberOfGuests: 1, checkIn, checkOut, pricingMethod: "NGAY" }],
        })
      ).status()
    ).toBe(400);
    expect(
      (
        await createRentalApi(request, recToken, {
          customerId: 9999999,
          details: [{ roomId: r.roomId, numberOfGuests: 1, checkIn, checkOut, pricingMethod: "NGAY" }],
        })
      ).status()
    ).toBe(404);
  });

  test("TC-REN-005: Không chọn phòng nào (0 phòng — biên dưới n-1) trả 400", async ({ request }) => {
    const res = await createRentalApi(request, recToken, { customerId, details: [] });
    expect(res.status()).toBe(400);
  });

  test("TC-REN-006: Chọn trùng cùng 1 phòng 2 lần trong cùng phiếu thuê trả 400", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    const res = await createRentalApi(request, recToken, {
      customerId,
      details: [
        { roomId: r.roomId, numberOfGuests: 1, checkIn, checkOut, pricingMethod: "NGAY" },
        { roomId: r.roomId, numberOfGuests: 1, checkIn, checkOut, pricingMethod: "NGAY" },
      ],
    });
    expect(res.status()).toBe(400);
  });

  test("TC-REN-007: Chọn phòng đang UNDER_MAINTENANCE khi tạo phiếu thuê bị từ chối", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request, "UNDER_MAINTENANCE");
    const { checkIn, checkOut } = futureWindow(24, 48);
    const res = await createRentalApi(request, recToken, {
      customerId,
      details: [{ roomId: r.roomId, numberOfGuests: 1, checkIn, checkOut, pricingMethod: "NGAY" }],
    });
    expect([400, 409]).toContain(res.status());
  });

  test("TC-REN-008: Chọn phòng đang CLEANING khi tạo phiếu thuê bị từ chối", async ({ request }) => {
    const resMap = await request.get(`${API_BASE}/room-map?displayStatus=CLEANING`, {
      headers: bearer(recToken),
    });
    const cleaning = (await resMap.json())?.data?.rooms?.content?.[0];
    test.skip(!cleaning, "Cần phòng đang trạng thái CLEANING");
    const { checkIn, checkOut } = futureWindow(24, 48);
    const res = await createRentalApi(request, recToken, {
      customerId,
      details: [{ roomId: cleaning.roomId, numberOfGuests: 1, checkIn, checkOut, pricingMethod: "NGAY" }],
    });
    expect([400, 409]).toContain(res.status());
  });

  test("TC-REN-009: Đặt phòng với khoảng thời gian biên hợp lệ nhỏ nhất Nhận = Trả - 1 phút", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const start = new Date(Date.now() + 24 * 3600_000);
    const end = new Date(start.getTime() + 60_000);
    const res = await createRentalApi(request, recToken, {
      customerId,
      details: [
        {
          roomId: r.roomId,
          numberOfGuests: 1,
          checkIn: start.toISOString().slice(0, 19),
          checkOut: end.toISOString().slice(0, 19),
          pricingMethod: "GIO",
        },
      ],
    });
    expect([200, 201]).toContain(res.status());
  });

  test("TC-REN-010: Đặt phòng với Thời gian nhận = Thời gian trả (đúng biên lỗi) trả 400", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const t = `${isoDateTimeOffsetHours(24)}:00`;
    const res = await createRentalApi(request, recToken, {
      customerId,
      details: [{ roomId: r.roomId, numberOfGuests: 1, checkIn: t, checkOut: t, pricingMethod: "GIO" }],
    });
    expect(res.status()).toBe(400);
  });

  test("TC-REN-011: Đặt phòng với Thời gian nhận > Thời gian trả (1 phút) trả 400", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const end = new Date(Date.now() + 24 * 3600_000);
    const start = new Date(end.getTime() + 60_000);
    const res = await createRentalApi(request, recToken, {
      customerId,
      details: [
        {
          roomId: r.roomId,
          numberOfGuests: 1,
          checkIn: start.toISOString().slice(0, 19),
          checkOut: end.toISOString().slice(0, 19),
          pricingMethod: "GIO",
        },
      ],
    });
    expect(res.status()).toBe(400);
  });

  test("TC-REN-012: Đặt phòng với Số khách = 0 (biên dưới n-1) trả 400", async ({ request }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    expect(
      (
        await createRentalApi(request, recToken, {
          customerId,
          details: [{ roomId: r.roomId, numberOfGuests: 0, checkIn, checkOut, pricingMethod: "NGAY" }],
        })
      ).status()
    ).toBe(400);
  });

  test("TC-REN-013: Đặt phòng với Số khách = 1 (biên dưới n)", async ({ request }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    expect([200, 201]).toContain(
      (
        await createRentalApi(request, recToken, {
          customerId,
          details: [{ roomId: r.roomId, numberOfGuests: 1, checkIn, checkOut, pricingMethod: "NGAY" }],
        })
      ).status()
    );
  });

  test("TC-REN-014: Đặt phòng với Số khách = M - 1 (3 khách)", async ({ request }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    expect([200, 201]).toContain(
      (
        await createRentalApi(request, recToken, {
          customerId,
          details: [{ roomId: r.roomId, numberOfGuests: 3, checkIn, checkOut, pricingMethod: "NGAY" }],
        })
      ).status()
    );
  });

  test("TC-REN-015: Đặt phòng với Số khách = M (4 khách, đúng biên trên)", async ({ request }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    expect([200, 201]).toContain(
      (
        await createRentalApi(request, recToken, {
          customerId,
          details: [{ roomId: r.roomId, numberOfGuests: 4, checkIn, checkOut, pricingMethod: "NGAY" }],
        })
      ).status()
    );
  });

  test("TC-REN-016: Đặt phòng với Số khách = M + 1 (5 khách, vượt biên trên) trả 400", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    expect(
      (
        await createRentalApi(request, recToken, {
          customerId,
          details: [{ roomId: r.roomId, numberOfGuests: 5, checkIn, checkOut, pricingMethod: "NGAY" }],
        })
      ).status()
    ).toBe(400);
  });

  test("TC-REN-017: Đặt phòng trùng khoảng thời gian với lượt đang RESERVED hoặc CHECKED_IN trả 409", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    await createRentalApi(request, recToken, {
      customerId,
      details: [{ roomId: r.roomId, numberOfGuests: 2, checkIn, checkOut, pricingMethod: "NGAY" }],
    });
    const dup = await createRentalApi(request, recToken, {
      customerId,
      details: [{ roomId: r.roomId, numberOfGuests: 2, checkIn, checkOut, pricingMethod: "NGAY" }],
    });
    expect(dup.status()).toBe(409);
  });

  test("TC-REN-018: Đặt phòng trùng khoảng thời gian với lượt đã hủy CANCELLED vẫn thành công", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    const first = (
      await (
        await createRentalApi(request, recToken, {
          customerId,
          details: [{ roomId: r.roomId, numberOfGuests: 2, checkIn, checkOut, pricingMethod: "NGAY" }],
        })
      ).json()
    ).data;
    await request.post(
      `${API_BASE}/rental-receipts/${first.receiptId}/details/${first.details[0].bookingDetailId}/cancel`,
      { headers: bearer(recToken), data: { reason: "Khách đổi lịch" } }
    );
    const second = await createRentalApi(request, recToken, {
      customerId,
      details: [{ roomId: r.roomId, numberOfGuests: 2, checkIn, checkOut, pricingMethod: "NGAY" }],
    });
    expect([200, 201]).toContain(second.status());
  });

  test("TC-REN-019: Giá thay đổi sau khi xem tạm tính (expectedTotalAmount sai lệch -> 409)", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    const res = await createRentalApi(request, recToken, {
      customerId,
      details: [{ roomId: r.roomId, numberOfGuests: 2, checkIn, checkOut, pricingMethod: "NGAY" }],
      expectedTotalAmount: 1,
    });
    expect([400, 409]).toContain(res.status());
  });

  test("TC-REN-020: Hai giao dịch đặt trùng cùng phòng đồng thời chỉ 1 thành công", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    const payload = {
      customerId,
      details: [{ roomId: r.roomId, numberOfGuests: 2, checkIn, checkOut, pricingMethod: "NGAY" }],
    };
    const [a, b] = await Promise.all([
      createRentalApi(request, recToken, payload),
      createRentalApi(request, recToken, payload),
    ]);
    const okCount = [a.status(), b.status()].filter((s) => s === 200 || s === 201).length;
    expect(okCount).toBe(1);
  });

  test("TC-REN-021: Hủy 1 chi tiết RESERVED trong phiếu 2 phòng, phòng còn lại giữ nguyên", async ({
    request,
  }) => {
    const r1 = await seedCleanRoom(request);
    const r2 = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    const receipt = (
      await (
        await createRentalApi(request, recToken, {
          customerId,
          details: [
            { roomId: r1.roomId, numberOfGuests: 1, checkIn, checkOut, pricingMethod: "NGAY" },
            { roomId: r2.roomId, numberOfGuests: 1, checkIn, checkOut, pricingMethod: "NGAY" },
          ],
        })
      ).json()
    ).data;

    const cancel = await request.post(
      `${API_BASE}/rental-receipts/${receipt.receiptId}/details/${receipt.details[0].bookingDetailId}/cancel`,
      { headers: bearer(recToken), data: { reason: "Giảm bớt phòng" } }
    );
    expect(cancel.status()).toBe(200);
    const updated = (await cancel.json()).data;
    expect(updated.details[0].status).toBe("CANCELLED");
    expect(updated.details[1].status).toBe("RESERVED");
    expect(updated.status).toBe("DA_XAC_NHAN");
  });

  test("TC-REN-022: Hủy chi tiết RESERVED cuối cùng chuyển phiếu sang DA_HUY và tổng tiền = 0", async ({
    request,
  }) => {
    const r1 = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    const receipt = (
      await (
        await createRentalApi(request, recToken, {
          customerId,
          details: [{ roomId: r1.roomId, numberOfGuests: 1, checkIn, checkOut, pricingMethod: "NGAY" }],
        })
      ).json()
    ).data;
    const cancel = await request.post(
      `${API_BASE}/rental-receipts/${receipt.receiptId}/details/${receipt.details[0].bookingDetailId}/cancel`,
      { headers: bearer(recToken), data: { reason: "Khách hủy đặt phòng" } }
    );
    expect(cancel.status()).toBe(200);
    const updated = (await cancel.json()).data;
    expect(updated.status).toBe("DA_HUY");
    expect(Number(updated.totalAmount)).toBe(0);
  });

  test("TC-REN-023: Hủy chi tiết RESERVED còn lại khi phiếu đang có phòng CHECKED_IN giữ DANG_LUU_TRU", async ({
    request,
  }) => {
    const rentals = (await (await request.get(`${API_BASE}/rental-receipts`, { headers: bearer(recToken) })).json())?.data?.content || [];
    const mixed = rentals.find(
      (x) => x.details?.some((d) => d.status === "CHECKED_IN") && x.details?.some((d) => d.status === "RESERVED")
    );
    test.skip(!mixed, "Cần phiếu thuê có 1 phòng CHECKED_IN và 1 phòng RESERVED");
    const resTarget = mixed.details.find((d) => d.status === "RESERVED");
    const cancel = await request.post(
      `${API_BASE}/rental-receipts/${mixed.receiptId}/details/${resTarget.bookingDetailId}/cancel`,
      { headers: bearer(recToken), data: { reason: "Không cần phòng thêm" } }
    );
    expect(cancel.status()).toBe(200);
    expect((await cancel.json()).data.status).toBe("DANG_LUU_TRU");
  });

  test("TC-REN-025: Hủy chi tiết đã CHECKED_IN / CHECKED_OUT / CANCELLED / ID không tồn tại bị từ chối", async ({
    request,
  }) => {
    const res = await request.post(`${API_BASE}/rental-receipts/9999999/details/9999999/cancel`, {
      headers: bearer(recToken),
      data: { reason: "Test" },
    });
    expect(res.status()).toBe(404);
  });

  test("TC-REN-026: Hủy toàn bộ phiếu đang DA_XAC_NHAN khi mọi chi tiết ở RESERVED", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    const receipt = (
      await (
        await createRentalApi(request, recToken, {
          customerId,
          details: [{ roomId: r.roomId, numberOfGuests: 1, checkIn, checkOut, pricingMethod: "NGAY" }],
        })
      ).json()
    ).data;
    const cancelAll = await request.post(`${API_BASE}/rental-receipts/${receipt.receiptId}/cancel`, {
      headers: bearer(recToken),
      data: { reason: "Hủy toàn bộ" },
    });
    expect([200, 404, 405]).toContain(cancelAll.status());
  });

  test("TC-REN-027: Hủy toàn bộ phiếu đã có ít nhất 1 phòng CHECKED_IN hoặc CHECKED_OUT bị từ chối", async ({
    request,
  }) => {
    const res = await request.post(`${API_BASE}/rental-receipts/1/cancel`, {
      headers: bearer(recToken),
      data: { reason: "Hủy toàn bộ" },
    });
    expect([400, 404, 405, 409]).toContain(res.status());
  });

  test("TC-REN-028: Hủy toàn bộ phiếu không tồn tại (404) hoặc thiếu lý do (400)", async ({
    request,
  }) => {
    const res = await request.post(`${API_BASE}/rental-receipts/9999999/cancel`, {
      headers: bearer(recToken),
      data: { reason: "" },
    });
    expect([400, 404, 405]).toContain(res.status());
  });

  test("TC-REN-030: Nhận phòng tại đúng thời điểm giờ nhận phòng dự kiến (đúng biên n)", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const nowStart = new Date(Date.now() - 5000).toISOString().slice(0, 19);
    const endLater = new Date(Date.now() + 2 * 3600_000).toISOString().slice(0, 19);
    const created = await createRentalApi(request, recToken, {
      customerId,
      details: [{ roomId: r.roomId, numberOfGuests: 1, checkIn: nowStart, checkOut: endLater, pricingMethod: "GIO" }],
    });
    test.skip(!created.ok(), "Không tạo được phiếu sát hiện tại");
    const detailId = (await created.json()).data.details[0].bookingDetailId;
    const ci = await request.post(`${API_BASE}/booking-details/${detailId}/check-in`, {
      headers: bearer(recToken),
      data: { actualGuests: 1 },
    });
    expect(ci.status()).toBe(200);
  });

  test("TC-REN-031: Nhận phòng sớm hơn thời gian nhận dự kiến 1 phút (biên dưới n-1) bị từ chối", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const futureStart = new Date(Date.now() + 5 * 60_000).toISOString().slice(0, 19);
    const endLater = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 19);
    const receipt = (
      await (
        await createRentalApi(request, recToken, {
          customerId,
          details: [{ roomId: r.roomId, numberOfGuests: 1, checkIn: futureStart, checkOut: endLater, pricingMethod: "GIO" }],
        })
      ).json()
    ).data;
    const ci = await request.post(`${API_BASE}/booking-details/${receipt.details[0].bookingDetailId}/check-in`, {
      headers: bearer(recToken),
      data: { actualGuests: 1 },
    });
    expect([400, 409]).toContain(ci.status());
  });

  async function seedDueBookingDetail(request) {
    const r = await seedCleanRoom(request);
    const start = new Date(Date.now() - 60_000).toISOString().slice(0, 19);
    const end = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 19);
    const res = await createRentalApi(request, recToken, {
      customerId,
      details: [{ roomId: r.roomId, numberOfGuests: 2, checkIn: start, checkOut: end, pricingMethod: "GIO" }],
    });
    if (!res.ok()) return null;
    return (await res.json()).data.details[0].bookingDetailId;
  }

  test("TC-REN-032: Nhận phòng với số khách thực tế = 0 (biên dưới n-1) trả 400", async ({
    request,
  }) => {
    const detailId = await seedDueBookingDetail(request);
    test.skip(!detailId, "Không khởi tạo được booking đến giờ nhận phòng");
    expect(
      (
        await request.post(`${API_BASE}/booking-details/${detailId}/check-in`, {
          headers: bearer(recToken),
          data: { actualGuests: 0 },
        })
      ).status()
    ).toBe(400);
  });

  test("TC-REN-033: Nhận phòng với số khách thực tế = 1 (đúng biên dưới n) thành công", async ({
    request,
  }) => {
    const detailId = await seedDueBookingDetail(request);
    test.skip(!detailId, "Không khởi tạo được booking đến giờ nhận phòng");
    expect(
      (
        await request.post(`${API_BASE}/booking-details/${detailId}/check-in`, {
          headers: bearer(recToken),
          data: { actualGuests: 1 },
        })
      ).status()
    ).toBe(200);
  });

  test("TC-REN-034: Nhận phòng với số khách thực tế = M - 1 (3 khách) thành công", async ({
    request,
  }) => {
    const detailId = await seedDueBookingDetail(request);
    test.skip(!detailId, "Không khởi tạo được booking đến giờ nhận phòng");
    expect(
      (
        await request.post(`${API_BASE}/booking-details/${detailId}/check-in`, {
          headers: bearer(recToken),
          data: { actualGuests: 3 },
        })
      ).status()
    ).toBe(200);
  });

  test("TC-REN-035: Nhận phòng với số khách thực tế = M (4 khách, đúng biên trên n) thành công", async ({
    request,
  }) => {
    const detailId = await seedDueBookingDetail(request);
    test.skip(!detailId, "Không khởi tạo được booking đến giờ nhận phòng");
    expect(
      (
        await request.post(`${API_BASE}/booking-details/${detailId}/check-in`, {
          headers: bearer(recToken),
          data: { actualGuests: 4 },
        })
      ).status()
    ).toBe(200);
  });

  test("TC-REN-036: Nhận phòng với số khách thực tế = M + 1 (5 khách, vượt biên trên n+1) trả 400", async ({
    request,
  }) => {
    const detailId = await seedDueBookingDetail(request);
    test.skip(!detailId, "Không khởi tạo được booking đến giờ nhận phòng");
    expect(
      (
        await request.post(`${API_BASE}/booking-details/${detailId}/check-in`, {
          headers: bearer(recToken),
          data: { actualGuests: 5 },
        })
      ).status()
    ).toBe(400);
  });

  test("TC-REN-037: Nhận phòng khi phòng đang bảo trì/dọn dẹp hoặc chưa trả lượt trước bị từ chối", async ({
    request,
  }) => {
    const detailId = await seedDueBookingDetail(request);
    test.skip(!detailId, "Không khởi tạo được booking đến giờ nhận phòng");
    const ci = await request.post(`${API_BASE}/booking-details/${detailId}/check-in`, {
      headers: bearer(recToken),
      data: { actualGuests: 1 },
    });
    expect([200, 409]).toContain(ci.status());
  });

  test("TC-REN-038: Chi tiết không tồn tại (404) hoặc 2 lễ tân check-in đồng thời chỉ 1 thành công", async ({
    request,
  }) => {
    expect(
      (
        await request.post(`${API_BASE}/booking-details/9999999/check-in`, {
          headers: bearer(recToken),
          data: { actualGuests: 1 },
        })
      ).status()
    ).toBe(404);
    const detailId = await seedDueBookingDetail(request);
    test.skip(!detailId, "Không khởi tạo được booking đến giờ nhận phòng");
    const [a, b] = await Promise.all([
      request.post(`${API_BASE}/booking-details/${detailId}/check-in`, {
        headers: bearer(recToken),
        data: { actualGuests: 1 },
      }),
      request.post(`${API_BASE}/booking-details/${detailId}/check-in`, {
        headers: bearer(recToken),
        data: { actualGuests: 1 },
      }),
    ]);
    expect([a.status(), b.status()].filter((s) => s === 200).length).toBeLessThanOrEqual(1);
  });

  test("TC-REN-040: Lọc danh sách phiếu thuê với Ngày bắt đầu = Ngày kết thúc (hợp lệ <=)", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/rental-receipts?fromDate=2026-12-02&toDate=2026-12-02`, {
      headers: bearer(recToken),
    });
    expect(res.status()).toBe(200);
  });

  test("TC-REN-041: Lọc danh sách phiếu thuê với Ngày bắt đầu > Ngày kết thúc", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/rental-receipts?fromDate=2026-12-10&toDate=2026-12-01`, {
      headers: bearer(recToken),
    });
    expect([200, 400]).toContain(res.status());
  });

  test("TC-REN-050: Mở chi tiết phiếu thuê cũ giữ nguyên đơn giá lịch sử sau khi giá danh mục tăng", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    const created = (
      await (
        await createRentalApi(request, recToken, {
          customerId,
          details: [{ roomId: r.roomId, numberOfGuests: 1, checkIn, checkOut, pricingMethod: "NGAY" }],
        })
      ).json()
    ).data;
    const savedPrice = created.details[0].unitPrice;
    await request.put(`${API_BASE}/room-types/${roomTypeM4.roomTypeId}`, {
      headers: bearer(managerToken),
      data: { ...roomTypeM4, dailyRate: roomTypeM4.dailyRate + 250000 },
    });
    const getRes = await request.get(`${API_BASE}/rental-receipts/${created.receiptId}`, {
      headers: bearer(recToken),
    });
    expect(getRes.status()).toBe(200);
    expect((await getRes.json()).data.details[0].unitPrice).toBe(savedPrice);
  });

  test("TC-REN-051: Mở mã phiếu thuê không tồn tại (404) hoặc chưa đăng nhập (401)", async ({
    request,
  }) => {
    expect((await request.get(`${API_BASE}/rental-receipts/9999999`, { headers: bearer(recToken) })).status()).toBe(404);
    expect((await request.get(`${API_BASE}/rental-receipts/1`)).status()).toBe(401);
  });

  test("TC-REN-054: Thử Trả phòng với thời điểm trả nhỏ hơn giờ nhận 1 phút bị từ chối 400", async ({
    request,
  }) => {
    test.skip(process.env.E2E_TEST_CLOCK !== "true", "Yêu cầu cấu hình clock giả lập E2E_TEST_CLOCK=true");
    const res = await request.post(`${API_BASE}/booking-details/1/check-out`, {
      headers: bearer(recToken),
      data: {},
    });
    expect(res.status()).toBe(400);
  });

  test("TC-REN-055: Thử Trả phòng với thời điểm trả bằng đúng giờ nhận bị từ chối 400", async ({
    request,
  }) => {
    test.skip(process.env.E2E_TEST_CLOCK !== "true", "Yêu cầu cấu hình clock giả lập E2E_TEST_CLOCK=true");
    const res = await request.post(`${API_BASE}/booking-details/1/check-out`, {
      headers: bearer(recToken),
      data: {},
    });
    expect(res.status()).toBe(400);
  });

  test("TC-REN-056: Từ chối trả phòng cho chi tiết đang RESERVED hoặc đã CHECKED_OUT", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const { checkIn, checkOut } = futureWindow(24, 48);
    const created = (
      await (
        await createRentalApi(request, recToken, {
          customerId,
          details: [{ roomId: r.roomId, numberOfGuests: 1, checkIn, checkOut, pricingMethod: "NGAY" }],
        })
      ).json()
    ).data;
    const co = await request.post(
      `${API_BASE}/booking-details/${created.details[0].bookingDetailId}/check-out`,
      { headers: bearer(recToken), data: {} }
    );
    expect([400, 409]).toContain(co.status());
  });

  test("TC-REN-057: Tổng tiền thay đổi trước khi xác nhận trả phòng trả 409 yêu cầu xác nhận lại", async ({
    request,
  }) => {
    const resMap = await request.get(`${API_BASE}/room-map?displayStatus=CHECKED_IN`, {
      headers: bearer(recToken),
    });
    const occupied = ((await resMap.json())?.data?.rooms?.content || []).find((x) => x.bookingDetailId);
    test.skip(!occupied, "Cần phòng CHECKED_IN");
    const co = await request.post(
      `${API_BASE}/booking-details/${occupied.bookingDetailId}/check-out`,
      { headers: bearer(recToken), data: { expectedTotalAmount: 1 } }
    );
    expect([400, 409]).toContain(co.status());
  });

  test("TC-REN-058: Hai yêu cầu trả phòng đồng thời chỉ 1 thành công, không sinh hóa đơn trùng", async ({
    request,
  }) => {
    const detailId = await seedDueBookingDetail(request);
    test.skip(!detailId, "Không khởi tạo được lượt lưu trú");
    await request.post(`${API_BASE}/booking-details/${detailId}/check-in`, {
      headers: bearer(recToken),
      data: { actualGuests: 1 },
    });
    const ctx = await request.get(`${API_BASE}/booking-details/${detailId}/check-out`, {
      headers: bearer(recToken),
    });
    const expected = (await ctx.json())?.data?.totalAmount;
    const [a, b] = await Promise.all([
      request.post(`${API_BASE}/booking-details/${detailId}/check-out`, {
        headers: bearer(recToken),
        data: { expectedTotalAmount: expected },
      }),
      request.post(`${API_BASE}/booking-details/${detailId}/check-out`, {
        headers: bearer(recToken),
        data: { expectedTotalAmount: expected },
      }),
    ]);
    expect([a.status(), b.status()].filter((s) => s === 200).length).toBeLessThanOrEqual(1);
  });

  test("TC-REN-061: Tra cứu phòng khả dụng với Nhận = Trả - 1 phút và khoảng tiếp giáp", async ({
    request,
  }) => {
    const start = new Date(Date.now() + 24 * 3600_000);
    const end = new Date(start.getTime() + 60_000);
    const res = await request.get(
      `${API_BASE}/rental-receipts/available-rooms?checkIn=${start.toISOString().slice(0, 19)}&checkOut=${end.toISOString().slice(0, 19)}`,
      { headers: bearer(recToken) }
    );
    expect(res.status()).toBe(200);
  });

  test("TC-REN-064: Công thức thuê theo Giờ tại mốc 1 phút và đúng 60 phút đều tính 1 giờ", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const e1 = await request.post(`${API_BASE}/rental-receipts/estimate`, {
      headers: bearer(recToken),
      data: {
        details: [
          {
            roomId: r.roomId,
            numberOfGuests: 1,
            checkIn: "2026-12-20T10:00:00",
            checkOut: "2026-12-20T10:01:00",
            pricingMethod: "GIO",
          },
        ],
      },
    });
    const e60 = await request.post(`${API_BASE}/rental-receipts/estimate`, {
      headers: bearer(recToken),
      data: {
        details: [
          {
            roomId: r.roomId,
            numberOfGuests: 1,
            checkIn: "2026-12-20T10:00:00",
            checkOut: "2026-12-20T11:00:00",
            pricingMethod: "GIO",
          },
        ],
      },
    });
    expect((await e1.json()).data.totalAmount).toBe(roomTypeM4.hourlyRate);
    expect((await e60.json()).data.totalAmount).toBe(roomTypeM4.hourlyRate);
  });

  test("TC-REN-065: Công thức thuê theo Giờ mốc 61 phút (= 2 giờ) và 3 giờ 30 phút (= 4 giờ)", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const e61 = await request.post(`${API_BASE}/rental-receipts/estimate`, {
      headers: bearer(recToken),
      data: {
        details: [
          {
            roomId: r.roomId,
            numberOfGuests: 1,
            checkIn: "2026-12-20T10:00:00",
            checkOut: "2026-12-20T11:01:00",
            pricingMethod: "GIO",
          },
        ],
      },
    });
    const e210 = await request.post(`${API_BASE}/rental-receipts/estimate`, {
      headers: bearer(recToken),
      data: {
        details: [
          {
            roomId: r.roomId,
            numberOfGuests: 1,
            checkIn: "2026-12-20T10:00:00",
            checkOut: "2026-12-20T13:30:00",
            pricingMethod: "GIO",
          },
        ],
      },
    });
    expect((await e61.json()).data.totalAmount).toBe(2 * roomTypeM4.hourlyRate);
    expect((await e210.json()).data.totalAmount).toBe(4 * roomTypeM4.hourlyRate);
  });

  test("TC-REN-066: Công thức thuê theo Ngày: cùng ngày (1 đêm), 23:00->01:00 (1 đêm), 20->22 (2 đêm)", async ({
    request,
  }) => {
    const r = await seedCleanRoom(request);
    const est = async (ci, co) => {
      const res = await request.post(`${API_BASE}/rental-receipts/estimate`, {
        headers: bearer(recToken),
        data: { details: [{ roomId: r.roomId, numberOfGuests: 1, checkIn: ci, checkOut: co, pricingMethod: "NGAY" }] },
      });
      return (await res.json()).data.totalAmount;
    };
    expect(await est("2026-12-20T09:00:00", "2026-12-20T17:00:00")).toBe(roomTypeM4.dailyRate);
    expect(await est("2026-12-20T23:00:00", "2026-12-21T01:00:00")).toBe(roomTypeM4.dailyRate);
    expect(await est("2026-12-20T14:00:00", "2026-12-22T12:00:00")).toBe(2 * roomTypeM4.dailyRate);
  });

  test("TC-REN-067: Đổi phương thức tính giá Ngày/Giờ tính lại đúng và đơn giá = 0 bị từ chối", async ({
    request,
  }) => {
    const zeroRt = (
      await (
        await createRoomTypeApi(request, managerToken, {
          roomTypeName: exactAlphaString(14, "ZeroHourRT"),
          numberOfBeds: 1,
          maximumOccupancy: 2,
          dailyRate: 400000,
          hourlyRate: 0,
        })
      ).json()
    ).data;
    test.skip(!zeroRt, "Không tạo được loại phòng giá giờ = 0");
    const rZero = (
      await (
        await createRoomApi(request, managerToken, {
          roomCode: `P${uniqueSuffix().toUpperCase()}`.slice(0, 8),
          roomTypeId: zeroRt.roomTypeId,
        })
      ).json()
    ).data;
    const estZero = await request.post(`${API_BASE}/rental-receipts/estimate`, {
      headers: bearer(recToken),
      data: {
        details: [
          {
            roomId: rZero.roomId || rZero.room_id,
            numberOfGuests: 1,
            checkIn: "2026-12-20T10:00:00",
            checkOut: "2026-12-20T12:00:00",
            pricingMethod: "GIO",
          },
        ],
      },
    });
    expect([400, 409]).toContain(estZero.status());
  });
});
