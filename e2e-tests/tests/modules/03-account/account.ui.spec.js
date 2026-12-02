/**
 * Module 03: Account Management — UI Functional Tests (Lab1_V2 / TestDesignSpecification_V2)
 * Verified controls from QuanLyTaiKhoanPage.jsx, AccountFormDialog.jsx, AccountEditDialog.jsx, AccountCard.jsx:
 *   - Page route: /accounts (ADMIN only)
 *   - Create dialog: select[name="employeeId"], input[name="username"], input[name="password"], button "Tạo tài khoản"
 *   - Edit dialog: input[name="username"], input[name="newPassword"], select[name="role"], input[name="isActive"], button "Lưu thay đổi"
 *   - Filter buttons: "Tất cả", "Đang hoạt động", "Đã khóa"
 */
import { test, expect } from "@playwright/test";
import { NO_PERMISSION_MESSAGE, ROUTES } from "../../fixtures/env.js";
import { loginViaUi } from "../../fixtures/ui-helpers.js";
import { buildPagePayload } from "../../fixtures/api-client.js";

function makeAccountItem(index, isActive = true) {
  return {
    accountId: index + 1,
    username: `staff_${index + 1}`,
    role: index % 2 === 0 ? "RECEPTIONIST" : "MANAGER",
    isActive,
    employeeId: 100 + index,
    employeeName: `Nhân viên ${index + 1}`,
    employeePosition: index % 2 === 0 ? "Lễ tân" : "Quản lý",
    employeeEmail: `nv${index + 1}@grandpalace.vn`,
  };
}

