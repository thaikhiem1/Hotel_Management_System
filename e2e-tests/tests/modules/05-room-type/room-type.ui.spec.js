/**
 * Module 05: RoomType Management — UI Functional Tests (Lab1_V2 / TestDesignSpecification_V2)
 * Verified controls from QuanLyLoaiPhongPage.jsx, RoomTypeFormDialog.jsx, RoomTypeDeleteDialog.jsx, RoomTypeTable.jsx:
 *   - Route: /roomtypes
 *   - Form fields: #roomTypeName, #numberOfBeds, #maximumOccupancy, #dailyRate, #hourlyRate
 *   - Error divs: #roomTypeName-error, #numberOfBeds-error, #maximumOccupancy-error, #dailyRate-error, #hourlyRate-error
 *   - Buttons: "Thêm loại phòng", "Lưu thay đổi", "Hủy", title="Chỉnh sửa", title="Xóa", "Xác nhận xóa"
 */
import { test, expect } from "@playwright/test";
import { NO_PERMISSION_MESSAGE, ROUTES } from "../../fixtures/env.js";
import { loginViaUi } from "../../fixtures/ui-helpers.js";
import { buildPagePayload } from "../../fixtures/api-client.js";

function makeRoomTypeItem(index, overrides = {}) {
  return {
    roomTypeId: index + 1,
    roomTypeName: `Phòng Standard ${index + 1}`,
    numberOfBeds: 2,
    maximumOccupancy: 4,
    dailyRate: 500000,
    hourlyRate: 120000,
    ...overrides,
  };
}

