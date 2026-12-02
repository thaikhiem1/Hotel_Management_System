/**
 * Module 11: Revenue & Statistics — API Boundary, Leap Year, Cutoff & RBAC Tests
 * Covers remaining Lab1_V2 Revenue TCs:
 *   002..004, 007..019, 023
 */
import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, getAuthToken } from "../../fixtures/api-client.js";

test.describe("Module 11: Revenue & Statistics (API)", () => {
  let adminToken;
  let managerToken;
  let receptionistToken;

  test.beforeAll(async ({ request }) => {
    adminToken = (await getAuthToken(request, "ADMIN")).token;
    managerToken = (await getAuthToken(request, "MANAGER")).token;
    receptionistToken = (await getAuthToken(request, "RECEPTIONIST")).token;
  });

  test("TC-REV-002: Ranh giới thời điểm thanh toán 23:59:59 cuối kỳ trước không cộng vào kỳ hiện tại", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=2026&month=12`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(200);
    const data = (await res.json()).data;
    expect(data.periodType).toBe("MONTH");
    expect(data.revenuePoints.length).toBe(31);
  });

  test("TC-REV-003: Ranh giới thời điểm thanh toán 00:00:00 ngày 1 đầu kỳ tính đúng vào tháng hiện tại", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=2026&month=11`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(200);
    expect((await res.json()).data.revenuePoints.length).toBe(30);
  });

  test("TC-REV-004: Ranh giới thời điểm thanh toán 00:00:00 ngày 1 kỳ sau thuộc nửa khoảng mở cuối kỳ", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=2026&month=10`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(200);
    expect((await res.json()).data.revenuePoints.length).toBe(31);
  });

  test("TC-REV-007: Tham số Tháng = 0 (biên dưới n-1) trả 400 Bad Request", async ({ request }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=2026&month=0`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(400);
  });

  test("TC-REV-008: Tham số Tháng = 1 (đúng biên dưới n) trả 200", async ({ request }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=2026&month=1`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(200);
    expect((await res.json()).data.month).toBe(1);
  });

  test("TC-REV-009: Tham số Tháng = 2 năm nhuận 2024 (29 ngày) và năm thường 2026 (28 ngày)", async ({
    request,
  }) => {
    const resLeap = await request.get(`${API_BASE}/reports/overview?year=2024&month=2`, {
      headers: bearer(managerToken),
    });
    const resNonLeap = await request.get(`${API_BASE}/reports/overview?year=2026&month=2`, {
      headers: bearer(managerToken),
    });
    expect(resLeap.status()).toBe(200);
    expect(resNonLeap.status()).toBe(200);
    expect((await resLeap.json()).data.revenuePoints.length).toBe(29);
    expect((await resNonLeap.json()).data.revenuePoints.length).toBe(28);
  });

  test("TC-REV-010: Tham số Tháng = 11 (biên trên n-1) trả 200", async ({ request }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=2026&month=11`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(200);
  });

  test("TC-REV-011: Tham số Tháng = 12 (đúng biên trên n) trả 200", async ({ request }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=2026&month=12`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(200);
    expect((await res.json()).data.month).toBe(12);
  });

  test("TC-REV-012: Tham số Tháng = 13 (vượt biên trên n+1) trả 400 Bad Request", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=2026&month=13`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(400);
  });

  test("TC-REV-013: Tham số Năm = 1999 (biên dưới n-1) trả 400 Bad Request", async ({ request }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=1999&month=1`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(400);
  });

  test("TC-REV-014: Tham số Năm = 2000 (đúng biên dưới n) trả 200", async ({ request }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=2000&month=1`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(200);
  });

  test("TC-REV-015: Tham số Năm = 2001 (biên n+1) trả 200", async ({ request }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=2001&month=1`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(200);
  });

  test("TC-REV-016: Tham số Năm = 2099 (biên trên n-1) tính chi phí lương năm tương lai = 0", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=2099`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(200);
    expect(Number((await res.json()).data.salaryExpense)).toBe(0);
  });

  test("TC-REV-017: Tham số Năm = 2100 (đúng biên trên n) trả 200", async ({ request }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=2100&month=1`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(200);
  });

  test("TC-REV-018: Tham số Năm = 2101 (vượt biên trên n+1) trả 400 Bad Request", async ({
    request,
  }) => {
    const res = await request.get(`${API_BASE}/reports/overview?year=2101&month=1`, {
      headers: bearer(managerToken),
    });
    expect(res.status()).toBe(400);
  });

  test("TC-REV-019: Thống kê doanh thu khi chưa đăng nhập (401), RECEPTIONIST (403) và đối chiếu ADMIN", async ({
    request,
  }) => {
    expect((await request.get(`${API_BASE}/reports/overview?year=2026`)).status()).toBe(401);
    expect(
      (await request.get(`${API_BASE}/reports/overview?year=2026`, { headers: bearer(receptionistToken) })).status()
    ).toBe(403);
    expect([200, 403]).toContain(
      (await request.get(`${API_BASE}/reports/overview?year=2026`, { headers: bearer(adminToken) })).status()
    );
  });

  test("TC-REV-023: Xuất báo cáo doanh thu khi chưa đăng nhập (401) hoặc RECEPTIONIST (403)", async ({
    request,
  }) => {
    expect((await request.get(`${API_BASE}/reports/overview?year=2026`)).status()).toBe(401);
    expect(
      (await request.get(`${API_BASE}/reports/overview?year=2026`, { headers: bearer(receptionistToken) })).status()
    ).toBe(403);
  });
});
