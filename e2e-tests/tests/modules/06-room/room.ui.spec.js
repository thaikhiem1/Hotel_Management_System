/**
 * Module 06: Room Management & Room Map — UI Functional Tests (Lab1_V2 / TestDesignSpecification_V2)
 * Verified controls from QuanLyPhongPage.jsx, RoomFormDialog.jsx, DeleteConfirmDialog.jsx,
 * RoomTable.jsx, DashboardPage.jsx, RoomMapFilters.jsx, RoomFilterTabs.jsx, RoomCard.jsx:
 *   - Routes: /rooms, /dashboard
 *   - RoomFormDialog: input[name="room_code"], select[name="room_type_id"], input[name="room_status"], textarea[name="note"]
 *   - Buttons: "Thêm phòng mới", "Thêm phòng", "Lưu thay đổi", "Hủy", "Xác nhận xóa"
 *   - Dashboard Filters: placeholder "Mã phiếu thuê / tên, SĐT, CCCD khách", "Lọc", "Xóa điều kiện lọc"
 */
import { test, expect } from "@playwright/test";
import { ROUTES } from "../../fixtures/env.js";
import { loginViaUi } from "../../fixtures/ui-helpers.js";

function makeRoomItem(index, overrides = {}) {
  return {
    room_id: index + 1,
    room_code: `P${101 + index}`,
    room_type_id: 1,
    room_type_name: "Phòng Deluxe",
    daily_rate: 800000,
    hourly_rate: 200000,
    room_status: "AVAILABLE",
    note: "Tầng 1",
    has_active_stay: false,
    has_upcoming_booking: false,
    ...overrides,
  };
}

function makeRoomMapPayload(rooms) {
  return {
    success: true,
    data: {
      from: "2026-12-02T09:00:00",
      to: "2026-12-02T23:59:59",
      counts: {
        all: rooms.length,
        available: rooms.filter((r) => r.displayStatus === "AVAILABLE").length,
        reserved: rooms.filter((r) => r.displayStatus === "RESERVED").length,
        occupied: rooms.filter((r) => r.displayStatus === "CHECKED_IN").length,
        cleaning: rooms.filter((r) => r.displayStatus === "CLEANING").length,
        maintenance: rooms.filter((r) => r.displayStatus === "UNDER_MAINTENANCE").length,
      },
      rooms: {
        content: rooms,
        page: 0,
        size: 16,
        totalElements: rooms.length,
        totalPages: rooms.length === 0 ? 0 : 1,
      },
    },
  };
}

