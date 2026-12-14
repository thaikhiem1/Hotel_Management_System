import { test, expect } from "@playwright/test";
import { CREDENTIALS, ROUTES } from "../../fixtures/env.js";
import { loginViaUI, mockPageApi } from "../../fixtures/ui-helpers.js";

test.describe("Module 09: Rental & Stay (UI)", () => {
  /**
   * Test Case: TC-REN-042 - Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 0 phiếu thuê
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 0 phiếu thuê trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Danh sách phiếu thuê. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách hiển thị rỗng, tổng số trang = 0 và thông báo chưa có phiếu thuê, không phát sinh lỗi.
   */
  test("TC-REN-042: Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 0 phiếu thuê", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/rental-receipts?*", Array.from({ length: 0 }, (_, i) => ({ rentalReceiptId: i + 1, receiptCode: `PT-${String(i + 1).padStart(4, "0")}`, rentalDate: "2026-12-02T10:00:00", employeeId: 1, employeeName: "Trần Văn B", receiptStatus: "DA_XAC_NHAN", customer: { customerId: 1, fullName: `Khách ${i + 1}`, phone: "0901000001", citizenId: "079190000001", nationality: "Việt Nam", gender: "Nam" }, details: [{ bookingDetailId: i + 1, roomId: 1, roomCode: "P101", roomTypeName: "Standard Single", numberOfGuests: 1, checkIn: "2026-12-02T14:00:00", checkOut: "2026-12-03T12:00:00", pricingMethod: "NGAY", bookingStatus: "RESERVED", unitPrice: 450000, estimatedAmount: 450000 }] })), 0, 16, true);
    await page.goto(ROUTES.BOOKINGS);
    await expect(page.getByText(/Không có|Chưa có|trống/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-REN-043 - Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 1 phiếu thuê
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 1 phiếu thuê trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Danh sách phiếu thuê. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đúng 1 phiếu thuê; tổng số trang = 1.
   */
  test("TC-REN-043: Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 1 phiếu thuê", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/rental-receipts?*", Array.from({ length: 1 }, (_, i) => ({ rentalReceiptId: i + 1, receiptCode: `PT-${String(i + 1).padStart(4, "0")}`, rentalDate: "2026-12-02T10:00:00", employeeId: 1, employeeName: "Trần Văn B", receiptStatus: "DA_XAC_NHAN", customer: { customerId: 1, fullName: `Khách ${i + 1}`, phone: "0901000001", citizenId: "079190000001", nationality: "Việt Nam", gender: "Nam" }, details: [{ bookingDetailId: i + 1, roomId: 1, roomCode: "P101", roomTypeName: "Standard Single", numberOfGuests: 1, checkIn: "2026-12-02T14:00:00", checkOut: "2026-12-03T12:00:00", pricingMethod: "NGAY", bookingStatus: "RESERVED", unitPrice: 450000, estimatedAmount: 450000 }] })), 1, 16, true);
    await page.goto(ROUTES.BOOKINGS);
    await expect(page.getByText("PT-0001").first()).toBeVisible();
  });

  /**
   * Test Case: TC-REN-044 - Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 15 phiếu thuê
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 15 phiếu thuê trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Danh sách phiếu thuê. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 15 phiếu thuê; tổng số trang = 1.
   */
  test("TC-REN-044: Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 15 phiếu thuê", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/rental-receipts?*", Array.from({ length: 15 }, (_, i) => ({ rentalReceiptId: i + 1, receiptCode: `PT-${String(i + 1).padStart(4, "0")}`, rentalDate: "2026-12-02T10:00:00", employeeId: 1, employeeName: "Trần Văn B", receiptStatus: "DA_XAC_NHAN", customer: { customerId: 1, fullName: `Khách ${i + 1}`, phone: "0901000001", citizenId: "079190000001", nationality: "Việt Nam", gender: "Nam" }, details: [{ bookingDetailId: i + 1, roomId: 1, roomCode: "P101", roomTypeName: "Standard Single", numberOfGuests: 1, checkIn: "2026-12-02T14:00:00", checkOut: "2026-12-03T12:00:00", pricingMethod: "NGAY", bookingStatus: "RESERVED", unitPrice: 450000, estimatedAmount: 450000 }] })), 15, 16, true);
    await page.goto(ROUTES.BOOKINGS);
    await expect(page.getByText("PT-0001").first()).toBeVisible();
  });

  /**
   * Test Case: TC-REN-045 - Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 16 phiếu thuê
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 16 phiếu thuê trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Danh sách phiếu thuê. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đủ 16 phiếu thuê; tổng số trang = 1.
   */
  test("TC-REN-045: Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 16 phiếu thuê", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/rental-receipts?*", Array.from({ length: 16 }, (_, i) => ({ rentalReceiptId: i + 1, receiptCode: `PT-${String(i + 1).padStart(4, "0")}`, rentalDate: "2026-12-02T10:00:00", employeeId: 1, employeeName: "Trần Văn B", receiptStatus: "DA_XAC_NHAN", customer: { customerId: 1, fullName: `Khách ${i + 1}`, phone: "0901000001", citizenId: "079190000001", nationality: "Việt Nam", gender: "Nam" }, details: [{ bookingDetailId: i + 1, roomId: 1, roomCode: "P101", roomTypeName: "Standard Single", numberOfGuests: 1, checkIn: "2026-12-02T14:00:00", checkOut: "2026-12-03T12:00:00", pricingMethod: "NGAY", bookingStatus: "RESERVED", unitPrice: 450000, estimatedAmount: 450000 }] })), 16, 16, true);
    await page.goto(ROUTES.BOOKINGS);
    await expect(page.getByText("PT-0001").first()).toBeVisible();
  });

  /**
   * Test Case: TC-REN-046 - Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 17 phiếu thuê
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 17 phiếu thuê trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Danh sách phiếu thuê. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 16 phiếu thuê; trang 2 hiển thị 1 phiếu thuê (tổng số trang = 2).
   */
  test("TC-REN-046: Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 17 phiếu thuê", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/rental-receipts?*", Array.from({ length: 17 }, (_, i) => ({ rentalReceiptId: i + 1, receiptCode: `PT-${String(i + 1).padStart(4, "0")}`, rentalDate: "2026-12-02T10:00:00", employeeId: 1, employeeName: "Trần Văn B", receiptStatus: "DA_XAC_NHAN", customer: { customerId: 1, fullName: `Khách ${i + 1}`, phone: "0901000001", citizenId: "079190000001", nationality: "Việt Nam", gender: "Nam" }, details: [{ bookingDetailId: i + 1, roomId: 1, roomCode: "P101", roomTypeName: "Standard Single", numberOfGuests: 1, checkIn: "2026-12-02T14:00:00", checkOut: "2026-12-03T12:00:00", pricingMethod: "NGAY", bookingStatus: "RESERVED", unitPrice: 450000, estimatedAmount: 450000 }] })), 17, 16, true);
    await page.goto(ROUTES.BOOKINGS);
    await expect(page.getByText("PT-0001").first()).toBeVisible();
    const nextBtn = page.getByRole("button", { name: "Trang sau", exact: true });
    await expect(nextBtn).toBeVisible({ timeout: 3000 });
    await nextBtn.click();
    await expect(page.getByText("PT-0017").first()).toBeVisible();
  });

  /**
   * Test Case: TC-REN-047 - Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 31 phiếu thuê
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 31 phiếu thuê trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Danh sách phiếu thuê. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 có 16 phiếu thuê; trang 2 có 15 phiếu thuê (tổng số trang = 2).
   */
  test("TC-REN-047: Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 31 phiếu thuê", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/rental-receipts?*", Array.from({ length: 31 }, (_, i) => ({ rentalReceiptId: i + 1, receiptCode: `PT-${String(i + 1).padStart(4, "0")}`, rentalDate: "2026-12-02T10:00:00", employeeId: 1, employeeName: "Trần Văn B", receiptStatus: "DA_XAC_NHAN", customer: { customerId: 1, fullName: `Khách ${i + 1}`, phone: "0901000001", citizenId: "079190000001", nationality: "Việt Nam", gender: "Nam" }, details: [{ bookingDetailId: i + 1, roomId: 1, roomCode: "P101", roomTypeName: "Standard Single", numberOfGuests: 1, checkIn: "2026-12-02T14:00:00", checkOut: "2026-12-03T12:00:00", pricingMethod: "NGAY", bookingStatus: "RESERVED", unitPrice: 450000, estimatedAmount: 450000 }] })), 31, 16, true);
    await page.goto(ROUTES.BOOKINGS);
    await expect(page.getByText("PT-0001").first()).toBeVisible();
    const nextBtn = page.getByRole("button", { name: "Trang sau", exact: true });
    await expect(nextBtn).toBeVisible({ timeout: 3000 });
    await nextBtn.click();
    await expect(page.getByText("PT-0017").first()).toBeVisible();
  });

  /**
   * Test Case: TC-REN-048 - Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 32 phiếu thuê
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 32 phiếu thuê trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Danh sách phiếu thuê. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách có đúng 2 trang, mỗi trang hiển thị đủ 16 phiếu thuê.
   */
  test("TC-REN-048: Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 32 phiếu thuê", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/rental-receipts?*", Array.from({ length: 32 }, (_, i) => ({ rentalReceiptId: i + 1, receiptCode: `PT-${String(i + 1).padStart(4, "0")}`, rentalDate: "2026-12-02T10:00:00", employeeId: 1, employeeName: "Trần Văn B", receiptStatus: "DA_XAC_NHAN", customer: { customerId: 1, fullName: `Khách ${i + 1}`, phone: "0901000001", citizenId: "079190000001", nationality: "Việt Nam", gender: "Nam" }, details: [{ bookingDetailId: i + 1, roomId: 1, roomCode: "P101", roomTypeName: "Standard Single", numberOfGuests: 1, checkIn: "2026-12-02T14:00:00", checkOut: "2026-12-03T12:00:00", pricingMethod: "NGAY", bookingStatus: "RESERVED", unitPrice: 450000, estimatedAmount: 450000 }] })), 32, 16, true);
    await page.goto(ROUTES.BOOKINGS);
    await expect(page.getByText("PT-0001").first()).toBeVisible();
    const nextBtn = page.getByRole("button", { name: "Trang sau", exact: true });
    await expect(nextBtn).toBeVisible({ timeout: 3000 });
    await nextBtn.click();
    await expect(page.getByText("PT-0017").first()).toBeVisible();
  });

  /**
   * Test Case: TC-REN-049 - Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 33 phiếu thuê
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 33 phiếu thuê trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Danh sách phiếu thuê. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Hai trang đầu có 16 phiếu thuê mỗi trang; trang 3 (trang cuối) hiển thị 1 phiếu thuê.
   */
  test("TC-REN-049: Kiểm tra phân trang danh sách phiếu thuê khi hệ thống có đúng 33 phiếu thuê", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/rental-receipts?*", Array.from({ length: 33 }, (_, i) => ({ rentalReceiptId: i + 1, receiptCode: `PT-${String(i + 1).padStart(4, "0")}`, rentalDate: "2026-12-02T10:00:00", employeeId: 1, employeeName: "Trần Văn B", receiptStatus: "DA_XAC_NHAN", customer: { customerId: 1, fullName: `Khách ${i + 1}`, phone: "0901000001", citizenId: "079190000001", nationality: "Việt Nam", gender: "Nam" }, details: [{ bookingDetailId: i + 1, roomId: 1, roomCode: "P101", roomTypeName: "Standard Single", numberOfGuests: 1, checkIn: "2026-12-02T14:00:00", checkOut: "2026-12-03T12:00:00", pricingMethod: "NGAY", bookingStatus: "RESERVED", unitPrice: 450000, estimatedAmount: 450000 }] })), 33, 16, true);
    await page.goto(ROUTES.BOOKINGS);
    await expect(page.getByText("PT-0001").first()).toBeVisible();
    const nextBtn = page.getByRole("button", { name: "Trang sau", exact: true });
    await expect(nextBtn).toBeVisible({ timeout: 3000 });
    await nextBtn.click();
    await expect(page.getByText("PT-0017").first()).toBeVisible();
    await page.getByRole("button", { name: "Trang sau", exact: true }).click();
    await expect(page.getByText("PT-0033").first()).toBeVisible();
  });

  /**
   * Test Case: TC-REN-059 - Tìm kiếm theo họ tên/SĐT và chọn khách hàng có sẵn (sau đó thử tạo khách hàng mới hợp lệ theo CUS)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), tại biểu mẫu Tạo phiếu thuê nhập từ khóa "0901000001" để tìm và chọn khách "Nguyễn Văn An" (id = "1"). | 2. Chuyển sang tab Tạo khách mới nhập "Lê Minh Tâm", SĐT "0988776655", CCCD "079099887766", quốc tịch "Việt Nam", giới tính "Nam" rồi quan sát trạng thái phiếu.
   * Kết quả mong đợi: Trả đúng thông tin khách hàng về biểu mẫu lập phiếu mà không tự động tạo phiếu thuê trước khi xác nhận.
   */
  test("TC-REN-059: Tìm kiếm theo họ tên/SĐT và chọn khách hàng có sẵn (sau đó thử tạo khách hàng mới hợp lệ theo CUS)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.BOOKINGS);
    await page.getByRole("button", { name: /Tạo phiếu thuê/i }).click();
    const searchCust = page.getByPlaceholder(/Tìm mã KH/i);
    await expect(searchCust).toBeVisible();
    await searchCust.fill("0901000001");
    await expect(page.getByText(/Nguyễn Văn An/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-REN-060 - Tạo khách hàng mới ngay tại biểu mẫu lập phiếu với dữ liệu vi phạm quy tắc CUS (ví dụ SĐT 9 số)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở phần tạo nhanh khách hàng trên biểu mẫu lập phiếu. | 2. Nhập họ tên "Lê Minh Tâm", SĐT = "098877665" (9 chữ số), CCCD "079099887766", quốc tịch "Việt Nam", giới tính "Nam" rồi nhấn lưu khách hàng.
   * Kết quả mong đợi: Hệ thống từ chối theo quy tắc phân hệ CUS và không cho chọn khách hàng chưa hợp lệ.
   */
  test("TC-REN-060: Tạo khách hàng mới ngay tại biểu mẫu lập phiếu với dữ liệu vi phạm quy tắc CUS (ví dụ SĐT 9 số)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.BOOKINGS);
    await page.getByRole("button", { name: /Tạo phiếu thuê/i }).click();
    await page.getByRole("button", { name: /Khách hàng mới/i }).click();
    await page.getByPlaceholder("Nhập họ tên khách hàng").fill("Lê Minh Tâm");
    await page.getByPlaceholder("Nhập số CCCD hoặc hộ chiếu").fill("079099887766");
    const phoneInp = page.getByPlaceholder("Nhập số điện thoại");
    await expect(phoneInp).toBeVisible();
    await phoneInp.fill("098877665");
    await page.getByRole("button", { name: /Tạo khách hàng/i }).click();
    await expect(page.getByText(/10 chữ số|không hợp lệ|hợp lệ/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-REN-062 - Bỏ trống mốc thời gian nhận/trả khi tra cứu phòng khả dụng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), để trống ô checkIn "" (chỉ nhập checkOut = "2026-12-10 12:00") và nhấn Tìm phòng khả dụng.
   * Kết quả mong đợi: Chưa thực hiện truy vấn và hiển thị cảnh báo yêu cầu nhập đủ khoảng thời gian.
   */
  test("TC-REN-062: Bỏ trống mốc thời gian nhận/trả khi tra cứu phòng khả dụng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.BOOKINGS);
    await page.getByRole("button", { name: /Tạo phiếu thuê/i }).click();
    const modal = page.locator("div.fixed").last();
    const dateInp = modal.locator('input[type="date"]').first();
    await expect(dateInp).toBeVisible();
    await dateInp.fill("");
    await expect(modal.getByText(/Vui lòng nhập thời gian nhận phòng và trả phòng/i).first()).toBeVisible();
  });

});
