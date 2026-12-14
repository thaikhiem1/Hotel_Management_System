/**
 * UI Playwright helpers khớp với components & pages trong frontend/src/.
 */
import { expect } from "@playwright/test";
import { CREDENTIALS, ROUTES } from "./env.js";

export async function loginViaUI(page, username = CREDENTIALS.MANAGER.username, password = CREDENTIALS.MANAGER.password) {
  await page.goto(ROUTES.LOGIN);
  await page.locator("#username").fill(username);
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/dashboard/, { timeout: 10_000 });
}

export async function logoutViaUI(page) {
  // Mở dropdown profile trên Header (nút có ảnh avatar + icon expand)
  const avatarBtn = page.locator("header button").filter({ has: page.locator("img") }).first();
  await avatarBtn.click();
  const logoutItem = page.getByRole("button", { name: /Đăng xuất/i }).or(page.locator("text=Đăng xuất")).first();
  await logoutItem.click();
  await page.waitForURL(/\/login/, { timeout: 8_000 });
}

export async function expectAnyToast(page, regex) {
  const toast = page.locator('[role="alert"], .toast, [class*="toast"], [class*="Toast"]').filter({ hasText: regex }).first();
  const textMatch = page.getByText(regex).first();
  await expect(toast.or(textMatch)).toBeVisible({ timeout: 6_000 });
}

export async function mockPageApi(page, urlPattern, content, totalElements, pageSize = 16, wrapped = true) {
  await page.route(urlPattern, async (route) => {
    const reqUrl = new URL(route.request().url());
    const p = Number(reqUrl.searchParams.get("page") || 0);
    const totalPages = totalElements === 0 ? 0 : Math.ceil(totalElements / pageSize);
    const start = p * pageSize;
    const end = Math.min(start + pageSize, totalElements);
    const slice = content.slice(start, end);
    const pageObj = {
      content: slice,
      pageable: { pageNumber: p, pageSize },
      totalElements,
      totalPages,
      size: pageSize,
      number: p,
      numberOfElements: slice.length,
      first: p === 0,
      last: p >= totalPages - 1,
      empty: slice.length === 0,
    };
    const body = wrapped ? { status: 200, message: "OK", data: pageObj } : pageObj;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });
}
