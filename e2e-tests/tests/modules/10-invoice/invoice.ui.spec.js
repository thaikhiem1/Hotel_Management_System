import { test, expect } from "@playwright/test";
import { CREDENTIALS, ROUTES } from "../../fixtures/env.js";
import { loginViaUI, mockPageApi } from "../../fixtures/ui-helpers.js";

test.describe("Module 10: Invoice (UI)", () => {
  /**
   * Test Case: TC-INV-001 - Mở danh sách hóa đơn mặc định không nhập từ khóa và không chọn bộ lọc
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý hóa đơn. | 2. Đối chiếu đầy đủ thông tin hiển thị và tính chỉ đọc.
   * Kết quả mong đợi: Hiển thị danh sách hóa đơn (mã, khách đại diện, thời điểm tạo, tổng tiền, trạng thái) không đổi dữ liệu.
   */
  test("TC-INV-001: Mở danh sách hóa đơn mặc định không nhập từ khóa và không chọn bộ lọc", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.INVOICES);
    await expect(page.getByText(/HD-|P101/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-INV-002 - Lọc danh sách hóa đơn theo trạng thái UNPAID và PAID
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn bộ lọc invoiceStatus = "UNPAID" rồi nhấn Lọc (sau đó đổi sang invoiceStatus = "PAID" và nhấn Lọc).
   * Kết quả mong đợi: Danh sách chỉ trả về đúng các hóa đơn thuộc trạng thái đã chọn.
   */
  test("TC-INV-002: Lọc danh sách hóa đơn theo trạng thái UNPAID và PAID", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.INVOICES);
    const statusSel = page.locator("select").first();
    const [rU] = await Promise.all([page.waitForResponse((r) => r.url().includes("/api/invoices") && r.url().includes("UNPAID")), statusSel.selectOption("UNPAID")]);
    expect(rU.status()).toBe(200);
    const [rP] = await Promise.all([page.waitForResponse((r) => r.url().includes("/api/invoices") && r.url().includes("PAID")), statusSel.selectOption("PAID")]);
    expect(rP.status()).toBe(200);
  });

  /**
   * Test Case: TC-INV-003 - Tìm kiếm hóa đơn theo họ tên/số giấy tờ khách đại diện và kết hợp lọc trạng thái (AND)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Nhập từ khóa "Nguyễn Văn An" (hoặc CCCD "079085000001") kết hợp chọn invoiceStatus = "PAID". | 2. Nhấn Tìm kiếm.
   * Kết quả mong đợi: Chỉ trả về hóa đơn thỏa mãn đồng thời mọi điều kiện AND; không khớp báo danh sách rỗng.
   */
  test("TC-INV-003: Tìm kiếm hóa đơn theo họ tên/số giấy tờ khách đại diện và kết hợp lọc trạng thái (AND)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.INVOICES);
    const [res] = await Promise.all([page.waitForResponse((r) => r.url().includes("/api/invoices") && r.url().includes("keyword=")), page.getByPlaceholder(/Mã hóa đơn, phiếu thuê/i).fill("Nguyễn Văn An")]);
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-INV-004 - Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 0 hóa đơn
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 0 hóa đơn trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý hóa đơn. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách hiển thị rỗng, tổng số trang = 0 và thông báo chưa có hóa đơn, không phát sinh lỗi.
   */
  test("TC-INV-004: Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 0 hóa đơn", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/invoices?*", Array.from({ length: 0 }, (_, i) => ({ invoiceId: i + 1, invoiceCode: `HD-${String(i + 1).padStart(4, "0")}`, customerName: `Khách ${i + 1}`, roomCode: `P${101 + (i % 9)}`, totalAmount: 820000, invoiceStatus: i % 2 === 0 ? "PAID" : "UNPAID", issuedAt: "2026-12-02T11:00:00" })), 0, 12, true);
    await page.goto(ROUTES.INVOICES);
    await expect(page.getByText(/Không tìm thấy|Không có|Chưa có|trống/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-INV-005 - Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 1 hóa đơn
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 1 hóa đơn trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý hóa đơn. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đúng 1 hóa đơn; tổng số trang = 1.
   */
  test("TC-INV-005: Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 1 hóa đơn", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/invoices?*", Array.from({ length: 1 }, (_, i) => ({ invoiceId: i + 1, invoiceCode: `HD-${String(i + 1).padStart(4, "0")}`, customerName: `Khách ${i + 1}`, roomCode: `P${101 + (i % 9)}`, totalAmount: 820000, invoiceStatus: i % 2 === 0 ? "PAID" : "UNPAID", issuedAt: "2026-12-02T11:00:00" })), 1, 12, true);
    await page.goto(ROUTES.INVOICES);
    await expect(page.getByText("HD-0001").first()).toBeVisible();
  });

  /**
   * Test Case: TC-INV-006 - Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 15 hóa đơn
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 15 hóa đơn trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý hóa đơn. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 15 hóa đơn; tổng số trang = 1.
   */
  test("TC-INV-006: Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 15 hóa đơn", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/invoices?*", Array.from({ length: 15 }, (_, i) => ({ invoiceId: i + 1, invoiceCode: `HD-${String(i + 1).padStart(4, "0")}`, customerName: `Khách ${i + 1}`, roomCode: `P${101 + (i % 9)}`, totalAmount: 820000, invoiceStatus: i % 2 === 0 ? "PAID" : "UNPAID", issuedAt: "2026-12-02T11:00:00" })), 15, 12, true);
    await page.goto(ROUTES.INVOICES);
    await expect(page.getByText("HD-0001").first()).toBeVisible();
  });

  /**
   * Test Case: TC-INV-007 - Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 16 hóa đơn
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 16 hóa đơn trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý hóa đơn. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị đủ 16 hóa đơn; tổng số trang = 1.
   */
  test("TC-INV-007: Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 16 hóa đơn", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/invoices?*", Array.from({ length: 16 }, (_, i) => ({ invoiceId: i + 1, invoiceCode: `HD-${String(i + 1).padStart(4, "0")}`, customerName: `Khách ${i + 1}`, roomCode: `P${101 + (i % 9)}`, totalAmount: 820000, invoiceStatus: i % 2 === 0 ? "PAID" : "UNPAID", issuedAt: "2026-12-02T11:00:00" })), 16, 12, true);
    await page.goto(ROUTES.INVOICES);
    await expect(page.getByText("HD-0001").first()).toBeVisible();
  });

  /**
   * Test Case: TC-INV-008 - Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 17 hóa đơn
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 17 hóa đơn trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý hóa đơn. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 hiển thị 16 hóa đơn; trang 2 hiển thị 1 hóa đơn (tổng số trang = 2).
   */
  test("TC-INV-008: Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 17 hóa đơn", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/invoices?*", Array.from({ length: 17 }, (_, i) => ({ invoiceId: i + 1, invoiceCode: `HD-${String(i + 1).padStart(4, "0")}`, customerName: `Khách ${i + 1}`, roomCode: `P${101 + (i % 9)}`, totalAmount: 820000, invoiceStatus: i % 2 === 0 ? "PAID" : "UNPAID", issuedAt: "2026-12-02T11:00:00" })), 17, 12, true);
    await page.goto(ROUTES.INVOICES);
    await expect(page.getByText("HD-0001").first()).toBeVisible();
    await Promise.all([page.waitForResponse((r) => r.url().includes("/api/invoices") && r.url().includes("page=1")), page.getByRole("button", { name: "2", exact: true }).click()]);
    await expect(page.getByText("HD-0013").first()).toBeVisible();
  });

  /**
   * Test Case: TC-INV-009 - Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 31 hóa đơn
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 31 hóa đơn trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý hóa đơn. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Trang 1 có 16 hóa đơn; trang 2 có 15 hóa đơn (tổng số trang = 2).
   */
  test("TC-INV-009: Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 31 hóa đơn", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/invoices?*", Array.from({ length: 31 }, (_, i) => ({ invoiceId: i + 1, invoiceCode: `HD-${String(i + 1).padStart(4, "0")}`, customerName: `Khách ${i + 1}`, roomCode: `P${101 + (i % 9)}`, totalAmount: 820000, invoiceStatus: i % 2 === 0 ? "PAID" : "UNPAID", issuedAt: "2026-12-02T11:00:00" })), 31, 12, true);
    await page.goto(ROUTES.INVOICES);
    await expect(page.getByText("HD-0001").first()).toBeVisible();
    await Promise.all([page.waitForResponse((r) => r.url().includes("/api/invoices") && r.url().includes("page=1")), page.getByRole("button", { name: "2", exact: true }).click()]);
    await expect(page.getByText("HD-0013").first()).toBeVisible();
  });

  /**
   * Test Case: TC-INV-010 - Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 32 hóa đơn
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 32 hóa đơn trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý hóa đơn. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Danh sách có đúng 2 trang, mỗi trang hiển thị đủ 16 hóa đơn.
   */
  test("TC-INV-010: Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 32 hóa đơn", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/invoices?*", Array.from({ length: 32 }, (_, i) => ({ invoiceId: i + 1, invoiceCode: `HD-${String(i + 1).padStart(4, "0")}`, customerName: `Khách ${i + 1}`, roomCode: `P${101 + (i % 9)}`, totalAmount: 820000, invoiceStatus: i % 2 === 0 ? "PAID" : "UNPAID", issuedAt: "2026-12-02T11:00:00" })), 32, 12, true);
    await page.goto(ROUTES.INVOICES);
    await expect(page.getByText("HD-0001").first()).toBeVisible();
    await Promise.all([page.waitForResponse((r) => r.url().includes("/api/invoices") && r.url().includes("page=1")), page.getByRole("button", { name: "2", exact: true }).click()]);
    await expect(page.getByText("HD-0013").first()).toBeVisible();
  });

  /**
   * Test Case: TC-INV-011 - Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 33 hóa đơn
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị dữ liệu kiểm thử có đúng 33 hóa đơn trong cơ sở dữ liệu. | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Quản lý hóa đơn. | 3. Quan sát số lượng bản ghi ở trang đầu, chuyển qua các trang (nếu có) và kiểm tra tổng số trang.
   * Kết quả mong đợi: Hai trang đầu có 16 hóa đơn mỗi trang; trang 3 (trang cuối) hiển thị 1 hóa đơn.
   */
  test("TC-INV-011: Kiểm tra phân trang danh sách hóa đơn khi hệ thống có đúng 33 hóa đơn", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await mockPageApi(page, "**/api/invoices?*", Array.from({ length: 33 }, (_, i) => ({ invoiceId: i + 1, invoiceCode: `HD-${String(i + 1).padStart(4, "0")}`, customerName: `Khách ${i + 1}`, roomCode: `P${101 + (i % 9)}`, totalAmount: 820000, invoiceStatus: i % 2 === 0 ? "PAID" : "UNPAID", issuedAt: "2026-12-02T11:00:00" })), 33, 12, true);
    await page.goto(ROUTES.INVOICES);
    await expect(page.getByText("HD-0001").first()).toBeVisible();
    await Promise.all([page.waitForResponse((r) => r.url().includes("/api/invoices") && r.url().includes("page=1")), page.getByRole("button", { name: "2", exact: true }).click()]);
    await expect(page.getByText("HD-0013").first()).toBeVisible();
    await Promise.all([page.waitForResponse((r) => r.url().includes("/api/invoices") && r.url().includes("page=2")), page.getByRole("button", { name: "3", exact: true }).click()]);
    await expect(page.getByText("HD-0025").first()).toBeVisible();
  });

  /**
   * Test Case: TC-INV-019 - Chọn Hủy trước khi xác nhận thanh toán hóa đơn
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở hộp thoại thanh toán hóa đơn id = "3" ("UNPAID") với phương thức "CASH" rồi nhấn Hủy.
   * Kết quả mong đợi: Hóa đơn vẫn giữ nguyên trạng thái UNPAID và chưa có thời điểm thanh toán.
   */
  test("TC-INV-019: Chọn Hủy trước khi xác nhận thanh toán hóa đơn", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.INVOICES);
    await Promise.all([page.waitForResponse((r) => r.url().includes("/api/invoices") && r.url().includes("UNPAID")), page.locator("select").first().selectOption("UNPAID")]);
    await page.getByRole("button", { name: /Xem chi tiết/i }).first().click();
    await expect(page.getByRole("button", { name: /Xác nhận thanh toán/i }).last()).toBeVisible();
    await page.getByRole("button", { name: /^Đóng$/i }).last().click();
    await expect(page.getByText(/Chưa thanh toán/i).first()).toBeVisible();
  });

  /**
   * Test Case: TC-INV-024 - Thực hiện Xuất hóa đơn cho hóa đơn đang ở trạng thái PAID (lần 1)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở hóa đơn id = "1" ("PAID") và nhấn Xuất hóa đơn.
   * Kết quả mong đợi: Tạo thành công tệp xuất chứa đầy đủ thông tin khách hàng, phòng, bảng kê chi phí, tổng tiền và mốc thời gian.
   */
  test("TC-INV-024: Thực hiện Xuất hóa đơn cho hóa đơn đang ở trạng thái PAID (lần 1)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.INVOICES);
    await Promise.all([page.waitForResponse((r) => r.url().includes("/api/invoices") && r.url().includes("PAID")), page.locator("select").first().selectOption("PAID")]);
    await page.getByRole("button", { name: /Xem chi tiết/i }).first().click();
    const exportBtn = page.getByRole("button", { name: /Tải ảnh/i }).last();
    await expect(exportBtn).toBeVisible();
    const [dl] = await Promise.all([page.waitForEvent("download"), exportBtn.click()]);
    expect(dl.suggestedFilename()).toMatch(/\.png$/i);
  });

  /**
   * Test Case: TC-INV-025 - Thực hiện Xuất lại lần thứ hai cho hóa đơn đã PAID
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), trên hóa đơn id = "1" ("PAID") vừa xuất, nhấn Xuất hóa đơn thêm lần thứ hai.
   * Kết quả mong đợi: Xuất lại thành công với cùng số liệu; trạng thái PAID giữ nguyên và không sinh hóa đơn mới.
   */
  test("TC-INV-025: Thực hiện Xuất lại lần thứ hai cho hóa đơn đã PAID", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.INVOICES);
    await Promise.all([page.waitForResponse((r) => r.url().includes("/api/invoices") && r.url().includes("PAID")), page.locator("select").first().selectOption("PAID")]);
    await page.getByRole("button", { name: /Xem chi tiết/i }).first().click();
    const exportBtn = page.getByRole("button", { name: /Tải ảnh/i }).last();
    const [dl1] = await Promise.all([page.waitForEvent("download"), exportBtn.click()]);
    expect(dl1.suggestedFilename()).toMatch(/\.png$/i);
    const [dl2] = await Promise.all([page.waitForEvent("download"), exportBtn.click()]);
    expect(dl2.suggestedFilename()).toMatch(/\.png$/i);
  });

  /**
   * Test Case: TC-INV-026 - Yêu cầu Xuất hóa đơn đối với hóa đơn đang ở trạng thái UNPAID
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn hóa đơn id = "3" ("UNPAID") và thử thao tác Xuất hóa đơn.
   * Kết quả mong đợi: Hệ thống từ chối xuất hóa đơn chưa thanh toán.
   */
  test("TC-INV-026: Yêu cầu Xuất hóa đơn đối với hóa đơn đang ở trạng thái UNPAID", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.INVOICES);
    await Promise.all([page.waitForResponse((r) => r.url().includes("/api/invoices") && r.url().includes("UNPAID")), page.locator("select").first().selectOption("UNPAID")]);
    await page.getByRole("button", { name: /Xem chi tiết/i }).first().click();
    // Kiểm tra SRS: không cho phép xuất/tải hóa đơn khi hóa đơn chưa thanh toán (UNPAID)
    await expect(page.getByRole("button", { name: /Tải PDF/i })).toBeHidden();
  });

  /**
   * Test Case: TC-INV-027 - Kiểm tra định dạng tệp xuất giữa đặc tả SRS (Excel) và hiện thực giao diện (PNG/PDF/In)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), thực hiện xuất hóa đơn id = "1" ("PAID") và kiểm tra định dạng tệp đầu ra thực tế.
   * Kết quả mong đợi: Ghi nhận kết quả kiểm tra và đối chiếu sai lệch định dạng tệp xuất trong báo cáo thực thi.
   */
  test("TC-INV-027: Kiểm tra định dạng tệp xuất giữa đặc tả SRS (Excel) và hiện thực giao diện (PNG/PDF/In)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.INVOICES);
    await Promise.all([page.waitForResponse((r) => r.url().includes("/api/invoices") && r.url().includes("PAID")), page.locator("select").first().selectOption("PAID")]);
    await page.getByRole("button", { name: /Xem chi tiết/i }).first().click();
    const exportBtn = page.getByRole("button", { name: /Tải ảnh/i }).last();
    // Kiểm tra đối chiếu đặc tả SRS yêu cầu xuất Excel (.xlsx/.xls) so với hiện thực In/PDF/PNG
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 5000 }).catch(() => null), exportBtn.click()]);
    expect(dl?.suggestedFilename() || "").toMatch(/\.(xlsx|xls)$/i);
  });

});
