/**
 * Module 06: Sơ đồ phòng trực quan — UI Functional Tests (TASK-23, UC-ROM-005, UC-ROM-006)
 * Đối chiếu với DashboardPage.jsx, RoomCard.jsx, RoomFilterTabs.jsx, RoomMapFilters.jsx.
 * API được mock bằng page.route nên chỉ cần frontend đang chạy, không đụng dữ liệu thật.
 */
import { test, expect } from "@playwright/test";
import { API_BASE, ROUTES } from "../../fixtures/env.js";
import { seedAuthStorage } from "../../fixtures/ui-helpers.js";

const WINDOW_FROM = "2026-10-30T09:00:00";
const WINDOW_TO = "2026-10-31T00:00:00";
const CONFLICT_MESSAGE = "Trạng thái phòng vừa được thao tác khác thay đổi.";

const AUTH_USER = {
  username: "manager",
  role: "MANAGER",
  employee: { employeeId: 1, fullName: "Quản Lý Test", position: "MANAGER" },
};

const booking = (id, status) => ({
  bookingDetailId: id,
  rentalReceiptId: id + 1000,
  receiptCode: `PT${id}`,
  customerName: `Khách ${id}`,
  customerPhone: "0901234567",
  numberOfGuests: 1,
  checkIn: "2026-10-30T08:00:00",
  checkOut: "2026-10-31T12:00:00",
  bookingStatus: status,
});

const room = (id, displayStatus, overrides = {}) => ({
  roomId: id,
  roomCode: `P${id}`,
  roomTypeId: 1,
  roomTypeName: "Deluxe",
  dailyRate: 800000,
  hourlyRate: 100000,
  numberOfBeds: 2,
  maximumOccupancy: 4,
  displayStatus,
  booking: null,
  matchedBooking: null,
  reservationCount: 0,
  canCheckIn: false,
  ...overrides,
});

const ROOMS = [
  room(101, "AVAILABLE"),
  room(102, "RESERVED", { booking: booking(2, "RESERVED"), reservationCount: 1, canCheckIn: true }),
  // Đang có khách và còn lượt đặt kế tiếp: chỉ hiển thị trạng thái ưu tiên cao hơn
  room(103, "OCCUPIED", { booking: booking(3, "CHECKED_IN"), reservationCount: 2 }),
  room(104, "CLEANING"),
  room(105, "MAINTENANCE"),
];

const CARD = {
  P101: { label: "Trống/Sẵn sàng", color: /bg-emerald-500/, actions: ["Xem chi tiết", "Đặt phòng ngay"] },
  P102: { label: "Đã đặt", color: /bg-yellow-500/, actions: ["Xem chi tiết", "Nhận phòng", "Hủy đặt"] },
  P103: { label: "Đang có khách", color: /bg-error/, actions: ["Xem chi tiết", "Thêm dịch vụ", "Trả phòng"] },
  P104: { label: "Đang dọn dẹp", color: /bg-orange-500/, actions: ["Xem chi tiết", "Đã vệ sinh xong"] },
  P105: { label: "Đang bảo trì", color: /bg-outline/, actions: ["Xem chi tiết", "Đã sửa chữa xong"] },
};

const ok = (data) => ({ success: true, data });

/**
 * Mock toàn bộ API của trang chủ và mở sơ đồ phòng.
 * `conflict` là { path, code }: request POST/PATCH tới path trả 409, sau đó phòng `code` đổi sang bảo trì.
 * `complete` là { path, code }: request PATCH tới path thành công, sau đó phòng `code` về trống.
 */
