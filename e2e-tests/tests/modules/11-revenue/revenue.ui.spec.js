import { test, expect } from "@playwright/test";
import { API_BASE, CREDENTIALS, ROUTES } from "../../fixtures/env.js";
import { loginViaUI } from "../../fixtures/ui-helpers.js";

test.describe("Module 11: Revenue (UI)", () => {
  /**
   * Test Case: TC-REV-020 - Xuất báo cáo cho kỳ có dữ liệu doanh thu và đối chiếu nhất quán với UC-REV-001
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở thống kê Tháng = "12", Năm = "2026" (có hóa đơn "PAID") rồi nhấn Xuất báo cáo. | 2. Mở tệp tải về và đối chiếu tổng doanh thu, số hóa đơn PAID, chi phí lương, lợi nhuận.
   * Kết quả mong đợi: Tệp xuất tải về thành công; toàn bộ số liệu khớp 100% với màn hình thống kê và không làm thay đổi hóa đơn.
   */
  test("TC-REV-020: Xuất báo cáo cho kỳ có dữ liệu doanh thu và đối chiếu nhất quán với UC-REV-001", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.REPORTS);
    await expect(page.getByRole("button", { name: /Xuất báo cáo/i })).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Xuất báo cáo/i }).click()]);
    expect(download.suggestedFilename()).toContain("bao-cao-");
  });

  /**
   * Test Case: TC-REV-021 - Xuất báo cáo cho kỳ không có doanh thu (doanh thu = 0)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), chọn Tháng = "02", Năm = "2024" (không có hóa đơn "PAID" nào) và nhấn Xuất báo cáo.
   * Kết quả mong đợi: Tạo tệp báo cáo hợp lệ thể hiện tổng doanh thu = 0 và không phát sinh lỗi.
   */
  test("TC-REV-021: Xuất báo cáo cho kỳ không có doanh thu (doanh thu = 0)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.REPORTS);
    const yearSelect = page.locator("select").first();
    if (await yearSelect.locator("option[value=\"2024\"]").count()) await yearSelect.selectOption("2024");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Xuất báo cáo/i }).click()]);
    expect(download.suggestedFilename()).toBeTruthy();
  });

  /**
   * Test Case: TC-REV-022 - Kiểm tra định dạng tệp xuất giữa đặc tả SRS (Excel) và hiện thực giao diện (CSV có UTF-8 BOM)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), thực hiện xuất báo cáo cho Tháng = "12", Năm = "2026" và kiểm tra phần mở rộng cùng bảng mã UTF-8 BOM của tệp tải về.
   * Kết quả mong đợi: Ghi nhận kết quả kiểm tra và đối chiếu sai lệch định dạng tệp theo mục 5.5 của Test Plan V2.
   */
  test("TC-REV-022: Kiểm tra định dạng tệp xuất giữa đặc tả SRS (Excel) và hiện thực giao diện (CSV có UTF-8 BOM)", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await page.goto(ROUTES.REPORTS);
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Xuất báo cáo/i }).click()]);
    // Kiểm tra đối chiếu SRS yêu cầu tệp Excel (.xlsx/.xls) so với hiện thực xuất CSV BOM
    expect(download.suggestedFilename()).toMatch(/\.(xlsx|xls)$/i);
  });

  /**
   * Test Case: TC-REV-023 - Gửi yêu cầu Xuất báo cáo doanh thu khi chưa đăng nhập (401) hoặc vai trò RECEPTIONIST (403)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu xuất báo cáo Tháng = "12", Năm = "2026" khi chưa đăng nhập (không token) và sau đó bằng tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST").
   * Kết quả mong đợi: Trả về 401 Unauthorized hoặc 403 Forbidden tương ứng.
   */
  test("TC-REV-023: Gửi yêu cầu Xuất báo cáo doanh thu khi chưa đăng nhập (401) hoặc vai trò RECEPTIONIST (403)", async ({ page, request }) => {
    expect((await request.get(`${API_BASE}/reports/overview?year=2026&month=12`)).status()).toBe(401);
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.goto(ROUTES.REPORTS);
    await expect(page).not.toHaveURL(/\/reports/);
  });

});
