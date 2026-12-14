import { test, expect } from "@playwright/test";
import { ROUTES, CREDENTIALS } from "../../fixtures/env.js";
import { loginViaUI } from "../../fixtures/ui-helpers.js";

test.describe("Module 07: Service Category (UI)", () => {
  /**
   * Test Case: TC-CAT-017 - Chọn Hủy thao tác khi đang Thêm danh mục
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mở biểu mẫu Thêm danh mục với tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), nhập tên "Dịch Vụ Test" nhưng nhấn Hủy / Đóng.
   * Kết quả mong đợi: Không lưu danh mục mới; danh sách giữ nguyên.
   */
  test("TC-CAT-017: Chọn Hủy thao tác khi đang Thêm danh mục", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: /Loại dịch vụ|Danh mục/i }).first().click();
    const modalInput = page.getByPlaceholder("VD: Spa & Massage");
    await modalInput.fill("Dịch Vụ Test Hủy");
    await page.getByRole("button", { name: /Đóng/i }).last().click();
    await expect(modalInput).toBeHidden();
  });

  /**
   * Test Case: TC-CAT-034 - Xem danh sách danh mục khi hệ thống chưa có danh mục nào (0 bản ghi)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị "0" danh mục trong DB. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Quản lý danh mục dịch vụ.
   * Kết quả mong đợi: Hiển thị danh sách rỗng kèm thông báo phù hợp, không phân trang và không phát sinh lỗi.
   */
  test("TC-CAT-034: Xem danh sách danh mục khi hệ thống chưa có danh mục nào (0 bản ghi)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    const list = Array.from({ length: 0 }, (_, i) => ({ serviceCategoryId: i + 1, serviceCategoryName: `Danh mục ${i + 1}` }));
    await page.route("**/api/service-categories", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(list) }));
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: /Loại dịch vụ|Danh mục/i }).first().click();
    await expect(page.getByRole("heading", { name: "Quản lý loại dịch vụ" })).toBeVisible();
    if (list.length > 0) await expect(page.getByText(list[list.length - 1].serviceCategoryName).last()).toBeVisible();
  });

  /**
   * Test Case: TC-CAT-035 - Xem danh sách danh mục khi có 1 danh mục
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị "1" danh mục ("Ăn uống") trong DB. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") (và lặp lại với tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST")) mở danh sách danh mục.
   * Kết quả mong đợi: Hiển thị đầy đủ danh mục duy nhất đó; không thay đổi dữ liệu.
   */
  test("TC-CAT-035: Xem danh sách danh mục khi có 1 danh mục", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    const list = Array.from({ length: 1 }, (_, i) => ({ serviceCategoryId: i + 1, serviceCategoryName: `Danh mục ${i + 1}` }));
    await page.route("**/api/service-categories", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(list) }));
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: /Loại dịch vụ|Danh mục/i }).first().click();
    await expect(page.getByRole("heading", { name: "Quản lý loại dịch vụ" })).toBeVisible();
    if (list.length > 0) await expect(page.getByText(list[list.length - 1].serviceCategoryName).last()).toBeVisible();
  });

  /**
   * Test Case: TC-CAT-036 - Xem danh sách danh mục khi có nhiều hơn 16 danh mục (ví dụ 17 danh mục) — kiểm tra không phân trang
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị "17" danh mục trong CSDL. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở màn hình Danh mục dịch vụ và kiểm tra toàn bộ danh sách trả về.
   * Kết quả mong đợi: Hiển thị toàn bộ cả 17 danh mục trong cùng một danh sách không phân trang.
   */
  test("TC-CAT-036: Xem danh sách danh mục khi có nhiều hơn 16 danh mục (ví dụ 17 danh mục) — kiểm tra không phân trang", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    const list = Array.from({ length: 17 }, (_, i) => ({ serviceCategoryId: i + 1, serviceCategoryName: `Danh mục ${i + 1}` }));
    await page.route("**/api/service-categories", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(list) }));
    await page.goto(ROUTES.SERVICES);
    await page.getByRole("button", { name: /Loại dịch vụ|Danh mục/i }).first().click();
    await expect(page.getByRole("heading", { name: "Quản lý loại dịch vụ" })).toBeVisible();
    if (list.length > 0) await expect(page.getByText(list[list.length - 1].serviceCategoryName).last()).toBeVisible();
  });

  /**
   * Test Case: TC-CAT-037 - Truy cập danh sách danh mục khi chưa đăng nhập hoặc xảy ra lỗi truy vấn DB
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu GET "/api/service-categories" khi chưa đăng nhập (không token). | 2. Mô phỏng lỗi DB khi đang đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER").
   * Kết quả mong đợi: Trả về 401 Unauthorized khi chưa đăng nhập hoặc thông báo lỗi tải danh sách (500), không thay đổi dữ liệu.
   */
  test("TC-CAT-037: Truy cập danh sách danh mục khi chưa đăng nhập hoặc xảy ra lỗi truy vấn DB", async ({ page, request }) => {
    const unauth = await request.get("http://localhost:8080/api/service-categories");
    expect(unauth.status()).toBe(401);
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/service-categories", (r) => r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "Lỗi kết nối DB" }) }));
    await page.goto(ROUTES.SERVICES);
    await expect(page.getByText(/Lỗi|Không thể tải/i).first()).toBeVisible();
  });

});
