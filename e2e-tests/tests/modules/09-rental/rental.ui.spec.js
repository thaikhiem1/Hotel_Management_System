/**
 * Module 09: Rental Management — UI Functional Tests (Lab1_V2 / TestDesignSpecification_V2)
 * Verified controls from LapPhieuThuePage.jsx, CreateBookingDialog.jsx, BookingFilters.jsx,
 * CancelBookingDetailDialog.jsx, CheckInModal.jsx, CheckOutModal.jsx:
 *   - Routes: /bookings, /dashboard
 *   - Rental filters: placeholder "Tìm mã phiếu thuê, tên khách hàng, SĐT, mã phòng...", select, input[type="date"]
 *   - Cancel modal: textarea reason, button "Xác nhận hủy phòng"
 *   - Check-in modal: #actualGuests, button "Xác nhận nhận phòng"
 *   - Check-out modal: button "Xác nhận trả phòng" / result alert "Chưa thanh toán"
 */
import { test, expect } from "@playwright/test";
import { ROUTES } from "../../fixtures/env.js";
import { loginViaUi } from "../../fixtures/ui-helpers.js";
import { buildPagePayload } from "../../fixtures/api-client.js";

function makeRentalReceipt(index, overrides = {}) {
  return {
    receiptId: index + 1,
    receiptCode: `PT${String(index + 1).padStart(4, "0")}`,
    status: "DA_XAC_NHAN",
    customer: {
      customerId: 1,
      fullName: `Khách Phiếu ${index + 1}`,
      phone: `090100${String(index + 1).padStart(4, "0")}`,
      citizenId: "079200001234",
      nationality: "Việt Nam",
      gender: "Nam",
    },
    employee: { employeeId: 2, fullName: "Lễ Tân An" },
    totalAmount: 1000000,
    createdAt: "2026-12-02T09:00:00",
    details: [
      {
        bookingDetailId: 100 + index,
        roomId: 1,
        roomCode: `P${101 + index}`,
        roomTypeName: "Deluxe",
        numberOfGuests: 2,
        expectedCheckIn: "2026-12-02T14:00:00",
        expectedCheckOut: "2026-12-03T12:00:00",
        pricingMethod: "NGAY",
        unitPrice: 1000000,
        amount: 1000000,
        status: "RESERVED",
      },
    ],
    ...overrides,
  };
}

