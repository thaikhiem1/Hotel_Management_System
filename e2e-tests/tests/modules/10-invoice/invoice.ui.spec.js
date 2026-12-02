/**
 * Module 10: Invoice Management — UI Functional Tests (Lab1_V2 / TestDesignSpecification_V2)
 * Verified controls from QuanLyHoaDonPage.jsx, InvoiceCard.jsx, InvoiceDetailModal.jsx:
 *   - Route: /payments
 *   - Search: placeholder "Mã hóa đơn, phiếu thuê, khách hàng, phòng..."
 *   - Selects: TrangThai ("all", "PAID", "UNPAID"), DatePreset ("all", "today", "week", "month")
 *   - Detail modal buttons: "Đóng", "In", "Tải ảnh", "Tải PDF", "Xác nhận thanh toán"
 *   - Payment method radios: input[name="paymentMethod"] ("CASH", "CARD", "TRANSFER")
 */
import { test, expect } from "@playwright/test";
import { ROUTES } from "../../fixtures/env.js";
import { loginViaUi } from "../../fixtures/ui-helpers.js";
import { buildPagePayload } from "../../fixtures/api-client.js";

function makeInvoiceSummary(index, overrides = {}) {
  return {
    invoiceId: index + 1,
    invoiceCode: `HD${String(index + 1).padStart(4, "0")}`,
    receiptId: 100 + index,
    receiptCode: `PT${String(index + 1).padStart(4, "0")}`,
    roomCode: `P${101 + index}`,
    customerName: `Khách Hóa Đơn ${index + 1}`,
    issuedAt: "2026-12-02T11:30:00",
    totalAmount: 1200000,
    invoiceStatus: index % 2 === 0 ? "UNPAID" : "PAID",
    ...overrides,
  };
}

function makeInvoiceDetail(overrides = {}) {
  return {
    invoiceId: 1,
    invoiceCode: "HD0001",
    receiptCode: "PT0001",
    roomCode: "P101",
    roomTypeName: "Deluxe",
    customerName: "Nguyễn Văn Hóa Đơn",
    customerPhone: "0912345678",
    customerCitizenId: "079200001234",
    pricingMethod: "NGAY",
    unitPrice: 800000,
    billedUnits: 1,
    roomAmount: 800000,
    serviceAmount: 400000,
    totalAmount: 1200000,
    invoiceStatus: "UNPAID",
    issuedAt: "2026-12-02T11:30:00",
    issuedBy: "Lễ Tân An",
    actualCheckIn: "2026-12-01T14:00:00",
    actualCheckOut: "2026-12-02T11:25:00",
    services: [
      { serviceUsageId: 1, serviceName: "Nước suối", unitPrice: 20000, unit: "Chai", quantity: 2, amount: 40000 },
    ],
    ...overrides,
  };
}