async function openDashboard(page, { conflict, complete } = {}) {
  const mapRequests = [];
  let conflicted = false;
  let completed = false;

  await page.route(`${API_BASE}/**`, (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, "");
    const send = (body, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

    if (conflict && ["POST", "PATCH"].includes(request.method()) && path === conflict.path) {
      conflicted = true;
      return send({ success: false, message: CONFLICT_MESSAGE, data: conflict.data }, 409);
    }

    if (complete && request.method() === "PATCH" && path === complete.path) {
      completed = true;
      return send({ room_status: "AVAILABLE" });
    }

    if (path === "/auth/me") return send(ok(AUTH_USER));
    if (path === "/room-map") {
      mapRequests.push(url.searchParams);
      const rooms = ROOMS.map((r) => {
        if (conflicted && r.roomCode === conflict.code) return room(r.roomId, "MAINTENANCE");
        if (completed && r.roomCode === complete.code) return room(r.roomId, "AVAILABLE");
        return r;
      });
      return send(
        ok({
          rooms: { content: rooms, number: 0, size: 16, totalElements: rooms.length, totalPages: 1 },
          windowFrom: url.searchParams.get("from") || WINDOW_FROM,
          windowTo: url.searchParams.get("to") || WINDOW_TO,
          statusCounts: { ALL: 15, AVAILABLE: 5, RESERVED: 4, OCCUPIED: 3, CLEANING: 2, MAINTENANCE: 1 },
        })
      );
    }

    // Dữ liệu cho các hộp thoại
    if (path === "/booking-details/2/check-in") {
      return send(
        ok({
          bookingDetailId: 2,
          rentalReceiptId: 1002,
          receiptCode: "PT2",
          customerName: "Khách 2",
          roomId: 102,
          roomCode: "P102",
          maximumOccupancy: 4,
          expectedGuests: 1,
          expectedCheckIn: "2026-10-30T08:00:00",
          expectedCheckOut: "2026-10-31T12:00:00",
          pricingMethod: "NGAY",
        })
      );
    }
    if (path === "/booking-details/3/check-out") {
      return send(
        ok({
          bookingDetailId: 3,
          receiptCode: "PT3",
          customerName: "Khách 3",
          roomCode: "P103",
          pricingMethod: "NGAY",
          unitPrice: 800000,
          actualCheckIn: "2026-10-30T08:00:00",
          checkOutAt: "2026-10-30T09:00:00",
          billedUnits: 1,
          roomAmount: 800000,
          services: [],
          serviceAmount: 0,
          totalAmount: 800000,
        })
      );
    }
    if (path === "/services") {
      return send([
        { serviceId: 1, serviceName: "Nước suối", unit: "chai", unitPrice: 10000, stockQuality: 20 },
      ]);
    }
    if (path === "/service-categories") return send([]);
    if (path === "/booking-details/3/services/estimate") {
      return send(
        ok({
          lines: [
            { serviceId: 1, serviceName: "Nước suối", unit: "chai", unitPrice: 10000, quantity: 1, amount: 10000 },
          ],
          totalAmount: 10000,
        })
      );
    }
    if (path === "/rental-receipts/available-rooms") {
      return send(ok([room(101, "AVAILABLE")]));
    }
    if (path === "/rental-receipts/estimate") return send(ok({ lines: [], totalAmount: 800000 }));
    if (path === "/customers") {
      return send({ content: [{ customerId: 1, fullName: "Trần Khách", phone: "0901234567" }] });
    }

    // Các thẻ thống kê
    return send({ success: true, data: { totalElements: 0, paidTodayAmount: 0 }, totalElements: 0 });
  });

  await seedAuthStorage(page, "mock.jwt.token", AUTH_USER);
  await page.goto(ROUTES.DASHBOARD);
  await expect(roomHeading(page, "P101")).toBeVisible();

  return mapRequests;
}

const roomHeading = (page, code) => page.getByRole("heading", { name: code, exact: true });
/** Thẻ phòng: khối gần nhất chứa mã phòng và các nút thao tác */
const card = (page, code) => roomHeading(page, code).locator("xpath=ancestor::div[.//button][1]");
const cardButton = (page, code, name) => card(page, code).getByRole("button", { name });
const filterForm = (page) => page.locator("form").filter({ hasText: "Bộ lọc sơ đồ phòng" });

