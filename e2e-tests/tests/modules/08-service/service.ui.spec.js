/**
 * Module 08: Service & Service Usage Management — UI Functional Tests (Lab1_V2 / TestDesignSpecification_V2)
 * Verified controls from QuanLyDichVuPage.jsx, ServiceModal.jsx, AddServiceModal.jsx:
 *   - Route: /services, /dashboard -> AddServiceModal
 *   - ServiceModal inputs: placeholder "VD: Ăn sáng buffet", select, placeholder "150000", "VD: suất, kg, giờ", "100", checkbox
 *   - Buttons: "Thêm dịch vụ", "Lưu thay đổi", "Hủy", "Xác nhận xóa"
 *   - Search: placeholder "Tìm kiếm dịch vụ..."
 */
import { test, expect } from "@playwright/test";
import { ROUTES } from "../../fixtures/env.js";
import { loginViaUi } from "../../fixtures/ui-helpers.js";

function makeSvc(index, overrides = {}) {
  return {
    serviceId: index + 1,
    serviceCateroriesId: 1,
    serviceCategoryId: 1,
    serviceCategoryName: "Đồ uống",
    serviceName: `Dịch Vụ ${index + 1}`,
    unitPrice: 20000,
    unit: "Lon",
    stockQuality: 5,
    stockQuantity: 5,
    isActive: true,
    ...overrides,
  };
}

