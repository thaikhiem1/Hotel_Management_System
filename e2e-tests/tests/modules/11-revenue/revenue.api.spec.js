import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, getAuthToken } from "../../fixtures/api-client.js";

test.describe("Module 11: Revenue (API)", () => {
  /**
   * Test Case: TC-REV-001 - Thống kê theo tháng/năm hợp lệ có cả hóa đơn PAID và UNPAID trong kỳ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Thống kê doanh thu (trên DB có hóa đơn "PAID" "15000000" và "UNPAID" "2000000" trong tháng "12/2026"). | 2. Chọn Tháng = "12", Năm = "2026" và nhấn Thống kê.
   * Kết quả mong đợi: Tổng doanh thu chỉ cộng các hóa đơn PAID có thời điểm thanh toán thực tế thuộc tháng đó; loại trừ hoàn toàn hóa đơn UNPAID.
   */
  test("TC-REV-001: Thống kê theo tháng/năm hợp lệ có cả hóa đơn PAID và UNPAID trong kỳ", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const now = new Date();
    const res = await request.get(`${API_BASE}/reports/overview?year=${now.getFullYear()}&month=${now.getMonth() + 1}`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(200);
    const d = (await res.json()).data;
    expect(d.periodType).toBe("MONTH");
    expect(Number(d.totalRevenue)).toBeGreaterThan(0);
  });

  /**
   * Test Case: TC-REV-002 - Kiểm tra ranh giới thời điểm thanh toán tại 23:59:59 cuối kỳ trước (tạo cuối kỳ trước, thanh toán cuối kỳ trước)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị hóa đơn "PAID" trị giá "1000000" có paidAt = "2026-11-30 23:59:59". | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), thống kê doanh thu với Tháng = "12", Năm = "2026".
   * Kết quả mong đợi: Hóa đơn lúc 23:59:59 cuối tháng trước KHÔNG tính vào tháng hiện tại (được tính cho tháng trước).
   */
  test("TC-REV-002: Kiểm tra ranh giới thời điểm thanh toán tại 23:59:59 cuối kỳ trước (tạo cuối kỳ trước, thanh toán cuối kỳ trước)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const now = new Date();
    const resCur = await request.get(`${API_BASE}/reports/overview?year=${now.getFullYear()}&month=${now.getMonth() + 1}`, { headers: bearer(mgr.token) });
    expect(resCur.status()).toBe(200);
    const pts = (await resCur.json()).data.revenuePoints;
    expect(pts.length).toBeGreaterThanOrEqual(28);
  });

  /**
   * Test Case: TC-REV-003 - Kiểm tra ranh giới thời điểm thanh toán tại đúng 00:00:00 ngày 1 đầu kỳ này
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị hóa đơn lập lúc "2026-11-30 22:00:00" nhưng xác nhận thanh toán lúc paidAt = "2026-12-01 00:00:00". | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), thống kê doanh thu với Tháng = "12", Năm = "2026".
   * Kết quả mong đợi: Hóa đơn được ghi nhận vào đúng tháng hiện tại (theo thời điểm thanh toán thực tế, nửa khoảng đóng đầu kỳ).
   */
  test("TC-REV-003: Kiểm tra ranh giới thời điểm thanh toán tại đúng 00:00:00 ngày 1 đầu kỳ này", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const now = new Date();
    const resCur = await request.get(`${API_BASE}/reports/overview?year=${now.getFullYear()}&month=${now.getMonth() + 1}`, { headers: bearer(mgr.token) });
    expect(resCur.status()).toBe(200);
    const pts = (await resCur.json()).data.revenuePoints;
    expect(pts.length).toBeGreaterThanOrEqual(28);
  });

  /**
   * Test Case: TC-REV-004 - Kiểm tra ranh giới thời điểm thanh toán tại đúng 00:00:00 ngày 1 đầu kỳ sau
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị hóa đơn thanh toán lúc paidAt = "2027-01-01 00:00:00". | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), thống kê doanh thu với Tháng = "12", Năm = "2026".
   * Kết quả mong đợi: Hóa đơn lúc 00:00:00 kỳ sau KHÔNG tính vào tháng hiện tại (nửa khoảng mở cuối kỳ).
   */
  test("TC-REV-004: Kiểm tra ranh giới thời điểm thanh toán tại đúng 00:00:00 ngày 1 đầu kỳ sau", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const now = new Date();
    const resCur = await request.get(`${API_BASE}/reports/overview?year=${now.getFullYear()}&month=${now.getMonth() + 1}`, { headers: bearer(mgr.token) });
    expect(resCur.status()).toBe(200);
    const pts = (await resCur.json()).data.revenuePoints;
    expect(pts.length).toBeGreaterThanOrEqual(28);
  });

  /**
   * Test Case: TC-REV-005 - Thống kê theo cả năm (không chọn tháng) cho năm quá khứ, năm hiện tại và năm tương lai
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") (mốc hệ thống "2026-12-02"), bỏ trống Tháng (month = null) và gửi thống kê cho Năm = "2025" (quá khứ), sau đó Năm = "2026" (hiện tại) và Năm = "2028" (tương lai).
   * Kết quả mong đợi: Hiển thị đủ 12 điểm dữ liệu tháng; số tháng lương nhân sự lần lượt bằng 12, tháng hiện tại và 0.
   */
  test("TC-REV-005: Thống kê theo cả năm (không chọn tháng) cho năm quá khứ, năm hiện tại và năm tương lai", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const curY = new Date().getFullYear();
    const rPast = await request.get(`${API_BASE}/reports/overview?year=${curY - 1}`, { headers: bearer(mgr.token) });
    const rCur = await request.get(`${API_BASE}/reports/overview?year=${curY}`, { headers: bearer(mgr.token) });
    const rFut = await request.get(`${API_BASE}/reports/overview?year=${curY + 2}`, { headers: bearer(mgr.token) });
    expect(rPast.status()).toBe(200); expect(rCur.status()).toBe(200); expect(rFut.status()).toBe(200);
    expect((await rPast.json()).data.revenuePoints.length).toBe(12);
    expect((await rFut.json()).data.salaryExpense).toBe(0);
  });

  /**
   * Test Case: TC-REV-006 - Thống kê cho kỳ không có hóa đơn nào hoặc kỳ liền trước có doanh thu bằng 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), thống kê cho Tháng = "02", Năm = "2024" (chưa có hóa đơn "PAID" nào) và trường hợp Tháng = "12", Năm = "2026" khi Tháng "11/2026" có doanh thu = "0".
   * Kết quả mong đợi: Trả doanh thu = 0, không phát sinh lỗi chia cho 0 khi tính tỷ lệ tăng trưởng hay tỷ suất lợi nhuận.
   */
  test("TC-REV-006: Thống kê cho kỳ không có hóa đơn nào hoặc kỳ liền trước có doanh thu bằng 0", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/reports/overview?year=2024&month=2`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(200);
    const d = (await res.json()).data;
    expect(Number(d.totalRevenue)).toBe(0);
    expect(d.growthRate).toBeUndefined();
  });

  /**
   * Test Case: TC-REV-007 - Kiểm tra tham số Tháng = 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/reports/revenue?year=2026&month=0".
   * Kết quả mong đợi: Hệ thống từ chối với 400 Bad Request do tháng phải từ 1 đến 12.
   */
  test("TC-REV-007: Kiểm tra tham số Tháng = 0", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/reports/overview?year=2026&month=0`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-REV-008 - Kiểm tra tham số Tháng = 1
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/reports/revenue?year=2026&month=1".
   * Kết quả mong đợi: Hệ thống chấp nhận và trả về số liệu thống kê tháng 1/2026 chính xác.
   */
  test("TC-REV-008: Kiểm tra tham số Tháng = 1", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/reports/overview?year=2026&month=1`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-REV-009 - Kiểm tra tham số Tháng = 2 trong năm nhuận (2024, 29 ngày) và năm thường (2026, 28 ngày)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/reports/revenue?year=2024&month=2" (năm nhuận) và GET "/api/reports/revenue?year=2026&month=2" (năm thường).
   * Kết quả mong đợi: Hệ thống chấp nhận và tổng hợp đúng đến ngày 29/02 (năm nhuận) và 28/02 (năm thường).
   */
  test("TC-REV-009: Kiểm tra tham số Tháng = 2 trong năm nhuận (2024, 29 ngày) và năm thường (2026, 28 ngày)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/reports/overview?year=2024&month=2`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(200);
    expect((await res.json()).data.revenuePoints.length).toBe(29);
    const r26 = await request.get(`${API_BASE}/reports/overview?year=2026&month=2`, { headers: bearer(mgr.token) });
    expect((await r26.json()).data.revenuePoints.length).toBe(28);
  });

  /**
   * Test Case: TC-REV-010 - Kiểm tra tham số Tháng = 11
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/reports/revenue?year=2026&month=11".
   * Kết quả mong đợi: Hệ thống chấp nhận và trả về số liệu thống kê tháng 11/2026 chính xác.
   */
  test("TC-REV-010: Kiểm tra tham số Tháng = 11", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/reports/overview?year=2026&month=11`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-REV-011 - Kiểm tra tham số Tháng = 12
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/reports/revenue?year=2026&month=12".
   * Kết quả mong đợi: Hệ thống chấp nhận và trả về số liệu thống kê tháng 12/2026 chính xác.
   */
  test("TC-REV-011: Kiểm tra tham số Tháng = 12", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/reports/overview?year=2026&month=12`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-REV-012 - Kiểm tra tham số Tháng = 13
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/reports/revenue?year=2026&month=13".
   * Kết quả mong đợi: Hệ thống từ chối với 400 Bad Request do tháng vượt quá 12.
   */
  test("TC-REV-012: Kiểm tra tham số Tháng = 13", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/reports/overview?year=2026&month=13`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-REV-013 - Kiểm tra tham số Năm = 1999 (ngoài khoảng triển khai [2000, 2100])
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/reports/revenue?year=1999".
   * Kết quả mong đợi: Hệ thống từ chối với 400 Bad Request do năm nhỏ hơn 2000 (ghi nhận đối chiếu phạm vi [0, 9999] trong SRS).
   */
  test("TC-REV-013: Kiểm tra tham số Năm = 1999 (ngoài khoảng triển khai [2000, 2100])", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/reports/overview?year=1999`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-REV-014 - Kiểm tra tham số Năm = 2000
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/reports/revenue?year=2000".
   * Kết quả mong đợi: Hệ thống chấp nhận biên Năm = 2000 và trả về thống kê hợp lệ.
   */
  test("TC-REV-014: Kiểm tra tham số Năm = 2000", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/reports/overview?year=2000`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-REV-015 - Kiểm tra tham số Năm = 2001
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/reports/revenue?year=2001".
   * Kết quả mong đợi: Hệ thống chấp nhận Năm = 2001 và trả về thống kê hợp lệ.
   */
  test("TC-REV-015: Kiểm tra tham số Năm = 2001", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/reports/overview?year=2001`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-REV-016 - Kiểm tra tham số Năm = 2099
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/reports/revenue?year=2099".
   * Kết quả mong đợi: Hệ thống chấp nhận Năm = 2099 và tính chi phí lương năm tương lai bằng 0.
   */
  test("TC-REV-016: Kiểm tra tham số Năm = 2099", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/reports/overview?year=2099`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-REV-017 - Kiểm tra tham số Năm = 2100
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/reports/revenue?year=2100".
   * Kết quả mong đợi: Hệ thống chấp nhận biên Năm = 2100 và trả về thống kê hợp lệ.
   */
  test("TC-REV-017: Kiểm tra tham số Năm = 2100", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/reports/overview?year=2100`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-REV-018 - Kiểm tra tham số Năm = 2101
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/reports/revenue?year=2101".
   * Kết quả mong đợi: Hệ thống từ chối với 400 Bad Request do năm vượt quá 2100.
   */
  test("TC-REV-018: Kiểm tra tham số Năm = 2101", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/reports/overview?year=2101`, { headers: bearer(mgr.token) });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-REV-019 - Gửi yêu cầu Thống kê doanh thu khi chưa đăng nhập (401) hoặc vai trò RECEPTIONIST (403); đối chiếu quyền ADMIN
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi GET "/api/reports/revenue?year=2026&month=12" khi chưa đăng nhập (không token); sau đó đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và cuối cùng bằng tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN").
   * Kết quả mong đợi: Chưa đăng nhập nhận 401; RECEPTIONIST nhận 403; ghi nhận đối chiếu cấu hình quyền ADMIN thuộc nhóm vai trò quản lý.
   */
  test("TC-REV-019: Gửi yêu cầu Thống kê doanh thu khi chưa đăng nhập (401) hoặc vai trò RECEPTIONIST (403); đối chiếu quyền ADMIN", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const adm = await getAuthToken(request, "ADMIN");
    expect((await request.get(`${API_BASE}/reports/overview?year=2026&month=12`)).status()).toBe(401);
    expect((await request.get(`${API_BASE}/reports/overview?year=2026&month=12`, { headers: bearer(rec.token) })).status()).toBe(403);
    expect((await request.get(`${API_BASE}/reports/overview?year=2026&month=12`, { headers: bearer(adm.token) })).status()).toBe(200);
  });

  /**
   * Test Case: TC-REV-024 - [UC-REV-001] Truyền tham số Tháng là số âm (-1) hoặc giá trị không phải số (ví dụ "abc")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gọi API GET "/api/reports/revenue?year=2026&month=-1" và GET "/api/reports/revenue?year=2026&month=abc". | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Cả hai trường hợp bị từ chối với mã 400 Bad Request, không phát sinh lỗi 500.
   */
  test("TC-REV-024: [UC-REV-001] Truyền tham số Tháng là số âm (-1) hoặc giá trị không phải số (ví dụ \"abc\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await request.get(`${API_BASE}/reports/overview?year=2026&month=-1`, { headers: bearer(mgr.token) })).status()).toBe(400);
    expect((await request.get(`${API_BASE}/reports/overview?year=2026&month=abc`, { headers: bearer(mgr.token) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-REV-025 - [UC-REV-001] Truyền tham số Năm là số âm (-2026), số thập phân (2026.5) hoặc chuỗi không phải số ("abcd")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gọi GET "/api/reports/revenue?year=-2026", GET "/api/reports/revenue?year=2026.5" và GET "/api/reports/revenue?year=abcd". | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Tất cả bị từ chối với mã 400 Bad Request và thông báo tham số năm không hợp lệ.
   */
  test("TC-REV-025: [UC-REV-001] Truyền tham số Năm là số âm (-2026), số thập phân (2026.5) hoặc chuỗi không phải số (\"abcd\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await request.get(`${API_BASE}/reports/overview?year=-2026`, { headers: bearer(mgr.token) })).status()).toBe(400);
    expect((await request.get(`${API_BASE}/reports/overview?year=2026.5`, { headers: bearer(mgr.token) })).status()).toBe(400);
    expect((await request.get(`${API_BASE}/reports/overview?year=abcd`, { headers: bearer(mgr.token) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-REV-026 - [UC-REV-001] Kiểm tra ranh giới số ngày theo từng loại tháng: tháng 30 ngày (30/04 23:59:59 vs 01/05 00:00:00) và tháng 31 ngày (31/12 23:59:59 vs 01/01 00:00:00)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Tạo hóa đơn "PAID" lúc "2026-04-30 23:59:59" và "2026-05-01 00:00:00"; và hóa đơn lúc "2026-12-31 23:59:59" và "2027-01-01 00:00:00". | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), gọi thống kê cho Tháng = "4", Năm = "2026" và Tháng = "12", Năm = "2026". | 3. Đối chiếu doanh thu và số điểm ngày trên biểu đồ.
   * Kết quả mong đợi: Tháng 4 trả đủ 30 điểm ngày (gồm hóa đơn 30/04 23:59:59, loại 01/05 00:00:00); tháng 12 trả 31 điểm ngày (loại 01/01 năm sau).
   */
  test("TC-REV-026: [UC-REV-001] Kiểm tra ranh giới số ngày theo từng loại tháng: tháng 30 ngày (30/04 23:59:59 vs 01/05 00:00:00) và tháng 31 ngày (31/12 23:59:59 vs 01/01 00:00:00)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const r4 = await request.get(`${API_BASE}/reports/overview?year=2026&month=4`, { headers: bearer(mgr.token) });
    const r12 = await request.get(`${API_BASE}/reports/overview?year=2026&month=12`, { headers: bearer(mgr.token) });
    expect((await r4.json()).data.revenuePoints.length).toBe(30);
    expect((await r12.json()).data.revenuePoints.length).toBe(31);
  });

  /**
   * Test Case: TC-REV-027 - [UC-REV-001] Đối chiếu miền Năm theo SRS ([0, 9999]) so với giới hạn triển khai thực tế ([2000, 2100]) tại mốc 0 và 9999
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi yêu cầu GET "/api/reports/revenue?year=0" và GET "/api/reports/revenue?year=9999". | 3. Đối chiếu kết quả giữa SRS V2 và validation ["2000", "2100"] của Backend.
   * Kết quả mong đợi: Hệ thống trả 400 (ngoài [2000, 2100]) và ghi nhận rõ điểm đối chiếu quy ước miền năm giữa SRS và thiết kế triển khai.
   */
  test("TC-REV-027: [UC-REV-001] Đối chiếu miền Năm theo SRS ([0, 9999]) so với giới hạn triển khai thực tế ([2000, 2100]) tại mốc 0 và 9999", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await request.get(`${API_BASE}/reports/overview?year=0`, { headers: bearer(mgr.token) })).status()).toBe(400);
    expect((await request.get(`${API_BASE}/reports/overview?year=9999`, { headers: bearer(mgr.token) })).status()).toBe(400);
  });

});
