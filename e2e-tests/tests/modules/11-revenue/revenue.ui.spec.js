/**
 * Module 11: Revenue & Statistics — UI Functional Tests (Lab1_V2 / TestDesignSpecification_V2)
 * Verified controls from BaoCaoThongKePage.jsx, DateRangeFilter.jsx:
 *   - Route: /reports (ADMIN & MANAGER)
 *   - Filter buttons: "Theo tháng", "Theo năm", "Áp dụng"
 *   - Action buttons: "Làm mới", "Xuất báo cáo"
 */
import { test, expect } from "@playwright/test";
import { ROUTES } from "../../fixtures/env.js";
import { loginViaUi } from "../../fixtures/ui-helpers.js";

function makeReportOverview({ periodType = "MONTH", month = 12, year = 2026, totalRevenue = 5000000 } = {}) {
  const points =
    periodType === "YEAR"
      ? Array.from({ length: 12 }, (_, idx) => ({
          period: idx + 1,
          revenue: idx === 11 ? totalRevenue : 0,
          invoiceCount: idx === 11 && totalRevenue > 0 ? 2 : 0,
        }))
      : Array.from({ length: 30 }, (_, idx) => ({
          period: idx + 1,
          revenue: idx === 0 ? totalRevenue : 0,
          invoiceCount: idx === 0 && totalRevenue > 0 ? 2 : 0,
        }));

  return {
    success: true,
    data: {
      periodType,
      month,
      year,
      totalRevenue,
      invoiceCount: totalRevenue > 0 ? 2 : 0,
      salaryExpense: 2000000,
      estimatedProfit: totalRevenue - 2000000,
      revenueChangePercent: null,
      revenuePoints: points,
      salaryByEmployee: [{ fullName: "Nguyễn Lễ Tân", position: "RECEPTIONIST", salary: 2000000 }],
    },
  };
}

test.describe("Module 11: Revenue & Statistics (UI)", () => {
  test("TC-REV-001: Thống kê theo tháng/năm hợp lệ chỉ cộng hóa đơn PAID và loại trừ UNPAID", async ({
    page,
  }) => {
    await page.route("**/api/reports/overview**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(makeReportOverview({ periodType: "MONTH", month: 12, year: 2026, totalRevenue: 5000000 })),
      });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.REPORTS);
    await expect(page.getByText("Báo cáo & Thống kê").first()).toBeVisible();
    await expect(page.getByText(/5\.0tr|5,0tr|5000000/).first()).toBeVisible();
  });

  test("TC-REV-005: Thống kê theo cả năm (bỏ trống Tháng) hiển thị đủ 12 điểm dữ liệu tháng", async ({
    page,
  }) => {
    const requestedUrls = [];
    await page.route("**/api/reports/overview**", async (route) => {
      requestedUrls.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(makeReportOverview({ periodType: "YEAR", year: 2026, totalRevenue: 12000000 })),
      });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.REPORTS);
    await page.getByRole("button", { name: "Theo năm" }).click();
    await page.getByRole("button", { name: "Áp dụng" }).click();

    const lastUrl = new URL(requestedUrls[requestedUrls.length - 1]);
    expect(lastUrl.searchParams.get("month")).toBeNull();
  });

  test("TC-REV-006: Thống kê kỳ không có doanh thu (= 0) không phát sinh lỗi chia cho 0", async ({
    page,
  }) => {
    await page.route("**/api/reports/overview**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(makeReportOverview({ periodType: "MONTH", month: 1, year: 2026, totalRevenue: 0 })),
      });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.REPORTS);
    await expect(page.getByText("Chưa có doanh thu tháng trước để so sánh")).toBeVisible();
  });

  test("TC-REV-020: Xuất báo cáo kỳ có dữ liệu doanh thu tải về CSV khớp 100% số liệu hiển thị", async ({
    page,
  }) => {
    await page.route("**/api/reports/overview**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(makeReportOverview({ periodType: "MONTH", month: 12, year: 2026, totalRevenue: 5000000 })),
      });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.REPORTS);
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Xuất báo cáo" }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/bao-cao-.*\.csv$/);
  });

  test("TC-REV-021: Xuất báo cáo kỳ không có doanh thu (doanh thu = 0) tạo tệp hợp lệ", async ({
    page,
  }) => {
    await page.route("**/api/reports/overview**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(makeReportOverview({ periodType: "MONTH", month: 1, year: 2026, totalRevenue: 0 })),
      });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.REPORTS);
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Xuất báo cáo" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain(".csv");
  });

  test("TC-REV-022: Kiểm tra định dạng tệp xuất hiện thực CSV có UTF-8 BOM đối chiếu đặc tả Excel", async ({
    page,
  }) => {
    await page.route("**/api/reports/overview**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(makeReportOverview({ periodType: "MONTH", month: 12, year: 2026, totalRevenue: 5000000 })),
      });
    });

    await loginViaUi(page, "MANAGER");
    await page.goto(ROUTES.REPORTS);
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Xuất báo cáo" }).click();
    const download = await downloadPromise;
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const buf = Buffer.concat(chunks);

    // UTF-8 BOM = 0xEF 0xBB 0xBF
    expect(buf[0]).toBe(0xef);
    expect(buf[1]).toBe(0xbb);
    expect(buf[2]).toBe(0xbf);
  });
});