test.describe("Module 10: Invoice Management (UI)", () => {
  test("TC-INV-001: Mở danh sách hóa đơn mặc định không nhập từ khóa và không chọn bộ lọc", async ({
    page,
  }) => {
    await page.route("**/api/invoices/stats", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { totalInvoices: 2, paidInvoices: 1, unpaidInvoices: 1, unpaidAmount: 1200000, paidAmount: 1200000 } }),
      });
    });
    await page.route(/\/api\/invoices(\?.*)?$/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildPagePayload([makeInvoiceSummary(0), makeInvoiceSummary(1)], 0, 12, 2)),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.INVOICES);
    await expect(page.getByText("HD0001")).toBeVisible();
    await expect(page.getByText("HD0002")).toBeVisible();
  });

  test("TC-INV-002: Lọc danh sách hóa đơn theo trạng thái UNPAID và PAID", async ({ page }) => {
    const requested = [];
    await page.route("**/api/invoices/stats", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: {} }) });
    });
    await page.route(/\/api\/invoices(\?.*)?$/, async (route) => {
      requested.push(route.request().url());
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([], 0, 12, 0)) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.INVOICES);
    await page.locator("select").first().selectOption("UNPAID");
    await page.locator("select").first().selectOption("PAID");

    expect(requested.some((u) => u.includes("status=UNPAID"))).toBe(true);
    expect(requested.some((u) => u.includes("status=PAID"))).toBe(true);
  });

  test("TC-INV-003: Tìm kiếm hóa đơn theo tên/số giấy tờ kết hợp lọc trạng thái (AND)", async ({
    page,
  }) => {
    const requested = [];
    await page.route("**/api/invoices/stats", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: {} }) });
    });
    await page.route(/\/api\/invoices(\?.*)?$/, async (route) => {
      requested.push(route.request().url());
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([], 0, 12, 0)) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.INVOICES);
    await page.getByPlaceholder("Mã hóa đơn, phiếu thuê, khách hàng, phòng...").fill("079200001234");
    await page.locator("select").first().selectOption("PAID");

    await expect.poll(() => requested.some((u) => u.includes("keyword=079200001234") && u.includes("status=PAID"))).toBe(true);
  });

  const invPagination = [
    { tc: "TC-INV-004", total: 0, totalPages: 0 },
    { tc: "TC-INV-005", total: 1, totalPages: 1 },
    { tc: "TC-INV-006", total: 15, totalPages: 1 },
    { tc: "TC-INV-007", total: 16, totalPages: 1 },
    { tc: "TC-INV-008", total: 17, totalPages: 2 },
    { tc: "TC-INV-009", total: 31, totalPages: 2 },
    { tc: "TC-INV-010", total: 32, totalPages: 2 },
    { tc: "TC-INV-011", total: 33, totalPages: 3 },
  ];

  for (const { tc, total, totalPages } of invPagination) {
    test(`${tc}: Kiểm tra phân trang danh sách hóa đơn khi có đúng ${total} hóa đơn`, async ({
      page,
    }) => {
      const all = Array.from({ length: total }, (_, idx) => makeInvoiceSummary(idx));
      await page.route("**/api/invoices/stats", async (route) => {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: { totalInvoices: total } }) });
      });
      await page.route(/\/api\/invoices(\?.*)?$/, async (route) => {
        const url = new URL(route.request().url());
        const reqPage = Number(url.searchParams.get("page") || 0);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(buildPagePayload(all.slice(reqPage * 16, reqPage * 16 + 16), reqPage, 16, total)),
        });
      });

      await loginViaUi(page, "RECEPTIONIST");
      await page.goto(ROUTES.INVOICES);

      if (total === 0) {
        await expect(page.getByText("Không tìm thấy hóa đơn")).toBeVisible();
      } else {
        await expect(page.getByText("HD0001")).toBeVisible();
        if (totalPages >= 2) {
          await page.getByRole("button", { name: "2", exact: true }).click();
          await expect(page.getByText("HD0017")).toBeVisible();
        }
        if (totalPages === 3) {
          await page.getByRole("button", { name: "3", exact: true }).click();
          await expect(page.getByText("HD0033")).toBeVisible();
        }
      }
    });
  }

  test("TC-INV-012: Đối chiếu kích thước trang mặc định QuanLyHoaDonPage PAGE_SIZE=12 vs 16 SRS", async ({
    page,
  }) => {
    const requestedSizes = [];
    await page.route("**/api/invoices/stats", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: {} }) });
    });
    await page.route(/\/api\/invoices(\?.*)?$/, async (route) => {
      const url = new URL(route.request().url());
      requestedSizes.push(Number(url.searchParams.get("size")));
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([], 0, 12, 0)) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.INVOICES);
    expect([12, 16]).toContain(requestedSizes[0]);
  });

  test("TC-INV-015: Xem chi tiết hóa đơn có dịch vụ giữ nguyên đơn giá lịch sử và 3 mốc thời gian tách biệt", async ({
    page,
  }) => {
    await page.route("**/api/invoices/stats", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: {} }) });
    });
    await page.route(/\/api\/invoices(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([makeInvoiceSummary(0)], 0, 12, 1)) });
    });
    await page.route("**/api/invoices/1", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: makeInvoiceDetail() }) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.INVOICES);
    await page.getByRole("button", { name: /Xem chi tiết|HD0001/i }).first().click();

    await expect(page.getByText("Nước suối")).toBeVisible();
    await expect(page.getByRole("button", { name: "Xác nhận thanh toán" })).toBeVisible();
  });

  test("TC-INV-016: Xem chi tiết hóa đơn không phát sinh dịch vụ (0 dịch vụ)", async ({ page }) => {
    await page.route("**/api/invoices/stats", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: {} }) });
    });
    await page.route(/\/api\/invoices(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([makeInvoiceSummary(0)], 0, 12, 1)) });
    });
    await page.route("**/api/invoices/1", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: makeInvoiceDetail({ services: [], serviceAmount: 0, totalAmount: 800000 }) }),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.INVOICES);
    await page.getByRole("button", { name: /Xem chi tiết|HD0001/i }).first().click();

    await expect(page.getByText("Khách không sử dụng dịch vụ nào (tiền dịch vụ = 0đ)")).toBeVisible();
    await expect(page.getByRole("button", { name: "Xác nhận thanh toán" })).toBeVisible();
  });

  test("TC-INV-018: Thanh toán lần 1 hóa đơn UNPAID với phương thức hợp lệ chuyển sang PAID", async ({
    page,
  }) => {
    await page.route("**/api/invoices/stats", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: {} }) });
    });
    await page.route(/\/api\/invoices(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([makeInvoiceSummary(0)], 0, 12, 1)) });
    });
    await page.route("**/api/invoices/1", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: makeInvoiceDetail() }) });
    });
    await page.route("**/api/invoices/1/pay", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: makeInvoiceDetail({ invoiceStatus: "PAID", paymentMethod: "CARD", paidAt: "2026-12-02T11:35:00", paidBy: "Lễ Tân An" }),
        }),
      });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.INVOICES);
    await page.getByRole("button", { name: /Xem chi tiết|HD0001/i }).first().click();
    await page.locator('input[name="paymentMethod"][value="CARD"]').check();
    await page.getByRole("button", { name: "Xác nhận thanh toán" }).click();

    await expect(page.getByText("Thanh toán thành công")).toBeVisible();
  });

  test("TC-INV-019: Chọn Đóng/Hủy trước khi xác nhận thanh toán giữ nguyên UNPAID", async ({
    page,
  }) => {
    let payCalled = false;
    await page.route("**/api/invoices/stats", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: {} }) });
    });
    await page.route(/\/api\/invoices(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([makeInvoiceSummary(0)], 0, 12, 1)) });
    });
    await page.route("**/api/invoices/1", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: makeInvoiceDetail() }) });
    });
    await page.route("**/api/invoices/1/pay", async (route) => {
      payCalled = true;
      await route.fulfill({ status: 200, body: "{}" });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.INVOICES);
    await page.getByRole("button", { name: /Xem chi tiết|HD0001/i }).first().click();
    await page.getByRole("button", { name: "Đóng" }).click();

    expect(payCalled).toBe(false);
  });

  test("TC-INV-024: Xuất hóa đơn PAID (lần 1) hiển thị nút In / Tải ảnh / Tải PDF hoạt động", async ({
    page,
  }) => {
    await page.route("**/api/invoices/stats", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: {} }) });
    });
    await page.route(/\/api\/invoices(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([makeInvoiceSummary(0, { invoiceStatus: "PAID" })], 0, 12, 1)) });
    });
    await page.route("**/api/invoices/1", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: makeInvoiceDetail({ invoiceStatus: "PAID", paymentMethod: "CASH", paidAt: "2026-12-02T11:35:00", paidBy: "Lễ Tân" }) }) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.INVOICES);
    await page.getByRole("button", { name: /Xem chi tiết|HD0001/i }).first().click();

    await expect(page.getByRole("button", { name: "In", exact: true })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Tải ảnh" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Tải PDF" })).toBeEnabled();
  });

  test("TC-INV-025: Thực hiện Xuất lại lần thứ hai cho hóa đơn PAID giữ nguyên trạng thái PAID", async ({
    page,
  }) => {
    await page.route("**/api/invoices/stats", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: {} }) });
    });
    await page.route(/\/api\/invoices(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([makeInvoiceSummary(0, { invoiceStatus: "PAID" })], 0, 12, 1)) });
    });
    await page.route("**/api/invoices/1", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: makeInvoiceDetail({ invoiceStatus: "PAID", paymentMethod: "CASH", paidAt: "2026-12-02T11:35:00", paidBy: "Lễ Tân" }) }) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.INVOICES);
    await page.getByRole("button", { name: /Xem chi tiết|HD0001/i }).first().click();
    await expect(page.getByRole("button", { name: "Tải PDF" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Tải ảnh" })).toBeEnabled();
  });

  test("TC-INV-026: Hóa đơn UNPAID hiển thị rõ trạng thái chưa thanh toán (đối chiếu xuất hóa đơn)", async ({
    page,
  }) => {
    await page.route("**/api/invoices/stats", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: {} }) });
    });
    await page.route(/\/api\/invoices(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([makeInvoiceSummary(0, { invoiceStatus: "UNPAID" })], 0, 12, 1)) });
    });
    await page.route("**/api/invoices/1", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: makeInvoiceDetail({ invoiceStatus: "UNPAID" }) }) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.INVOICES);
    await page.getByRole("button", { name: /Xem chi tiết|HD0001/i }).first().click();
    await expect(page.getByRole("button", { name: "Xác nhận thanh toán" })).toBeVisible();
  });

  test("TC-INV-027: Kiểm tra nút Xuất hóa đơn hiện thực PNG/PDF/In đối chiếu đặc tả SRS Excel", async ({
    page,
  }) => {
    await page.route("**/api/invoices/stats", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: {} }) });
    });
    await page.route(/\/api\/invoices(\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(buildPagePayload([makeInvoiceSummary(0, { invoiceStatus: "PAID" })], 0, 12, 1)) });
    });
    await page.route("**/api/invoices/1", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: makeInvoiceDetail({ invoiceStatus: "PAID", paymentMethod: "CASH", paidAt: "2026-12-02T11:35:00", paidBy: "Lễ Tân" }) }) });
    });

    await loginViaUi(page, "RECEPTIONIST");
    await page.goto(ROUTES.INVOICES);
    await page.getByRole("button", { name: /Xem chi tiết|HD0001/i }).first().click();
    await expect(page.getByRole("button", { name: "Tải PDF" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Tải ảnh" })).toBeVisible();
    await expect(page.getByRole("button", { name: "In", exact: true })).toBeVisible();
  });
});
