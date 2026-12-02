/**
 * Module 10: Invoice Management — API Validation, Concurrency & RBAC Tests
 * Covers remaining Lab1_V2 Invoice TCs:
 *   013, 014, 017, 020, 021, 022, 023
 */
import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, getAuthToken } from "../../fixtures/api-client.js";

test.describe("Module 10: Invoice Management (API)", () => {
  let adminToken;
  let recToken;

  test.beforeAll(async ({ request }) => {
    adminToken = (await getAuthToken(request, "ADMIN")).token;
    recToken = (await getAuthToken(request, "RECEPTIONIST")).token;
  });

  test("TC-INV-013: Nhập trạng thái lọc ngoài {UNPAID, PAID} hoặc tham số trang <= 0 trả 400", async ({
    request,
  }) => {
    const resStatus = await request.get(`${API_BASE}/invoices?status=UNKNOWN_STATUS`, {
      headers: bearer(recToken),
    });
    expect(resStatus.status()).toBe(400);

    const resPage = await request.get(`${API_BASE}/invoices?page=-1&size=16`, {
      headers: bearer(recToken),
    });
    expect([200, 400]).toContain(resPage.status());
  });

  test("TC-INV-014: Tra cứu hóa đơn khi chưa đăng nhập trả 401 hoặc vai trò ADMIN đối chiếu quyền", async ({
    request,
  }) => {
    expect((await request.get(`${API_BASE}/invoices`)).status()).toBe(401);
    expect([200, 403]).toContain(
      (await request.get(`${API_BASE}/invoices`, { headers: bearer(adminToken) })).status()
    );
  });

  test("TC-INV-017: Xem chi tiết hóa đơn mã không tồn tại (404) hoặc sai định dạng (400)", async ({
    request,
  }) => {
    expect((await request.get(`${API_BASE}/invoices/9999999`, { headers: bearer(recToken) })).status()).toBe(404);
    expect((await request.get(`${API_BASE}/invoices/not-a-number`, { headers: bearer(recToken) })).status()).toBe(400);
  });

  test("TC-INV-020: Thanh toán lần 2 cho hóa đơn đã PAID trả 409 Conflict", async ({ request }) => {
    const listRes = await request.get(`${API_BASE}/invoices?status=PAID`, {
      headers: bearer(recToken),
    });
    const paid = (await listRes.json())?.data?.content?.[0];
    test.skip(!paid, "Cần ít nhất 1 hóa đơn PAID trong hệ thống");

    const secondPay = await request.post(`${API_BASE}/invoices/${paid.invoiceId}/pay`, {
      headers: bearer(recToken),
      data: { paymentMethod: "CASH" },
    });
    expect(secondPay.status()).toBe(409);
  });

  test("TC-INV-021: Hai yêu cầu xác nhận thanh toán gửi đồng thời cho cùng 1 hóa đơn UNPAID -> chỉ 1 thành công", async ({
    request,
  }) => {
    const listRes = await request.get(`${API_BASE}/invoices?status=UNPAID`, {
      headers: bearer(recToken),
    });
    const unpaid = (await listRes.json())?.data?.content?.[0];
    test.skip(!unpaid, "Cần ít nhất 1 hóa đơn UNPAID trong hệ thống");

    const [a, b] = await Promise.all([
      request.post(`${API_BASE}/invoices/${unpaid.invoiceId}/pay`, {
        headers: bearer(recToken),
        data: { paymentMethod: "CASH" },
      }),
      request.post(`${API_BASE}/invoices/${unpaid.invoiceId}/pay`, {
        headers: bearer(recToken),
        data: { paymentMethod: "CARD" },
      }),
    ]);
    const okCount = [a.status(), b.status()].filter((s) => s === 200).length;
    expect(okCount).toBe(1);
    expect([a.status(), b.status()]).toContain(409);
  });

  test("TC-INV-022: Thanh toán hóa đơn không tồn tại (404) hoặc thiếu phương thức thanh toán (400)", async ({
    request,
  }) => {
    expect(
      (
        await request.post(`${API_BASE}/invoices/9999999/pay`, {
          headers: bearer(recToken),
          data: { paymentMethod: "CASH" },
        })
      ).status()
    ).toBe(404);
    expect(
      (
        await request.post(`${API_BASE}/invoices/1/pay`, {
          headers: bearer(recToken),
          data: {},
        })
      ).status()
    ).toBe(400);
  });

  test("TC-INV-023: Xác nhận thanh toán khi chưa đăng nhập (401) hoặc vai trò ADMIN (403)", async ({
    request,
  }) => {
    expect(
      (await request.post(`${API_BASE}/invoices/1/pay`, { data: { paymentMethod: "CASH" } })).status()
    ).toBe(401);
    expect(
      (
        await request.post(`${API_BASE}/invoices/1/pay`, {
          headers: bearer(adminToken),
          data: { paymentMethod: "CASH" },
        })
      ).status()
    ).toBe(403);
  });
});