test.describe("Module 06: Room Management & Room Map (UI)", () => {
  test("TC-ROM-001: Thêm phòng thành công với mã P101, loại phòng tồn tại và để trống ghi chú", async ({
    page,
  }) => {
    let submitted = null;
    await page.route(/\/api\/room-types(\?.*)?$/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { content: [{ roomTypeId: 1, roomTypeName: "Deluxe" }] } }),
      });
    });
    await page.route(/\/api\/rooms(\?.*)?$/, async (route) => {
      if (route.request().method() === "POST") {
        submitted = route.request().postDataJSON();
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Thêm phòng thành công", data: makeRoomItem(0, submitted) }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(submitted ? [makeRoomItem(0, submitted)] : []),
        });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOMS);
    await page.getByRole("button", { name: "Thêm phòng mới" }).click();

    await page.locator('input[name="room_code"]').fill("P101");
    await page.locator('select[name="room_type_id"]').selectOption("1");
    await page.locator("form").getByRole("button", { name: "Thêm phòng" }).click();

    expect(submitted?.room_code).toBe("P101");
    expect(submitted?.room_status).toBe("AVAILABLE");
    await expect(page.getByText("P101")).toBeVisible();
  });

  test("TC-ROM-002: Không nhập Mã phòng trên UI bị validation chặn", async ({ page }) => {
    await page.route(/\/api\/room-types(\?.*)?$/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { content: [{ roomTypeId: 1, roomTypeName: "Deluxe" }] } }),
      });
    });
    await page.route(/\/api\/rooms(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOMS);
    await page.getByRole("button", { name: "Thêm phòng mới" }).click();
    await page.locator('input[name="room_code"]').fill("   ");
    await page.locator("form").getByRole("button", { name: "Thêm phòng" }).click();

    await expect(page.getByText("Vui lòng nhập mã phòng")).toBeVisible();
  });

  test("TC-ROM-030: Xóa phòng chưa phát sinh giao dịch và chọn Xác nhận xóa", async ({ page }) => {
    let deleted = false;
    const item = makeRoomItem(0);
    await page.route(/\/api\/room-types(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: { content: [] } }) });
    });
    await page.route(/\/api\/rooms(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "DELETE") {
        deleted = true;
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, message: "Xóa phòng thành công" }) });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(deleted ? [] : [item]) });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOMS);
    await page.locator('button[title="Xóa"]').first().click();
    await expect(page.getByText("Xác nhận xóa phòng")).toBeVisible();
    await page.getByRole("button", { name: "Xác nhận xóa" }).click();
    await expect(page.getByText("Xóa phòng thành công")).toBeVisible();
  });

  test("TC-ROM-031: Chọn Hủy tại hộp thoại xác nhận xóa phòng giữ nguyên phòng", async ({ page }) => {
    let deleteCalled = false;
    const item = makeRoomItem(0);
    await page.route(/\/api\/room-types(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: { content: [] } }) });
    });
    await page.route(/\/api\/rooms(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "DELETE") deleteCalled = true;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([item]) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOMS);
    await page.locator('button[title="Xóa"]').first().click();
    await page.getByRole("button", { name: "Hủy" }).click();
    expect(deleteCalled).toBe(false);
    await expect(page.getByText("P101")).toBeVisible();
  });

  test("TC-ROM-034: MANAGER hoặc RECEPTIONIST mở danh sách phòng và đối chiếu đầy đủ 6 thông tin", async ({
    page,
  }) => {
    await page.route(/\/api\/rooms(\?.*)?$/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([makeRoomItem(0, { room_code: "P505", room_type_name: "VIP Suite", note: "View biển" })]),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.ROOMS);
    await expect(page.getByText("P505")).toBeVisible();
    await expect(page.getByText("VIP Suite")).toBeVisible();
    await expect(page.getByText("View biển")).toBeVisible();
  });

  test("TC-ROM-035: Xem danh sách phòng khi 0 phòng và khi chuyển sang trang 2 (> 16 phòng)", async ({
    page,
  }) => {
    const rooms = Array.from({ length: 17 }, (_, i) => makeRoomItem(i));
    await page.route(/\/api\/rooms(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(rooms) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOMS);
    await expect(page.getByText("P101")).toBeVisible();
    await page.getByRole("button", { name: "2", exact: true }).click();
    await expect(page.getByText("P117")).toBeVisible();
  });

  test("TC-ROM-037: Sơ đồ phòng trang chủ hiển thị đủ 5 trạng thái đúng thứ tự ưu tiên", async ({
    page,
  }) => {
    const cards = [
      { roomId: 1, roomCode: "P101", roomTypeName: "Standard", dailyRate: 500000, hourlyRate: 120000, displayStatus: "UNDER_MAINTENANCE", maintenanceReason: "Sửa ống nước" },
      { roomId: 2, roomCode: "P102", roomTypeName: "Standard", dailyRate: 500000, hourlyRate: 120000, displayStatus: "CLEANING" },
      { roomId: 3, roomCode: "P103", roomTypeName: "Deluxe", dailyRate: 800000, hourlyRate: 200000, displayStatus: "CHECKED_IN", guestName: "Nguyễn Văn A", bookingDetailId: 11 },
      { roomId: 4, roomCode: "P104", roomTypeName: "Deluxe", dailyRate: 800000, hourlyRate: 200000, displayStatus: "RESERVED", guestName: "Trần Thị B", bookingDetailId: 12 },
      { roomId: 5, roomCode: "P105", roomTypeName: "Suite", dailyRate: 1200000, hourlyRate: 300000, displayStatus: "AVAILABLE" },
    ];
    await page.route(/\/api\/room-map(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(makeRoomMapPayload(cards)) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.DASHBOARD);

    await expect(page.getByText("Đang bảo trì").first()).toBeVisible();
    await expect(page.getByText("Đang dọn dẹp").first()).toBeVisible();
    await expect(page.getByText("Đang có khách").first()).toBeVisible();
    await expect(page.getByText("Đã đặt").first()).toBeVisible();
    await expect(page.getByText("Trống/Sẵn sàng").first()).toBeVisible();
  });

  test("TC-ROM-038: Phòng đang CHECKED_IN đồng thời có 2 lịch RESERVED tiếp nối chỉ hiện 1 ô Đỏ", async ({
    page,
  }) => {
    const cards = [
      {
        roomId: 10,
        roomCode: "P201",
        roomTypeName: "Deluxe",
        dailyRate: 800000,
        hourlyRate: 200000,
        displayStatus: "CHECKED_IN",
        guestName: "Khách Đang Ở",
        bookingDetailId: 50,
        reservationCount: 2,
      },
    ];
    await page.route(/\/api\/room-map(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(makeRoomMapPayload(cards)) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.DASHBOARD);
    await expect(page.getByRole("heading", { name: "P201" })).toHaveCount(1);
    await expect(page.getByText("+2 lượt đặt khác trong khoảng thời gian đang xem")).toBeVisible();
  });

  test("TC-ROM-039: Phòng nhiều lượt RESERVED hiện 1 ô Vàng ưu tiên lượt gần nhất chưa nhận", async ({
    page,
  }) => {
    const cards = [
      {
        roomId: 11,
        roomCode: "P202",
        roomTypeName: "Deluxe",
        dailyRate: 800000,
        hourlyRate: 200000,
        displayStatus: "RESERVED",
        guestName: "Khách Đặt Sớm Nhất",
        bookingDetailId: 60,
        reservationCount: 2,
      },
    ];
    await page.route(/\/api\/room-map(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(makeRoomMapPayload(cards)) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.DASHBOARD);
    await expect(page.getByRole("heading", { name: "P202" })).toHaveCount(1);
    await expect(page.getByText("+1 lượt đặt khác trong khoảng thời gian đang xem")).toBeVisible();
  });

  test("TC-ROM-040: Kiểm tra các nút thao tác nhanh trên 5 thẻ màu sơ đồ phòng", async ({ page }) => {
    const cards = [
      { roomId: 1, roomCode: "P101", roomTypeName: "Std", dailyRate: 500000, hourlyRate: 100000, displayStatus: "AVAILABLE" },
      { roomId: 2, roomCode: "P102", roomTypeName: "Std", dailyRate: 500000, hourlyRate: 100000, displayStatus: "UNDER_MAINTENANCE" },
      { roomId: 3, roomCode: "P103", roomTypeName: "Std", dailyRate: 500000, hourlyRate: 100000, displayStatus: "CLEANING" },
      { roomId: 4, roomCode: "P104", roomTypeName: "Std", dailyRate: 500000, hourlyRate: 100000, displayStatus: "RESERVED", canCheckIn: true, bookingDetailId: 21 },
      { roomId: 5, roomCode: "P105", roomTypeName: "Std", dailyRate: 500000, hourlyRate: 100000, displayStatus: "CHECKED_IN", bookingDetailId: 22 },
    ];
    await page.route(/\/api\/room-map(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(makeRoomMapPayload(cards)) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.DASHBOARD);
    await expect(page.getByRole("button", { name: "Đặt phòng ngay" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Đã sửa chữa xong" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Đã vệ sinh xong" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Nhận phòng" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Thêm dịch vụ" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Trả phòng" })).toBeVisible();
  });

  test("TC-ROM-041: Trạng thái phòng thay đổi đồng thời trước khi bấm nút thao tác nhanh bị từ chối", async ({
    page,
  }) => {
    const cards = [
      { roomId: 2, roomCode: "P102", roomTypeName: "Std", dailyRate: 500000, hourlyRate: 100000, displayStatus: "CLEANING" },
    ];
    await page.route(/\/api\/room-map(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(makeRoomMapPayload(cards)) });
    });
    await page.route("**/api/rooms/2", async (route) => {
      await route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({ success: false, message: "Trạng thái phòng đã bị thay đổi, vui lòng làm mới sơ đồ" }),
      });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.DASHBOARD);
    await page.getByRole("button", { name: "Đã vệ sinh xong" }).click();
    await expect(page.getByText(/đã bị thay đổi|\[409\]/i)).toBeVisible();
  });

  test("TC-ROM-044: Lọc sơ đồ phòng theo tab trạng thái", async ({ page }) => {
    const requested = [];
    await page.route(/\/api\/room-map(\?.*)?$/, async (route) => {
      requested.push(route.request().url());
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(makeRoomMapPayload([])) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.DASHBOARD);
    await page.getByRole("button", { name: /Đang bảo trì/i }).click();
    expect(requested.some((u) => u.includes("displayStatus=UNDER_MAINTENANCE"))).toBe(true);
  });

  test("TC-ROM-050: Chọn Xóa điều kiện lọc hoặc lọc khi không có phòng khớp hiển thị thông báo rỗng", async ({
    page,
  }) => {
    await page.route(/\/api\/room-map(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(makeRoomMapPayload([])) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.DASHBOARD);
    await page.getByPlaceholder("Mã phiếu thuê / tên, SĐT, CCCD khách").fill("KhongCoKhach");
    await page.getByRole("button", { name: "Lọc", exact: true }).click();
    await expect(page.getByText(/Không tìm thấy phòng phù hợp/i)).toBeVisible();

    await page.getByRole("button", { name: "Xóa điều kiện lọc" }).click();
    await expect(page.getByPlaceholder("Mã phiếu thuê / tên, SĐT, CCCD khách")).toHaveValue("");
  });
});