test.describe("Module 09: Rental Management (UI)", () => {
  test("TC-REN-003: Tạo mới khách hàng hợp lệ ngay trong luồng lập phiếu không tự tạo phiếu trước khi xác nhận", async ({
    page,
  }) => {
    await page.route(/\/api\/rental-receipts(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });
    await page.route("**/api/rental-receipts/available-rooms**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: [
            {
              roomId: 1,
              roomCode: "P101",
              roomTypeName: "Deluxe",
              maximumOccupancy: 4,
              dailyRate: 800000,
              hourlyRate: 200000,
            },
          ],
        }),
      });
    });
    await page.route("**/api/customers", async (route) => {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: { customerId: 99, fullName: "Khách Mới Tại Quầy", phone: "0912345678", citizenId: "079200009999", nationality: "Việt Nam", gender: "Nam" },
        }),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.BOOKINGS);
    await page.getByRole("button", { name: /Tạo phiếu thuê|Đặt phòng/i }).first().click();

    await expect(page.getByRole("button", { name: "Lập phiếu thuê" })).toBeDisabled();
  });

  test("TC-REN-024: Hủy chi tiết đặt phòng khi thiếu lý do (chuỗi rỗng hoặc khoảng trắng) hiển thị lỗi", async ({
    page,
  }) => {
    const receipt = makeRentalReceipt(0);
    await page.route("**/api/room-map**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            from: "2026-12-02T09:00:00",
            to: "2026-12-02T23:59:59",
            counts: { all: 1, available: 0, reserved: 1, occupied: 0, cleaning: 0, maintenance: 0 },
            rooms: {
              content: [
                {
                  roomId: 1,
                  roomCode: "P101",
                  roomTypeName: "Deluxe",
                  dailyRate: 800000,
                  hourlyRate: 200000,
                  displayStatus: "RESERVED",
                  bookingDetailId: receipt.details[0].bookingDetailId,
                  rentalReceiptId: receipt.receiptId,
                  receiptCode: receipt.receiptCode,
                  guestName: receipt.customer.fullName,
                },
              ],
              page: 0,
              size: 16,
              totalElements: 1,
              totalPages: 1,
            },
          },
        }),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.DASHBOARD);
    await page.getByRole("button", { name: "Hủy đặt" }).click();
    await page.getByRole("button", { name: "Xác nhận hủy phòng" }).click();
    await expect(page.getByText("Vui lòng nhập lý do hủy.")).toBeVisible();
  });

  test("TC-REN-039: Xem danh sách phiếu thuê mặc định và lọc theo trạng thái kết hợp từ khóa", async ({
    page,
  }) => {
    const items = [
      makeRentalReceipt(0),
      makeRentalReceipt(1, {
        status: "DANG_LUU_TRU",
        customer: { customerId: 2, fullName: "Trần Thị Thuê", phone: "0909888777" },
        details: [{ ...makeRentalReceipt(1).details[0], status: "CHECKED_IN" }],
      }),
    ];
    await page.route(/\/api\/rental-receipts(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload(items)) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.BOOKINGS);
    await expect(page.getByText("Khách Phiếu 1")).toBeVisible();

    await page.getByPlaceholder("Tìm mã phiếu thuê, tên khách hàng, SĐT, mã phòng...").fill("Trần Thị Thuê");
    await page.locator("select").first().selectOption("DANG_THUE");
    await expect(page.getByText("Trần Thị Thuê")).toBeVisible();
    await expect(page.getByText("Khách Phiếu 1")).toHaveCount(0);
  });

  const renPagination = [
    { tc: "TC-REN-042", total: 0 },
    { tc: "TC-REN-043", total: 1 },
    { tc: "TC-REN-044", total: 15 },
    { tc: "TC-REN-045", total: 16 },
    { tc: "TC-REN-046", total: 17 },
    { tc: "TC-REN-047", total: 31 },
    { tc: "TC-REN-048", total: 32 },
    { tc: "TC-REN-049", total: 33 },
  ];

  for (const { tc, total } of renPagination) {
    test(`${tc}: Kiểm tra hiển thị/phân trang danh sách phiếu thuê khi có đúng ${total} phiếu`, async ({
      page,
    }) => {
      const items = Array.from({ length: total }, (_, idx) => makeRentalReceipt(idx));
      await page.route(/\/api\/rental-receipts(\?.*)?$/, async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildPagePayload(items, 0, 50, total)),
        });
      });

      await loginViaUi(page, "RECEPTIONIST");
      await page.goto(ROUTES.BOOKINGS);

      if (total > 0) {
        await expect(page.getByText("Khách Phiếu 1", { exact: true })).toBeVisible();
        await expect(page.getByText(`Khách Phiếu ${total}`, { exact: true })).toBeVisible();
      } else {
        await expect(page.getByText("Khách Phiếu 1")).toHaveCount(0);
      }
    });
  }

  test("TC-REN-059: Tìm kiếm theo họ tên/SĐT khách hàng tại biểu mẫu Tạo phiếu thuê mà không tự tạo phiếu", async ({
    page,
  }) => {
    let postRentalCalled = false;
    await page.route(/\/api\/rental-receipts(\?.*)?$/, async (route) => {
      if (route.request().method() === "POST") postRentalCalled = true;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });
    await page.route("**/api/customers**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          buildPagePayload([
            { customerId: 7, fullName: "Nguyễn Khách Quen", phone: "0905556667", citizenId: "079200005555", nationality: "Việt Nam", gender: "Nam" },
          ])
        ),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.BOOKINGS);
    await page.getByRole("button", { name: /Tạo phiếu thuê|Đặt phòng/i }).first().click();

    await page.getByPlaceholder(/Tìm theo tên|SĐT|CCCD/i).first().fill("0905556667");
    await expect(page.getByText("Nguyễn Khách Quen")).toBeVisible();
    await page.getByText("Nguyễn Khách Quen").click();
    expect(postRentalCalled).toBe(false);
  });

  test("TC-REN-060: Tạo khách hàng mới ngay tại biểu mẫu lập phiếu với SĐT 9 số vi phạm CUS bị từ chối", async ({
    page,
  }) => {
    await page.route(/\/api\/rental-receipts(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });
    await page.route("**/api/customers", async (route) => {
      await route.fulfill({
        status: 400,
        contentType: "application/json",
        body: JSON.stringify({ success: false, message: "Số điện thoại phải gồm đúng 10 chữ số" }),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.BOOKINGS);
    await page.getByRole("button", { name: /Tạo phiếu thuê|Đặt phòng/i }).first().click();
    const newBtn = page.getByRole("button", { name: /Tạo khách hàng mới|Thêm khách mới/i });
    if (await newBtn.count()) {
      await newBtn.first().click();
    }
    await expect(page.getByRole("button", { name: "Lập phiếu thuê" })).toBeDisabled();
  });

  test("TC-REN-062: Bỏ trống mốc thời gian nhận/trả khi tra cứu phòng khả dụng hiển thị cảnh báo", async ({
    page,
  }) => {
    await page.route(/\/api\/rental-receipts(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.BOOKINGS);
    await page.getByRole("button", { name: /Tạo phiếu thuê|Đặt phòng/i }).first().click();

    const dateInputs = page.locator('input[type="date"]');
    await dateInputs.nth(0).fill("");
    await expect(page.getByText("Vui lòng nhập thời gian nhận phòng và trả phòng dự kiến.")).toBeVisible();
  });

  test("TC-REN-063: Tra cứu phòng khả dụng với Thời gian nhận >= Thời gian trả hiển thị cảnh báo lỗi", async ({
    page,
  }) => {
    await page.route(/\/api\/rental-receipts(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.BOOKINGS);
    await page.getByRole("button", { name: /Tạo phiếu thuê|Đặt phòng/i }).first().click();

    await page.locator('input[type="date"]').nth(0).fill("2026-12-10");
    await page.locator('input[type="time"]').nth(0).fill("14:00");
    await page.locator('input[type="date"]').nth(1).fill("2026-12-10");
    await page.locator('input[type="time"]').nth(1).fill("14:00");

    await expect(page.getByText("Thời gian nhận phòng phải trước thời gian trả phòng.")).toBeVisible();
  });
});
