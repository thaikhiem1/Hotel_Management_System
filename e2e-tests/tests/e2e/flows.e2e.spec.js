import { test, expect } from "@playwright/test";
import { API_BASE, CREDENTIALS, ROUTES } from "../fixtures/env.js";
import {
  addDays,
  addMinutesFromNow,
  formatDateOnly,
  formatIsoLocal,
  uniqueLetters,
  uniqueRoomCode,
  uniqueSuffix,
} from "../fixtures/test-data.js";
import { loginViaUI, expectAnyToast } from "../fixtures/ui-helpers.js";
import {
  bearer,
  createAccountApi,
  createCategoryApi,
  createCustomerApi,
  createEmployeeApi,
  createRentalReceiptApi,
  createRoomApi,
  createRoomTypeApi,
  createServiceApi,
  getAuthToken,
} from "../fixtures/api-client.js";

test.describe("E2E Cross-Module Integration Journeys (TestPlan_V2)", () => {
  /**
   * Test Case: E2E-01 - Luồng Xác thực & Phân quyền đa vai trò (ADMIN, MANAGER, RECEPTIONIST)
   * Tiền điều kiện: Hệ thống đã khởi tạo 3 tài khoản hạt giống admin/manager/receptionist (mật khẩu 123456).
   * Dữ liệu đầu vào: Lần lượt đăng nhập UI bằng receptionist -> manager -> admin; truy cập /bookings, /payments, /employees, /reports, /accounts.
   * Kết quả mong đợi: Đăng nhập thành công trả về trang đích đúng vai trò; các route bị chặn chuyển hướng; mỗi vai trò mở đúng trang được phép.
   */
  test("E2E-01: Auth & RBAC multi-role UI navigation", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto(ROUTES.BOOKINGS);
    await expect(page).toHaveURL(/\/bookings/);

    await page.goto(ROUTES.INVOICES);
    await expect(page).toHaveURL(/\/payments/);

    await page.goto(ROUTES.ACCOUNTS);
    await expect(page).not.toHaveURL(/\/accounts$/);

    await page.evaluate(() => localStorage.clear());
    // Rời trang đang mở để màn hình đăng nhập không đưa về lại trang trước đó
    await page.goto("about:blank");
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.EMPLOYEES);
    await expect(page).toHaveURL(/\/employees/);
    await page.goto(ROUTES.REPORTS);
    await expect(page).toHaveURL(/\/reports/);

    await page.evaluate(() => localStorage.clear());
    // Rời trang đang mở để màn hình đăng nhập không đưa về lại trang trước đó
    await page.goto("about:blank");
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page).toHaveURL(/\/accounts/);
    await expect(page.getByRole("heading", { name: /Quản lý tài khoản/i }).first()).toBeVisible();
  });

  /**
   * Test Case: E2E-02 - Thiết lập danh mục phòng & dịch vụ xuyên module (RoomType -> Room -> RoomMap & Service)
   * Tiền điều kiện: Đăng nhập MANAGER; chưa tồn tại tên loại phòng, mã phòng và dịch vụ trùng.
   * Dữ liệu đầu vào: Tạo loại phòng Deluxe, phòng mới AVAILABLE, loại dịch vụ và dịch vụ có tồn kho + dịch vụ không giới hạn tồn kho.
   * Kết quả mong đợi: Phòng mới, loại phòng và dịch vụ hiển thị đầy đủ trên giao diện quản trị & sơ đồ phòng (/dashboard).
   */
  test("E2E-02: Catalog setup (RoomType -> Room -> Category -> Service -> Dashboard visibility)", async ({
    page,
    request,
  }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rtName = uniqueLetters(16, "E2E Deluxe");
    const roomCode = uniqueRoomCode(6, true);
    const catName = uniqueLetters(16, "E2E Cat");
    const svcStockName = uniqueLetters(16, "E2E Nuoc");
    const svcUnlimitedName = uniqueLetters(16, "E2E Giat");

    const rtRes = await createRoomTypeApi(request, mgr.token, {
      roomTypeName: rtName,
      numberOfBeds: 2,
      maximumOccupancy: 3,
      dailyRate: 950000,
      hourlyRate: 150000,
    });
    expect([200, 201]).toContain(rtRes.status());
    const rtId = (await rtRes.json()).data.roomTypeId;

    const rmRes = await createRoomApi(request, mgr.token, rtId, {
      room_code: roomCode,
      room_status: "AVAILABLE",
      note: "Phong E2E moi",
    });
    expect([200, 201]).toContain(rmRes.status());

    const catRes = await createCategoryApi(request, mgr.token, catName);
    expect([200, 201]).toContain(catRes.status());
    const catId = (await catRes.json()).serviceCategoryId;

    const s1Res = await createServiceApi(request, mgr.token, catId, {
      serviceName: svcStockName,
      unitPrice: 25000,
      stockQuantity: 10,
      isActive: true,
    });
    expect([200, 201]).toContain(s1Res.status());

    const s2Res = await createServiceApi(request, mgr.token, catId, {
      serviceName: svcUnlimitedName,
      unitPrice: 50000,
      stockQuantity: null,
      isActive: true,
    });
    expect([200, 201]).toContain(s2Res.status());

    const expectVisibleAcrossPages = async (text) => {
      await page.waitForLoadState("networkidle").catch(() => {});
      await expect(page.locator("tbody tr, h3").first()).toBeVisible({ timeout: 8_000 }).catch(() => {});
      for (let step = 0; step < 25; step += 1) {
        if (await page.getByText(text).first().isVisible().catch(() => false)) break;
        const nextBtn = page.getByRole("button", { name: "Trang sau", exact: true });
        if ((await nextBtn.isVisible().catch(() => false)) && (await nextBtn.isEnabled().catch(() => false))) {
          await nextBtn.click();
          await page.waitForLoadState("networkidle").catch(() => {});
          await page.waitForTimeout(250);
        } else {
          break;
        }
      }
      await expect(page.getByText(text).first()).toBeVisible();
    };

    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.ROOM_TYPES);
    await expectVisibleAcrossPages(rtName);

    await page.goto(ROUTES.ROOMS);
    await expectVisibleAcrossPages(roomCode);

    await page.goto(ROUTES.SERVICES);
    await expectVisibleAcrossPages(svcStockName);

    await page.goto(ROUTES.DASHBOARD);
    await expectVisibleAcrossPages(roomCode);
  });

  /**
   * Test Case: E2E-03 - Luồng khép kín Lưu trú & Doanh thu (Customer -> Booking -> Check-in -> Service -> Check-out -> Pay -> Report)
   * Tiền điều kiện: Đăng nhập RECEPTIONIST/MANAGER; có ít nhất 1 phòng khả dụng và 1 dịch vụ ACTIVE có tồn kho = 10.
   * Dữ liệu đầu vào: Tạo KH -> Lập phiếu thuê -> Nhận phòng -> Ghi nhận 2 đơn vị dịch vụ -> Trả phòng tạo hóa đơn UNPAID -> Thanh toán qua UI (/payments) -> Đối chiếu Báo cáo (/reports).
   * Kết quả mong đợi: Tồn kho dịch vụ giảm từ 10 xuống 8, hóa đơn chuyển PAID, doanh thu tháng hiện tại tăng ít nhất bằng tổng hóa đơn và trang /reports hiển thị bình thường.
   */
  test("E2E-03: Full stay lifecycle (Customer -> Booking -> Check-in -> Service -> Check-out -> Payment -> Report)", async ({
    page,
    request,
  }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const now = new Date();

    const repBeforeRes = await request.get(
      `${API_BASE}/reports/overview?year=${now.getFullYear()}&month=${now.getMonth() + 1}`,
      { headers: bearer(mgr.token) },
    );
    expect(repBeforeRes.status()).toBe(200);
    const revBefore = Number((await repBeforeRes.json()).data.totalRevenue ?? 0);

    const rtId = (await (await createRoomTypeApi(request, mgr.token, {
      roomTypeName: uniqueLetters(16, "E2E StayRT"),
      hourlyRate: 120000,
      dailyRate: 800000,
      numberOfBeds: 1,
      maximumOccupancy: 2,
    })).json()).data.roomTypeId;

    const rm = await (await createRoomApi(request, mgr.token, rtId, { room_code: uniqueRoomCode(6, true) })).json();
    const catId = (await (await createCategoryApi(request, mgr.token, uniqueLetters(14, "E2E Cat"))).json()).serviceCategoryId;
    const svc = await (await createServiceApi(request, mgr.token, catId, {
      serviceName: uniqueLetters(16, "E2E Nuoc"),
      unitPrice: 20000,
      stockQuantity: 10,
      isActive: true,
    })).json();
    const cust = (await (await createCustomerApi(request, rec.token)).json()).data;

    const rrRes = await createRentalReceiptApi(request, rec.token, cust.customerId, [
      {
        roomId: rm.room_id,
        numberOfGuests: 2,
        checkIn: formatIsoLocal(addMinutesFromNow(-5)),
        checkOut: formatIsoLocal(addDays(1, 12, 0)),
        pricingMethod: "NGAY",
      },
    ]);
    expect([200, 201]).toContain(rrRes.status());
    const bdId = (await rrRes.json()).data.details[0].bookingDetailId;

    const ciRes = await request.post(`${API_BASE}/booking-details/${bdId}/check-in`, {
      headers: bearer(rec.token),
      data: { actualGuests: 2 },
    });
    expect(ciRes.status()).toBe(200);

    const svcUseRes = await request.post(`${API_BASE}/booking-details/${bdId}/services`, {
      headers: bearer(rec.token),
      data: { lines: [{ serviceId: svc.serviceId, quantity: 2 }] },
    });
    expect([200, 201]).toContain(svcUseRes.status());

    const svcAfter = await (await request.get(`${API_BASE}/services/${svc.serviceId}`, { headers: bearer(mgr.token) })).json();
    expect(svcAfter.stockQuality ?? svcAfter.stockQuantity).toBe(8);

    await new Promise((r) => setTimeout(r, 1100));
    const coCtx = await (await request.get(`${API_BASE}/booking-details/${bdId}/check-out`, { headers: bearer(rec.token) })).json();
    const coRes = await request.post(`${API_BASE}/booking-details/${bdId}/check-out`, {
      headers: bearer(rec.token),
      data: { expectedTotalAmount: coCtx.data.totalAmount },
    });
    expect(coRes.status()).toBe(200);
    const invoiceData = (await coRes.json()).data;
    expect(invoiceData.invoiceStatus).toBe("UNPAID");

    // UI Payment flow on /payments
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.INVOICES);
    await expect(page.getByText(invoiceData.invoiceCode).first()).toBeVisible();
    const card = page.locator("div").filter({ hasText: invoiceData.invoiceCode }).filter({ has: page.getByRole("button", { name: /Xem chi tiết/i }) }).last();
    await card.getByRole("button", { name: /Xem chi tiết/i }).click();
    const payBtn = page.getByRole("button", { name: /Xác nhận thanh toán/i }).last();
    await expect(payBtn).toBeVisible();
    await payBtn.click();
    await expectAnyToast(page, /Thanh toán thành công/i);

    const repAfterRes = await request.get(
      `${API_BASE}/reports/overview?year=${now.getFullYear()}&month=${now.getMonth() + 1}`,
      { headers: bearer(mgr.token) },
    );
    expect(repAfterRes.status()).toBe(200);
    const revAfter = Number((await repAfterRes.json()).data.totalRevenue ?? 0);
    expect(revAfter).toBeGreaterThanOrEqual(revBefore + Number(invoiceData.totalAmount));

    await page.evaluate(() => localStorage.clear());
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.REPORTS);
    await expect(page.getByRole("heading", { name: /Báo cáo|Thống kê/i }).first()).toBeVisible();
  });

  /**
   * Test Case: E2E-04 - Hủy chi tiết đặt phòng và Hủy toàn bộ phiếu thuê
   * Tiền điều kiện: Đăng nhập RECEPTIONIST/MANAGER; có 2 phòng AVAILABLE mới tạo.
   * Dữ liệu đầu vào:
   *   - Phiếu 1 gồm 2 phòng RESERVED -> Hủy 1 chi tiết -> hủy nốt toàn bộ phiếu.
   *   - Phiếu 2 gồm 1 phòng -> Check-in thành CHECKED_IN -> Gọi hủy toàn phiếu phải bị từ chối.
   * Kết quả mong đợi: Hủy chi tiết và hủy phiếu RESERVED trả 200; phiếu đang CHECKED_IN bị từ chối hủy (400/409).
   */
  test("E2E-04: Cancel partial booking detail, full receipt cancellation, and guard CHECKED_IN", async ({
    page,
    request,
  }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");

    const rm1 = (await (await createRoomApi(request, mgr.token, 1, { room_code: uniqueRoomCode(6, true) })).json()).room_id;
    const rm2 = (await (await createRoomApi(request, mgr.token, 1, { room_code: uniqueRoomCode(6, true) })).json()).room_id;
    const cust = (await (await createCustomerApi(request, rec.token)).json()).data;

    const rr1Res = await createRentalReceiptApi(request, rec.token, cust.customerId, [
      {
        roomId: rm1,
        numberOfGuests: 1,
        checkIn: formatIsoLocal(addMinutesFromNow(120)),
        checkOut: formatIsoLocal(addDays(2, 12, 0)),
        pricingMethod: "NGAY",
      },
      {
        roomId: rm2,
        numberOfGuests: 1,
        checkIn: formatIsoLocal(addMinutesFromNow(120)),
        checkOut: formatIsoLocal(addDays(2, 12, 0)),
        pricingMethod: "NGAY",
      },
    ]);
    expect([200, 201]).toContain(rr1Res.status());
    const rr1 = (await rr1Res.json()).data;
    const bd1 = rr1.details[0].bookingDetailId;

    const cDetailRes = await request.post(`${API_BASE}/rental-receipts/${rr1.rentalReceiptId}/details/${bd1}/cancel`, {
      headers: bearer(rec.token),
      data: { reason: "Khách thay đổi kế hoạch" },
    });
    expect(cDetailRes.status()).toBe(200);

    const cAllRes = await request.post(`${API_BASE}/rental-receipts/${rr1.rentalReceiptId}/cancel`, {
      headers: bearer(rec.token),
      data: { reason: "Hủy toàn bộ phiếu E2E" },
    });
    expect(cAllRes.status()).toBe(200);

    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.BOOKINGS);
    await expect(page.getByRole("heading", { name: /Lập phiếu thuê|Đặt phòng/i }).first()).toBeVisible();

    const rr2Res = await createRentalReceiptApi(request, rec.token, cust.customerId, [
      {
        roomId: rm1,
        numberOfGuests: 1,
        checkIn: formatIsoLocal(addMinutesFromNow(-2)),
        checkOut: formatIsoLocal(addDays(1, 12, 0)),
        pricingMethod: "NGAY",
      },
    ]);
    const rr2 = (await rr2Res.json()).data;
    await request.post(`${API_BASE}/booking-details/${rr2.details[0].bookingDetailId}/check-in`, {
      headers: bearer(rec.token),
      data: { actualGuests: 1 },
    });
    const cCheckedInRes = await request.post(`${API_BASE}/rental-receipts/${rr2.rentalReceiptId}/cancel`, {
      headers: bearer(rec.token),
      data: { reason: "Thử hủy phiếu đã nhận phòng" },
    });
    expect([400, 409]).toContain(cCheckedInRes.status());
  });

  /**
   * Test Case: E2E-05 - Đồng bộ Nhân viên - Tài khoản & Bảo toàn đơn giá lịch sử trên Hóa đơn
   * Tiền điều kiện: Đăng nhập MANAGER & ADMIN; tạo Nhân viên + Tài khoản liên kết; tạo Loại phòng + Phòng + Khách + Lượt lưu trú đã Check-out.
   * Dữ liệu đầu vào:
   *   - Cập nhật position Nhân viên từ RECEPTIONIST -> MANAGER và status INACTIVE -> Kiểm tra tài khoản đồng bộ role/isActive.
   *   - Tăng giá Loại phòng -> Kiểm tra Hóa đơn cũ vẫn giữ nguyên tổng tiền lịch sử.
   * Kết quả mong đợi: Tài khoản liên kết đồng bộ role/isActive; hóa đơn lịch sử không bị đổi giá khi loại phòng thay đổi giá.
   */
  test("E2E-05: Employee-Account sync & Historical Price Preservation on past Invoice", async ({
    page,
    request,
  }) => {
    const adm = await getAuthToken(request, "ADMIN");
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");

    const emp = (await (await createEmployeeApi(request, mgr.token, { position: "RECEPTIONIST" })).json()).data;
    const uname = `sync_${uniqueSuffix()}`;
    const accRes = await createAccountApi(request, adm.token, {
      username: uname,
      password: "Password@123",
      employeeId: emp.employeeId,
    });
    expect([200, 201]).toContain(accRes.status());
    const accId = (await accRes.json()).data.accountId;

    const updEmpRes = await request.put(`${API_BASE}/employees/${emp.employeeId}`, {
      headers: bearer(mgr.token),
      data: {
        fullName: emp.fullName,
        position: "MANAGER",
        salary: 14000000,
        phone: emp.phone,
        citizenId: emp.citizenId,
        dateOfBirth: emp.dateOfBirth || "1995-05-15",
        gender: emp.gender || "Nam",
        address: emp.address || "123 Lê Lợi",
        email: emp.email,
        isActive: false,
      },
    });
    expect(updEmpRes.status()).toBe(200);

    const accAfter = (await (await request.get(`${API_BASE}/accounts/${accId}`, { headers: bearer(adm.token) })).json()).data;
    expect(accAfter.role).toBe("MANAGER");
    expect(accAfter.isActive).toBe(false);

    // Historical Price Preservation
    const rt = (await (await createRoomTypeApi(request, mgr.token, {
      roomTypeName: uniqueLetters(16, "E2E Hist"),
      hourlyRate: 100000,
      dailyRate: 600000,
      numberOfBeds: 1,
      maximumOccupancy: 2,
    })).json()).data;
    const rmId = (await (await createRoomApi(request, mgr.token, rt.roomTypeId, { room_code: uniqueRoomCode(6, true) })).json()).room_id;
    const cust = (await (await createCustomerApi(request, rec.token)).json()).data;

    const rrRes = await createRentalReceiptApi(request, rec.token, cust.customerId, [
      {
        roomId: rmId,
        numberOfGuests: 1,
        checkIn: formatIsoLocal(addMinutesFromNow(-5)),
        checkOut: formatIsoLocal(addDays(1, 12, 0)),
        pricingMethod: "NGAY",
      },
    ]);
    const bdId = (await rrRes.json()).data.details[0].bookingDetailId;
    await request.post(`${API_BASE}/booking-details/${bdId}/check-in`, {
      headers: bearer(rec.token),
      data: { actualGuests: 1 },
    });
    await new Promise((r) => setTimeout(r, 1100));
    const coCtx = await (await request.get(`${API_BASE}/booking-details/${bdId}/check-out`, { headers: bearer(rec.token) })).json();
    const inv = (await (await request.post(`${API_BASE}/booking-details/${bdId}/check-out`, {
      headers: bearer(rec.token),
      data: { expectedTotalAmount: coCtx.data.totalAmount },
    })).json()).data;
    const origAmount = Number(inv.totalAmount);

    await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, {
      headers: bearer(mgr.token),
      data: {
        roomTypeName: rt.roomTypeName,
        hourlyRate: 400000,
        dailyRate: 1200000,
        numberOfBeds: rt.numberOfBeds,
        maximumOccupancy: rt.maximumOccupancy,
      },
    });

    const invAfter = (await (await request.get(`${API_BASE}/invoices/${inv.invoiceId}`, { headers: bearer(rec.token) })).json()).data;
    expect(Number(invAfter.totalAmount)).toBe(origAmount);

    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await page.goto(ROUTES.INVOICES);
    await expect(page.getByText(inv.invoiceCode).first()).toBeVisible();
  });
});
