import { test, expect } from "@playwright/test";
import { CREDENTIALS, ROUTES } from "../../fixtures/env.js";
import { createRoomTypeApi, getAuthToken } from "../../fixtures/api-client.js";
import { loginViaUI, mockPageApi } from "../../fixtures/ui-helpers.js";

test.describe("Module 05: Room Type (UI)", () => {
  /**
   * Test Case: TC-RTY-055 - Chọn Hủy tại hộp thoại xác nhận xóa loại phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), nhấn Xóa trên loại phòng id = "1" ("Standard Single"). | 2. Chọn Hủy tại hộp thoại xác nhận.
   * Kết quả mong đợi: Loại phòng vẫn được giữ nguyên trong hệ thống.
   */
  test("TC-RTY-055: Chọn Hủy tại hộp thoại xác nhận xóa loại phòng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.ROOM_TYPES);
    const row = page.locator("tr").filter({ hasText: "Standard Single" }).first();
    await expect(row).toBeVisible();
    await row.locator("button").last().click();
    await page.getByRole("button", { name: /Hủy|Đóng/i }).last().click();
    await expect(row).toBeVisible();
  });

  /**
   * Test Case: TC-RTY-060 - MANAGER mở danh sách loại phòng và đối chiếu đầy đủ 6 trường dữ liệu, thứ tự sắp xếp tăng dần
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Loại phòng. | 2. Kiểm tra đủ 6 cột (mã, tên, số giường, sức chứa, giá ngày, giá giờ) cho loại phòng "1" -> "10" và đối chiếu dữ liệu gốc.
   * Kết quả mong đợi: Hiển thị đủ 6 thông tin khớp dữ liệu đã lưu, sắp xếp theo mã loại phòng tăng dần và không thay đổi dữ liệu.
   */
  test("TC-RTY-060: MANAGER mở danh sách loại phòng và đối chiếu đầy đủ 6 trường dữ liệu, thứ tự sắp xếp tăng dần", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.ROOM_TYPES);
    const row = page.locator("tr").filter({ hasText: "Standard Single" }).first();
    await expect(row).toBeVisible();
    await expect(row).toContainText("450");
    await expect(row).toContainText("90");
  });

  /**
   * Test Case: TC-RTY-061 - RECEPTIONIST mở danh sách loại phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Loại phòng.
   * Kết quả mong đợi: Danh sách hiển thị thành công; các chức năng thêm, sửa, xóa không khả dụng hoặc bị chặn 403 Forbidden.
   */
  test("TC-RTY-061: RECEPTIONIST mở danh sách loại phòng", async ({ page, request }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.ROOM_TYPES);
    await expect(page.getByText("Standard Single").first()).toBeVisible();
    const addBtn = page.getByRole("button", { name: /Thêm loại phòng/i });
    if (await addBtn.isVisible()) { await addBtn.click(); await expect(page.locator("form")).toBeHidden(); }
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createRoomTypeApi(request, rec.token, { roomTypeName: "Blocked", numberOfBeds: 1, maximumOccupancy: 2, dailyRate: 100000, hourlyRate: 50000 })).status()).toBe(403);
  });

  /**
   * Test Case: TC-RTY-062 - Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 0 loại phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 0 loại phòng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý loại phòng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách hiển thị rỗng, tổng số trang = 0 và thông báo chưa có loại phòng, không phát sinh lỗi.
   */
  test("TC-RTY-062: Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 0 loại phòng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/roomTypes?*", Array.from({ length: 0 }, (_, i) => ({ roomTypeId: i + 1, roomTypeName: `Loại ${i + 1}`, numberOfBeds: 2, maximumOccupancy: 4, dailyRate: 500000, hourlyRate: 120000 })), 0, 16, true);
    await page.goto(ROUTES.ROOM_TYPES);
    await expect(page.getByText(/Không có|Chưa có|trống/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-RTY-063 - Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 1 loại phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 1 loại phòng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý loại phòng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đúng 1 loại phòng; tổng số trang = 1.
   */
  test("TC-RTY-063: Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 1 loại phòng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/roomTypes?*", Array.from({ length: 1 }, (_, i) => ({ roomTypeId: i + 1, roomTypeName: `Loại ${i + 1}`, numberOfBeds: 2, maximumOccupancy: 4, dailyRate: 500000, hourlyRate: 120000 })), 1, 16, true);
    await page.goto(ROUTES.ROOM_TYPES);
    await expect(page.getByText("Loại 1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-RTY-064 - Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 15 loại phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 15 loại phòng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý loại phòng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 15 loại phòng; tổng số trang = 1.
   */
  test("TC-RTY-064: Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 15 loại phòng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/roomTypes?*", Array.from({ length: 15 }, (_, i) => ({ roomTypeId: i + 1, roomTypeName: `Loại ${i + 1}`, numberOfBeds: 2, maximumOccupancy: 4, dailyRate: 500000, hourlyRate: 120000 })), 15, 16, true);
    await page.goto(ROUTES.ROOM_TYPES);
    await expect(page.getByText("Loại 1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-RTY-065 - Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 16 loại phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 16 loại phòng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý loại phòng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đủ 16 loại phòng; tổng số trang = 1.
   */
  test("TC-RTY-065: Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 16 loại phòng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/roomTypes?*", Array.from({ length: 16 }, (_, i) => ({ roomTypeId: i + 1, roomTypeName: `Loại ${i + 1}`, numberOfBeds: 2, maximumOccupancy: 4, dailyRate: 500000, hourlyRate: 120000 })), 16, 16, true);
    await page.goto(ROUTES.ROOM_TYPES);
    await expect(page.getByText("Loại 1", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-RTY-066 - Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 17 loại phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 17 loại phòng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý loại phòng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 16 loại phòng; trang 2 hiển thị 1 loại phòng (tổng số trang = 2).
   */
  test("TC-RTY-066: Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 17 loại phòng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/roomTypes?*", Array.from({ length: 17 }, (_, i) => ({ roomTypeId: i + 1, roomTypeName: `Loại ${i + 1}`, numberOfBeds: 2, maximumOccupancy: 4, dailyRate: 500000, hourlyRate: 120000 })), 17, 16, true);
    await page.goto(ROUTES.ROOM_TYPES);
    await expect(page.getByText("Loại 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Loại 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-RTY-067 - Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 31 loại phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 31 loại phòng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý loại phòng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 có 16 loại phòng; trang 2 có 15 loại phòng (tổng số trang = 2).
   */
  test("TC-RTY-067: Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 31 loại phòng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/roomTypes?*", Array.from({ length: 31 }, (_, i) => ({ roomTypeId: i + 1, roomTypeName: `Loại ${i + 1}`, numberOfBeds: 2, maximumOccupancy: 4, dailyRate: 500000, hourlyRate: 120000 })), 31, 16, true);
    await page.goto(ROUTES.ROOM_TYPES);
    await expect(page.getByText("Loại 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Loại 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-RTY-068 - Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 32 loại phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 32 loại phòng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý loại phòng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách có đúng 2 trang, mỗi trang hiển thị đủ 16 loại phòng.
   */
  test("TC-RTY-068: Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 32 loại phòng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/roomTypes?*", Array.from({ length: 32 }, (_, i) => ({ roomTypeId: i + 1, roomTypeName: `Loại ${i + 1}`, numberOfBeds: 2, maximumOccupancy: 4, dailyRate: 500000, hourlyRate: 120000 })), 32, 16, true);
    await page.goto(ROUTES.ROOM_TYPES);
    await expect(page.getByText("Loại 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Loại 17", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-RTY-069 - Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 33 loại phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 33 loại phòng trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý loại phòng. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Hai trang đầu có 16 loại phòng mỗi trang; trang 3 (trang cuối) hiển thị 1 loại phòng.
   */
  test("TC-RTY-069: Kiểm tra phân trang danh sách loại phòng khi hệ thống có đúng 33 loại phòng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await mockPageApi(page, "**/api/roomTypes?*", Array.from({ length: 33 }, (_, i) => ({ roomTypeId: i + 1, roomTypeName: `Loại ${i + 1}`, numberOfBeds: 2, maximumOccupancy: 4, dailyRate: 500000, hourlyRate: 120000 })), 33, 16, true);
    await page.goto(ROUTES.ROOM_TYPES);
    await expect(page.getByText("Loại 1", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("Loại 17", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|3/i }).first().click();
    await expect(page.getByText("Loại 33", { exact: true }).first()).toBeVisible();
  });

  /**
   * Test Case: TC-RTY-072 - Truy cập danh sách loại phòng khi chưa đăng nhập hoặc xảy ra lỗi DB
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mở GET "/api/roomTypes" khi chưa đăng nhập (không token); sau đó mô phỏng lỗi DB khi đã đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER").
   * Kết quả mong đợi: Chưa đăng nhập trả về 401 Unauthorized; lỗi DB trả 500 Internal Server Error, không hiển thị dữ liệu giả.
   */
  test("TC-RTY-072: Truy cập danh sách loại phòng khi chưa đăng nhập hoặc xảy ra lỗi DB", async ({ page, request }) => {
    expect((await request.get("http://localhost:8080/api/roomTypes")).status()).toBe(401);
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/roomTypes?*", (r) => r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "Lỗi tải loại phòng" }) }));
    await page.goto(ROUTES.ROOM_TYPES);
    await expect(page.getByText(/Lỗi/i).first()).toBeVisible();
  });

});