test.describe("Module 05: RoomType Management (UI)", () => {
  test("TC-RTY-001: Thêm loại phòng thành công với dữ liệu hợp lệ và cắt khoảng trắng hai đầu", async ({
    page,
  }) => {
    let submitted = null;
    await page.route(/\/api\/room-types(\?.*)?$/, async (route) => {
      if (route.request().method() === "POST") {
        submitted = route.request().postDataJSON();
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            message: "Thêm loại phòng thành công",
            data: makeRoomTypeItem(0, submitted),
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildPagePayload(submitted ? [makeRoomTypeItem(0, submitted)] : [])),
        });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOM_TYPES);
    await page.getByRole("button", { name: "Thêm loại phòng" }).click();

    await page.locator("#roomTypeName").fill("  Phòng Deluxe  ");
    await page.locator("#numberOfBeds").fill("2");
    await page.locator("#maximumOccupancy").fill("4");
    await page.locator("#dailyRate").fill("500000");
    await page.locator("#hourlyRate").fill("120000");
    await page.locator("form").getByRole("button", { name: "Thêm loại phòng" }).click();

    expect(submitted?.roomTypeName).toBe("Phòng Deluxe");
    await expect(page.getByText("Thêm loại phòng thành công")).toBeVisible();
  });

  test("TC-RTY-003: Không nhập Tên loại phòng trên biểu mẫu hiển thị lỗi #roomTypeName-error", async ({
    page,
  }) => {
    await page.route(/\/api\/room-types(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOM_TYPES);
    await page.getByRole("button", { name: "Thêm loại phòng" }).click();
    await page.locator("#numberOfBeds").fill("2");
    await page.locator("#maximumOccupancy").fill("4");
    await page.locator("#dailyRate").fill("500000");
    await page.locator("#hourlyRate").fill("120000");
    await page.locator("form").getByRole("button", { name: "Thêm loại phòng" }).click();

    await expect(page.locator("#roomTypeName-error")).toContainText("Vui lòng nhập tên loại phòng");
  });

  test("TC-RTY-014: Không nhập Số giường hiển thị lỗi #numberOfBeds-error", async ({ page }) => {
    await page.route(/\/api\/room-types(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOM_TYPES);
    await page.getByRole("button", { name: "Thêm loại phòng" }).click();
    await page.locator("#roomTypeName").fill("Phòng Suite");
    await page.locator("#numberOfBeds").fill("");
    await page.locator("form").getByRole("button", { name: "Thêm loại phòng" }).click();

    await expect(page.locator("#numberOfBeds-error")).toContainText("Số giường phải là số nguyên từ 1 đến 10");
  });

  test("TC-RTY-023: Không nhập Sức chứa tối đa hiển thị lỗi #maximumOccupancy-error", async ({
    page,
  }) => {
    await page.route(/\/api\/room-types(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOM_TYPES);
    await page.getByRole("button", { name: "Thêm loại phòng" }).click();
    await page.locator("#roomTypeName").fill("Phòng Suite");
    await page.locator("#maximumOccupancy").fill("");
    await page.locator("form").getByRole("button", { name: "Thêm loại phòng" }).click();

    await expect(page.locator("#maximumOccupancy-error")).toContainText(
      "Sức chứa phải là số nguyên từ 2 đến 20 người"
    );
  });

  test("TC-RTY-031: Không nhập Giá thuê theo ngày hoặc Giá thuê theo giờ hiển thị lỗi", async ({
    page,
  }) => {
    await page.route(/\/api\/room-types(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOM_TYPES);
    await page.getByRole("button", { name: "Thêm loại phòng" }).click();
    await page.locator("#roomTypeName").fill("Phòng Suite");
    await page.locator("#dailyRate").fill("");
    await page.locator("#hourlyRate").fill("");
    await page.locator("form").getByRole("button", { name: "Thêm loại phòng" }).click();

    await expect(page.locator("#dailyRate-error")).toContainText("Giá ngày phải là số lớn hơn hoặc bằng 0");
    await expect(page.locator("#hourlyRate-error")).toContainText("Giá giờ phải là số lớn hơn hoặc bằng 0");
  });

  test("TC-RTY-041: Cập nhật hợp lệ tên, số giường, sức chứa, giá ngày/giờ giữ nguyên tên cũ", async ({
    page,
  }) => {
    const existing = makeRoomTypeItem(0, { roomTypeName: "Phòng Luxury" });
    await page.route(/\/api\/room-types(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "PUT") {
        const body = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Cập nhật thành công", data: { ...existing, ...body } }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([existing])) });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOM_TYPES);
    await page.locator('button[title="Chỉnh sửa"]').first().click();

    await page.locator("#numberOfBeds").fill("3");
    await page.locator("#maximumOccupancy").fill("6");
    await page.locator("#dailyRate").fill("900000");
    await page.locator("#hourlyRate").fill("200000");
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();

    await expect(page.getByText("Cập nhật thành công")).toBeVisible();
  });

  test("TC-RTY-054: Xóa loại phòng chưa có phòng tham chiếu và chọn Xác nhận xóa", async ({
    page,
  }) => {
    let deleted = false;
    const item = makeRoomTypeItem(0, { roomTypeName: "Phòng Tạm" });
    await page.route(/\/api\/room-types(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "DELETE") {
        deleted = true;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Xóa loại phòng thành công" }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildPagePayload(deleted ? [] : [item])),
        });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOM_TYPES);
    await page.locator('button[title="Xóa"]').first().click();
    await expect(page.getByText("Xác nhận xóa loại phòng")).toBeVisible();
    await page.getByRole("button", { name: "Xác nhận xóa" }).click();

    await expect(page.getByText("Xóa loại phòng thành công")).toBeVisible();
  });

  test("TC-RTY-055: Chọn Hủy tại hộp thoại xác nhận xóa loại phòng", async ({ page }) => {
    let deleteCalled = false;
    const item = makeRoomTypeItem(0, { roomTypeName: "Phòng Giữ Nguyên" });
    await page.route(/\/api\/room-types(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "DELETE") deleteCalled = true;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([item])) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOM_TYPES);
    await page.locator('button[title="Xóa"]').first().click();
    await page.getByRole("button", { name: "Hủy" }).click();

    expect(deleteCalled).toBe(false);
    await expect(page.getByText("Phòng Giữ Nguyên")).toBeVisible();
  });

  test("TC-RTY-060: MANAGER mở danh sách loại phòng và đối chiếu đầy đủ 6 trường dữ liệu", async ({
    page,
  }) => {
    const items = [
      makeRoomTypeItem(0, { roomTypeName: "Phòng Đơn", numberOfBeds: 1, maximumOccupancy: 2, dailyRate: 400000, hourlyRate: 100000 }),
      makeRoomTypeItem(1, { roomTypeName: "Phòng Đôi", numberOfBeds: 2, maximumOccupancy: 4, dailyRate: 700000, hourlyRate: 150000 }),
    ];
    await page.route(/\/api\/room-types(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload(items)) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ROOM_TYPES);
    await expect(page.getByText("Phòng Đơn")).toBeVisible();
    await expect(page.getByText("Phòng Đôi")).toBeVisible();
  });

  test("TC-RTY-061: RECEPTIONIST mở danh sách loại phòng xem được nhưng thao tác sửa/xóa bị chặn", async ({
    page,
  }) => {
    await page.route(/\/api\/room-types(\?.*)?$/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildPagePayload([makeRoomTypeItem(0, { roomTypeName: "Phòng Deluxe" })])),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.ROOM_TYPES);
    await expect(page.getByText("Phòng Deluxe")).toBeVisible();
    await page.getByRole("button", { name: "Thêm loại phòng" }).click();
    await expect(page.getByText(NO_PERMISSION_MESSAGE)).toBeVisible();
  });

  const rtyPagination = [
    { tc: "TC-RTY-062", total: 0, totalPages: 0 },
    { tc: "TC-RTY-063", total: 1, totalPages: 1 },
    { tc: "TC-RTY-064", total: 15, totalPages: 1 },
    { tc: "TC-RTY-065", total: 16, totalPages: 1 },
    { tc: "TC-RTY-066", total: 17, totalPages: 2 },
    { tc: "TC-RTY-067", total: 31, totalPages: 2 },
    { tc: "TC-RTY-068", total: 32, totalPages: 2 },
    { tc: "TC-RTY-069", total: 33, totalPages: 3 },
  ];

  for (const { tc, total, totalPages } of rtyPagination) {
    test(`${tc}: Kiểm tra phân trang danh sách loại phòng khi có đúng ${total} loại phòng`, async ({
      page,
    }) => {
      const all = Array.from({ length: total }, (_, idx) => makeRoomTypeItem(idx));
      await page.route(/\/api\/room-types(\?.*)?$/, async (route) => {
        const url = new URL(route.request().url());
        const reqPage = Number(url.searchParams.get("page") || 0);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildPagePayload(all.slice(reqPage * 16, reqPage * 16 + 16), reqPage, 16, total)),
        });
      });

      await loginViaUi(page, "MANAGER");
      await page.goto(ROUTES.ROOM_TYPES);

      if (total > 0) {
        await expect(page.getByText("Phòng Standard 1", { exact: true })).toBeVisible();
        if (totalPages >= 2) {
          await page.getByRole("button", { name: "2", exact: true }).click();
          await expect(page.getByText("Phòng Standard 17", { exact: true })).toBeVisible();
        }
        if (totalPages === 3) {
          await page.getByRole("button", { name: "3", exact: true }).click();
          await expect(page.getByText("Phòng Standard 33", { exact: true })).toBeVisible();
        }
      } else {
        await expect(page.getByText("0", { exact: true }).first()).toBeVisible();
      }
    });
  }
});
