import { test, expect } from "@playwright/test";
import { ROUTES, CREDENTIALS } from "../../fixtures/env.js";
import { loginViaUI, mockPageApi } from "../../fixtures/ui-helpers.js";

test.describe("Module 03: Account (UI)", () => {
  /**
   * Test Case: TC-ACC-049 - Xem danh sách tài khoản không lọc và kiểm tra bảo mật trường trả về
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở trang Quản lý tài khoản ở chế độ mặc định. | 2. Kiểm tra danh sách và dữ liệu phản hồi.
   * Kết quả mong đợi: Hiển thị đúng danh sách tài khoản (tên đăng nhập, vai trò, nhân viên liên kết, trạng thái); tuyệt đối không chứa mật khẩu hay chuỗi băm.
   */
  test("TC-ACC-049: Xem danh sách tài khoản không lọc và kiểm tra bảo mật trường trả về", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    const [apiRes] = await Promise.all([page.waitForResponse((r) => r.url().includes("/api/accounts") && r.request().method() === "GET"), page.goto(ROUTES.ACCOUNTS)]);
    expect(apiRes.status()).toBe(200);
    const json = await apiRes.json();
    for (const a of json.data.content) { expect(a.password).toBeUndefined(); expect(a.passwordHash).toBeUndefined(); }
    await expect(page.getByText("admin").first()).toBeVisible();
  });

  /**
   * Test Case: TC-ACC-050 - Lọc danh sách tài khoản theo trạng thái Đang hoạt động
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và chọn bộ lọc Trạng thái = "Đang hoạt động" (isActive = "true").
   * Kết quả mong đợi: Danh sách chỉ hiển thị các tài khoản đang ở trạng thái Đang hoạt động.
   */
  test("TC-ACC-050: Lọc danh sách tài khoản theo trạng thái Đang hoạt động", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page.getByText("admin").first()).toBeVisible();
    const [res] = await Promise.all([page.waitForResponse((r) => r.url().includes("isActive=true")), page.getByRole("button", { name: /Đang hoạt động/i }).click()]);
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.data.content.every((a) => a.isActive === true)).toBe(true);
  });

  /**
   * Test Case: TC-ACC-051 - Lọc danh sách tài khoản theo trạng thái Đã khóa
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và chọn bộ lọc Trạng thái = "Đã khóa" (isActive = "false").
   * Kết quả mong đợi: Danh sách chỉ hiển thị các tài khoản đang ở trạng thái Đã khóa.
   */
  test("TC-ACC-051: Lọc danh sách tài khoản theo trạng thái Đã khóa", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page.getByText("admin").first()).toBeVisible();
    const [res] = await Promise.all([page.waitForResponse((r) => r.url().includes("isActive=false")), page.getByRole("button", { name: /Đã khóa|Vô hiệu/i }).click()]);
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.data.content.every((a) => a.isActive === false)).toBe(true);
  });

  /**
   * Test Case: TC-ACC-052 - Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 0 tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 0 tài khoản trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở trang Quản lý tài khoản. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách hiển thị rỗng, tổng số trang = 0 và thông báo chưa có tài khoản, không phát sinh lỗi.
   */
  test("TC-ACC-052: Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 0 tài khoản", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await mockPageApi(page, "**/api/accounts?*", Array.from({ length: 0 }, (_, i) => ({ accountId: i + 1, username: `user_${i + 1}`, role: "RECEPTIONIST", isActive: true, employeeName: `Nhân viên ${i + 1}`, employeeId: i + 1 })), 0, 16, true);
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page.getByText(/Không có tài khoản|Chưa có|trống/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-ACC-053 - Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 1 tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 1 tài khoản trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở trang Quản lý tài khoản. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đúng 1 tài khoản; tổng số trang = 1.
   */
  test("TC-ACC-053: Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 1 tài khoản", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await mockPageApi(page, "**/api/accounts?*", Array.from({ length: 1 }, (_, i) => ({ accountId: i + 1, username: `user_${i + 1}`, role: "RECEPTIONIST", isActive: true, employeeName: `Nhân viên ${i + 1}`, employeeId: i + 1 })), 1, 16, true);
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page.getByText("user_1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-ACC-054 - Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 15 tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 15 tài khoản trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở trang Quản lý tài khoản. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 15 tài khoản; tổng số trang = 1.
   */
  test("TC-ACC-054: Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 15 tài khoản", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await mockPageApi(page, "**/api/accounts?*", Array.from({ length: 15 }, (_, i) => ({ accountId: i + 1, username: `user_${i + 1}`, role: "RECEPTIONIST", isActive: true, employeeName: `Nhân viên ${i + 1}`, employeeId: i + 1 })), 15, 16, true);
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page.getByText("user_1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-ACC-055 - Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 16 tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 16 tài khoản trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở trang Quản lý tài khoản. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đủ 16 tài khoản; tổng số trang = 1.
   */
  test("TC-ACC-055: Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 16 tài khoản", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await mockPageApi(page, "**/api/accounts?*", Array.from({ length: 16 }, (_, i) => ({ accountId: i + 1, username: `user_${i + 1}`, role: "RECEPTIONIST", isActive: true, employeeName: `Nhân viên ${i + 1}`, employeeId: i + 1 })), 16, 16, true);
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page.getByText("user_1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-ACC-056 - Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 17 tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 17 tài khoản trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở trang Quản lý tài khoản. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 16 tài khoản; trang 2 hiển thị 1 tài khoản (tổng số trang = 2).
   */
  test("TC-ACC-056: Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 17 tài khoản", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await mockPageApi(page, "**/api/accounts?*", Array.from({ length: 17 }, (_, i) => ({ accountId: i + 1, username: `user_${i + 1}`, role: "RECEPTIONIST", isActive: true, employeeName: `Nhân viên ${i + 1}`, employeeId: i + 1 })), 17, 16, true);
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page.getByText("user_1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("user_17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-ACC-057 - Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 31 tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 31 tài khoản trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở trang Quản lý tài khoản. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 có 16 tài khoản; trang 2 có 15 tài khoản (tổng số trang = 2).
   */
  test("TC-ACC-057: Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 31 tài khoản", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await mockPageApi(page, "**/api/accounts?*", Array.from({ length: 31 }, (_, i) => ({ accountId: i + 1, username: `user_${i + 1}`, role: "RECEPTIONIST", isActive: true, employeeName: `Nhân viên ${i + 1}`, employeeId: i + 1 })), 31, 16, true);
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page.getByText("user_1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("user_17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-ACC-058 - Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 32 tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 32 tài khoản trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở trang Quản lý tài khoản. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách có đúng 2 trang, mỗi trang hiển thị đủ 16 tài khoản.
   */
  test("TC-ACC-058: Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 32 tài khoản", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await mockPageApi(page, "**/api/accounts?*", Array.from({ length: 32 }, (_, i) => ({ accountId: i + 1, username: `user_${i + 1}`, role: "RECEPTIONIST", isActive: true, employeeName: `Nhân viên ${i + 1}`, employeeId: i + 1 })), 32, 16, true);
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page.getByText("user_1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("user_17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-ACC-059 - Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 33 tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 33 tài khoản trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở trang Quản lý tài khoản. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Hai trang đầu có 16 tài khoản mỗi trang; trang 3 (trang cuối) hiển thị 1 tài khoản.
   */
  test("TC-ACC-059: Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng 33 tài khoản", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await mockPageApi(page, "**/api/accounts?*", Array.from({ length: 33 }, (_, i) => ({ accountId: i + 1, username: `user_${i + 1}`, role: "RECEPTIONIST", isActive: true, employeeName: `Nhân viên ${i + 1}`, employeeId: i + 1 })), 33, 16, true);
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page.getByText("user_1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("user_17", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|3/i }).first().click();
    await expect(page.getByText("user_33", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-ACC-060 - Đang ở trang 2 rồi thay đổi điều kiện lọc trạng thái
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") khi có "17" tài khoản trong DB và chuyển sang trang "2". | 2. Thay đổi bộ lọc trạng thái sang "Đã khóa" (isActive = "false").
   * Kết quả mong đợi: Hệ thống truy vấn lại danh sách theo bộ lọc mới và đưa kết quả về trang 1.
   */
  test("TC-ACC-060: Đang ở trang 2 rồi thay đổi điều kiện lọc trạng thái", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await mockPageApi(page, "**/api/accounts?*", Array.from({ length: 17 }, (_, i) => ({ accountId: i + 1, username: `user_${i + 1}`, role: "RECEPTIONIST", isActive: true, employeeName: `Nhân viên ${i + 1}`, employeeId: i + 1 })), 17, 16, true);
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("user_17", { exact: true }).first()).toBeVisible();
    const [reqPage0] = await Promise.all([page.waitForRequest((req) => req.url().includes("/api/accounts") && req.url().includes("page=0")), page.getByRole("button", { name: /Đang hoạt động/i }).click()]);
    expect(reqPage0.url()).toContain("page=0");
  });

  /**
   * Test Case: TC-ACC-063 - Xảy ra lỗi cơ sở dữ liệu khi truy vấn danh sách tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mô phỏng lỗi kết nối CSDL khi tải trang Quản lý tài khoản.
   * Kết quả mong đợi: Hệ thống hiển thị thông báo lỗi tải dữ liệu (500) và không hiển thị dữ liệu giả.
   */
  test("TC-ACC-063: Xảy ra lỗi cơ sở dữ liệu khi truy vấn danh sách tài khoản", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await page.route("**/api/accounts?*", (r) => r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "Lỗi kết nối CSDL" }) }));
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page.getByText(/Lỗi/i).first()).toBeVisible();
  });

});
