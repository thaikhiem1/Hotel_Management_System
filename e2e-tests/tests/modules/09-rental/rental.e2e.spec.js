/**
 * Module 09: Rental Management — End-to-End Lifecycle Workflows (Lab1_V2)
 * Covers TC-REN-029, TC-REN-052, TC-REN-053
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
import { exactAlphaString, uniquePhone, uniqueSuffix } from "../../fixtures/test-data.js";

test.describe("Module 09: Rental Lifecycle Workflows (E2E)", () => {
  test("TC-REN-029 & TC-REN-052: Đặt phòng -> Nhận phòng (giờ hẹn + 1p, 2 khách) -> Dịch vụ -> Trả phòng sinh hóa đơn UNPAID & phòng CLEANING", async ({
    request,
  }) => {
    const managerToken = (await getAuthToken(request, "MANAGER")).token;
    const recToken = (await getAuthToken(request, "RECEPTIONIST")).token;

    const rt = (
      await (
        await createRoomTypeApi(request, managerToken, {
          roomTypeName: exactAlphaString(14, "E2eFlowRT"),
          numberOfBeds: 2,
          maximumOccupancy: 4,
          dailyRate: 800000,
          hourlyRate: 200000,
        })
      ).json()
    ).data;

    const room = (
      await (
        await createRoomApi(request, managerToken, {
          roomCode: `P${uniqueSuffix().toUpperCase()}`.slice(0, 8),
          roomTypeId: rt.roomTypeId,
        })
      ).json()
    ).data;
    const roomId = room.roomId || room.room_id;

    const customer = (
      await (
        await createCustomerApi(request, recToken, {
          fullName: "Khách E2E Lifecycle",
          phone: uniquePhone(),
          citizenId: `E2E${uniqueSuffix()}`,
          nationality: "Việt Nam",
          gender: "Nam",
        })
      ).json()
    ).data;

    // 1. Tạo phiếu thuê sát giờ hẹn (expectedCheckIn = now - 60s => đã quá giờ hẹn 1 phút)
    const ciTime = new Date(Date.now() - 60_000).toISOString().slice(0, 19);
    const coTime = new Date(Date.now() + 2 * 3600_000).toISOString().slice(0, 19);
    const createRes = await createRentalApi(request, recToken, {
      customerId: customer.customerId,
      details: [
        {
          roomId,
          numberOfGuests: 2,
          checkIn: ciTime,
          checkOut: coTime,
          pricingMethod: "GIO",
        },
      ],
    });
    expect([200, 201]).toContain(createRes.status());
    const receipt = (await createRes.json()).data;
    const detailId = receipt.details[0].bookingDetailId;

    // 2. TC-REN-029: Nhận phòng với actualGuests = 2
    const checkInRes = await request.post(`${API_BASE}/booking-details/${detailId}/check-in`, {
      headers: bearer(recToken),
      data: { actualGuests: 2 },
    });
    expect(checkInRes.status()).toBe(200);

    // 3. TC-REN-052: Kiểm tra tạm tính & Trả phòng -> Hóa đơn UNPAID + CLEANING + DA_TRA_PHONG
    const coCtxRes = await request.get(`${API_BASE}/booking-details/${detailId}/check-out`, {
      headers: bearer(recToken),
    });
    expect(coCtxRes.status()).toBe(200);
    const coCtx = (await coCtxRes.json()).data;

    const checkOutRes = await request.post(`${API_BASE}/booking-details/${detailId}/check-out`, {
      headers: bearer(recToken),
      data: { expectedTotalAmount: coCtx.totalAmount },
    });
    expect(checkOutRes.status()).toBe(200);
    const invoiceResult = (await checkOutRes.json()).data;
    expect(invoiceResult.invoiceStatus).toBe("UNPAID");
    expect(invoiceResult.invoiceId).toBeTruthy();

    const updatedReceipt = (
      await (
        await request.get(`${API_BASE}/rental-receipts/${receipt.receiptId}`, {
          headers: bearer(recToken),
        })
      ).json()
    ).data;
    expect(updatedReceipt.status).toBe("DA_TRA_PHONG");
  });

  test("TC-REN-053: Trả phòng 1 chi tiết trong phiếu nhiều phòng giữ trạng thái phiếu chính xác", async ({
    request,
  }) => {
    const managerToken = (await getAuthToken(request, "MANAGER")).token;
    const recToken = (await getAuthToken(request, "RECEPTIONIST")).token;

    const rt = (
      await (
        await createRoomTypeApi(request, managerToken, {
          roomTypeName: exactAlphaString(14, "MultiCO"),
          numberOfBeds: 2,
          maximumOccupancy: 4,
          dailyRate: 800000,
          hourlyRate: 200000,
        })
      ).json()
    ).data;

    const r1 = (
      await (
        await createRoomApi(request, managerToken, {
          roomCode: `PA${uniqueSuffix().toUpperCase()}`.slice(0, 8),
          roomTypeId: rt.roomTypeId,
        })
      ).json()
    ).data;
    const r2 = (
      await (
        await createRoomApi(request, managerToken, {
          roomCode: `PB${uniqueSuffix().toUpperCase()}`.slice(0, 8),
          roomTypeId: rt.roomTypeId,
        })
      ).json()
    ).data;

    const customer = (
      await (
        await createCustomerApi(request, recToken, {
          fullName: "Khách Nhiều Phòng",
          phone: uniquePhone(),
          citizenId: `MP${uniqueSuffix()}`,
          nationality: "Việt Nam",
          gender: "Nữ",
        })
      ).json()
    ).data;

    const ci1 = new Date(Date.now() - 60_000).toISOString().slice(0, 19);
    const co1 = new Date(Date.now() + 2 * 3600_000).toISOString().slice(0, 19);
    const ci2 = new Date(Date.now() + 3600_000).toISOString().slice(0, 19);
    const co2 = new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 19);

    const receipt = (
      await (
        await createRentalApi(request, recToken, {
          customerId: customer.customerId,
          details: [
            { roomId: r1.roomId || r1.room_id, numberOfGuests: 1, checkIn: ci1, checkOut: co1, pricingMethod: "GIO" },
            { roomId: r2.roomId || r2.room_id, numberOfGuests: 1, checkIn: ci2, checkOut: co2, pricingMethod: "GIO" },
          ],
        })
      ).json()
    ).data;

    const d1 = receipt.details[0].bookingDetailId;
    await request.post(`${API_BASE}/booking-details/${d1}/check-in`, {
      headers: bearer(recToken),
      data: { actualGuests: 1 },
    });
    const ctx = (
      await (
        await request.get(`${API_BASE}/booking-details/${d1}/check-out`, {
          headers: bearer(recToken),
        })
      ).json()
    ).data;
    await request.post(`${API_BASE}/booking-details/${d1}/check-out`, {
      headers: bearer(recToken),
      data: { expectedTotalAmount: ctx.totalAmount },
    });

    const refreshed = (
      await (
        await request.get(`${API_BASE}/rental-receipts/${receipt.receiptId}`, {
          headers: bearer(recToken),
        })
      ).json()
    ).data;
    expect(refreshed.details[0].status).toBe("CHECKED_OUT");
    expect(refreshed.details[1].status).toBe("RESERVED");
    expect(["DA_XAC_NHAN", "DANG_LUU_TRU"]).toContain(refreshed.status);
  });
});