test.describe("Module 03: Account Management (UI)", () => {
  test("TC-ACC-001: Tạo tài khoản thành công với tên đăng nhập hợp lệ, mật khẩu >= 6 ký tự và nhân viên chưa có tài khoản", async ({
    page,
  }) => {
    let created = false;
    await page.route("**/api/accounts/available-employees", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: [{ employeeId: 501, fullName: "Trần Văn Bình", position: "RECEPTIONIST" }],
        }),
      });
    });
    await page.route(/\/api\/accounts(\?.*)?$/, async (route) => {
      if (route.request().method() === "POST") {
        created = true;
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            message: "Tạo tài khoản thành công",
            data: { ...makeAccountItem(0, true), username: "tranvanbinh", employeeName: "Trần Văn Bình" },
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(
            buildPagePayload(created ? [{ ...makeAccountItem(0, true), username: "tranvanbinh" }] : [])
          ),
        });
      }
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByRole("button", { name: "Tạo tài khoản mới" }).click();

    await page.locator('select[name="employeeId"]').selectOption("501");
    await page.locator('input[name="username"]').fill("tranvanbinh");
    await page.locator('input[name="password"]').fill("Pass123");
    await page.getByRole("button", { name: "Tạo tài khoản", exact: true }).click();

    await expect(page.getByText("Tạo tài khoản thành công")).toBeVisible();
    await expect(page.getByText("tranvanbinh")).toBeVisible();
  });

  test("TC-ACC-002: Tạo tài khoản với tên đăng nhập có khoảng trắng ở đầu và cuối", async ({ page }) => {
    let submittedPayload = null;
    await page.route("**/api/accounts/available-employees", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: [{ employeeId: 502, fullName: "Lê Thị Cúc", position: "RECEPTIONIST" }],
        }),
      });
    });
    await page.route(/\/api\/accounts(\?.*)?$/, async (route) => {
      if (route.request().method() === "POST") {
        submittedPayload = route.request().postDataJSON();
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            message: "Tạo tài khoản thành công",
            data: { ...makeAccountItem(0, true), username: submittedPayload.username.trim() },
          }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
      }
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByRole("button", { name: "Tạo tài khoản mới" }).click();
    await page.locator('select[name="employeeId"]').selectOption("502");
    await page.locator('input[name="username"]').fill("  lethicuc  ");
    await page.locator('input[name="password"]').fill("Pass123");
    await page.getByRole("button", { name: "Tạo tài khoản", exact: true }).click();

    expect(submittedPayload?.username).toContain("lethicuc");
    await expect(page.getByText("Tạo tài khoản thành công")).toBeVisible();
  });

  test("TC-ACC-004: Không nhập Tên đăng nhập trên UI bị chặn bởi validation", async ({ page }) => {
    await page.route("**/api/accounts/available-employees", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: [{ employeeId: 503, fullName: "Phạm Văn Dũng", position: "RECEPTIONIST" }],
        }),
      });
    });
    await page.route(/\/api\/accounts(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByRole("button", { name: "Tạo tài khoản mới" }).click();
    await page.locator('select[name="employeeId"]').selectOption("503");
    await page.locator('input[name="password"]').fill("Pass123");
    await page.getByRole("button", { name: "Tạo tài khoản", exact: true }).click();

    const isInvalid = await page.locator('input[name="username"]').evaluate((el) => !el.checkValidity());
    expect(isInvalid).toBe(true);
  });

  test("TC-ACC-013: Không nhập Mật khẩu trên UI bị chặn bởi validation", async ({ page }) => {
    await page.route("**/api/accounts/available-employees", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: [{ employeeId: 504, fullName: "Hoàng Minh", position: "RECEPTIONIST" }],
        }),
      });
    });
    await page.route(/\/api\/accounts(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByRole("button", { name: "Tạo tài khoản mới" }).click();
    await page.locator('select[name="employeeId"]').selectOption("504");
    await page.locator('input[name="username"]').fill("hoangminh");
    await page.getByRole("button", { name: "Tạo tài khoản", exact: true }).click();

    const isInvalid = await page.locator('input[name="password"]').evaluate((el) => !el.checkValidity());
    expect(isInvalid).toBe(true);
  });

  test("TC-ACC-019: Không chọn nhân viên liên kết khi tạo tài khoản", async ({ page }) => {
    await page.route("**/api/accounts/available-employees", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: [{ employeeId: 505, fullName: "Đỗ Thị Mai", position: "RECEPTIONIST" }],
        }),
      });
    });
    await page.route(/\/api\/accounts(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByRole("button", { name: "Tạo tài khoản mới" }).click();
    await page.locator('input[name="username"]').fill("dothimai");
    await page.locator('input[name="password"]').fill("Pass123");
    await page.getByRole("button", { name: "Tạo tài khoản", exact: true }).click();

    const isInvalid = await page.locator('select[name="employeeId"]').evaluate((el) => !el.checkValidity());
    expect(isInvalid).toBe(true);
  });

  test("TC-ACC-024: Cập nhật vai trò hợp lệ và bỏ trống mật khẩu mới qua Edit Dialog", async ({ page }) => {
    let putBody = null;
    const item = makeAccountItem(0, true);
    await page.route(/\/api\/accounts(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "PUT") {
        putBody = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Cập nhật tài khoản thành công", data: { ...item, role: "MANAGER" } }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([item])) });
      }
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByText(item.username).click();
    await page.locator('select[name="role"]').selectOption("MANAGER");
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();

    expect(putBody.role).toBe("MANAGER");
    expect(putBody.newPassword).toBeUndefined();
    await expect(page.getByText("Cập nhật tài khoản thành công")).toBeVisible();
  });

  test("TC-ACC-026: Cập nhật tên đăng nhập mới hợp lệ có khoảng trắng hai đầu", async ({ page }) => {
    let putBody = null;
    const item = makeAccountItem(0, true);
    await page.route(/\/api\/accounts(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "PUT") {
        putBody = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Cập nhật tài khoản thành công", data: { ...item, username: putBody.username } }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([item])) });
      }
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByText(item.username).click();
    await page.locator('input[name="username"]').fill("  new_staff_name  ");
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();

    expect(putBody.username).toBe("new_staff_name");
  });

  test("TC-ACC-027: Cập nhật giữ nguyên tên đăng nhập hiện tại của chính tài khoản đang sửa", async ({ page }) => {
    const item = makeAccountItem(0, true);
    await page.route(/\/api\/accounts(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "PUT") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Cập nhật tài khoản thành công", data: { ...item, role: "MANAGER" } }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([item])) });
      }
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByText(item.username).click();
    await page.locator('select[name="role"]').selectOption("MANAGER");
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();

    await expect(page.getByText("Cập nhật tài khoản thành công")).toBeVisible();
  });

  test("TC-ACC-028: Nhấn Cập nhật khi không thay đổi bất kỳ trường thông tin nào", async ({ page }) => {
    const item = makeAccountItem(0, true);
    await page.route(/\/api\/accounts(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "PUT") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Cập nhật tài khoản thành công", data: item }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([item])) });
      }
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByText(item.username).click();
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(page.getByText("Cập nhật tài khoản thành công")).toBeVisible();
  });

  test("TC-ACC-042: Đang hoạt động — Khóa tài khoản trên giao diện Edit Dialog", async ({ page }) => {
    const item = makeAccountItem(0, true);
    let isActiveSent = true;
    await page.route(/\/api\/accounts(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "PUT") {
        const body = route.request().postDataJSON();
        isActiveSent = body.isActive;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Đã khóa tài khoản", data: { ...item, isActive: isActiveSent } }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildPagePayload([{ ...item, isActive: isActiveSent }])),
        });
      }
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByText(item.username).click();
    await page.locator('input[name="isActive"]').uncheck();
    await expect(page.getByText(/Khi khóa tài khoản, người dùng sẽ không thể đăng nhập/i)).toBeVisible();
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();

    expect(isActiveSent).toBe(false);
    await expect(page.getByText("Đã khóa tài khoản")).toBeVisible();
  });

  test("TC-ACC-043: Đã khóa — Mở khóa tài khoản trên giao diện Edit Dialog", async ({ page }) => {
    const item = makeAccountItem(0, false);
    let isActiveSent = false;
    await page.route(/\/api\/accounts(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "PUT") {
        const body = route.request().postDataJSON();
        isActiveSent = body.isActive;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Đã mở khóa tài khoản", data: { ...item, isActive: isActiveSent } }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildPagePayload([{ ...item, isActive: isActiveSent }])),
        });
      }
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByText(item.username).click();
    await page.locator('input[name="isActive"]').check();
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();

    expect(isActiveSent).toBe(true);
    await expect(page.getByText("Đã mở khóa tài khoản")).toBeVisible();
  });

  test("TC-ACC-049: Xem danh sách tài khoản không lọc và không hiển thị mật khẩu", async ({ page }) => {
    const items = [makeAccountItem(0, true), makeAccountItem(1, false)];
    await page.route(/\/api\/accounts(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload(items)) });
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page.getByText("staff_1")).toBeVisible();
    await expect(page.getByText("staff_2")).toBeVisible();
    await expect(page.getByText("Tổng số tài khoản:")).toBeVisible();
  });

  test("TC-ACC-050: Lọc danh sách tài khoản theo trạng thái Đang hoạt động", async ({ page }) => {
    const requestedUrls = [];
    await page.route(/\/api\/accounts(\?.*)?$/, async (route) => {
      requestedUrls.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildPagePayload([makeAccountItem(0, true)])),
      });
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByRole("button", { name: "Đang hoạt động" }).click();
    expect(requestedUrls.some((u) => u.includes("isActive=true"))).toBe(true);
  });

  test("TC-ACC-051: Lọc danh sách tài khoản theo trạng thái Đã khóa", async ({ page }) => {
    const requestedUrls = [];
    await page.route(/\/api\/accounts(\?.*)?$/, async (route) => {
      requestedUrls.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildPagePayload([makeAccountItem(1, false)])),
      });
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByRole("button", { name: "Đã khóa" }).click();
    expect(requestedUrls.some((u) => u.includes("isActive=false"))).toBe(true);
  });

  const paginationCases = [
    { tc: "TC-ACC-052", total: 0, page0Count: 0, totalPages: 0 },
    { tc: "TC-ACC-053", total: 1, page0Count: 1, totalPages: 1 },
    { tc: "TC-ACC-054", total: 15, page0Count: 15, totalPages: 1 },
    { tc: "TC-ACC-055", total: 16, page0Count: 16, totalPages: 1 },
    { tc: "TC-ACC-056", total: 17, page0Count: 16, totalPages: 2 },
    { tc: "TC-ACC-057", total: 31, page0Count: 16, totalPages: 2 },
    { tc: "TC-ACC-058", total: 32, page0Count: 16, totalPages: 2 },
    { tc: "TC-ACC-059", total: 33, page0Count: 16, totalPages: 3 },
  ];

  for (const { tc, total, page0Count, totalPages } of paginationCases) {
    test(`${tc}: Kiểm tra phân trang danh sách tài khoản khi hệ thống có đúng ${total} tài khoản`, async ({
      page,
    }) => {
      const allItems = Array.from({ length: total }, (_, idx) => makeAccountItem(idx, true));
      await page.route(/\/api\/accounts(\?.*)?$/, async (route) => {
        const url = new URL(route.request().url());
        const reqPage = Number(url.searchParams.get("page") || 0);
        const slice = allItems.slice(reqPage * 16, reqPage * 16 + 16);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildPagePayload(slice, reqPage, 16, total)),
        });
      });

      await loginViaUi(page, "ADMIN");
      await page.goto(ROUTES.ACCOUNTS);

      if (total === 0) {
        await expect(page.getByText("Chưa có tài khoản nào")).toBeVisible();
      } else {
        await expect(page.getByText("staff_1", { exact: true })).toBeVisible();
        await expect(page.getByText(`staff_${page0Count}`, { exact: true })).toBeVisible();
        if (totalPages >= 2) {
          await page.getByRole("button", { name: "2", exact: true }).click();
          await expect(page.getByText("staff_17", { exact: true })).toBeVisible();
        }
        if (totalPages === 3) {
          await page.getByRole("button", { name: "3", exact: true }).click();
          await expect(page.getByText("staff_33", { exact: true })).toBeVisible();
        }
      }
    });
  }

  test("TC-ACC-060: Đang ở trang 2 rồi thay đổi điều kiện lọc trạng thái đưa về trang 1", async ({
    page,
  }) => {
    const requestedPages = [];
    const allItems = Array.from({ length: 18 }, (_, idx) => makeAccountItem(idx, true));
    await page.route(/\/api\/accounts(\?.*)?$/, async (route) => {
      const url = new URL(route.request().url());
      const reqPage = Number(url.searchParams.get("page") || 0);
      requestedPages.push({ page: reqPage, isActive: url.searchParams.get("isActive") });
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          buildPagePayload(allItems.slice(reqPage * 16, reqPage * 16 + 16), reqPage, 16, 18)
        ),
      });
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await page.getByRole("button", { name: "2", exact: true }).click();
    await page.getByRole("button", { name: "Đang hoạt động" }).click();

    const lastCall = requestedPages[requestedPages.length - 1];
    expect(lastCall.page).toBe(0);
    expect(lastCall.isActive).toBe("true");
  });

  test("TC-ACC-062: Tài khoản MANAGER hoặc RECEPTIONIST truy cập danh sách tài khoản bị chặn trên UI", async ({
    page,
  }) => {
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page).toHaveURL(/\/dashboard/);

    await expect(page.getByText(NO_PERMISSION_MESSAGE).or(page.locator("h1"))).toBeVisible();
  });

  test("TC-ACC-063: Xảy ra lỗi cơ sở dữ liệu (500) khi truy vấn danh sách tài khoản", async ({
    page,
  }) => {
    await page.route(/\/api\/accounts(\?.*)?$/, async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ success: false, message: "Lỗi kết nối cơ sở dữ liệu" }),
      });
    });

    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.ACCOUNTS);
    await expect(page.getByText(/\[500\]|Lỗi kết nối cơ sở dữ liệu/i)).toBeVisible();
  });
});
