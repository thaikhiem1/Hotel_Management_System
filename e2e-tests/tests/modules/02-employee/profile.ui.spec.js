/**
 * Module 02: Hồ sơ cá nhân — UI Functional Tests (TASK-15, UC-EMP-003, UC-EMP-006)
 * Đối chiếu với HoSoCaNhanPage.jsx, utils/avatar.js, AuthContext.jsx.
 * API được mock bằng page.route nên chỉ cần frontend đang chạy, không đụng dữ liệu thật.
 */
import { test, expect } from "@playwright/test";
import { API_BASE, BACKEND_URL, ROUTES } from "../../fixtures/env.js";
import { seedAuthStorage, toastLocator } from "../../fixtures/ui-helpers.js";

const MAX_SIZE = 5 * 1024 * 1024;
const NEW_AVATAR = "/uploads/avatars/new-avatar.png";
const NEW_AVATAR_URL = `${BACKEND_URL}${NEW_AVATAR}`;

// Ảnh PNG 1x1 hợp lệ để trình duyệt hiển thị được ảnh xem trước
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

/** Tệp PNG được đệm thêm byte cho đúng `size` */
const pngOfSize = (size) => Buffer.concat([PNG, Buffer.alloc(size - PNG.length)]);

const imageFile = (overrides = {}) => ({
  name: "avatar.png",
  mimeType: "image/png",
  buffer: PNG,
  ...overrides,
});

const PROFILE = {
  employeeId: 1,
  username: "receptionist",
  role: "RECEPTIONIST",
  fullName: "Nguyễn Thị Lễ Tân",
  position: "RECEPTIONIST",
  phone: "0901234567",
  citizenId: "079096000001",
  dateOfBirth: "1996-05-15",
  gender: "Nữ",
  address: "123 Đường Lê Lợi, TP.HCM",
  email: "letan@grandpalace.vn",
  avatar: "/avatars/profileNu.jpg",
};

const AUTH_USER = {
  username: PROFILE.username,
  role: PROFILE.role,
  employee: {
    employeeId: PROFILE.employeeId,
    fullName: PROFILE.fullName,
    position: PROFILE.position,
    email: PROFILE.email,
    avatar: PROFILE.avatar,
  },
};

const json = (data, status = 200) => ({
  status,
  contentType: "application/json",
  body: JSON.stringify(status < 400 ? { success: true, data } : { success: false, message: data }),
});

/** Mock API, đăng nhập sẵn và mở trang hồ sơ. Trả về danh sách request upload đã gửi. */
async function openProfile(page, { uploadStatus = 200 } = {}) {
  const uploads = [];
  let avatar = PROFILE.avatar;

  await page.route(`${API_BASE}/auth/me`, (route) =>
    route.fulfill(json({ ...AUTH_USER, employee: { ...AUTH_USER.employee, avatar } }))
  );
  // Cố ý trả thêm lương để kiểm tra giao diện không hiển thị
  await page.route(`${API_BASE}/profile`, (route) =>
    route.fulfill(json({ ...PROFILE, avatar, salary: 12345678 }))
  );
  await page.route(`${API_BASE}/profile/avatar`, (route) => {
    // Bỏ qua preflight CORS
    if (route.request().method() !== "PUT") return route.fulfill({ status: 204 });
    uploads.push(route.request());
    if (uploadStatus >= 400) return route.fulfill(json("Cập nhật ảnh đại diện thất bại", uploadStatus));
    avatar = NEW_AVATAR;
    return route.fulfill(json({ ...PROFILE, avatar }));
  });
  await page.route(NEW_AVATAR_URL, (route) => route.fulfill({ contentType: "image/png", body: PNG }));

  await seedAuthStorage(page, "mock.jwt.token", AUTH_USER);
  await page.goto(ROUTES.PROFILE);
  await expect(page.getByRole("heading", { name: PROFILE.fullName })).toBeVisible();

  return uploads;
}

const pageAvatar = (page) => page.getByAltText(`Ảnh đại diện ${PROFILE.fullName}`);
const headerAvatar = (page) => page.locator("header").getByAltText(PROFILE.fullName, { exact: true });
const fileInput = (page) => page.locator('input[type="file"]');
const saveButton = (page) => page.getByRole("button", { name: "Lưu thay đổi" });

