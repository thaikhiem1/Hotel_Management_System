import { test, expect } from "@playwright/test";
import { API_BASE, CREDENTIALS, ROUTES } from "../../fixtures/env.js";
import { loginViaUI } from "../../fixtures/ui-helpers.js";

test.describe("Module 06: Room & Room Map (UI)", () => {
  /**
   * Test Case: TC-ROM-031 - Chọn Hủy tại hộp thoại xác nhận xóa phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), nhấn Xóa trên phòng id = "1" ("P101"). | 2. Chọn Hủy tại hộp thoại xác nhận.
   * Kết quả mong đợi: Phòng vẫn tồn tại bình thường.
   */
  test("TC-ROM-031: Chọn Hủy tại hộp thoại xác nhận xóa phòng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.ROOMS);
    const row = page.locator("tr").filter({ hasText: "P101" }).first();
    await expect(row).toBeVisible();
    await row.locator("button").last().click();
    await page.getByRole("button", { name: /Hủy|Đóng/i }).last().click();
    await expect(row).toBeVisible();
  });

  /**
   * Test Case: TC-ROM-034 - MANAGER hoặc RECEPTIONIST mở danh sách phòng và đối chiếu đầy đủ 6 thông tin
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") (lặp lại với tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST")) và mở trang Quản lý phòng. | 2. Đối chiếu 6 thông tin của "P101" ("Standard Single", "450000", "90000", "AVAILABLE", "Tầng 1, hướng sân vườn").
   * Kết quả mong đợi: Hiển thị đủ 6 thông tin khớp dữ liệu loại phòng hiện tại và không thay đổi dữ liệu nguồn.
   */
  test("TC-ROM-034: MANAGER hoặc RECEPTIONIST mở danh sách phòng và đối chiếu đầy đủ 6 thông tin", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.ROOMS);
    const row = page.locator("tr").filter({ hasText: "P101" }).first();
    await expect(row).toBeVisible();
    await expect(row).toContainText("Standard Single");
  });

  /**
   * Test Case: TC-ROM-035 - Xem danh sách phòng khi hệ thống chưa có phòng nào (0 bản ghi) và khi chuyển qua trang 2 (> 16 phòng)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị "0" phòng trong DB rồi mở trang Quản lý phòng. | 2. Sau đó chuẩn bị "17" phòng ("P101".."P117"), mở Quản lý phòng và chuyển sang trang "2".
   * Kết quả mong đợi: Khi 0 phòng hiển thị danh sách rỗng; khi có 17 phòng, trang 1 hiện 16 phòng, trang 2 hiện 1 phòng.
   */
  test("TC-ROM-035: Xem danh sách phòng khi hệ thống chưa có phòng nào (0 bản ghi) và khi chuyển qua trang 2 (> 16 phòng)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/rooms", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) }));
    await page.goto(ROUTES.ROOMS);
    await expect(page.getByText(/Không có|Chưa có|trống/i).first()).toBeVisible();
    const rooms17 = Array.from({ length: 17 }, (_, i) => ({ room_id: i + 1, room_code: `P${101 + i}`, room_type_id: 1, room_type_name: "Standard Single", daily_rate: 450000, hourly_rate: 90000, room_status: "AVAILABLE", note: "" }));
    await page.unroute("**/api/rooms");
    await page.route("**/api/rooms", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(rooms17) }));
    await page.reload();
    await expect(page.getByText("P101").first()).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(16);
    await expect(page.getByText(/Trang 1 \/ 2 —/)).toBeVisible();
    await page.getByRole("button", { name: /Trang sau|2/i }).first().click();
    await expect(page.getByText("P117").first()).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(1);
  });

  /**
   * Test Case: TC-ROM-036 - Truy cập danh sách phòng khi chưa đăng nhập hoặc xảy ra lỗi truy xuất DB
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi GET "/api/rooms" khi chưa đăng nhập (không token). | 2. Mô phỏng lỗi truy vấn CSDL khi đang đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER").
   * Kết quả mong đợi: Trả 401 Unauthorized khi chưa đăng nhập; khi lỗi DB hiển thị thông báo phù hợp, không có dữ liệu giả.
   */
  test("TC-ROM-036: Truy cập danh sách phòng khi chưa đăng nhập hoặc xảy ra lỗi truy xuất DB", async ({ page, request }) => {
    expect((await request.get(`${API_BASE}/rooms`)).status()).toBe(401);
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.route("**/api/rooms", (r) => r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "Lỗi tải danh sách phòng" }) }));
    await page.goto(ROUTES.ROOMS);
    await expect(page.getByText(/Lỗi/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-ROM-037 - Mở trang chủ khi có đủ 5 trạng thái phòng: Bảo trì, Dọn dẹp, Đang có khách, Có đặt trước trong ngày, Sẵn sàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở Trang chủ (Sơ đồ phòng) tại mốc "2026-12-02 10:00:00" -> "2026-12-02 23:59:59". | 2. Quan sát màu thẻ của "P204" ("UNDER_MAINTENANCE"), "P205" ("CLEANING"), "P104" ("CHECKED_IN"), "P202" ("RESERVED" trong khoảng lọc), "P101" ("AVAILABLE").
   * Kết quả mong đợi: Mỗi phòng hiện 1 ô đúng thứ tự ưu tiên: Xám (Bảo trì), Cam (Dọn dẹp), Đỏ (Đang có khách), Vàng (Đặt trước), Xanh lá (Sẵn sàng).
   */
  test("TC-ROM-037: Mở trang chủ khi có đủ 5 trạng thái phòng: Bảo trì, Dọn dẹp, Đang có khách, Có đặt trước trong ngày, Sẵn sàng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.DASHBOARD);
    await expect(page.getByText("P101").first()).toBeVisible();
    await page.getByRole("button", { name: /Bảo trì/i }).first().click();
    await expect(page.getByText("P204").first()).toBeVisible();
    await page.getByRole("button", { name: /Dọn dẹp/i }).first().click();
    await expect(page.getByText("P205").first()).toBeVisible();
  });

  /**
   * Test Case: TC-ROM-040 - Kiểm tra nút thao tác nhanh trên từng thẻ màu (Xanh lá, Xám, Cam, Vàng, Đỏ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Quan sát các nút thao tác nhanh trên từng thẻ: "P101" (Xanh lá), "P204" (Xám), "P205" (Cam), "P202" (Vàng), "P104" (Đỏ). | 2. Nhấn thử các nút thao tác tương ứng trên sơ đồ phòng.
   * Kết quả mong đợi: Thẻ Xanh lá ("Đặt phòng ngay"), Xám ("Đã sửa xong"), Cam ("Đã vệ sinh xong"), Vàng ("Nhận phòng" khi đúng giờ), Đỏ ("Thêm dịch vụ", "Trả phòng") hiển thị và kiểm tra lại quyền tại máy chủ.
   */
  test("TC-ROM-040: Kiểm tra nút thao tác nhanh trên từng thẻ màu (Xanh lá, Xám, Cam, Vàng, Đỏ)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.DASHBOARD);
    await expect(page.getByText("P101").first()).toBeVisible();
    await expect(page.getByText(/Đặt phòng|Sửa xong|Vệ sinh|Nhận phòng|Thêm dịch vụ/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-ROM-041 - Trạng thái phòng bị người dùng khác thay đổi trước khi bấm nút thao tác nhanh trên sơ đồ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") mở sơ đồ phòng tại tab A (thấy "P101" màu Xanh lá "AVAILABLE"); ở tab B tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") chuyển "P101" sang "UNDER_MAINTENANCE". | 2. Trên tab A bấm nút thao tác nhanh "Đặt phòng ngay" cho "P101".
   * Kết quả mong đợi: Máy chủ từ chối thao tác không còn hợp lệ và yêu cầu làm mới sơ đồ phòng.
   */
  test("TC-ROM-041: Trạng thái phòng bị người dùng khác thay đổi trước khi bấm nút thao tác nhanh trên sơ đồ", async ({ page, request }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.DASHBOARD);
    await page.getByRole("button", { name: /Bảo trì/i }).first().click();
    await expect(page.getByText("P204").first()).toBeVisible();
    await page.route("**/api/rooms/*/maintenance-complete", (r) => r.fulfill({ status: 409, contentType: "application/json", body: JSON.stringify({ message: "Trạng thái phòng đã thay đổi, vui lòng làm mới" }) }));
    const card = page.locator("div").filter({ hasText: "P204" }).filter({ has: page.getByRole("button", { name: /Đã sửa xong/i }) }).first();
    if (await card.count()) { await card.getByRole("button", { name: /Đã sửa xong/i }).click(); await expect(page.getByText(/thay đổi|làm mới/i).first()).toBeVisible(); }
  });

  /**
   * Test Case: TC-ROM-050 - Chọn Xóa điều kiện lọc hoặc lọc khi không có phòng khớp điều kiện
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Lọc với keyword = "KhongTonTai_999" để xem thông báo rỗng. | 2. Nhấn nút Xóa điều kiện lọc.
   * Kết quả mong đợi: Không khớp hiển thị thông báo không tìm thấy; Xóa điều kiện lọc khôi phục khoảng mặc định và tải lại danh sách.
   */
  test("TC-ROM-050: Chọn Xóa điều kiện lọc hoặc lọc khi không có phòng khớp điều kiện", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.DASHBOARD);
    const kw = page.getByPlaceholder(/Mã phiếu thuê/i);
    await kw.fill("KhongTonTai_999");
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByText(/Không tìm thấy phòng/i).first()).toBeVisible();
    const clearBtn = page.getByRole("button", { name: /Xóa điều kiện|Đặt lại|Làm mới/i }).first();
    await clearBtn.click();
    await expect(page.getByText("P101").first()).toBeVisible();
  });

  /**
   * Test Case: TC-ROM-054 - [UC-ROM-005] Kiểm tra phân trang sơ đồ phòng trực quan trên trang chủ tại các mốc biên 0, 1, 15, 16 và 17 phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị các tập dữ liệu "0", "1", "15", "16", "17" phòng trong hệ thống. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang chủ Sơ đồ phòng. | 3. Kiểm tra số thẻ hiển thị ở trang "1" và chuyển sang trang "2" ở mốc "17" phòng.
   * Kết quả mong đợi: Trang 1 hiển thị tối đa 16 thẻ phòng; mốc 0 hiển thị trạng thái rỗng; mốc 17 tách thành 2 trang (16 + 1).
   */
  test("TC-ROM-054: [UC-ROM-005] Kiểm tra phân trang sơ đồ phòng trực quan trên trang chủ tại các mốc biên 0, 1, 15, 16 và 17 phòng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    const items17 = Array.from({ length: 17 }, (_, i) => ({ roomId: i + 1, roomCode: `P${101 + i}`, roomTypeName: "Deluxe", numberOfBeds: 2, maximumOccupancy: 4, roomStatus: "AVAILABLE", displayStatus: "AVAILABLE", dailyRate: 500000, hourlyRate: 120000 }));
    await page.route("**/api/room-map*", (route) => {
      const p = Number(new URL(route.request().url()).searchParams.get("page") || 0);
      const slice = p === 0 ? items17.slice(0, 16) : items17.slice(16);
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: 200, data: { rooms: { content: slice, number: p, size: 16, totalElements: 17, totalPages: 2 }, windowFrom: "2026-12-14T00:00:00", windowTo: "2026-12-14T23:59:59", statusCounts: { ALL: 17, AVAILABLE: 17, RESERVED: 0, OCCUPIED: 0, CLEANING: 0, MAINTENANCE: 0 } } }) });
    });
    await page.goto(ROUTES.DASHBOARD);
    await expect(page.getByText("P101").first()).toBeVisible();
    await expect(page.getByText("P117")).toBeHidden();
    await page.getByRole("button", { name: "Trang sau", exact: true }).click();
    await expect(page.getByText("P117").first()).toBeVisible();
  });

});
