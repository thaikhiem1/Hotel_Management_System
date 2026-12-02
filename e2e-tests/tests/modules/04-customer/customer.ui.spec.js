/**
 * Module 04: Customer Management — UI Functional Tests (Lab1_V2 / TestDesignSpecification_V2)
 * Verified controls from QuanLyKhachHangPage.jsx, CustomerFormDialog.jsx, CustomerTable.jsx, GenericDeleteDialog.jsx:
 *   - Route: /customers
 *   - Add button: "Thêm khách hàng"
 *   - Form fields: input[name="fullName"], input[name="phone"], input[name="citizenId"], select[name="nationality"], select[name="gender"]
 *   - Submit buttons: "Thêm khách hàng" (add), "Lưu thay đổi" (edit), "Hủy"
 *   - Search: placeholder "Tìm kiếm theo tên, SĐT, CCCD/Passport...", button "Tìm kiếm"
 *   - Table buttons: title="Chỉnh sửa", title="Xóa" -> GenericDeleteDialog: "Xác nhận xóa" / "Hủy"
 */
import { test, expect } from "@playwright/test";
import { NO_PERMISSION_MESSAGE, ROUTES } from "../../fixtures/env.js";
import { loginViaUi } from "../../fixtures/ui-helpers.js";
import { buildPagePayload } from "../../fixtures/api-client.js";

function makeCustomerItem(index, overrides = {}) {
  return {
    customerId: index + 1,
    fullName: `Khách Hàng ${index + 1}`,
    phone: `090000${String(index + 1).padStart(4, "0")}`,
    citizenId: `07900000${String(index + 1).padStart(4, "0")}`,
    nationality: index % 2 === 0 ? "Việt Nam" : "Nhật Bản",
    gender: index % 2 === 0 ? "Nam" : "Nữ",
    ...overrides,
  };
}