test.describe("Module 06: Sơ đồ phòng (UI)", () => {
  test("TC-MAP-001: Mỗi phòng đúng một thẻ với một màu trạng thái và nút thao tác tương ứng", async ({
    page,
  }) => {
    await openDashboard(page);

    for (const [code, expected] of Object.entries(CARD)) {
      await expect(roomHeading(page, code)).toHaveCount(1);
      const badges = card(page, code).locator("div.rounded-full");
      await expect(badges).toHaveCount(1);
      await expect(badges).toContainText(expected.label);
      await expect(badges).toHaveClass(expected.color);

      const buttons = card(page, code).getByRole("button");
      await expect(buttons).toHaveCount(expected.actions.length);
      for (const [index, action] of expected.actions.entries()) {
        await expect(buttons.nth(index)).toContainText(action);
      }
    }
  });

  test("TC-MAP-002: Tab hiển thị số lượng và lọc theo trạng thái", async ({ page }) => {
    const mapRequests = await openDashboard(page);

    for (const [label, count] of [
      ["Tất cả", 15],
      ["Trống/Sẵn sàng", 5],
      ["Đã đặt", 4],
      ["Đang có khách", 3],
      ["Đang dọn dẹp", 2],
      ["Đang bảo trì", 1],
    ]) {
      await expect(page.getByRole("button", { name: new RegExp(`${label}\\s*${count}$`) })).toBeVisible();
    }

    await page.getByRole("button", { name: /Đang dọn dẹp\s*2$/ }).click();
    await expect.poll(() => mapRequests.at(-1).get("displayStatus")).toBe("CLEANING");
  });

  test("TC-MAP-003: Xóa điều kiện lọc khôi phục khoảng thời gian mặc định trong ngày", async ({ page }) => {
    const mapRequests = await openDashboard(page);
    const form = filterForm(page);
    const dates = form.locator('input[type="date"]');
    const times = form.locator('input[type="time"]');
    const keyword = form.getByPlaceholder("Mã phiếu thuê / tên, SĐT, CCCD khách");

    await dates.nth(0).fill("2026-11-05");
    await times.nth(0).fill("10:00");
    await dates.nth(1).fill("2026-11-06");
    await keyword.fill("PT2");
    await form.getByRole("button", { name: "Lọc", exact: false }).last().click();
    await expect.poll(() => mapRequests.at(-1).get("from")).toBe("2026-11-05T10:00:00");
    expect(mapRequests.at(-1).get("keyword")).toBe("PT2");

    await form.getByRole("button", { name: "Xóa điều kiện lọc" }).click();

    await expect(dates.nth(0)).toHaveValue("2026-10-30");
    await expect(times.nth(0)).toHaveValue("09:00");
    await expect(dates.nth(1)).toHaveValue("2026-10-31");
    await expect(times.nth(1)).toHaveValue("00:00");
    await expect(keyword).toHaveValue("");
    for (const param of ["from", "to", "keyword", "displayStatus"]) {
      expect(mapRequests.at(-1).has(param)).toBe(false);
    }
  });

  /** Sau lỗi 409, sơ đồ phải được tải lại mà người dùng không cần bấm gì thêm */
  async function expectMapRefreshed(page, code) {
    await expect(page.getByText(CONFLICT_MESSAGE)).toBeVisible();
    await expect(card(page, code)).toContainText("Đang bảo trì");
  }

  test("TC-MAP-004: Lỗi 409 khi nhận phòng làm mới sơ đồ", async ({ page }) => {
    await openDashboard(page, { conflict: { path: "/booking-details/2/check-in", code: "P102" } });

    await cardButton(page, "P102", "Nhận phòng").click();
    await page.getByRole("button", { name: "Xác nhận nhận phòng" }).click();

    await expectMapRefreshed(page, "P102");
  });

  test("TC-MAP-005: Lỗi 409 khi trả phòng làm mới sơ đồ", async ({ page }) => {
    await openDashboard(page, { conflict: { path: "/booking-details/3/check-out", code: "P103" } });

    await cardButton(page, "P103", "Trả phòng").click();
    await page.getByRole("button", { name: "Xác nhận trả phòng" }).click();

    await expectMapRefreshed(page, "P103");
  });

  test("TC-MAP-006: Lỗi 409 khi hủy đặt phòng làm mới sơ đồ", async ({ page }) => {
    await openDashboard(page, {
      conflict: { path: "/rental-receipts/1002/details/2/cancel", code: "P102" },
    });

    await cardButton(page, "P102", "Hủy đặt").click();
    await page.getByPlaceholder(/Khách đổi lịch trình/).fill("Khách đổi lịch");
    await page.getByRole("button", { name: "Xác nhận hủy phòng" }).click();

    await expectMapRefreshed(page, "P102");
  });

  test("TC-MAP-007: Lỗi 409 khi ghi nhận dịch vụ làm mới sơ đồ", async ({ page }) => {
    await openDashboard(page, { conflict: { path: "/booking-details/3/services", code: "P103" } });

    await cardButton(page, "P103", "Thêm dịch vụ").click();
    await page.getByText("Nước suối").first().click();
    await page.getByRole("button", { name: "Kiểm tra chi phí" }).click();
    await page.getByRole("button", { name: "Xác nhận ghi nhận" }).click();

    await expectMapRefreshed(page, "P103");
  });

  test("TC-MAP-008: Lỗi 409 khi đặt phòng đã bị người khác đặt làm mới sơ đồ", async ({ page }) => {
    await openDashboard(page, {
      conflict: { path: "/rental-receipts", code: "P101", data: { unavailableRoomIds: [101] } },
    });

    await cardButton(page, "P101", "Đặt phòng ngay").click();
    await page.getByPlaceholder(/Tìm mã KH/).fill("Trần");
    await page.getByRole("button", { name: /Trần Khách/ }).click();
    await page.getByRole("button", { name: "Lập phiếu thuê" }).click();

    await expectMapRefreshed(page, "P101");
  });

  for (const [id, code, button, path] of [
    ["TC-MAP-009", "P104", "Đã vệ sinh xong", "/rooms/104/cleaning-complete"],
    ["TC-MAP-010", "P105", "Đã sửa chữa xong", "/rooms/105/maintenance-complete"],
  ]) {
    test(`${id}: Bấm "${button}" đưa phòng về trống`, async ({ page }) => {
      await openDashboard(page, { complete: { path, code } });

      await cardButton(page, code, button).click();

      await expect(page.getByText(`Phòng ${code} đã về trạng thái Trống`)).toBeVisible();
      await expect(card(page, code)).toContainText("Trống/Sẵn sàng");
    });
  }

  test("TC-MAP-011: Lỗi 409 khi báo vệ sinh xong làm mới sơ đồ", async ({ page }) => {
    await openDashboard(page, { conflict: { path: "/rooms/104/cleaning-complete", code: "P104" } });

    await cardButton(page, "P104", "Đã vệ sinh xong").click();

    await expectMapRefreshed(page, "P104");
  });
});
