import { test, expect } from "@playwright/test";
import { API_BASE, CREDENTIALS, ROUTES } from "../../fixtures/env.js";
import { bearer, getAuthToken, setupStandaloneAccount } from "../../fixtures/api-client.js";
import { loginViaUI, logoutViaUI } from "../../fixtures/ui-helpers.js";

test.describe("Module 01: Authentication (UI)", () => {
  /**
   * Test Case: TC-AUTH-001 - Đăng nhập thành công bằng tài khoản ADMIN đang hoạt động với tên đăng nhập và mật khẩu đúng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mở hệ thống tại màn hình Đăng nhập. | 2. Nhập tên đăng nhập "admin" và mật khẩu "123456" (tài khoản vai trò "ADMIN" đang hoạt động). | 3. Nhấn nút Đăng nhập. | 4. Kiểm tra Access Token (JWT) và màn hình điều hướng.
   * Kết quả mong đợi: Xác thực thành công; hệ thống cấp Access Token (JWT) hợp lệ, trả thông tin người dùng (không chứa mật khẩu) và điều hướng vào giao diện ADMIN.
   */
  test("TC-AUTH-001: Đăng nhập thành công bằng tài khoản ADMIN đang hoạt động với tên đăng nhập và mật khẩu đúng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    await expect(page).toHaveURL(/\/dashboard/);
    const token = await page.evaluate(() => localStorage.getItem("token") || localStorage.getItem("accessToken") || sessionStorage.getItem("token") || sessionStorage.getItem("accessToken") || "");
    expect(token.length).toBeGreaterThan(20);
  });

  /**
   * Test Case: TC-AUTH-002 - Đăng nhập thành công bằng tài khoản MANAGER đang hoạt động với thông tin đúng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mở hệ thống tại màn hình Đăng nhập. | 2. Nhập tên đăng nhập "manager" và mật khẩu "123456" (tài khoản vai trò "MANAGER" đang hoạt động). | 3. Nhấn nút Đăng nhập. | 4. Kiểm tra Access Token và màn hình điều hướng.
   * Kết quả mong đợi: Xác thực thành công; hệ thống cấp Access Token hợp lệ và điều hướng vào giao diện chức năng của MANAGER.
   */
  test("TC-AUTH-002: Đăng nhập thành công bằng tài khoản MANAGER đang hoạt động với thông tin đúng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.MANAGER.username, CREDENTIALS.MANAGER.password);
    await expect(page).toHaveURL(/\/dashboard/);
  });

  /**
   * Test Case: TC-AUTH-003 - Đăng nhập thành công bằng tài khoản RECEPTIONIST đang hoạt động với thông tin đúng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mở hệ thống tại màn hình Đăng nhập. | 2. Nhập tên đăng nhập "receptionist" và mật khẩu "123456" (tài khoản vai trò "RECEPTIONIST" đang hoạt động). | 3. Nhấn nút Đăng nhập. | 4. Kiểm tra Access Token và màn hình điều hướng.
   * Kết quả mong đợi: Xác thực thành công; hệ thống cấp Access Token hợp lệ và điều hướng vào giao diện lễ tân.
   */
  test("TC-AUTH-003: Đăng nhập thành công bằng tài khoản RECEPTIONIST đang hoạt động với thông tin đúng", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await expect(page).toHaveURL(/\/dashboard/);
  });

  /**
   * Test Case: TC-AUTH-004 - Đăng nhập với tên đăng nhập hợp lệ có khoảng trắng ở đầu hoặc cuối
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mở hệ thống tại màn hình Đăng nhập. | 2. Nhập tên đăng nhập "  receptionist  " (có khoảng trắng đầu/cuối) và mật khẩu "123456". | 3. Nhấn nút Đăng nhập.
   * Kết quả mong đợi: Hệ thống loại bỏ khoảng trắng đầu/cuối trước khi đối chiếu, xác thực thành công và điều hướng đúng vai trò.
   */
  test("TC-AUTH-004: Đăng nhập với tên đăng nhập hợp lệ có khoảng trắng ở đầu hoặc cuối", async ({ page }) => {
    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill(`  ${CREDENTIALS.RECEPTIONIST.username}  `);
    await page.locator("#password").fill(CREDENTIALS.RECEPTIONIST.password);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL(/\/dashboard/, { timeout: 10_000 });
  });

  /**
   * Test Case: TC-AUTH-006 - Để trống tên đăng nhập trên màn hình Đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mở màn hình Đăng nhập. | 2. Để trống ô Tên đăng nhập "" và nhập mật khẩu "123456". | 3. Nhấn nút Đăng nhập.
   * Kết quả mong đợi: Giao diện hiển thị thông báo yêu cầu nhập tên đăng nhập và không gửi yêu cầu lên API đăng nhập.
   */
  test("TC-AUTH-006: Để trống tên đăng nhập trên màn hình Đăng nhập", async ({ page }) => {
    let apiCalled = false;
    await page.route("**/api/auth/login", (route) => { apiCalled = true; route.continue(); });
    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill("");
    await page.locator("#password").fill("123456");
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/login/);
    expect(apiCalled).toBe(false);
  });

  /**
   * Test Case: TC-AUTH-007 - Để trống mật khẩu trên màn hình Đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mở màn hình Đăng nhập. | 2. Nhập tên đăng nhập "admin" và để trống ô Mật khẩu "". | 3. Nhấn nút Đăng nhập.
   * Kết quả mong đợi: Giao diện hiển thị thông báo yêu cầu nhập mật khẩu và không gửi yêu cầu lên API đăng nhập.
   */
  test("TC-AUTH-007: Để trống mật khẩu trên màn hình Đăng nhập", async ({ page }) => {
    let apiCalled = false;
    await page.route("**/api/auth/login", (route) => { apiCalled = true; route.continue(); });
    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill("admin");
    await page.locator("#password").fill("");
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/login/);
    expect(apiCalled).toBe(false);
  });

  /**
   * Test Case: TC-AUTH-020 - Đăng nhập với tên đăng nhập không tồn tại trong hệ thống
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mở màn hình Đăng nhập. | 2. Nhập tên đăng nhập "khongtontai" và mật khẩu "Pass@123". | 3. Nhấn nút Đăng nhập.
   * Kết quả mong đợi: Hệ thống trả về 401 Unauthorized với thông báo chung sai tên đăng nhập hoặc mật khẩu; không cấp Access Token.
   */
  test("TC-AUTH-020: Đăng nhập với tên đăng nhập không tồn tại trong hệ thống", async ({ page }) => {
    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill("khongtontai_ui");
    await page.locator("#password").fill("Pass@123");
    const [res] = await Promise.all([page.waitForResponse((r) => r.url().includes("/api/auth/login")), page.locator('button[type="submit"]').click()]);
    expect(res.status()).toBe(401);
    await expect(page).toHaveURL(/\/login/);
  });

  /**
   * Test Case: TC-AUTH-021 - Đăng nhập đúng tên đăng nhập nhưng nhập sai mật khẩu
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mở màn hình Đăng nhập. | 2. Nhập tên đăng nhập "admin" và mật khẩu sai "SaiMatKhau@123". | 3. Nhấn nút Đăng nhập.
   * Kết quả mong đợi: Hệ thống trả về 401 Unauthorized với thông báo chung sai tên đăng nhập hoặc mật khẩu; không cấp Access Token.
   */
  test("TC-AUTH-021: Đăng nhập đúng tên đăng nhập nhưng nhập sai mật khẩu", async ({ page }) => {
    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill("admin");
    await page.locator("#password").fill("SaiMatKhau@123");
    const [res] = await Promise.all([page.waitForResponse((r) => r.url().includes("/api/auth/login")), page.locator('button[type="submit"]').click()]);
    expect(res.status()).toBe(401);
    await expect(page).toHaveURL(/\/login/);
  });

  /**
   * Test Case: TC-AUTH-022 - Đăng nhập bằng tài khoản đã bị khóa nhưng nhập đúng tên đăng nhập và mật khẩu
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mở màn hình Đăng nhập (với tài khoản "letan06" đang có trạng thái isActive = "false"). | 2. Nhập tên đăng nhập "letan06" và mật khẩu "123456". | 3. Nhấn nút Đăng nhập.
   * Kết quả mong đợi: Hệ thống từ chối với mã 403 Forbidden và thông báo tài khoản đã bị vô hiệu hóa; không cấp Access Token.
   */
  test("TC-AUTH-022: Đăng nhập bằng tài khoản đã bị khóa nhưng nhập đúng tên đăng nhập và mật khẩu", async ({ page, request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { isActive: false } });
    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill(acc.username);
    await page.locator("#password").fill("MatKhau@123");
    const [res] = await Promise.all([page.waitForResponse((r) => r.url().includes("/api/auth/login")), page.locator('button[type="submit"]').click()]);
    expect(res.status()).toBe(403);
    await expect(page).toHaveURL(/\/login/);
  });

  /**
   * Test Case: TC-AUTH-023 - Đăng nhập bằng tài khoản đã bị khóa đồng thời nhập sai mật khẩu
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mở màn hình Đăng nhập (với tài khoản "letan06" đang có trạng thái isActive = "false"). | 2. Nhập tên đăng nhập "letan06" và mật khẩu sai "SaiMatKhau@123". | 3. Nhấn nút Đăng nhập.
   * Kết quả mong đợi: Hệ thống trả về 401 Unauthorized với thông báo chung sai thông tin đăng nhập, không làm lộ trạng thái bị khóa.
   */
  test("TC-AUTH-023: Đăng nhập bằng tài khoản đã bị khóa đồng thời nhập sai mật khẩu", async ({ page, request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { isActive: false } });
    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill(acc.username);
    await page.locator("#password").fill("SaiMatKhau@123");
    const [res] = await Promise.all([page.waitForResponse((r) => r.url().includes("/api/auth/login")), page.locator('button[type="submit"]').click()]);
    expect(res.status()).toBe(401);
    await expect(page).toHaveURL(/\/login/);
  });

  /**
   * Test Case: TC-AUTH-028 - Xảy ra lỗi kết nối cơ sở dữ liệu trong quá trình xử lý đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Ngắt tạm thời kết nối cơ sở dữ liệu PostgreSQL (hoặc mô phỏng lỗi DB nội bộ). | 2. Mở màn hình Đăng nhập, nhập "admin" và mật khẩu "123456" rồi nhấn Đăng nhập.
   * Kết quả mong đợi: Hệ thống trả về 500 Internal Server Error với thông báo lỗi an toàn, không tiết lộ cấu hình hay thông tin nội bộ.
   */
  test("TC-AUTH-028: Xảy ra lỗi kết nối cơ sở dữ liệu trong quá trình xử lý đăng nhập", async ({ page }) => {
    await page.route("**/api/auth/login", (route) => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ status: 500, message: "Lỗi hệ thống nội bộ" }) }));
    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill("admin");
    await page.locator("#password").fill("123456");
    await page.locator('button[type="submit"]').click();
    await expect(page.getByText(/Lỗi hệ thống|Không thể kết nối|thử lại/i).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/NullPointerException|SQLException/i);
  });

  /**
   * Test Case: TC-AUTH-029 - Người dùng đang đăng nhập chọn chức năng Đăng xuất
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập thành công vào hệ thống với "receptionist" / "123456". | 2. Nhấn chọn chức năng Đăng xuất trên giao diện. | 3. Quan sát màn hình điều hướng và dữ liệu phiên ("accessToken") phía trình duyệt.
   * Kết quả mong đợi: Thông tin xác thực lưu phía trình duyệt bị xóa sạch; hệ thống chuyển về màn hình đăng nhập và thông báo đăng xuất thành công.
   */
  test("TC-AUTH-029: Người dùng đang đăng nhập chọn chức năng Đăng xuất", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await logoutViaUI(page);
    await expect(page).toHaveURL(/\/login/);
    const stored = await page.evaluate(() => localStorage.getItem("token") || localStorage.getItem("accessToken") || sessionStorage.getItem("token") || sessionStorage.getItem("accessToken"));
    expect(stored).toBeNull();
  });

  /**
   * Test Case: TC-AUTH-030 - Sau khi đăng xuất, nhấn nút Quay lại trên trình duyệt hoặc truy cập trực tiếp đường dẫn nội bộ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Thực hiện đăng xuất thành công từ tài khoản "receptionist". | 2. Nhấn nút Back của trình duyệt hoặc nhập trực tiếp URL "/rooms".
   * Kết quả mong đợi: Hệ thống không cho truy cập dữ liệu bảo vệ và tự động điều hướng về màn hình đăng nhập.
   */
  test("TC-AUTH-030: Sau khi đăng xuất, nhấn nút Quay lại trên trình duyệt hoặc truy cập trực tiếp đường dẫn nội bộ", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await logoutViaUI(page);
    await page.goBack();
    await page.goto(ROUTES.ROOMS);
    await expect(page).toHaveURL(/\/login/);
  });

  /**
   * Test Case: TC-AUTH-031 - Thực hiện thao tác Đăng xuất khi phiên đăng nhập đã hết hạn trước đó
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập thành công với "receptionist" / "123456" và chờ đến khi Access Token hết hạn. | 2. Nhấn chọn chức năng Đăng xuất trên giao diện hiện tại.
   * Kết quả mong đợi: Hệ thống xóa thông tin xác thực cũ phía trình duyệt và đưa người dùng về màn hình đăng nhập an toàn.
   */
  test("TC-AUTH-031: Thực hiện thao tác Đăng xuất khi phiên đăng nhập đã hết hạn trước đó", async ({ page }) => {
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => { localStorage.setItem("accessToken", "expired.token.value"); localStorage.setItem("token", "expired.token.value"); });
    const avatarBtn = page.locator("header button").filter({ has: page.locator("img") }).first();
    if (await avatarBtn.isVisible().catch(() => false)) { await logoutViaUI(page); }
    await expect(page).toHaveURL(/\/login/, { timeout: 8_000 });
  });

  /**
   * Test Case: TC-AUTH-033 - Phát sinh lỗi kết nối trong quá trình gửi yêu cầu đăng xuất ở phía máy chủ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập thành công vào hệ thống với "receptionist" / "123456". | 2. Mô phỏng lỗi mạng/máy chủ khi gọi endpoint POST "/api/auth/logout". | 3. Nhấn chọn chức năng Đăng xuất.
   * Kết quả mong đợi: Hệ thống xử lý an toàn ngữ cảnh phiên phía trình duyệt theo chính sách bảo mật và không xác nhận sai trạng thái thu hồi.
   */
  test("TC-AUTH-033: Phát sinh lỗi kết nối trong quá trình gửi yêu cầu đăng xuất ở phía máy chủ", async ({ page }) => {
    await page.route("**/api/auth/logout", (route) => route.abort());
    await loginViaUI(page, CREDENTIALS.RECEPTIONIST.username, CREDENTIALS.RECEPTIONIST.password);
    await logoutViaUI(page);
    await expect(page).toHaveURL(/\/login/);
  });

});
