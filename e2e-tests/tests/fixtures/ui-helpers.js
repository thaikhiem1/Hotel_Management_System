/**
 * Reusable Playwright UI Page Object helpers verified directly against
 * Hotel_Management_System/frontend/src components.
 */
import { expect } from "@playwright/test";
import { CREDENTIALS, FRONTEND_URL, ROUTES } from "./env.js";

/**
 * Performs real UI login via LoginForm (#username, #password, "Đăng Nhập Quản Trị").
 */
export async function loginViaUi(page, roleOrCreds = "ADMIN", { remember = true } = {}) {
  const creds =
    typeof roleOrCreds === "string" ? CREDENTIALS[roleOrCreds] : roleOrCreds;

  await page.goto(ROUTES.LOGIN);
  await page.locator("#username").fill(creds.username);
  await page.locator("#password").fill(creds.password);

  const rememberBox = page.locator("#rememberMe");
  if ((await rememberBox.isChecked()) !== remember) {
    await rememberBox.click();
  }

  await page.getByRole("button", { name: "Đăng Nhập Quản Trị" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 });
}

/**
 * Seeds auth directly into localStorage/sessionStorage for fast UI setup
 * after mocking or after API login.
 */
export async function seedAuthStorage(page, token, user, { remember = true } = {}) {
  await page.goto(FRONTEND_URL + ROUTES.LOGIN);
  await page.evaluate(
    ({ t, u, rem }) => {
      localStorage.clear();
      sessionStorage.clear();
      const store = rem ? localStorage : sessionStorage;
      store.setItem("accessToken", t);
      store.setItem("authUser", JSON.stringify(u));
    },
    { t: token, u: user, rem: remember }
  );
}

/**
 * Logs out via Sidebar button ("Đăng xuất").
 */
export async function logoutViaSidebar(page) {
  await page.locator("aside").getByRole("button", { name: /Đăng xuất/i }).click();
  await expect(page).toHaveURL(/\/login/);
}

/**
 * Clicks a navigation item in the Sidebar by visible label.
 */
export async function navigateViaSidebar(page, label) {
  await page.locator("aside nav").getByRole("link", { name: label }).click();
}

/**
 * Locates Toast notification container items rendered by Toast.jsx / ToastContainer.jsx.
 */
export function toastLocator(page, textMatcher) {
  const base = page.locator("div.fixed").filter({ hasText: textMatcher });
  return base.first();
}
