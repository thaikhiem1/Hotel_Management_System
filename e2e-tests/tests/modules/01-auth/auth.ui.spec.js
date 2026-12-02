/**
 * Module 01: Authentication — UI Functional Tests (Lab1_V2 / TestDesignSpecification_V2)
 * Verified controls from LoginForm.jsx, Sidebar.jsx, ProtectedRoute.jsx, AuthContext.jsx:
 *   - Inputs: #username, #password, #showPasswordCheck, #rememberMe
 *   - Button: "Đăng Nhập Quản Trị", Sidebar "Đăng xuất"
 */
import { test, expect } from "@playwright/test";
import { CREDENTIALS, ROUTES } from "../../fixtures/env.js";
import { loginViaUi, logoutViaSidebar, seedAuthStorage } from "../../fixtures/ui-helpers.js";

test.describe("Module 01: Authentication (UI)", () => {
  test("TC-AUTH-001: Đăng nhập thành công bằng tài khoản ADMIN đang hoạt động", async ({ page }) => {
    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill(CREDENTIALS.ADMIN.username);
    await page.locator("#password").fill(CREDENTIALS.ADMIN.password);

    const loginResPromise = page.waitForResponse(
      (res) => res.url().includes("/api/auth/login") && res.request().method() === "POST"
    );
    await page.getByRole("button", { name: "Đăng Nhập Quản Trị" }).click();
    const loginRes = await loginResPromise;

    expect(loginRes.status()).toBe(200);
    const body = await loginRes.json();
    const data = body?.data ?? body;
    expect(data.accessToken).toBeTruthy();
    expect(JSON.stringify(data.user)).not.toContain(CREDENTIALS.ADMIN.password);

    await expect(page.getByText(/Xin chào .* Đang chuyển hướng PMS\.\.\./)).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard/);

    const storedToken = await page.evaluate(
      () => localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken")
    );
    expect(storedToken).toBeTruthy();
  });

  test("TC-AUTH-002: Đăng nhập thành công bằng tài khoản MANAGER và hiển thị đúng menu vai trò", async ({
    page,
  }) => {
    await loginViaUi(page, "MANAGER");
    await expect(page.locator("aside nav").getByRole("link", { name: "Quản lý nhân viên" })).toBeVisible();
    await expect(page.locator("aside nav").getByRole("link", { name: "Báo cáo & Thống kê" })).toBeVisible();
    await expect(page.locator("aside nav").getByRole("link", { name: "Quản lý tài khoản" })).toHaveCount(0);
  });

  test("TC-AUTH-003: Đăng nhập thành công bằng tài khoản RECEPTIONIST và giới hạn menu lễ tân", async ({
    page,
  }) => {
    await loginViaUi(page, "RECEPTIONIST");
    await expect(page.locator("aside nav").getByRole("link", { name: "Đặt phòng" })).toBeVisible();
    await expect(page.locator("aside nav").getByRole("link", { name: "Quản lý khách hàng" })).toBeVisible();
    await expect(page.locator("aside nav").getByRole("link", { name: "Quản lý nhân viên" })).toHaveCount(0);
    await expect(page.locator("aside nav").getByRole("link", { name: "Quản lý tài khoản" })).toHaveCount(0);
    await expect(page.locator("aside nav").getByRole("link", { name: "Báo cáo & Thống kê" })).toHaveCount(0);
  });

  test("TC-AUTH-004: Đăng nhập với tên đăng nhập hợp lệ có khoảng trắng ở đầu hoặc cuối", async ({
    page,
  }) => {
    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill(`  ${CREDENTIALS.ADMIN.username}  `);
    await page.locator("#password").fill(CREDENTIALS.ADMIN.password);
    await page.getByRole("button", { name: "Đăng Nhập Quản Trị" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test("TC-AUTH-006: Để trống tên đăng nhập trên màn hình Đăng nhập không gửi API", async ({
    page,
  }) => {
    let loginApiCalled = false;
    await page.route("**/api/auth/login", () => {
      loginApiCalled = true;
    });

    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill("");
    await page.locator("#password").fill(CREDENTIALS.ADMIN.password);
    await page.getByRole("button", { name: "Đăng Nhập Quản Trị" }).click();

    const isInvalid = await page
      .locator("#username")
      .evaluate((el) => !el.checkValidity());
    expect(isInvalid).toBe(true);
    expect(loginApiCalled).toBe(false);
    await expect(page).toHaveURL(/\/login/);
  });

  test("TC-AUTH-007: Để trống mật khẩu trên màn hình Đăng nhập không gửi API", async ({
    page,
  }) => {
    let loginApiCalled = false;
    await page.route("**/api/auth/login", () => {
      loginApiCalled = true;
    });

    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill(CREDENTIALS.ADMIN.username);
    await page.locator("#password").fill("");
    await page.getByRole("button", { name: "Đăng Nhập Quản Trị" }).click();

    const isInvalid = await page
      .locator("#password")
      .evaluate((el) => !el.checkValidity());
    expect(isInvalid).toBe(true);
    expect(loginApiCalled).toBe(false);
    await expect(page).toHaveURL(/\/login/);
  });

  test("TC-AUTH-020: Đăng nhập với tên đăng nhập không tồn tại trong hệ thống", async ({
    page,
  }) => {
    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill(`khongtontai_${Date.now()}`);
    await page.locator("#password").fill("anypass123");

    const resPromise = page.waitForResponse((res) => res.url().includes("/api/auth/login"));
    await page.getByRole("button", { name: "Đăng Nhập Quản Trị" }).click();
    const res = await resPromise;

    expect(res.status()).toBe(401);
    await expect(page).toHaveURL(/\/login/);
    const token = await page.evaluate(() => localStorage.getItem("accessToken"));
    expect(token).toBeNull();
  });

  test("TC-AUTH-021: Đăng nhập đúng tên đăng nhập nhưng nhập sai mật khẩu", async ({ page }) => {
    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill(CREDENTIALS.ADMIN.username);
    await page.locator("#password").fill("wrong_password_123");

    const resPromise = page.waitForResponse((res) => res.url().includes("/api/auth/login"));
    await page.getByRole("button", { name: "Đăng Nhập Quản Trị" }).click();
    const res = await resPromise;

    expect(res.status()).toBe(401);
    await expect(page).toHaveURL(/\/login/);
  });

  test("TC-AUTH-022: Đăng nhập bằng tài khoản đã bị khóa nhưng nhập đúng mật khẩu", async ({
    page,
  }) => {
    await page.route("**/api/auth/login", async (route) => {
      await route.fulfill({
        status: 403,
        contentType: "application/json",
        body: JSON.stringify({
          success: false,
          message: "Tài khoản đã bị vô hiệu hóa",
        }),
      });
    });

    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill(CREDENTIALS.LOCKED.username);
    await page.locator("#password").fill(CREDENTIALS.LOCKED.password);
    await page.getByRole("button", { name: "Đăng Nhập Quản Trị" }).click();

    await expect(page.getByText(/vô hiệu hóa|bị khóa/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("TC-AUTH-023: Đăng nhập bằng tài khoản đã bị khóa đồng thời nhập sai mật khẩu không làm lộ trạng thái khóa", async ({
    page,
  }) => {
    await page.route("**/api/auth/login", async (route) => {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({
          success: false,
          message: "Tên đăng nhập hoặc mật khẩu không chính xác",
        }),
      });
    });

    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill(CREDENTIALS.LOCKED.username);
    await page.locator("#password").fill("wrong_pass_999");
    await page.getByRole("button", { name: "Đăng Nhập Quản Trị" }).click();

    await expect(page.getByText(/không chính xác|sai/i)).toBeVisible();
    await expect(page.getByText(/vô hiệu hóa|đã khóa/i)).toHaveCount(0);
  });

  test("TC-AUTH-028: Xảy ra lỗi kết nối cơ sở dữ liệu (500) trong quá trình xử lý đăng nhập", async ({
    page,
  }) => {
    await page.route("**/api/auth/login", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          success: false,
          message: "Lỗi hệ thống. Vui lòng thử lại sau.",
        }),
      });
    });

    await page.goto(ROUTES.LOGIN);
    await page.locator("#username").fill(CREDENTIALS.ADMIN.username);
    await page.locator("#password").fill(CREDENTIALS.ADMIN.password);
    await page.getByRole("button", { name: "Đăng Nhập Quản Trị" }).click();

    const alertBox = page.getByText(/Lỗi hệ thống|Không thể kết nối máy chủ/i);
    await expect(alertBox).toBeVisible();
    const content = await page.content();
    expect(content).not.toMatch(/jdbc:|SQLState|NullPointerException/i);
  });

  test("TC-AUTH-029: Người dùng đang đăng nhập chọn chức năng Đăng xuất", async ({ page }) => {
    await loginViaUi(page, "ADMIN");
    await logoutViaSidebar(page);

    const authState = await page.evaluate(() => ({
      lsToken: localStorage.getItem("accessToken"),
      lsUser: localStorage.getItem("authUser"),
      ssToken: sessionStorage.getItem("accessToken"),
      ssUser: sessionStorage.getItem("authUser"),
    }));
    expect(authState.lsToken).toBeNull();
    expect(authState.lsUser).toBeNull();
    expect(authState.ssToken).toBeNull();
    expect(authState.ssUser).toBeNull();
    await expect(page).toHaveURL(/\/login/);
  });

  test("TC-AUTH-030: Sau khi đăng xuất, truy cập trực tiếp đường dẫn nội bộ hoặc Quay lại bị chuyển về /login", async ({
    page,
  }) => {
    await loginViaUi(page, "ADMIN");
    await logoutViaSidebar(page);

    await page.goBack();
    await expect(page).toHaveURL(/\/login/);

    await page.goto(ROUTES.DASHBOARD);
    await expect(page).toHaveURL(/\/login/);
  });

  test("TC-AUTH-031: Thực hiện thao tác Đăng xuất khi phiên đăng nhập đã hết hạn trước đó", async ({
    page,
  }) => {
    const expiredUser = { username: CREDENTIALS.ADMIN.username, role: "ADMIN" };
    await seedAuthStorage(page, "expired.jwt.token", expiredUser);
    await page.goto(ROUTES.DASHBOARD);

    await logoutViaSidebar(page);
    const token = await page.evaluate(
      () => localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken")
    );
    expect(token).toBeNull();
    await expect(page).toHaveURL(/\/login/);
  });

  test("TC-AUTH-033: Phát sinh lỗi kết nối khi gửi yêu cầu đăng xuất vẫn xóa sạch ngữ cảnh phiên phía trình duyệt", async ({
    page,
  }) => {
    await page.route("**/api/auth/logout", async (route) => {
      await route.abort("failed");
    });

    await loginViaUi(page, "ADMIN");
    await logoutViaSidebar(page);

    const token = await page.evaluate(
      () => localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken")
    );
    expect(token).toBeNull();
    await expect(page).toHaveURL(/\/login/);
  });
});
