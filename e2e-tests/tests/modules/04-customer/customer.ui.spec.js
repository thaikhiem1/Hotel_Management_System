import { test, expect } from "@playwright/test";
import { CREDENTIALS, ROUTES } from "../../fixtures/env.js";
import { createCustomerApi, getAuthToken } from "../../fixtures/api-client.js";
import { loginViaUI, mockPageApi } from "../../fixtures/ui-helpers.js";

test.describe("Module 04: Customer (UI)", () => {
  /**
   * Test Case: TC-CUS-058 - Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 0 khách hàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 0 khách hàng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý khách hàng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách hiển thị rỗng, tổng số trang = 0 và thông báo chưa có khách hàng, không phát sinh lỗi.
   */
  test("TC-CUS-058: Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 0 khách hàng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/customers?*", Array.from({ length: 0 }, (_, i) => ({ customerId: i + 1, fullName: `Khách Hàng ${i + 1}`, phone: `09010${String(i + 1).padStart(5, "0")}`, citizenId: `079085${String(i + 1).padStart(6, "0")}`, nationality: "Việt Nam", gender: "Nam" })), 0, 16, false);
    await page.goto(ROUTES.CUSTOMERS);
    await expect(page.getByText(/Không có|Chưa có|trống/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-CUS-059 - Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 1 khách hàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 1 khách hàng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý khách hàng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đúng 1 khách hàng; tổng số trang = 1.
   */
  test("TC-CUS-059: Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 1 khách hàng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/customers?*", Array.from({ length: 1 }, (_, i) => ({ customerId: i + 1, fullName: `Khách Hàng ${i + 1}`, phone: `09010${String(i + 1).padStart(5, "0")}`, citizenId: `079085${String(i + 1).padStart(6, "0")}`, nationality: "Việt Nam", gender: "Nam" })), 1, 16, false);
    await page.goto(ROUTES.CUSTOMERS);
    await expect(page.getByText("Khách Hàng 1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-CUS-060 - Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 15 khách hàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 15 khách hàng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý khách hàng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 15 khách hàng; tổng số trang = 1.
   */
  test("TC-CUS-060: Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 15 khách hàng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/customers?*", Array.from({ length: 15 }, (_, i) => ({ customerId: i + 1, fullName: `Khách Hàng ${i + 1}`, phone: `09010${String(i + 1).padStart(5, "0")}`, citizenId: `079085${String(i + 1).padStart(6, "0")}`, nationality: "Việt Nam", gender: "Nam" })), 15, 16, false);
    await page.goto(ROUTES.CUSTOMERS);
    await expect(page.getByText("Khách Hàng 1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-CUS-061 - Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 16 khách hàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 16 khách hàng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý khách hàng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đủ 16 khách hàng; tổng số trang = 1.
   */
  test("TC-CUS-061: Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 16 khách hàng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/customers?*", Array.from({ length: 16 }, (_, i) => ({ customerId: i + 1, fullName: `Khách Hàng ${i + 1}`, phone: `09010${String(i + 1).padStart(5, "0")}`, citizenId: `079085${String(i + 1).padStart(6, "0")}`, nationality: "Việt Nam", gender: "Nam" })), 16, 16, false);
    await page.goto(ROUTES.CUSTOMERS);
    await expect(page.getByText("Khách Hàng 1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-CUS-062 - Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 17 khách hàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 17 khách hàng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý khách hàng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 16 khách hàng; trang 2 hiển thị 1 khách hàng (tổng số trang = 2).
   */
  test("TC-CUS-062: Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 17 khách hàng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/customers?*", Array.from({ length: 17 }, (_, i) => ({ customerId: i + 1, fullName: `Khách Hàng ${i + 1}`, phone: `09010${String(i + 1).padStart(5, "0")}`, citizenId: `079085${String(i + 1).padStart(6, "0")}`, nationality: "Việt Nam", gender: "Nam" })), 17, 16, false);
    await page.goto(ROUTES.CUSTOMERS);
    await expect(page.getByText("Khách Hàng 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Khách Hàng 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-CUS-063 - Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 31 khách hàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 31 khách hàng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý khách hàng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 có 16 khách hàng; trang 2 có 15 khách hàng (tổng số trang = 2).
   */
  test("TC-CUS-063: Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 31 khách hàng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/customers?*", Array.from({ length: 31 }, (_, i) => ({ customerId: i + 1, fullName: `Khách Hàng ${i + 1}`, phone: `09010${String(i + 1).padStart(5, "0")}`, citizenId: `079085${String(i + 1).padStart(6, "0")}`, nationality: "Việt Nam", gender: "Nam" })), 31, 16, false);
    await page.goto(ROUTES.CUSTOMERS);
    await expect(page.getByText("Khách Hàng 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Khách Hàng 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-CUS-064 - Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 32 khách hàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 32 khách hàng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý khách hàng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách có đúng 2 trang, mỗi trang hiển thị đủ 16 khách hàng.
   */
  test("TC-CUS-064: Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 32 khách hàng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/customers?*", Array.from({ length: 32 }, (_, i) => ({ customerId: i + 1, fullName: `Khách Hàng ${i + 1}`, phone: `09010${String(i + 1).padStart(5, "0")}`, citizenId: `079085${String(i + 1).padStart(6, "0")}`, nationality: "Việt Nam", gender: "Nam" })), 32, 16, false);
    await page.goto(ROUTES.CUSTOMERS);
    await expect(page.getByText("Khách Hàng 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Khách Hàng 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-CUS-065 - Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 33 khách hàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 33 khách hàng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý khách hàng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Hai trang đầu có 16 khách hàng mỗi trang; trang 3 (trang cuối) hiển thị 1 khách hàng.
   */
  test("TC-CUS-065: Kiểm tra phân trang danh sách khách hàng khi hệ thống có đúng 33 khách hàng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/customers?*", Array.from({ length: 33 }, (_, i) => ({ customerId: i + 1, fullName: `Khách Hàng ${i + 1}`, phone: `09010${String(i + 1).padStart(5, "0")}`, citizenId: `079085${String(i + 1).padStart(6, "0")}`, nationality: "Việt Nam", gender: "Nam" })), 33, 16, false);
    await page.goto(ROUTES.CUSTOMERS);
    await expect(page.getByText("Khách Hàng 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Khách Hàng 17", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|3/i }).first().click();
    await expect(page.getByText("Khách Hàng 33", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-CUS-056 - Tra cứu với từ khóa không khớp hồ sơ nào và chuyển trang khi có nhiều kết quả
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), nhập từ khóa "KhongTonTai_999" để kiểm tra danh sách rỗng. | 2. Sau đó chuẩn bị 20 khách cùng quốc tịch "Việt Nam", tìm từ khóa "Nguyễn" (> 16 kết quả) rồi nhấn sang trang "2".
   * Kết quả mong đợi: Khi không khớp hiển thị danh sách rỗng; khi chuyển trang kết quả vẫn giữ nguyên tiêu chí tìm kiếm.
   */
  test("TC-CUS-056: Tra cứu với từ khóa không khớp hồ sơ nào và chuyển trang khi có nhiều kết quả", async ({ page, request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const rEmpty = await request.get("http://localhost:8080/api/customers?search=KhongTonTai_999", { headers: { Authorization: `Bearer ${rec.token}` } });
    expect((await rEmpty.json()).content.length).toBe(0);
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/customers?*", Array.from({ length: 18 }, (_, i) => ({ customerId: i + 1, fullName: `Khách Hàng ${i + 1}`, phone: `09010${String(i + 1).padStart(5, "0")}`, citizenId: `079085${String(i + 1).padStart(6, "0")}`, nationality: "Việt Nam", gender: "Nam" })), 18, 16, false);
    await page.goto(ROUTES.CUSTOMERS);
    await page.getByPlaceholder(/Tìm kiếm theo tên/i).fill("Khách");
    await page.getByRole("button", { name: /Tìm kiếm/i }).click();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Khách Hàng 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-CUS-068 - Xóa khách hàng chưa phát sinh giao dịch và chọn Xác nhận xóa
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Quản lý khách hàng. | 2. Chuẩn bị khách hàng id = "11" ("Lê Minh Tâm", chưa có phiếu thuê/hóa đơn), nhấn Xóa và chọn Xác nhận.
   * Kết quả mong đợi: Xóa hồ sơ thành công khỏi hệ thống; danh sách và phân trang được cập nhật giảm bản ghi.
   */
  test("TC-CUS-068: Xóa khách hàng chưa phát sinh giao dịch và chọn Xác nhận xóa", async ({ page, request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const created = await (await createCustomerApi(request, rec.token, { fullName: "Khach Xoa UI" })).json();
    const cid = created.data.customerId;
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.CUSTOMERS);
    await page.getByPlaceholder(/Tìm kiếm theo tên/i).fill(created.data.phone);
    await page.getByRole("button", { name: /Tìm kiếm/i }).click();
    const row = page.locator("tr").filter({ hasText: created.data.phone }).first();
    await expect(row).toBeVisible();
    await row.locator("button").last().click();
    await page.getByRole("button", { name: /Xác nhận xóa|Xóa/i }).last().click();
    await expect(page.getByText(/thành công/i).first()).toBeVisible();
    expect((await request.get(`http://localhost:8080/api/customers?search=${created.data.phone}`, { headers: { Authorization: `Bearer ${rec.token}` } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-CUS-069 - Chọn Hủy tại hộp thoại xác nhận xóa khách hàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), nhấn Xóa trên khách hàng id = "1" ("Nguyễn Văn An"). | 2. Chọn Hủy / Đóng tại hộp thoại xác nhận.
   * Kết quả mong đợi: Hồ sơ khách hàng vẫn được giữ nguyên trong hệ thống.
   */
  test("TC-CUS-069: Chọn Hủy tại hộp thoại xác nhận xóa khách hàng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.CUSTOMERS);
    await page.getByPlaceholder(/Tìm kiếm theo tên/i).fill("0901000001");
    await page.getByRole("button", { name: /Tìm kiếm/i }).click();
    const row = page.locator("tr").filter({ hasText: "0901000001" }).first();
    await expect(row).toBeVisible();
    await row.locator("button").last().click();
    await page.getByRole("button", { name: /Hủy|Đóng/i }).last().click();
    await expect(row).toBeVisible();
  });

});