test.describe("Module 02: Hồ sơ cá nhân (UI)", () => {
  test("TC-PROFILE-001: Hiển thị thông tin chỉ đọc và không hiển thị lương", async ({ page }) => {
    await openProfile(page);
    const main = page.locator("main");

    for (const text of [PROFILE.citizenId, PROFILE.phone, PROFILE.email, PROFILE.address, "15/05/1996"]) {
      await expect(main.getByText(text)).toBeVisible();
    }
    await expect(main.locator('input:not([type="file"]), textarea, select')).toHaveCount(0);
    await expect(main).not.toContainText(/lương|12[.,]?345[.,]?678/i);
  });

  test("TC-PROFILE-002: Chọn ảnh hợp lệ chỉ xem trước, chưa upload cho tới khi lưu", async ({ page }) => {
    const uploads = await openProfile(page);

    await fileInput(page).setInputFiles(imageFile());

    await expect(pageAvatar(page)).toHaveAttribute("src", /^blob:/);
    await expect(saveButton(page)).toBeVisible();
    await expect(headerAvatar(page)).toHaveAttribute("src", PROFILE.avatar);
    expect(uploads).toHaveLength(0);
  });

  test("TC-PROFILE-003: Hủy xem trước giữ nguyên ảnh hiện tại", async ({ page }) => {
    const uploads = await openProfile(page);

    await fileInput(page).setInputFiles(imageFile());
    await page.getByRole("button", { name: "Hủy" }).click();

    await expect(pageAvatar(page)).toHaveAttribute("src", PROFILE.avatar);
    await expect(saveButton(page)).toHaveCount(0);
    expect(uploads).toHaveLength(0);
  });

  for (const { name, mimeType } of [
    { name: "avatar.jpg", mimeType: "image/jpeg" },
    { name: "avatar.webp", mimeType: "image/webp" },
  ]) {
    test(`TC-PROFILE-004: Chấp nhận tệp ${mimeType}`, async ({ page }) => {
      await openProfile(page);
      await fileInput(page).setInputFiles(imageFile({ name, mimeType }));
      await expect(saveButton(page)).toBeVisible();
    });
  }

  test("TC-PROFILE-005: Từ chối định dạng không được hỗ trợ", async ({ page }) => {
    const uploads = await openProfile(page);

    await fileInput(page).setInputFiles(imageFile({ name: "avatar.gif", mimeType: "image/gif" }));

    await expect(toastLocator(page, "Chỉ chấp nhận tệp JPG, JPEG, PNG hoặc WEBP.")).toBeVisible();
    await expect(saveButton(page)).toHaveCount(0);
    await expect(pageAvatar(page)).toHaveAttribute("src", PROFILE.avatar);
    expect(uploads).toHaveLength(0);
  });

  test("TC-PROFILE-006: Chấp nhận ảnh đúng 5 MB", async ({ page }) => {
    await openProfile(page);
    await fileInput(page).setInputFiles(imageFile({ buffer: pngOfSize(MAX_SIZE) }));
    await expect(saveButton(page)).toBeVisible();
  });

  test("TC-PROFILE-007: Từ chối ảnh lớn hơn 5 MB", async ({ page }) => {
    const uploads = await openProfile(page);

    await fileInput(page).setInputFiles(imageFile({ buffer: pngOfSize(MAX_SIZE + 1) }));

    await expect(toastLocator(page, "Dung lượng ảnh không được vượt quá 5 MB.")).toBeVisible();
    await expect(saveButton(page)).toHaveCount(0);
    expect(uploads).toHaveLength(0);
  });

  test("TC-PROFILE-008: Lưu thành công cập nhật avatar trên trang, header và phiên đăng nhập", async ({
    page,
  }) => {
    const uploads = await openProfile(page);

    await fileInput(page).setInputFiles(imageFile());
    await saveButton(page).click();

    await expect(toastLocator(page, "Cập nhật ảnh đại diện thành công")).toBeVisible();
    await expect(pageAvatar(page)).toHaveAttribute("src", NEW_AVATAR_URL);
    await expect(headerAvatar(page)).toHaveAttribute("src", NEW_AVATAR_URL);
    await expect(saveButton(page)).toHaveCount(0);
    expect(uploads).toHaveLength(1);

    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("authUser")));
    expect(stored.employee.avatar).toBe(NEW_AVATAR);
  });

  test("TC-PROFILE-009: Lưu thất bại giữ nguyên avatar và cho phép thử lại", async ({ page }) => {
    const uploads = await openProfile(page, { uploadStatus: 500 });

    await fileInput(page).setInputFiles(imageFile());
    await saveButton(page).click();

    await expect(toastLocator(page, "Cập nhật ảnh đại diện thất bại")).toBeVisible();
    await expect(saveButton(page)).toBeEnabled();
    await expect(headerAvatar(page)).toHaveAttribute("src", PROFILE.avatar);
    expect(uploads).toHaveLength(1);

    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("authUser")));
    expect(stored.employee.avatar).toBe(PROFILE.avatar);
  });
});