test.describe("Module 08: Service Management (UI)", () => {
  test("TC-SVC-001: Thêm dịch vụ thành công với đầy đủ thông tin hợp lệ và tồn kho = 5", async ({
    page,
  }) => {
    let submitted = null;
    await page.route("**/api/service-categories", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([{ serviceCategoryId: 1, serviceCategoryName: "Đồ uống" }]),
      });
    });
    await page.route("**/api/services", async (route) => {
      if (route.request().method() === "POST") {
        submitted = route.request().postDataJSON();
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify(makeSvc(0, { ...submitted, serviceCategoryName: "Đồ uống", stockQuality: 5 })),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: "Thêm dịch vụ" }).click();

    await page.getByPlaceholder("VD: Ăn sáng buffet").fill("Nước ngọt Coca");
    await page.locator("form select").selectOption("1");
    await page.getByPlaceholder("150000").fill("20000");
    await page.getByPlaceholder("VD: suất, kg, giờ").fill("Lon");
    await page.getByPlaceholder("100").fill("5");
    await page.locator("div.flex-shrink-0").getByRole("button", { name: "Thêm dịch vụ" }).click();

    expect(submitted?.stockQuantity).toBe(5);
    await expect(page.getByText("Nước ngọt Coca")).toBeVisible();
  });

  test("TC-SVC-002: Thêm dịch vụ không quản lý tồn kho (để trống Số lượng tồn kho)", async ({
    page,
  }) => {
    let submitted = null;
    await page.route("**/api/service-categories", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([{ serviceCategoryId: 1, serviceCategoryName: "Spa" }]),
      });
    });
    await page.route("**/api/services", async (route) => {
      if (route.request().method() === "POST") {
        submitted = route.request().postDataJSON();
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify(makeSvc(0, { ...submitted, stockQuality: null })),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: "Thêm dịch vụ" }).click();
    await page.getByPlaceholder("VD: Ăn sáng buffet").fill("Massage toàn thân");
    await page.locator("form select").selectOption("1");
    await page.getByPlaceholder("150000").fill("50000");
    await page.getByPlaceholder("VD: suất, kg, giờ").fill("Lượt");
    await page.locator("div.flex-shrink-0").getByRole("button", { name: "Thêm dịch vụ" }).click();

    expect(submitted?.stockQuantity).toBeNull();
  });

  test("TC-SVC-027: Cập nhật hợp lệ tên, đơn giá, đơn vị, tồn kho và chuyển sang ngừng cung cấp", async ({
    page,
  }) => {
    const item = makeSvc(0, { serviceName: "Giặt khô" });
    await page.route("**/api/service-categories", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([{ serviceCategoryId: 1, serviceCategoryName: "Đồ uống" }]),
      });
    });
    await page.route(/\/api\/services(\/\d+)?$/, async (route) => {
      if (route.request().method() === "PUT") {
        const body = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ ...item, ...body, stockQuality: body.stockQuantity }),
        });
      } else if (route.request().url().endsWith("/1")) {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(item) });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([item]) });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.locator("tbody tr").first().locator("button").first().click();

    await page.getByPlaceholder("150000").fill("25000");
    await page.locator('form input[type="checkbox"]').uncheck();
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();

    await expect(page.getByText("Ngừng cung cấp")).toBeVisible();
  });

  test("TC-SVC-036: Xóa dịch vụ chưa có lịch sử sử dụng và xác nhận xóa", async ({ page }) => {
    const item = makeSvc(0, { serviceName: "Dịch vụ xóa thử" });
    await page.route("**/api/service-categories", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });
    await page.route(/\/api\/services(\/\d+)?$/, async (route) => {
      if (route.request().method() === "DELETE") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true }) });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([item]) });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.locator("tbody tr").first().locator("button").nth(1).click();
    await page.getByRole("button", { name: "Xác nhận xóa" }).click();
    await expect(page.getByText("Dịch vụ xóa thử")).toHaveCount(0);
  });

  test("TC-SVC-037: Chọn Hủy tại hộp thoại xác nhận xóa dịch vụ giữ nguyên dịch vụ", async ({
    page,
  }) => {
    let deleteCalled = false;
    const item = makeSvc(0, { serviceName: "Dịch vụ giữ lại" });
    await page.route("**/api/service-categories", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });
    await page.route(/\/api\/services(\/\d+)?$/, async (route) => {
      if (route.request().method() === "DELETE") deleteCalled = true;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([item]) });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.locator("tbody tr").first().locator("button").nth(1).click();
    await page.getByRole("button", { name: "Hủy" }).click();

    expect(deleteCalled).toBe(false);
    await expect(page.getByText("Dịch vụ giữ lại")).toBeVisible();
  });

  test("TC-SVC-040: Xem danh sách mặc định đối chiếu đủ thông tin và phân biệt ngừng cung cấp", async ({
    page,
  }) => {
    await page.route("**/api/service-categories", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    });
    await page.route("**/api/services", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          makeSvc(0, { serviceName: "Đang bán", isActive: true }),
          makeSvc(1, { serviceName: "Tạm ngừng", isActive: false }),
        ]),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.SERVICES);
    await expect(page.getByText("Đang bán")).toBeVisible();
    await expect(page.getByText("Ngừng cung cấp")).toBeVisible();
  });

  test("TC-SVC-041: Tìm kiếm theo tên dịch vụ kết hợp lọc theo danh mục", async ({ page }) => {
    await page.route("**/api/service-categories", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([{ serviceCategoryId: 1, serviceCategoryName: "Đồ uống" }]),
      });
    });
    await page.route("**/api/services", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          makeSvc(0, { serviceName: "Nước cam" }),
          makeSvc(1, { serviceName: "Cà phê", serviceCateroriesId: 2, serviceCategoryName: "Điểm tâm" }),
        ]),
      });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: /Đồ uống/i }).first().click();
    await page.getByPlaceholder("Tìm kiếm dịch vụ...").fill("Nước cam");
    await expect(page.getByText("Nước cam")).toBeVisible();
    await expect(page.getByText("Cà phê")).toHaveCount(0);
  });

  const svcPagination = [
    { tc: "TC-SVC-042", total: 0 },
    { tc: "TC-SVC-043", total: 1 },
    { tc: "TC-SVC-044", total: 15 },
    { tc: "TC-SVC-045", total: 16 },
    { tc: "TC-SVC-046", total: 17 },
    { tc: "TC-SVC-047", total: 31 },
    { tc: "TC-SVC-048", total: 32 },
    { tc: "TC-SVC-049", total: 33 },
  ];

  for (const { tc, total } of svcPagination) {
    test(`${tc}: Kiểm tra hiển thị/phân trang danh sách dịch vụ khi có đúng ${total} dịch vụ`, async ({
      page,
    }) => {
      const items = Array.from({ length: total }, (_, idx) => makeSvc(idx));
      await page.route("**/api/service-categories", async (route) => {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
      });
      await page.route("**/api/services", async (route) => {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(items) });
      });

      await loginViaUi(page, "MANAGER");
      await page.goto(ROUTES.SERVICES);

      if (total === 0) {
        await expect(page.getByText("Không tìm thấy dịch vụ")).toBeVisible();
      } else {
        await expect(page.getByText("Dịch Vụ 1", { exact: true })).toBeVisible();
        if (total > 10) {
          await page.getByRole("button", { name: "2", exact: true }).click();
          await expect(page.getByText("Dịch Vụ 11", { exact: true })).toBeVisible();
        }
      }
    });
  }
});
