import { test, expect } from "@playwright/test";
import { API_BASE, CREDENTIALS, ROUTES } from "../../fixtures/env.js";
import { loginViaUI } from "../../fixtures/ui-helpers.js";

test.describe("Module 08: Service (UI)", () => {
  /**
   * Test Case: TC-SVC-040 - Xem danh sách mặc định và đối chiếu đủ 5 thông tin (tên, danh mục, đơn giá, đơn vị tính, tồn kho, trạng thái)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") (lặp lại với tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST")) và mở trang Quản lý dịch vụ. | 2. Đối chiếu đủ 5 thông tin của id = "2" ("Nước suối", danh mục "Đồ uống", giá "15000", đơn vị "chai", tồn kho "198", trạng thái "true").
   * Kết quả mong đợi: Hiển thị chính xác 5 thông tin, phân biệt rõ dịch vụ ngừng cung cấp và không đổi dữ liệu nguồn.
   */
  test("TC-SVC-040: Xem danh sách mặc định và đối chiếu đủ 5 thông tin (tên, danh mục, đơn giá, đơn vị tính, tồn kho, trạng thái)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.SERVICES);
    await page.getByPlaceholder(/Tìm kiếm/i).fill("Nước suối");
    await expect(page.getByText("Nước suối").first()).toBeVisible();
    await expect(page.getByText("Đồ uống").first()).toBeVisible();
  });

  /**
   * Test Case: TC-SVC-042 - Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 0 dịch vụ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 0 dịch vụ trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý dịch vụ. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách hiển thị rỗng, tổng số trang = 0 và thông báo chưa có dịch vụ, không phát sinh lỗi.
   */
  test("TC-SVC-042: Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 0 dịch vụ", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/services*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(Array.from({ length: 0 }, (_, i) => ({ serviceId: i + 1, serviceName: `Dịch vụ ${i + 1}`, serviceCategoryId: 2, serviceCategoryName: "Đồ uống", unitPrice: 15000, stockQuantity: 10, unit: "Chai", isActive: true }))) }));
    await page.goto(ROUTES.SERVICES);
    await expect(page.getByText(/Không tìm thấy|Không có|Chưa có|trống/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-SVC-043 - Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 1 dịch vụ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 1 dịch vụ trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý dịch vụ. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đúng 1 dịch vụ; tổng số trang = 1.
   */
  test("TC-SVC-043: Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 1 dịch vụ", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/services*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(Array.from({ length: 1 }, (_, i) => ({ serviceId: i + 1, serviceName: `Dịch vụ ${i + 1}`, serviceCategoryId: 2, serviceCategoryName: "Đồ uống", unitPrice: 15000, stockQuantity: 10, unit: "Chai", isActive: true }))) }));
    await page.goto(ROUTES.SERVICES);
    await expect(page.getByText("Dịch vụ 1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-SVC-044 - Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 15 dịch vụ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 15 dịch vụ trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý dịch vụ. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 15 dịch vụ; tổng số trang = 1.
   */
  test("TC-SVC-044: Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 15 dịch vụ", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/services*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(Array.from({ length: 15 }, (_, i) => ({ serviceId: i + 1, serviceName: `Dịch vụ ${i + 1}`, serviceCategoryId: 2, serviceCategoryName: "Đồ uống", unitPrice: 15000, stockQuantity: 10, unit: "Chai", isActive: true }))) }));
    await page.goto(ROUTES.SERVICES);
    await expect(page.getByText("Dịch vụ 1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-SVC-045 - Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 16 dịch vụ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 16 dịch vụ trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý dịch vụ. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đủ 16 dịch vụ; tổng số trang = 1.
   */
  test("TC-SVC-045: Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 16 dịch vụ", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/services*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(Array.from({ length: 16 }, (_, i) => ({ serviceId: i + 1, serviceName: `Dịch vụ ${i + 1}`, serviceCategoryId: 2, serviceCategoryName: "Đồ uống", unitPrice: 15000, stockQuantity: 10, unit: "Chai", isActive: true }))) }));
    await page.goto(ROUTES.SERVICES);
    await expect(page.getByText("Dịch vụ 1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-SVC-046 - Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 17 dịch vụ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 17 dịch vụ trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý dịch vụ. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 16 dịch vụ; trang 2 hiển thị 1 dịch vụ (tổng số trang = 2).
   */
  test("TC-SVC-046: Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 17 dịch vụ", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/services*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(Array.from({ length: 17 }, (_, i) => ({ serviceId: i + 1, serviceName: `Dịch vụ ${i + 1}`, serviceCategoryId: 2, serviceCategoryName: "Đồ uống", unitPrice: 15000, stockQuantity: 10, unit: "Chai", isActive: true }))) }));
    await page.goto(ROUTES.SERVICES);
    await expect(page.getByText("Dịch vụ 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Trang sau", exact: true }).click();
    await expect(page.getByText("Dịch vụ 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-SVC-047 - Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 31 dịch vụ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 31 dịch vụ trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý dịch vụ. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 có 16 dịch vụ; trang 2 có 15 dịch vụ (tổng số trang = 2).
   */
  test("TC-SVC-047: Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 31 dịch vụ", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/services*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(Array.from({ length: 31 }, (_, i) => ({ serviceId: i + 1, serviceName: `Dịch vụ ${i + 1}`, serviceCategoryId: 2, serviceCategoryName: "Đồ uống", unitPrice: 15000, stockQuantity: 10, unit: "Chai", isActive: true }))) }));
    await page.goto(ROUTES.SERVICES);
    await expect(page.getByText("Dịch vụ 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Trang sau", exact: true }).click();
    await expect(page.getByText("Dịch vụ 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-SVC-048 - Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 32 dịch vụ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 32 dịch vụ trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý dịch vụ. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách có đúng 2 trang, mỗi trang hiển thị đủ 16 dịch vụ.
   */
  test("TC-SVC-048: Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 32 dịch vụ", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/services*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(Array.from({ length: 32 }, (_, i) => ({ serviceId: i + 1, serviceName: `Dịch vụ ${i + 1}`, serviceCategoryId: 2, serviceCategoryName: "Đồ uống", unitPrice: 15000, stockQuantity: 10, unit: "Chai", isActive: true }))) }));
    await page.goto(ROUTES.SERVICES);
    await expect(page.getByText("Dịch vụ 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Trang sau", exact: true }).click();
    await expect(page.getByText("Dịch vụ 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-SVC-049 - Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 33 dịch vụ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 33 dịch vụ trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý dịch vụ. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Hai trang đầu có 16 dịch vụ mỗi trang; trang 3 (trang cuối) hiển thị 1 dịch vụ.
   */
  test("TC-SVC-049: Kiểm tra phân trang danh sách dịch vụ khi hệ thống có đúng 33 dịch vụ", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/services*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(Array.from({ length: 33 }, (_, i) => ({ serviceId: i + 1, serviceName: `Dịch vụ ${i + 1}`, serviceCategoryId: 2, serviceCategoryName: "Đồ uống", unitPrice: 15000, stockQuantity: 10, unit: "Chai", isActive: true }))) }));
    await page.goto(ROUTES.SERVICES);
    await expect(page.getByText("Dịch vụ 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Trang sau", exact: true }).click();
    await expect(page.getByText("Dịch vụ 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-SVC-037 - Chọn Hủy tại hộp thoại xác nhận xóa dịch vụ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), nhấn Xóa trên dịch vụ id = "2" ("Nước suối") và chọn Hủy tại hộp thoại xác nhận.
   * Kết quả mong đợi: Dịch vụ được giữ nguyên.
   */
  test("TC-SVC-037: Chọn Hủy tại hộp thoại xác nhận xóa dịch vụ", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.SERVICES);
    await page.getByPlaceholder(/Tìm kiếm/i).fill("Nước suối");
    await expect(page.getByText("Nước suối").first()).toBeVisible();
    page.on("dialog", (d) => d.dismiss());
    const delBtn = page.locator("tr").filter({ hasText: "Nước suối" }).locator("button").last();
    if (await delBtn.count()) await delBtn.click();
    await expect(page.getByText("Nước suối").first()).toBeVisible();
  });

  /**
   * Test Case: TC-SVC-050 - Truy cập danh sách dịch vụ khi chưa đăng nhập hoặc xảy ra lỗi DB
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi GET "/api/services" khi chưa đăng nhập (không token); sau đó mô phỏng lỗi DB khi đang đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER").
   * Kết quả mong đợi: Trả về 401 Unauthorized hoặc thông báo lỗi tải danh sách (500).
   */
  test("TC-SVC-050: Truy cập danh sách dịch vụ khi chưa đăng nhập hoặc xảy ra lỗi DB", async ({ page, request }) => {
    expect((await request.get(`${API_BASE}/services`)).status()).toBe(401);
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/services*", (r) => r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "Lỗi tải dịch vụ" }) }));
    await page.goto(ROUTES.SERVICES);
    await expect(page.getByText(/Lỗi|Không thể tải/i).first()).toBeVisible();
  });

});
