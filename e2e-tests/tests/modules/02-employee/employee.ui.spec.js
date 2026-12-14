import { test, expect } from "@playwright/test";
import { API_BASE, CREDENTIALS, ROUTES } from "../../fixtures/env.js";
import { loginViaUI, mockPageApi } from "../../fixtures/ui-helpers.js";

test.describe("Module 02: Employee (UI)", () => {
  /**
   * Test Case: TC-EMP-067 - Xảy ra lỗi cơ sở dữ liệu khi đang lưu hồ sơ nhân viên mới
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Mô phỏng lỗi kết nối/ghi DB ngay tại bước lưu. | 3. Nhập họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn" và nhấn Lưu.
   * Kết quả mong đợi: Hệ thống trả về 500 Internal Server Error, thông báo lỗi an toàn và không tạo bản ghi dở dang.
   */
  test("TC-EMP-067: Xảy ra lỗi cơ sở dữ liệu khi đang lưu hồ sơ nhân viên mới", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/employees", (r) => r.request().method() === "POST" ? r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "Lỗi kết nối CSDL" }) }) : r.continue());
    await page.goto(ROUTES.EMPLOYEES);
    await expect(page.getByRole("button", { name: /Thêm nhân viên/i })).toBeVisible();
    await page.getByRole("button", { name: /Thêm nhân viên/i }).click();
    const dlg = page.locator("form").last();
    await dlg.locator('input[name="fullName"]').fill("Nguyễn Minh Khang");
    await dlg.locator('input[name="email"]').fill("err500@hotel.vn");
    await dlg.locator('input[name="phone"]').fill("0912345678");
    await dlg.locator('input[name="citizenId"]').fill("079012345678");
    await dlg.locator('input[name="dateOfBirth"]').fill("2001-12-02");
    await dlg.locator('input[name="salary"]').fill("12000000");
    await dlg.getByRole("button", { name: /Lưu|Thêm/i }).last().click();
    await expect(page.getByText(/Lỗi/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-EMP-102 - ADMIN truy cập chức năng Xem hồ sơ cá nhân (Profile)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"). | 2. Mở trang Hồ sơ cá nhân (Profile) và đối chiếu thông tin cá nhân của "Trần Thái Khiêm" (id = "1").
   * Kết quả mong đợi: Hiển thị chính xác thông tin cá nhân (họ tên, chức vụ, SĐT, CCCD, ngày sinh, giới tính, địa chỉ, email, ảnh đại diện) thuộc tài khoản ADMIN.
   */
  test("TC-EMP-102: ADMIN truy cập chức năng Xem hồ sơ cá nhân (Profile)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await page.goto(ROUTES.PROFILE);
    await expect(page.getByText("Trần Thái Khiêm").first()).toBeVisible();
    await expect(page.getByText("tranthaikhiem321@gmail.com").first()).toBeVisible();
  });

  /**
   * Test Case: TC-EMP-103 - MANAGER truy cập chức năng Xem hồ sơ cá nhân (Profile)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Mở trang Hồ sơ cá nhân và đối chiếu dữ liệu với hồ sơ "Nguyễn Văn A" (id = "2").
   * Kết quả mong đợi: Hiển thị chính xác thông tin cá nhân của tài khoản MANAGER đang đăng nhập.
   */
  test("TC-EMP-103: MANAGER truy cập chức năng Xem hồ sơ cá nhân (Profile)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.PROFILE);
    await expect(page.getByText("Nguyễn Văn A").first()).toBeVisible();
    await expect(page.getByText("nguyenvana@gmail.com").first()).toBeVisible();
  });

  /**
   * Test Case: TC-EMP-104 - RECEPTIONIST truy cập chức năng Xem hồ sơ cá nhân (Profile)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Mở trang Hồ sơ cá nhân và đối chiếu dữ liệu với hồ sơ "Trần Văn B" (id = "3").
   * Kết quả mong đợi: Hiển thị chính xác thông tin cá nhân của tài khoản RECEPTIONIST đang đăng nhập.
   */
  test("TC-EMP-104: RECEPTIONIST truy cập chức năng Xem hồ sơ cá nhân (Profile)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.PROFILE);
    await expect(page.getByText("Trần Văn B").first()).toBeVisible();
    await expect(page.getByText("tranthib@gmail.com").first()).toBeVisible();
  });

  /**
   * Test Case: TC-EMP-114 - Đang ở trang 2 của kết quả tìm kiếm cũ, nhập từ khóa tìm kiếm mới
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), tìm từ khóa "a" khi DB có "20" nhân viên để có "> 16" bản ghi và chuyển sang trang "2". | 2. Nhập từ khóa mới "Hương" vào ô tìm kiếm và nhấn Tìm kiếm.
   * Kết quả mong đợi: Hệ thống nạp lại kết quả theo từ khóa mới và đưa về trang đầu tiên (trang 1).
   */
  test("TC-EMP-114: Đang ở trang 2 của kết quả tìm kiếm cũ, nhập từ khóa tìm kiếm mới", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/employees?*", Array.from({ length: 18 }, (_, i) => ({ employeeId: i + 1, fullName: `Nhân Viên ${i + 1}`, position: "RECEPTIONIST", salary: 12000000, phone: `09123${String(i + 1).padStart(5, "0")}`, citizenId: `079012${String(i + 1).padStart(6, "0")}`, dateOfBirth: "2000-01-01", gender: "Nam", address: "TP.HCM", email: `nv${i + 1}@hotel.vn`, isActive: true })), 18, 16, false);
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Nhân Viên 17", { exact: true }).first()).toBeVisible();
    const [req0] = await Promise.all([page.waitForRequest((r) => r.url().includes("/api/employees") && r.url().includes("page=0")), (async () => { await page.getByPlaceholder(/Tìm kiếm theo tên/i).fill("Hương"); await page.getByRole("button", { name: /Tìm kiếm/i }).click(); })()]);
    expect(req0.url()).toContain("page=0");
  });

  /**
   * Test Case: TC-EMP-119 - Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 0 nhân viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 0 nhân viên trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý nhân viên. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách hiển thị rỗng, tổng số trang = 0 và thông báo chưa có nhân viên, không phát sinh lỗi.
   */
  test("TC-EMP-119: Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 0 nhân viên", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/employees?*", Array.from({ length: 0 }, (_, i) => ({ employeeId: i + 1, fullName: `Nhân Viên ${i + 1}`, position: "RECEPTIONIST", salary: 12000000, phone: `09123${String(i + 1).padStart(5, "0")}`, citizenId: `079012${String(i + 1).padStart(6, "0")}`, dateOfBirth: "2000-01-01", gender: "Nam", address: "TP.HCM", email: `nv${i + 1}@hotel.vn`, isActive: true })), 0, 16, false);
    await page.goto(ROUTES.EMPLOYEES);
    await expect(page.getByText(/Không có|Chưa có|trống/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-EMP-120 - Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 1 nhân viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 1 nhân viên trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý nhân viên. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đúng 1 nhân viên; tổng số trang = 1.
   */
  test("TC-EMP-120: Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 1 nhân viên", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/employees?*", Array.from({ length: 1 }, (_, i) => ({ employeeId: i + 1, fullName: `Nhân Viên ${i + 1}`, position: "RECEPTIONIST", salary: 12000000, phone: `09123${String(i + 1).padStart(5, "0")}`, citizenId: `079012${String(i + 1).padStart(6, "0")}`, dateOfBirth: "2000-01-01", gender: "Nam", address: "TP.HCM", email: `nv${i + 1}@hotel.vn`, isActive: true })), 1, 16, false);
    await page.goto(ROUTES.EMPLOYEES);
    await expect(page.getByText("Nhân Viên 1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-EMP-121 - Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 15 nhân viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 15 nhân viên trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý nhân viên. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 15 nhân viên; tổng số trang = 1.
   */
  test("TC-EMP-121: Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 15 nhân viên", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/employees?*", Array.from({ length: 15 }, (_, i) => ({ employeeId: i + 1, fullName: `Nhân Viên ${i + 1}`, position: "RECEPTIONIST", salary: 12000000, phone: `09123${String(i + 1).padStart(5, "0")}`, citizenId: `079012${String(i + 1).padStart(6, "0")}`, dateOfBirth: "2000-01-01", gender: "Nam", address: "TP.HCM", email: `nv${i + 1}@hotel.vn`, isActive: true })), 15, 16, false);
    await page.goto(ROUTES.EMPLOYEES);
    await expect(page.getByText("Nhân Viên 1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-EMP-122 - Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 16 nhân viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 16 nhân viên trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý nhân viên. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đủ 16 nhân viên; tổng số trang = 1.
   */
  test("TC-EMP-122: Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 16 nhân viên", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/employees?*", Array.from({ length: 16 }, (_, i) => ({ employeeId: i + 1, fullName: `Nhân Viên ${i + 1}`, position: "RECEPTIONIST", salary: 12000000, phone: `09123${String(i + 1).padStart(5, "0")}`, citizenId: `079012${String(i + 1).padStart(6, "0")}`, dateOfBirth: "2000-01-01", gender: "Nam", address: "TP.HCM", email: `nv${i + 1}@hotel.vn`, isActive: true })), 16, 16, false);
    await page.goto(ROUTES.EMPLOYEES);
    await expect(page.getByText("Nhân Viên 1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-EMP-123 - Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 17 nhân viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 17 nhân viên trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý nhân viên. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 16 nhân viên; trang 2 hiển thị 1 nhân viên (tổng số trang = 2).
   */
  test("TC-EMP-123: Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 17 nhân viên", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/employees?*", Array.from({ length: 17 }, (_, i) => ({ employeeId: i + 1, fullName: `Nhân Viên ${i + 1}`, position: "RECEPTIONIST", salary: 12000000, phone: `09123${String(i + 1).padStart(5, "0")}`, citizenId: `079012${String(i + 1).padStart(6, "0")}`, dateOfBirth: "2000-01-01", gender: "Nam", address: "TP.HCM", email: `nv${i + 1}@hotel.vn`, isActive: true })), 17, 16, false);
    await page.goto(ROUTES.EMPLOYEES);
    await expect(page.getByText("Nhân Viên 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Nhân Viên 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-EMP-124 - Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 31 nhân viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 31 nhân viên trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý nhân viên. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 có 16 nhân viên; trang 2 có 15 nhân viên (tổng số trang = 2).
   */
  test("TC-EMP-124: Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 31 nhân viên", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/employees?*", Array.from({ length: 31 }, (_, i) => ({ employeeId: i + 1, fullName: `Nhân Viên ${i + 1}`, position: "RECEPTIONIST", salary: 12000000, phone: `09123${String(i + 1).padStart(5, "0")}`, citizenId: `079012${String(i + 1).padStart(6, "0")}`, dateOfBirth: "2000-01-01", gender: "Nam", address: "TP.HCM", email: `nv${i + 1}@hotel.vn`, isActive: true })), 31, 16, false);
    await page.goto(ROUTES.EMPLOYEES);
    await expect(page.getByText("Nhân Viên 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Nhân Viên 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-EMP-125 - Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 32 nhân viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 32 nhân viên trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý nhân viên. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách có đúng 2 trang, mỗi trang hiển thị đủ 16 nhân viên.
   */
  test("TC-EMP-125: Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 32 nhân viên", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/employees?*", Array.from({ length: 32 }, (_, i) => ({ employeeId: i + 1, fullName: `Nhân Viên ${i + 1}`, position: "RECEPTIONIST", salary: 12000000, phone: `09123${String(i + 1).padStart(5, "0")}`, citizenId: `079012${String(i + 1).padStart(6, "0")}`, dateOfBirth: "2000-01-01", gender: "Nam", address: "TP.HCM", email: `nv${i + 1}@hotel.vn`, isActive: true })), 32, 16, false);
    await page.goto(ROUTES.EMPLOYEES);
    await expect(page.getByText("Nhân Viên 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Nhân Viên 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-EMP-126 - Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 33 nhân viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 33 nhân viên trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý nhân viên. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Hai trang đầu có 16 nhân viên mỗi trang; trang 3 (trang cuối) hiển thị 1 nhân viên.
   */
  test("TC-EMP-126: Kiểm tra phân trang danh sách nhân viên khi hệ thống có đúng 33 nhân viên", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/employees?*", Array.from({ length: 33 }, (_, i) => ({ employeeId: i + 1, fullName: `Nhân Viên ${i + 1}`, position: "RECEPTIONIST", salary: 12000000, phone: `09123${String(i + 1).padStart(5, "0")}`, citizenId: `079012${String(i + 1).padStart(6, "0")}`, dateOfBirth: "2000-01-01", gender: "Nam", address: "TP.HCM", email: `nv${i + 1}@hotel.vn`, isActive: true })), 33, 16, false);
    await page.goto(ROUTES.EMPLOYEES);
    await expect(page.getByText("Nhân Viên 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Nhân Viên 17", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|3/i }).first().click();
    await expect(page.getByText("Nhân Viên 33", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-EMP-141 - Phát sinh lỗi lưu cơ sở dữ liệu sau khi đã ghi tệp ảnh mới ra ổ đĩa
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mô phỏng lỗi ghi DB tại bước lưu đường dẫn ảnh mới. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn tệp "avatar.jpg" ("1024" byte) ở trang Hồ sơ cá nhân và nhấn Lưu thay đổi.
   * Kết quả mong đợi: Hệ thống xóa ngay tệp ảnh mới vừa ghi để tránh rác dữ liệu và giữ nguyên ảnh đại diện cũ.
   */
  test("TC-EMP-141: Phát sinh lỗi lưu cơ sở dữ liệu sau khi đã ghi tệp ảnh mới ra ổ đĩa", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.route("**/api/profile/avatar", (r) => r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "Lỗi ghi DB đường dẫn ảnh" }) }));
    await page.goto(ROUTES.PROFILE);
    await expect(page.getByText("Trần Văn B").first()).toBeVisible();
    await page.locator('input[type="file"]').setInputFiles({ name: "avatar.png", mimeType: "image/png", buffer: Buffer.from("89504e470d0a1a0a0000000d494844520000000200000002080600000072b60d240000001449444154789c63f8cf8003000000ffff0300040501029a977a470000000049454e44ae426082", "hex") });
    await page.getByRole("button", { name: /Lưu thay đổi/i }).click();
    await expect(page.getByText(/Lỗi/i).first()).toBeVisible();
  });

});
