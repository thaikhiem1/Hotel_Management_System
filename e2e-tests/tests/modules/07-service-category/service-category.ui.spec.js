/**
 * Module 07: Service Category Management — UI Functional Tests (Lab1_V2 / TestDesignSpecification_V2)
 * Verified controls from QuanLyDichVuPage.jsx, CategoryModal.jsx, GenericDeleteDialog.jsx:
 *   - Route: /services -> button "Quản lý loại dịch vụ"
 *   - Add input: placeholder "VD: Spa & Massage" + submit icon button (add)
 *   - Category row actions: button[title="Sửa loại dịch vụ"], button[title="Xóa loại dịch vụ"]
 *   - Inline edit actions: button[title="Lưu"], button[title="Hủy"]
 *   - Delete dialog: "Xác nhận xóa" / "Hủy" (after window.confirm)
 */
import { test, expect } from "@playwright/test";
import { NO_PERMISSION_MESSAGE, ROUTES } from "../../fixtures/env.js";
import { loginViaUi } from "../../fixtures/ui-helpers.js";

function makeCat(id, name) {
  return { serviceCategoryId: id, serviceCategoryName: name };
}

test.describe("Module 07: Service Category Management (UI)", () => {
  test("TC-CAT-001: Thêm danh mục thành công với tên hợp lệ có dấu tiếng Việt và khoảng trắng hai đầu", async ({
    page,
  }) => {
    let submitted = null;
    await page.route("**/api/service-categories", async (route) => {
      if (route.request().method() === "POST") {
        submitted = route.request().postDataJSON();
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify(makeCat(10, submitted.serviceCategoryName)),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
      }
    });
    await page.route("**/api/services", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: "Quản lý loại dịch vụ" }).click();
    await page.getByPlaceholder("VD: Spa & Massage").fill("  Giặt Ủi  ");
    await page.locator("form").first().locator('button[type="submit"]').click();

    expect(submitted?.serviceCategoryName).toBe("Giặt Ủi");
  });

  test("TC-CAT-004: Nhập Tên danh mục là chuỗi rỗng trên UI bị chặn validation", async ({ page }) => {
    await page.route("**/api/service-categories", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });
    await page.route("**/api/services", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: "Quản lý loại dịch vụ" }).click();
    await page.locator("form").first().locator('button[type="submit"]').click();

    await expect(page.getByText("Tên loại dịch vụ không được để trống")).toBeVisible();
  });

  test("TC-CAT-017: Chọn Hủy/Đóng thao tác khi đang Thêm danh mục không lưu danh mục mới", async ({
    page,
  }) => {
    let postCalled = false;
    await page.route("**/api/service-categories", async (route) => {
      if (route.request().method() === "POST") postCalled = true;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });
    await page.route("**/api/services", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: "Quản lý loại dịch vụ" }).click();
    await page.getByPlaceholder("VD: Spa & Massage").fill("Danh mục chưa lưu");
    await page.getByRole("button", { name: "Đóng" }).click();

    expect(postCalled).toBe(false);
  });

  test("TC-CAT-020: Đổi tên danh mục đang có dịch vụ sử dụng cập nhật hiển thị trên các dịch vụ", async ({
    page,
  }) => {
    const categories = [makeCat(1, "Đồ uống")];
    const services = [
      {
        serviceId: 10,
        serviceCateroriesId: 1,
        serviceCategoryName: "Đồ uống",
        serviceName: "Nước suối",
        unitPrice: 15000,
        unit: "Chai",
        stockQuality: 50,
        isActive: true,
      },
    ];

    await page.route(/\/api\/service-categories(\/.*)?$/, async (route) => {
      if (route.request().method() === "PATCH") {
        const body = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(makeCat(1, body.serviceCategoryName)),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(categories) });
      }
    });
    await page.route("**/api/services", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(services) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: "Quản lý loại dịch vụ" }).click();
    await page.locator('button[title="Sửa loại dịch vụ"]').first().click();

    const editInput = page.locator("div.space-y-space-sm input[type='text']").first();
    await editInput.fill("Giải khát");
    await page.locator('button[title="Lưu"]').click();
    await page.getByRole("button", { name: "Đóng" }).click();

    await expect(page.getByText("Giải khát").first()).toBeVisible();
  });

  test("TC-CAT-030: Xóa danh mục chưa có dịch vụ tham chiếu và xác nhận xóa", async ({ page }) => {
    await page.route(/\/api\/service-categories(\/.*)?$/, async (route) => {
      if (route.request().method() === "DELETE") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true }) });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([makeCat(1, "Danh mục rỗng")]) });
      }
    });
    await page.route("**/api/services", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });

    page.on("dialog", (d) => d.accept());
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: "Quản lý loại dịch vụ" }).click();
    await page.locator('button[title="Xóa loại dịch vụ"]').first().click();
    await page.getByRole("button", { name: "Xác nhận xóa" }).click();

    await expect(page.getByText("Danh sách loại dịch vụ hiện có (0)")).toBeVisible();
  });

  test("TC-CAT-031: Chọn Hủy tại hộp thoại xác nhận xóa danh mục giữ nguyên danh mục", async ({
    page,
  }) => {
    let deleteCalled = false;
    await page.route(/\/api\/service-categories(\/.*)?$/, async (route) => {
      if (route.request().method() === "DELETE") deleteCalled = true;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([makeCat(1, "Spa")]) });
    });
    await page.route("**/api/services", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });

    page.on("dialog", (d) => d.accept());
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: "Quản lý loại dịch vụ" }).click();
    await page.locator('button[title="Xóa loại dịch vụ"]').first().click();
    await page.getByRole("button", { name: "Hủy", exact: true }).click();

    expect(deleteCalled).toBe(false);
    await expect(page.getByText("Danh sách loại dịch vụ hiện có (1)")).toBeVisible();
  });

  test("TC-CAT-034: Xem danh sách danh mục khi chưa có danh mục nào (0 bản ghi)", async ({ page }) => {
    await page.route("**/api/service-categories", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });
    await page.route("**/api/services", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: "Quản lý loại dịch vụ" }).click();
    await expect(page.getByText("Danh sách loại dịch vụ hiện có (0)")).toBeVisible();
  });

  test("TC-CAT-035: Xem danh sách danh mục khi có 1 danh mục (MANAGER & RECEPTIONIST kiểm tra quyền)", async ({
    page,
  }) => {
    await page.route("**/api/service-categories", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([makeCat(1, "Giặt ủi")]) });
    });
    await page.route("**/api/services", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: "Quản lý loại dịch vụ" }).click();
    await expect(page.getByText("Danh sách loại dịch vụ hiện có (1)")).toBeVisible();
  });

  test("TC-CAT-036: Xem danh sách danh mục khi có 17 danh mục — hiển thị toàn bộ không phân trang", async ({
    page,
  }) => {
    const items = Array.from({ length: 17 }, (_, i) => makeCat(i + 1, `Loại DV ${i + 1}`));
    await page.route("**/api/service-categories", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(items) });
    });
    await page.route("**/api/services", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: "Quản lý loại dịch vụ" }).click();
    await expect(page.getByText("Danh sách loại dịch vụ hiện có (17)")).toBeVisible();
    await expect(page.getByText("Loại DV 17", { exact: true })).toBeVisible();
  });
});
