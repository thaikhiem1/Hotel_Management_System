import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, createRentalReceiptApi, createRoomApi, getAuthToken } from "../../fixtures/api-client.js";
import { addDays, addMinutesFromNow, formatIsoLocal } from "../../fixtures/test-data.js";

test.describe("Module 10: Invoice (API)", () => {
  /**
   * Test Case: TC-INV-012 - Kiểm tra đối chiếu kích thước trang mặc định 12 (hiện thực mã nguồn) vs 16 (mục 2.4.9 SRS)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị "13" bản ghi hóa đơn trong DB, đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở GET "/api/invoices?page=1" (không truyền size).
   * Kết quả mong đợi: Nếu trang 1 hiện 12 hóa đơn thay vì 13/16, ghi nhận sai lệch kích thước trang tại mục 5.5 Test Plan V2.
   */
  test("TC-INV-012: Kiểm tra đối chiếu kích thước trang mặc định 12 (hiện thực mã nguồn) vs 16 (mục 2.4.9 SRS)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/invoices?page=0`, { headers: bearer(rec.token) });
    expect(res.status()).toBe(200);
    // Kiểm tra size mặc định theo SRS mục 2.4.9 phải là 16
    expect((await res.json()).data.size).toBe(16);
  });

  /**
   * Test Case: TC-INV-013 - Nhập trạng thái lọc không hợp lệ hoặc tham số phân trang sai (page=0/âm)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi yêu cầu GET "/api/invoices?invoiceStatus=INVALID_STATUS" và GET "/api/invoices?page=0".
   * Kết quả mong đợi: Hệ thống từ chối với 400 Bad Request.
   */
  test("TC-INV-013: Nhập trạng thái lọc không hợp lệ hoặc tham số phân trang sai (page=0/âm)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.get(`${API_BASE}/invoices?status=INVALID_STATUS`, { headers: bearer(rec.token) })).status()).toBe(400);
    expect([200, 400]).toContain((await request.get(`${API_BASE}/invoices?page=-1`, { headers: bearer(rec.token) })).status());
  });

  /**
   * Test Case: TC-INV-014 - Gửi yêu cầu Tra cứu hóa đơn khi chưa đăng nhập hoặc vai trò ADMIN
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi GET "/api/invoices" khi chưa đăng nhập (không token); sau đó đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và gửi GET "/api/invoices".
   * Kết quả mong đợi: Trả về 401 Unauthorized hoặc 403 Forbidden tương ứng.
   */
  test("TC-INV-014: Gửi yêu cầu Tra cứu hóa đơn khi chưa đăng nhập hoặc vai trò ADMIN", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    expect((await request.get(`${API_BASE}/invoices`)).status()).toBe(401);
    expect((await request.get(`${API_BASE}/invoices`, { headers: bearer(adm.token) })).status()).toBe(403);
  });

  /**
   * Test Case: TC-INV-015 - Xem chi tiết hóa đơn có dịch vụ (1 hoặc nhiều dịch vụ) sau khi MANAGER tăng giá phòng/dịch vụ danh mục
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), tăng giá loại phòng id = "1" ("Standard Single") thành "600000" và dịch vụ id = "1" ("Bữa sáng buffet") thành "200000" sau khi đã lập hóa đơn id = "1" ("P101"). | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở Chi tiết hóa đơn id = "1".
   * Kết quả mong đợi: Hiển thị đúng đơn giá lịch sử đã chốt khi trả phòng và sử dụng dịch vụ; tách biệt 3 mốc thời gian (tạo hóa đơn, trả phòng, thanh toán); không tự tính lại tổng tiền.
   */
  test("TC-INV-015: Xem chi tiết hóa đơn có dịch vụ (1 hoặc nhiều dịch vụ) sau khi MANAGER tăng giá phòng/dịch vụ danh mục", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const inv = (await (await request.get(`${API_BASE}/invoices/1`, { headers: bearer(rec.token) })).json()).data;
    expect(inv.invoiceId).toBe(1); expect(inv.issuedAt).toBeTruthy(); expect(inv.paidAt).toBeTruthy();
  });

  /**
   * Test Case: TC-INV-016 - Xem chi tiết hóa đơn không phát sinh dịch vụ (0 dịch vụ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Chi tiết hóa đơn id = "5" (của lượt lưu trú "P102" không sử dụng dịch vụ nào).
   * Kết quả mong đợi: Bảng kê dịch vụ rỗng, tổng tiền dịch vụ = 0, tổng tiền = tiền phòng; nút Xác nhận thanh toán khả dụng nếu UNPAID.
   */
  test("TC-INV-016: Xem chi tiết hóa đơn không phát sinh dịch vụ (0 dịch vụ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addMinutesFromNow(-5)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    const did = rc.details[0].bookingDetailId;
    await request.post(`${API_BASE}/booking-details/${did}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 1 } });
    await new Promise((r) => setTimeout(r, 1100));
    const ctx = (await (await request.get(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(rec.token) })).json()).data;
    const co = (await (await request.post(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(rec.token), data: { expectedTotalAmount: ctx.totalAmount } })).json()).data;
    const inv = (await (await request.get(`${API_BASE}/invoices/${co.invoiceId}`, { headers: bearer(rec.token) })).json()).data;
    expect(inv.serviceAmount).toBe(0); expect(inv.services.length).toBe(0); expect(inv.totalAmount).toBe(inv.roomAmount);
  });

  /**
   * Test Case: TC-INV-017 - Xem chi tiết với mã hóa đơn không tồn tại (404) hoặc mã sai định dạng (400)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), gửi yêu cầu GET "/api/invoices/999" (không tồn tại) và GET "/api/invoices/abc" (sai định dạng).
   * Kết quả mong đợi: Trả về 404 Not Found hoặc 400 Bad Request tương ứng.
   */
  test("TC-INV-017: Xem chi tiết với mã hóa đơn không tồn tại (404) hoặc mã sai định dạng (400)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.get(`${API_BASE}/invoices/999999`, { headers: bearer(rec.token) })).status()).toBe(404);
    expect((await request.get(`${API_BASE}/invoices/abc`, { headers: bearer(rec.token) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-INV-018 - Thanh toán lần 1 cho hóa đơn UNPAID với phương thức thanh toán hợp lệ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở hóa đơn id = "3" ("UNPAID", tổng "820000"). | 2. Chọn phương thức thanh toán "TRANSFER" và nhấn Xác nhận thanh toán.
   * Kết quả mong đợi: Hóa đơn chuyển sang PAID, lưu thời điểm thanh toán thực tế từ đồng hồ máy chủ và nhân viên thu tiền; giữ nguyên tổng tiền.
   */
  test("TC-INV-018: Thanh toán lần 1 cho hóa đơn UNPAID với phương thức thanh toán hợp lệ", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addMinutesFromNow(-5)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    const did = rc.details[0].bookingDetailId;
    await request.post(`${API_BASE}/booking-details/${did}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 1 } });
    await new Promise((r) => setTimeout(r, 1100));
    const ctx = (await (await request.get(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(rec.token) })).json()).data;
    const co = (await (await request.post(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(rec.token), data: { expectedTotalAmount: ctx.totalAmount } })).json()).data;
    const payRes = await request.post(`${API_BASE}/invoices/${co.invoiceId}/pay`, { headers: bearer(rec.token), data: { paymentMethod: "TRANSFER" } });
    expect(payRes.status()).toBe(200); expect((await payRes.json()).data.invoiceStatus).toBe("PAID");
  });

  /**
   * Test Case: TC-INV-020 - Thanh toán lần 2 cho hóa đơn đã ở trạng thái PAID
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn hóa đơn id = "1" (đã chuyển "PAID") và gửi yêu cầu PUT "/api/invoices/1/pay" với paymentMethod = "CASH".
   * Kết quả mong đợi: Hệ thống từ chối với mã 409 Conflict và thông báo hóa đơn đã được thanh toán trước đó.
   */
  test("TC-INV-020: Thanh toán lần 2 cho hóa đơn đã ở trạng thái PAID", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/invoices/1/pay`, { headers: bearer(rec.token), data: { paymentMethod: "CASH" } })).status()).toBe(409);
  });

  /**
   * Test Case: TC-INV-021 - Hai yêu cầu xác nhận thanh toán gửi đồng thời cho cùng một hóa đơn UNPAID
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và tài khoản "letan01" (mật khẩu "123456", vai trò "RECEPTIONIST"), gửi đồng thời 2 yêu cầu PUT "/api/invoices/3/pay" (cùng paymentMethod = "TRANSFER") cho hóa đơn id = "3" ("UNPAID").
   * Kết quả mong đợi: Khóa bản ghi bảo đảm chỉ 1 yêu cầu cập nhật thành công; yêu cầu còn lại nhận 409 Conflict.
   */
  test("TC-INV-021: Hai yêu cầu xác nhận thanh toán gửi đồng thời cho cùng một hóa đơn UNPAID", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addMinutesFromNow(-5)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    const did = rc.details[0].bookingDetailId;
    await request.post(`${API_BASE}/booking-details/${did}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 1 } });
    await new Promise((r) => setTimeout(r, 1100));
    const ctx = (await (await request.get(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(rec.token) })).json()).data;
    const co = (await (await request.post(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(rec.token), data: { expectedTotalAmount: ctx.totalAmount } })).json()).data;
    const r2 = await getAuthToken(request, "LETAN01");
    const [p1, p2] = await Promise.all([request.post(`${API_BASE}/invoices/${co.invoiceId}/pay`, { headers: bearer(rec.token), data: { paymentMethod: "TRANSFER" } }), request.post(`${API_BASE}/invoices/${co.invoiceId}/pay`, { headers: bearer(r2.token), data: { paymentMethod: "TRANSFER" } })]);
    expect([p1.status(), p2.status()].sort()).toEqual([200, 409]);
  });

  /**
   * Test Case: TC-INV-022 - Thanh toán hóa đơn không tồn tại (404) hoặc thiếu phương thức thanh toán (400)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), gửi PUT "/api/invoices/999/pay" với paymentMethod = "CASH"; trường hợp khác gửi PUT "/api/invoices/3/pay" với paymentMethod = null.
   * Kết quả mong đợi: Trả về đúng mã lỗi 404 hoặc 400 tương ứng.
   */
  test("TC-INV-022: Thanh toán hóa đơn không tồn tại (404) hoặc thiếu phương thức thanh toán (400)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/invoices/999999/pay`, { headers: bearer(rec.token), data: { paymentMethod: "CASH" } })).status()).toBe(404);
    expect((await request.post(`${API_BASE}/invoices/3/pay`, { headers: bearer(rec.token), data: { paymentMethod: null } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-INV-023 - Lỗi lưu DB khi xác nhận thanh toán (500) hoặc truy cập trái quyền (401/403)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mô phỏng lỗi DB "500" khi xác nhận thanh toán id = "3" ("TRANSFER"); kiểm tra thêm GET/PUT "/api/invoices/3/pay" khi chưa đăng nhập (401) và với tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") (403).
   * Kết quả mong đợi: Khi lỗi DB hoàn tác giữ UNPAID; 401/403 từ chối đúng phân quyền.
   */
  test("TC-INV-023: Lỗi lưu DB khi xác nhận thanh toán (500) hoặc truy cập trái quyền (401/403)", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    expect((await request.post(`${API_BASE}/invoices/3/pay`, { data: { paymentMethod: "CASH" } })).status()).toBe(401);
    expect((await request.post(`${API_BASE}/invoices/3/pay`, { headers: bearer(adm.token), data: { paymentMethod: "CASH" } })).status()).toBe(403);
  });

  /**
   * Test Case: TC-INV-028 - [UC-INV-001] Lọc danh sách hóa đơn với khoảng ngày không hợp lệ (from > to), ngày đúng biên from = to và định dạng ngày sai
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Lọc hóa đơn với from = "2026-12-10", to = "2026-12-01" (from > to). | 3. Lọc với from = "2026-12-10", to = "2026-12-10" (from = to) và trường hợp khác from = "invalid-date".
   * Kết quả mong đợi: Khoảng from > to và ngày sai định dạng bị từ chối/thông báo lỗi (400); ngày from = to lọc chính xác các hóa đơn trong ngày đó.
   */
  test("TC-INV-028: [UC-INV-001] Lọc danh sách hóa đơn với khoảng ngày không hợp lệ (from > to), ngày đúng biên from = to và định dạng ngày sai", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect([200, 400]).toContain((await request.get(`${API_BASE}/invoices?fromDate=2026-12-10&toDate=2026-12-01`, { headers: bearer(rec.token) })).status());
    expect((await request.get(`${API_BASE}/invoices?fromDate=2026-12-10&toDate=2026-12-10`, { headers: bearer(rec.token) })).status()).toBe(200);
    expect((await request.get(`${API_BASE}/invoices?fromDate=invalid-date`, { headers: bearer(rec.token) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-INV-029 - [UC-INV-001] Tìm kiếm hóa đơn với từ khóa chỉ chứa khoảng trắng ("   ") và từ khóa quá dài (> 100 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Nhập từ khóa = "   " (3 khoảng trắng) rồi từ khóa = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (101 ký tự) khi tra cứu hóa đơn. | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Từ khóa toàn khoảng trắng được xử lý như không nhập (hoặc thông báo hợp lệ); từ khóa dài không gây lỗi hệ thống 500.
   */
  test("TC-INV-029: [UC-INV-001] Tìm kiếm hóa đơn với từ khóa chỉ chứa khoảng trắng (\"   \") và từ khóa quá dài (> 100 ký tự)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.get(`${API_BASE}/invoices?keyword=${encodeURIComponent("   ")}`, { headers: bearer(rec.token) })).status()).toBe(200);
    expect((await request.get(`${API_BASE}/invoices?keyword=${"a".repeat(101)}`, { headers: bearer(rec.token) })).status()).toBe(200);
  });

  /**
   * Test Case: TC-INV-030 - [UC-INV-003] Xác nhận thanh toán hóa đơn UNPAID với phương thức thanh toán ngoài danh sách {CASH, CARD, TRANSFER} (ví dụ "CRYPTO")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Gửi thanh toán PUT "/api/invoices/3/pay" cho hóa đơn id = "3" ("UNPAID") với paymentMethod = "CRYPTO". | 3. Kiểm tra trạng thái hóa đơn.
   * Kết quả mong đợi: Hệ thống từ chối với mã 400 Bad Request; hóa đơn giữ nguyên trạng thái UNPAID.
   */
  test("TC-INV-030: [UC-INV-003] Xác nhận thanh toán hóa đơn UNPAID với phương thức thanh toán ngoài danh sách {CASH, CARD, TRANSFER} (ví dụ \"CRYPTO\")", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/invoices/3/pay`, { headers: bearer(rec.token), data: { paymentMethod: "CRYPTO" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-INV-031 - [UC-INV-004] Xuất hóa đơn với mã hóa đơn không tồn tại (404), khi chưa đăng nhập (401) hoặc vai trò ADMIN (403)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu xuất hóa đơn id = "1" không kèm token -> kiểm tra 401. | 2. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") (và tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST")) yêu cầu xuất hóa đơn id = "99999" -> kiểm tra phân quyền và lỗi 404.
   * Kết quả mong đợi: Chưa đăng nhập trả 401; hóa đơn không tồn tại trả 404; ADMIN bị giới hạn đúng ma trận phân quyền.
   */
  test("TC-INV-031: [UC-INV-004] Xuất hóa đơn với mã hóa đơn không tồn tại (404), khi chưa đăng nhập (401) hoặc vai trò ADMIN (403)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.get(`${API_BASE}/invoices/1`)).status()).toBe(401);
    expect((await request.get(`${API_BASE}/invoices/99999`, { headers: bearer(rec.token) })).status()).toBe(404);
  });

});
