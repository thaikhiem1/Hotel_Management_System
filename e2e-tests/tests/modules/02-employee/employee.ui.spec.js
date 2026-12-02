/**
 * Module 02: Employee Management — UI Functional Tests (Lab1_V2 / TestDesignSpecification_V2)
 * Verified controls from QuanLyNhanVienPage.jsx, EmployeeProfileDialog.jsx, HoSoCaNhanPage.jsx:
 *   - Routes: /employees (ADMIN/MANAGER), /profile (All roles)
 *   - Employee form fields: input[name="fullName"], select[name="position"], input[name="email"],
 *     input[name="phone"], input[name="citizenId"], input[name="dateOfBirth"],
 *     select[name="gender"], input[name="salary"], textarea[name="address"], input[name="isActive"]
 *   - Buttons: "Thêm nhân viên", "Chỉnh sửa", "Lưu thay đổi", "Tìm kiếm"
 *   - Profile Avatar: input[type="file"], "Thay đổi ảnh đại diện", "Lưu thay đổi", "Chọn ảnh khác", "Hủy"
 */
import { test, expect } from "@playwright/test";
import { CREDENTIALS, ROUTES } from "../../fixtures/env.js";
import { loginViaUi } from "../../fixtures/ui-helpers.js";
import { buildPagePayload } from "../../fixtures/api-client.js";
import { makeJpgBuffer, makePngBuffer } from "../../fixtures/test-data.js";

function makeEmpItem(index, overrides = {}) {
  return {
    employeeId: index + 1,
    fullName: `Nhân Viên ${index + 1}`,
    position: index % 2 === 0 ? "RECEPTIONIST" : "MANAGER",
    salary: 9000000,
    phone: `091100${String(index + 1).padStart(4, "0")}`,
    citizenId: `07910000${String(index + 1).padStart(4, "0")}`,
    dateOfBirth: "1995-04-12",
    gender: "Nam",
    address: "100 Nguyễn Huệ, Quận 1, TP.HCM",
    email: `nv${index + 1}@grandpalace.vn`,
    avatar: "/uploads/avatars/default-male.png",
    isActive: true,
    ...overrides,
  };
}