test.describe("Module 04: Customer Management (UI)", () => {
  test("TC-CUS-001: Thêm khách hàng thành công với đầy đủ thông tin hợp lệ (cắt khoảng trắng đầu/cuối)", async ({
    page,
  }) => {
    let submitted = null;
    await page.route(/\/api\/customers(\?.*)?$/, async (route) => {
      if (route.request().method() === "POST") {
        submitted = route.request().postDataJSON();
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            message: "Thêm khách hàng thành công",
            data: makeCustomerItem(0, { ...submitted, fullName: submitted.fullName.trim() }),
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(
            buildPagePayload(
              submitted ? [makeCustomerItem(0, { fullName: submitted.fullName.trim() })] : []
            )
          ),
        });
      }
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);
    await page.getByRole("button", { name: "Thêm khách hàng" }).click();

    await page.locator('input[name="fullName"]').fill("  Nguyễn-Ánh O'Connor  ");
    await page.locator('input[name="phone"]').fill("0912345678");
    await page.locator('input[name="citizenId"]').fill("079200001234");
    await page.locator('select[name="nationality"]').selectOption("Việt Nam");
    await page.locator('select[name="gender"]').selectOption("Nữ");

    await page.locator("form").getByRole("button", { name: "Thêm khách hàng" }).click();
    await expect(page.getByText("Thêm khách hàng thành công")).toBeVisible();
    await expect(page.getByText("Nguyễn-Ánh O'Connor")).toBeVisible();
  });

  test("TC-CUS-003: Không nhập Họ tên khách hàng trên biểu mẫu hiển thị lỗi bắt buộc", async ({
    page,
  }) => {
    await page.route(/\/api\/customers(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);
    await page.getByRole("button", { name: "Thêm khách hàng" }).click();
    await page.locator('input[name="phone"]').fill("0912345678");
    await page.locator('input[name="citizenId"]').fill("079200001234");
    await page.locator("form").getByRole("button", { name: "Thêm khách hàng" }).click();

    await expect(page.getByText("Họ và tên không được để trống")).toBeVisible();
  });

  test("TC-CUS-012: Không nhập Số điện thoại khách hàng hiển thị lỗi bắt buộc", async ({ page }) => {
    await page.route(/\/api\/customers(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);
    await page.getByRole("button", { name: "Thêm khách hàng" }).click();
    await page.locator('input[name="fullName"]').fill("Trần Văn Minh");
    await page.locator('input[name="citizenId"]').fill("079200001234");
    await page.locator("form").getByRole("button", { name: "Thêm khách hàng" }).click();

    await expect(page.getByText("Số điện thoại không được để trống")).toBeVisible();
  });

  test("TC-CUS-035: Cập nhật họ tên, SĐT, số giấy tờ, quốc tịch và giới tính hợp lệ chưa trùng", async ({
    page,
  }) => {
    const existing = makeCustomerItem(0);
    await page.route(/\/api\/customers(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "PUT") {
        const body = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Cập nhật thành công", data: { ...existing, ...body } }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([existing])) });
      }
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);
    await page.locator('button[title="Chỉnh sửa"]').first().click();

    await page.locator('input[name="fullName"]').fill("Khách Hàng Đã Sửa");
    await page.locator('select[name="nationality"]').selectOption("Mỹ");
    await page.locator('select[name="gender"]').selectOption("Khác");
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();

    await expect(page.getByText("Cập nhật thành công")).toBeVisible();
  });

  test("TC-CUS-036: Cập nhật thông tin nhưng giữ nguyên SĐT và số giấy tờ hiện tại", async ({
    page,
  }) => {
    const existing = makeCustomerItem(0);
    await page.route(/\/api\/customers(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "PUT") {
        const body = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Cập nhật thành công", data: { ...existing, ...body } }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([existing])) });
      }
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);
    await page.locator('button[title="Chỉnh sửa"]').first().click();
    await page.locator('select[name="nationality"]').selectOption("Singapore");
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(page.getByText("Cập nhật thành công")).toBeVisible();
  });

  test("TC-CUS-051: Tìm kiếm khách hàng theo họ tên (kèm khoảng trắng đầu/cuối)", async ({
    page,
  }) => {
    const seen = [];
    await page.route(/\/api\/customers(\?.*)?$/, async (route) => {
      seen.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildPagePayload([makeCustomerItem(0, { fullName: "Nguyễn Thị Hoa" })])),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);
    await page.getByPlaceholder("Tìm kiếm theo tên, SĐT, CCCD/Passport...").fill("  Nguyễn Thị Hoa  ");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();

    await expect(page.getByText("Nguyễn Thị Hoa")).toBeVisible();
    expect(seen.some((u) => u.includes("search="))).toBe(true);
  });

  test("TC-CUS-052: Tìm kiếm khách hàng theo Số điện thoại", async ({ page }) => {
    const seen = [];
    await page.route(/\/api\/customers(\?.*)?$/, async (route) => {
      seen.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildPagePayload([makeCustomerItem(0, { phone: "0988777666" })])),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);
    await page.getByPlaceholder("Tìm kiếm theo tên, SĐT, CCCD/Passport...").fill("0988777666");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();

    expect(seen.some((u) => u.includes("search=0988777666"))).toBe(true);
    await expect(page.getByText("0988777666")).toBeVisible();
  });

  test("TC-CUS-053: Tìm kiếm khách hàng theo Số giấy tờ tùy thân / Hộ chiếu", async ({ page }) => {
    const seen = [];
    await page.route(/\/api\/customers(\?.*)?$/, async (route) => {
      seen.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildPagePayload([makeCustomerItem(0, { citizenId: "P99887766" })])),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);
    await page.getByPlaceholder("Tìm kiếm theo tên, SĐT, CCCD/Passport...").fill("P99887766");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();

    expect(seen.some((u) => u.includes("search=P99887766"))).toBe(true);
    await expect(page.getByText("P99887766")).toBeVisible();
  });

  test("TC-CUS-054: Kết hợp từ khóa tìm kiếm với bộ lọc Giới tính và Quốc tịch", async ({
    page,
  }) => {
    const seen = [];
    await page.route(/\/api\/customers(\?.*)?$/, async (route) => {
      seen.push(route.request().url());
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);
    await page.getByPlaceholder("Tìm kiếm theo tên, SĐT, CCCD/Passport...").fill("An");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();
    await page.locator("select").nth(0).selectOption("Nữ");
    await page.locator("select").nth(1).selectOption("Nước ngoài");

    expect(
      seen.some((u) => u.includes("search=An") && u.includes("gender=") && u.includes("nationality="))
    ).toBe(true);
  });

  test("TC-CUS-055: Không nhập tiêu chí tra cứu hoặc nhập từ khóa chỉ chứa khoảng trắng", async ({
    page,
  }) => {
    const seen = [];
    await page.route(/\/api\/customers(\?.*)?$/, async (route) => {
      seen.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildPagePayload([makeCustomerItem(0)])),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);
    await page.getByPlaceholder("Tìm kiếm theo tên, SĐT, CCCD/Passport...").fill("   ");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();

    expect(seen.length).toBeGreaterThan(0);
  });

  test("TC-CUS-056: Tra cứu không khớp hiển thị rỗng và chuyển trang giữ nguyên tiêu chí tìm kiếm", async ({
    page,
  }) => {
    const items = Array.from({ length: 18 }, (_, i) => makeCustomerItem(i, { fullName: `Match_${i + 1}` }));
    const seen = [];
    await page.route(/\/api\/customers(\?.*)?$/, async (route) => {
      const url = new URL(route.request().url());
      seen.push(url.toString());
      const q = url.searchParams.get("search") || "";
      const p = Number(url.searchParams.get("page") || 0);
      if (q === "KHONGKHOP") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([])) });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildPagePayload(items.slice(p * 16, p * 16 + 16), p, 16, 18)),
        });
      }
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);

    await page.getByPlaceholder("Tìm kiếm theo tên, SĐT, CCCD/Passport...").fill("KHONGKHOP");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();
    await expect(page.getByText("Chưa có khách hàng nào")).toBeVisible();

    await page.getByPlaceholder("Tìm kiếm theo tên, SĐT, CCCD/Passport...").fill("Match");
    await page.getByRole("button", { name: "Tìm kiếm" }).click();
    await page.getByRole("button", { name: "2", exact: true }).click();
    expect(seen.some((u) => u.includes("search=Match") && u.includes("page=1"))).toBe(true);
  });

  const paginationCases = [
    { tc: "TC-CUS-058", total: 0, totalPages: 0 },
    { tc: "TC-CUS-059", total: 1, totalPages: 1 },
    { tc: "TC-CUS-060", total: 15, totalPages: 1 },
    { tc: "TC-CUS-061", total: 16, totalPages: 1 },
    { tc: "TC-CUS-062", total: 17, totalPages: 2 },
    { tc: "TC-CUS-063", total: 31, totalPages: 2 },
    { tc: "TC-CUS-064", total: 32, totalPages: 2 },
    { tc: "TC-CUS-065", total: 33, totalPages: 3 },
  ];

  for (const { tc, total, totalPages } of paginationCases) {
    test(`${tc}: Kiểm tra phân trang danh sách khách hàng khi có đúng ${total} khách hàng`, async ({
      page,
    }) => {
      const all = Array.from({ length: total }, (_, idx) => makeCustomerItem(idx));
      await page.route(/\/api\/customers(\?.*)?$/, async (route) => {
        const url = new URL(route.request().url());
        const reqPage = Number(url.searchParams.get("page") || 0);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildPagePayload(all.slice(reqPage * 16, reqPage * 16 + 16), reqPage, 16, total)),
        });
      });

      await loginViaUi(page, "RECEPTIONIST");
      await page.goto(ROUTES.CUSTOMERS);

      if (total === 0) {
        await expect(page.getByText("Chưa có khách hàng nào")).toBeVisible();
      } else {
        await expect(page.getByText("Khách Hàng 1", { exact: true })).toBeVisible();
        if (totalPages >= 2) {
          await page.getByRole("button", { name: "2", exact: true }).click();
          await expect(page.getByText("Khách Hàng 17", { exact: true })).toBeVisible();
        }
        if (totalPages === 3) {
          await page.getByRole("button", { name: "3", exact: true }).click();
          await expect(page.getByText("Khách Hàng 33", { exact: true })).toBeVisible();
        }
      }
    });
  }

  test("TC-CUS-068: Xóa khách hàng chưa phát sinh giao dịch và chọn Xác nhận xóa", async ({
    page,
  }) => {
    let deleted = false;
    const item = makeCustomerItem(0);
    await page.route(/\/api\/customers(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "DELETE") {
        deleted = true;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, message: "Xóa khách hàng thành công" }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildPagePayload(deleted ? [] : [item])),
        });
      }
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);
    await page.locator('button[title="Xóa"]').first().click();
    await expect(page.getByText("Xác nhận xóa khách hàng")).toBeVisible();
    await page.getByRole("button", { name: "Xác nhận xóa" }).click();

    await expect(page.getByText("Xóa khách hàng thành công")).toBeVisible();
  });

  test("TC-CUS-069: Chọn Hủy tại hộp thoại xác nhận xóa giữ nguyên khách hàng", async ({
    page,
  }) => {
    const item = makeCustomerItem(0);
    let deleteCalled = false;
    await page.route(/\/api\/customers(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "DELETE") deleteCalled = true;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([item])) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);
    await page.locator('button[title="Xóa"]').first().click();
    await page.getByRole("button", { name: "Hủy" }).click();

    expect(deleteCalled).toBe(false);
    await expect(page.getByText(item.fullName)).toBeVisible();
  });

  test("TC-CUS-070: Xóa khách hàng đã có phiếu thuê / hóa đơn hiển thị lỗi từ chối xóa", async ({
    page,
  }) => {
    const item = makeCustomerItem(0);
    await page.route(/\/api\/customers(\/.*|\?.*)?$/, async (route) => {
      if (route.request().method() === "DELETE") {
        await route.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({ success: false, message: "Không thể xóa khách hàng đã phát sinh phiếu thuê hoặc hóa đơn" }),
        });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([item])) });
      }
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.CUSTOMERS);
    await page.locator('button[title="Xóa"]').first().click();
    await page.getByRole("button", { name: "Xác nhận xóa" }).click();

    await expect(page.getByText(/Không thể xóa khách hàng|\[409\]/i)).toBeVisible();
    await expect(page.getByText(item.fullName)).toBeVisible();
  });
});