test.describe("Module 02: Employee Management (UI)", () => {
  test("TC-EMP-001: Thêm nhân viên thành công với đầy đủ thông tin hợp lệ và giới tính Nam", async ({
    page,
  }) => {
    let created = null;
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      if (route.request().method() === "POST") {
        created = route.request().postDataJSON();
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            message: "Thêm nhân viên thành công",
            data: makeEmpItem(0, { ...created, isActive: true, avatar: "/default/male.png" }),
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildPagePayload(created ? [makeEmpItem(0, created)] : [])),
        });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByRole("button", { name: "Thêm nhân viên" }).click();

    await page.locator('input[name="fullName"]').fill("Trần Quốc Bảo");
    await page.locator('select[name="position"]').selectOption("RECEPTIONIST");
    await page.locator('input[name="email"]').fill("bao.tran@grandpalace.vn");
    await page.locator('input[name="phone"]').fill("0912345678");
    await page.locator('input[name="citizenId"]').fill("079200001122");
    await page.locator('input[name="dateOfBirth"]').fill("1997-08-20");
    await page.locator('select[name="gender"]').selectOption("Nam");
    await page.locator('input[name="salary"]').fill("12000000");
    await page.locator('textarea[name="address"]').fill("25 Lê Lợi, Q1");
    await page.locator("form").getByRole("button", { name: "Thêm nhân viên" }).click();

    await expect(page.getByText("Thêm nhân viên thành công")).toBeVisible();
    await expect(page.getByText("Trần Quốc Bảo")).toBeVisible();
  });

  test("TC-EMP-002: Thêm nhân viên hợp lệ với giới tính Nữ gán avatar mặc định nữ", async ({
    page,
  }) => {
    let genderSent = null;
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      if (route.request().method() === "POST") {
        const body = route.request().postDataJSON();
        genderSent = body.gender;
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            message: "Thêm nhân viên thành công",
            data: makeEmpItem(0, { ...body, avatar: "/default/female.png" }),
          }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByRole("button", { name: "Thêm nhân viên" }).click();
    await page.locator('input[name="fullName"]').fill("Lê Thị Ngọc");
    await page.locator('input[name="email"]').fill("ngoc.le@grandpalace.vn");
    await page.locator('input[name="phone"]').fill("0912345679");
    await page.locator('input[name="citizenId"]').fill("079200001123");
    await page.locator('input[name="dateOfBirth"]').fill("1998-03-10");
    await page.locator('select[name="gender"]').selectOption("Nữ");
    await page.locator('input[name="salary"]').fill("9500000");
    await page.locator("form").getByRole("button", { name: "Thêm nhân viên" }).click();

    expect(genderSent).toBe("Nữ");
    await expect(page.getByText("Thêm nhân viên thành công")).toBeVisible();
  });

  test("TC-EMP-003: Thêm nhân viên hợp lệ với giới tính Khác", async ({ page }) => {
    let genderSent = null;
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      if (route.request().method() === "POST") {
        const body = route.request().postDataJSON();
        genderSent = body.gender;
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Thêm nhân viên thành công", data: makeEmpItem(0, body) }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByRole("button", { name: "Thêm nhân viên" }).click();
    await page.locator('input[name="fullName"]').fill("Alex Nguyen");
    await page.locator('input[name="email"]').fill("alex@grandpalace.vn");
    await page.locator('input[name="phone"]').fill("0912345680");
    await page.locator('input[name="citizenId"]').fill("079200001124");
    await page.locator('input[name="dateOfBirth"]').fill("1999-01-01");
    await page.locator('select[name="gender"]').selectOption("Khác");
    await page.locator('input[name="salary"]').fill("9000000");
    await page.locator("form").getByRole("button", { name: "Thêm nhân viên" }).click();

    expect(genderSent).toBe("Khác");
  });

  test("TC-EMP-004: Nhập họ tên, chức vụ và địa chỉ có khoảng trắng ở đầu và cuối", async ({
    page,
  }) => {
    let bodySent = null;
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      if (route.request().method() === "POST") {
        bodySent = route.request().postDataJSON();
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            message: "Thêm nhân viên thành công",
            data: makeEmpItem(0, {
              ...bodySent,
              fullName: bodySent.fullName.trim(),
              address: bodySent.address.trim(),
            }),
          }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByRole("button", { name: "Thêm nhân viên" }).click();
    await page.locator('input[name="fullName"]').fill("  Phạm Minh Tuấn  ");
    await page.locator('input[name="email"]').fill("tuan@grandpalace.vn");
    await page.locator('input[name="phone"]').fill("0912345681");
    await page.locator('input[name="citizenId"]').fill("079200001125");
    await page.locator('input[name="dateOfBirth"]').fill("1996-05-05");
    await page.locator('input[name="salary"]').fill("8500000");
    await page.locator('textarea[name="address"]').fill("  45 Hai Bà Trưng  ");
    await page.locator("form").getByRole("button", { name: "Thêm nhân viên" }).click();

    expect(bodySent.fullName.trim()).toBe("Phạm Minh Tuấn");
    expect(bodySent.address.trim()).toBe("45 Hai Bà Trưng");
  });

  test("TC-EMP-005: Thêm nhân viên khi để trống trường Địa chỉ (trường không bắt buộc)", async ({
    page,
  }) => {
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Thêm nhân viên thành công", data: makeEmpItem(0, { address: "" }) }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByRole("button", { name: "Thêm nhân viên" }).click();
    await page.locator('input[name="fullName"]').fill("Đặng Văn Hùng");
    await page.locator('input[name="email"]').fill("hung@grandpalace.vn");
    await page.locator('input[name="phone"]').fill("0912345682");
    await page.locator('input[name="citizenId"]').fill("079200001126");
    await page.locator('input[name="dateOfBirth"]').fill("1995-07-07");
    await page.locator('input[name="salary"]').fill("8000000");
    await page.locator("form").getByRole("button", { name: "Thêm nhân viên" }).click();

    await expect(page.getByText("Thêm nhân viên thành công")).toBeVisible();
  });

  test("TC-EMP-009: Không nhập Họ tên trên form bị validation chặn", async ({ page }) => {
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByRole("button", { name: "Thêm nhân viên" }).click();
    await page.locator("form").getByRole("button", { name: "Thêm nhân viên" }).click();
    await expect(page.getByText("Họ và tên không được để trống")).toBeVisible();
  });

  test("TC-EMP-027: Không nhập Mức lương trên form hiển thị lỗi bắt buộc", async ({ page }) => {
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByRole("button", { name: "Thêm nhân viên" }).click();
    await page.locator('input[name="fullName"]').fill("Nguyễn A");
    await page.locator("form").getByRole("button", { name: "Thêm nhân viên" }).click();
    await expect(page.locator('input[name="salary"]')).toBeVisible();
    await expect(page.locator("form p.text-error").first()).toBeVisible();
  });

  test("TC-EMP-035: Không nhập Số điện thoại trên form hiển thị lỗi bắt buộc", async ({ page }) => {
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByRole("button", { name: "Thêm nhân viên" }).click();
    await page.locator('input[name="fullName"]').fill("Nguyễn B");
    await page.locator("form").getByRole("button", { name: "Thêm nhân viên" }).click();
    await expect(page.locator("form p.text-error").first()).toBeVisible();
  });

  test("TC-EMP-042: Không nhập Số CCCD trên form hiển thị lỗi bắt buộc", async ({ page }) => {
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByRole("button", { name: "Thêm nhân viên" }).click();
    await page.locator('input[name="fullName"]').fill("Nguyễn C");
    await page.locator('input[name="phone"]').fill("0912345678");
    await page.locator("form").getByRole("button", { name: "Thêm nhân viên" }).click();
    await expect(page.locator("form p.text-error").first()).toBeVisible();
  });

  test("TC-EMP-049: Không nhập Email trên form hiển thị lỗi bắt buộc", async ({ page }) => {
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByRole("button", { name: "Thêm nhân viên" }).click();
    await page.locator('input[name="fullName"]').fill("Nguyễn D");
    await page.locator("form").getByRole("button", { name: "Thêm nhân viên" }).click();
    await expect(page.locator("form p.text-error").first()).toBeVisible();
  });

  test("TC-EMP-056: Không nhập Ngày sinh trên form hiển thị lỗi bắt buộc", async ({ page }) => {
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByRole("button", { name: "Thêm nhân viên" }).click();
    await page.locator('input[name="fullName"]').fill("Nguyễn E");
    await page.locator("form").getByRole("button", { name: "Thêm nhân viên" }).click();
    await expect(page.locator("form p.text-error").first()).toBeVisible();
  });

  test("TC-EMP-068: Cập nhật thông tin hợp lệ ở màn hình Chi tiết nhân viên", async ({ page }) => {
    const emp = makeEmpItem(0);
    await page.route(/\/api\/employees(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "PUT") {
        const body = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Cập nhật nhân viên thành công", data: { ...emp, ...body } }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([emp])) });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByText(emp.fullName).click();
    await page.getByRole("button", { name: "Chỉnh sửa" }).click();
    await expect(page.getByText("Ảnh đại diện chỉ được xem và không thể chỉnh sửa tại đây.")).toBeVisible();

    await page.locator('input[name="salary"]').fill("15000000");
    await page.locator('textarea[name="address"]').fill("Địa chỉ mới Q3");
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(page.getByText("Cập nhật nhân viên thành công")).toBeVisible();
  });

  test("TC-EMP-069: Cập nhật giữ nguyên SĐT, CCCD, Email hiện tại của chính nhân viên đang sửa", async ({
    page,
  }) => {
    const emp = makeEmpItem(0);
    await page.route(/\/api\/employees(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "PUT") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Cập nhật nhân viên thành công", data: emp }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([emp])) });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByText(emp.fullName).click();
    await page.getByRole("button", { name: "Chỉnh sửa" }).click();
    await page.locator('textarea[name="address"]').fill("Cập nhật địa chỉ giữ nguyên khóa duy nhất");
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(page.getByText("Cập nhật nhân viên thành công")).toBeVisible();
  });

  test("TC-EMP-072: Nhấn Cập nhật khi không thay đổi bất kỳ trường nào", async ({ page }) => {
    const emp = makeEmpItem(0);
    await page.route(/\/api\/employees(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "PUT") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Cập nhật nhân viên thành công", data: emp }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([emp])) });
      }
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByText(emp.fullName).click();
    await page.getByRole("button", { name: "Chỉnh sửa" }).click();
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(page.getByText("Cập nhật nhân viên thành công")).toBeVisible();
  });

  test("TC-EMP-102: ADMIN truy cập chức năng Xem hồ sơ cá nhân (Profile)", async ({ page }) => {
    await loginViaUi(page, "ADMIN");
    await page.goto(ROUTES.PROFILE);
    await expect(page.getByText("Thông tin cá nhân")).toBeVisible();
    await expect(page.getByText(`@${CREDENTIALS.ADMIN.username}`)).toBeVisible();
  });

  test("TC-EMP-103: MANAGER truy cập chức năng Xem hồ sơ cá nhân (Profile)", async ({ page }) => {
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.PROFILE);
    await expect(page.getByText("Thông tin cá nhân")).toBeVisible();
    await expect(page.getByText("Liên hệ và công việc")).toBeVisible();
  });

  test("TC-EMP-104: RECEPTIONIST truy cập chức năng Xem hồ sơ cá nhân (Profile)", async ({
    page,
  }) => {
    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.PROFILE);
    await expect(page.getByText("Thông tin cá nhân")).toBeVisible();
    await expect(page.getByRole("button", { name: /Thay đổi ảnh đại diện/i })).toBeVisible();
  });

  test("TC-EMP-107: Tài khoản thiếu liên kết hoặc lỗi DB khi tải Profile hiển thị lỗi và nút Thử lại", async ({
    page,
  }) => {
    await page.route("**/api/profile", async (route) => {
      await route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ success: false, message: "Không tìm thấy hồ sơ nhân viên" }),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.PROFILE);
    await expect(page.getByText(/Không tìm thấy hồ sơ nhân viên|Không thể tải hồ sơ/i)).toBeVisible();
    await expect(page.getByRole("button", { name: "Thử lại" })).toBeVisible();
  });

  test("TC-EMP-108: Tìm kiếm nhân viên theo họ tên (không phân biệt chữ hoa/thường)", async ({
    page,
  }) => {
    const seen = [];
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      seen.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildPagePayload([makeEmpItem(0, { fullName: "Nguyễn Văn An" })])),
      });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByPlaceholder("Tìm kiếm theo tên, email, SĐT, CCCD...").fill("nguyễn văn an");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();
    expect(seen.some((u) => u.includes("search="))).toBe(true);
    await expect(page.getByText("Nguyễn Văn An")).toBeVisible();
  });

  test("TC-EMP-109: Tìm kiếm nhân viên theo Số điện thoại", async ({ page }) => {
    const seen = [];
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      seen.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildPagePayload([makeEmpItem(0, { phone: "0987654321" })])),
      });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByPlaceholder("Tìm kiếm theo tên, email, SĐT, CCCD...").fill("0987654321");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();
    expect(seen.some((u) => u.includes("search=0987654321"))).toBe(true);
  });

  test("TC-EMP-110: Tìm kiếm nhân viên theo Số CCCD", async ({ page }) => {
    const seen = [];
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      seen.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildPagePayload([makeEmpItem(0, { citizenId: "079123456789" })])),
      });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByPlaceholder("Tìm kiếm theo tên, email, SĐT, CCCD...").fill("079123456789");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();
    expect(seen.some((u) => u.includes("search=079123456789"))).toBe(true);
  });

  test("TC-EMP-111: Tìm kiếm nhân viên theo Email", async ({ page }) => {
    const seen = [];
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      seen.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildPagePayload([makeEmpItem(0, { email: "An.Nguyen@grandpalace.vn" })])),
      });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByPlaceholder("Tìm kiếm theo tên, email, SĐT, CCCD...").fill("AN.NGUYEN@GRANDPALACE.VN");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();
    expect(seen.some((u) => u.includes("search=AN.NGUYEN"))).toBe(true);
  });

  test("TC-EMP-112: Nhập từ khóa tìm kiếm có khoảng trắng thừa ở đầu hoặc cuối", async ({ page }) => {
    const seen = [];
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      seen.push(route.request().url());
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByPlaceholder("Tìm kiếm theo tên, email, SĐT, CCCD...").fill("   Tuấn   ");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();
    expect(seen.some((u) => u.includes("search=Tu%E1%BA%A5n") || u.includes("search=Tu"))).toBe(true);
  });

  test("TC-EMP-113: Kết hợp từ khóa tìm kiếm với bộ lọc Chức vụ và Trạng thái hoạt động", async ({
    page,
  }) => {
    const seen = [];
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      seen.push(route.request().url());
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByPlaceholder("Tìm kiếm theo tên, email, SĐT, CCCD...").fill("Linh");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();
    await page.locator("select").nth(0).selectOption("working");
    await page.locator("select").nth(1).selectOption("RECEPTIONIST");
    expect(seen.some((u) => u.includes("isActive=true") && u.includes("position=RECEPTIONIST"))).toBe(true);
  });

  test("TC-EMP-114: Đang ở trang 2 của kết quả tìm kiếm cũ, nhập từ khóa tìm kiếm mới đưa về trang 1", async ({
    page,
  }) => {
    const items = Array.from({ length: 18 }, (_, i) => makeEmpItem(i));
    const seen = [];
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      const url = new URL(route.request().url());
      seen.push({ page: Number(url.searchParams.get("page") || 0), search: url.searchParams.get("search") });
      const p = Number(url.searchParams.get("page") || 0);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildPagePayload(items.slice(p * 16, p * 16 + 16), p, 16, 18)),
      });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByRole("button", { name: "2", exact: true }).click();
    await page.getByPlaceholder("Tìm kiếm theo tên, email, SĐT, CCCD...").fill("Từ khóa mới");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();

    const last = seen[seen.length - 1];
    expect(last.page).toBe(0);
  });

  test("TC-EMP-115: Nhập từ khóa tìm kiếm chỉ chứa khoảng trắng", async ({ page }) => {
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByPlaceholder("Tìm kiếm theo tên, email, SĐT, CCCD...").fill("    ");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();
    await expect(page.getByText("Không tìm thấy nhân viên")).toBeVisible();
  });

  test("TC-EMP-116: Tìm kiếm với từ khóa không khớp bất kỳ nhân viên nào hiển thị thông báo rỗng", async ({
    page,
  }) => {
    await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });
    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.EMPLOYEES);
    await page.getByPlaceholder("Tìm kiếm theo tên, email, SĐT, CCCD...").fill("XYZ_NOT_EXIST_999");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();
    await expect(page.getByText("Không tìm thấy nhân viên")).toBeVisible();
  });

  const empPagination = [
    { tc: "TC-EMP-119", total: 0, totalPages: 0 },
    { tc: "TC-EMP-120", total: 1, totalPages: 1 },
    { tc: "TC-EMP-121", total: 15, totalPages: 1 },
    { tc: "TC-EMP-122", total: 16, totalPages: 1 },
    { tc: "TC-EMP-123", total: 17, totalPages: 2 },
    { tc: "TC-EMP-124", total: 31, totalPages: 2 },
    { tc: "TC-EMP-125", total: 32, totalPages: 2 },
    { tc: "TC-EMP-126", total: 33, totalPages: 3 },
  ];

  for (const { tc, total, totalPages } of empPagination) {
    test(`${tc}: Kiểm tra phân trang danh sách nhân viên khi có đúng ${total} nhân viên`, async ({
      page,
    }) => {
      const all = Array.from({ length: total }, (_, idx) => makeEmpItem(idx));
      await page.route(/\/api\/employees(\?.*)?$/, async (route) => {
        const url = new URL(route.request().url());
        const reqPage = Number(url.searchParams.get("page") || 0);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildPagePayload(all.slice(reqPage * 16, reqPage * 16 + 16), reqPage, 16, total)),
        });
      });

      await loginViaUi(page, "MANAGER");
      await page.goto(ROUTES.EMPLOYEES);

      if (total === 0) {
        await expect(page.getByText("Không tìm thấy nhân viên")).toBeVisible();
      } else {
        await expect(page.getByText("Nhân Viên 1", { exact: true })).toBeVisible();
        if (totalPages >= 2) {
          await page.getByRole("button", { name: "2", exact: true }).click();
          await expect(page.getByText("Nhân Viên 17", { exact: true })).toBeVisible();
        }
        if (totalPages === 3) {
          await page.getByRole("button", { name: "3", exact: true }).click();
          await expect(page.getByText("Nhân Viên 33", { exact: true })).toBeVisible();
        }
      }
    });
  }

  test("TC-EMP-132: Tải lên tệp ảnh định dạng PNG hợp lệ 1 KB ở Hồ sơ cá nhân", async ({ page }) => {
    await page.route("**/api/profile", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: makeEmpItem(0, { username: "staff_a" }) }),
      });
    });
    await page.route("**/api/profile/avatar", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: makeEmpItem(0, { avatar: "/uploads/avatars/new-1kb.png", username: "staff_a" }),
        }),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.PROFILE);
    await page.locator('input[type="file"]').setInputFiles({
      name: "avatar.png",
      mimeType: "image/png",
      buffer: makePngBuffer(1024),
    });
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(page.getByText("Cập nhật ảnh đại diện thành công")).toBeVisible();
  });

  test("TC-EMP-133: Tài khoản dùng ảnh đại diện mặc định thực hiện cập nhật ảnh mới", async ({
    page,
  }) => {
    await page.route("**/api/profile", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: makeEmpItem(0, { avatar: "/default-male.png", username: "staff_def" }),
        }),
      });
    });
    await page.route("**/api/profile/avatar", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: makeEmpItem(0, { avatar: "/uploads/avatars/custom.jpg", username: "staff_def" }),
        }),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.PROFILE);
    await page.locator('input[type="file"]').setInputFiles({
      name: "custom.jpg",
      mimeType: "image/jpeg",
      buffer: makeJpgBuffer(2048),
    });
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(page.getByText("Cập nhật ảnh đại diện thành công")).toBeVisible();
  });

  test("TC-EMP-134: Tải lên ảnh hợp lệ có dung lượng 5 MB - 1 byte (5.242.879 byte, biên n-1)", async ({
    page,
  }) => {
    await page.route("**/api/profile/avatar", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: makeEmpItem(0, { avatar: "/uploads/avatars/5m-1.png" }) }),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.PROFILE);
    await page.locator('input[type="file"]').setInputFiles({
      name: "edge_minus_1.png",
      mimeType: "image/png",
      buffer: makePngBuffer(5 * 1024 * 1024 - 1),
    });
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(page.getByText("Cập nhật ảnh đại diện thành công")).toBeVisible();
  });

  test("TC-EMP-135: Tải lên ảnh hợp lệ có dung lượng đúng biên 5 MB (5.242.880 byte)", async ({
    page,
  }) => {
    await page.route("**/api/profile/avatar", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: makeEmpItem(0, { avatar: "/uploads/avatars/5m.png" }) }),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.PROFILE);
    await page.locator('input[type="file"]').setInputFiles({
      name: "exact_5mb.png",
      mimeType: "image/png",
      buffer: makePngBuffer(5 * 1024 * 1024),
    });
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(page.getByText("Cập nhật ảnh đại diện thành công")).toBeVisible();
  });

  test("TC-EMP-137: Tải lên ảnh có dung lượng 5 MB + 1 byte (5.242.881 byte, vượt biên n+1)", async ({
    page,
  }) => {
    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.PROFILE);
    await page.locator('input[type="file"]').setInputFiles({
      name: "over_5mb.png",
      mimeType: "image/png",
      buffer: makePngBuffer(5 * 1024 * 1024 + 1),
    });
    await expect(page.getByText(/Dung lượng ảnh không được vượt quá 5 MB/i)).toBeVisible();
  });

  test("TC-EMP-138: Tải lên tệp có phần mở rộng không được hỗ trợ (PDF/SVG/GIF/EXE)", async ({
    page,
  }) => {
    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.PROFILE);
    await page.locator('input[type="file"]').setInputFiles({
      name: "document.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4"),
    });
    await expect(page.getByText(/Chỉ chấp nhận tệp JPG, JPEG, PNG hoặc WEBP/i)).toBeVisible();
  });
});
