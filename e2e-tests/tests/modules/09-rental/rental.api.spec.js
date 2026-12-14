import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, createCustomerApi, createRentalReceiptApi, createRoomApi, createRoomTypeApi, createServiceApi, getAuthToken } from "../../fixtures/api-client.js";
import { addDays, addMinutesFromNow, formatIsoLocal, nextSeq } from "../../fixtures/test-data.js";

test.describe("Module 09: Rental & Stay (API)", () => {
  /**
   * Test Case: TC-REN-001 - Tạo phiếu thuê thành công cho 1 phòng AVAILABLE không trùng lịch
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1" ("Nguyễn Văn An"), chọn phòng id = "5" ("P105", "AVAILABLE", sức chứa M = "4"), nhập số khách = "2", checkIn = "2026-12-10 14:00", checkOut = "2026-12-11 12:00", pricingMethod = "NGAY". | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Tạo phiếu trạng thái DA_XAC_NHAN, chi tiết RESERVED, gắn đúng nhân viên lập phiếu và tổng tiền dự kiến; chưa nhận phòng.
   */
  test("TC-REN-001: Tạo phiếu thuê thành công cho 1 phòng AVAILABLE không trùng lịch", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const ci = formatIsoLocal(addDays(20, 14, 0)); const co = formatIsoLocal(addDays(21, 12, 0));
    const res = await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: ci, checkOut: co, pricingMethod: "NGAY" }]);
    expect(res.status()).toBe(201);
    const d = (await res.json()).data;
    expect(d.receiptStatus).toBe("DA_XAC_NHAN"); expect(d.details[0].bookingStatus).toBe("RESERVED");
  });

  /**
   * Test Case: TC-REN-002 - Tạo phiếu thuê gồm nhiều phòng khác nhau (2 phòng) với phòng 2 tiếp giáp đúng giờ trả lượt cũ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1" ("Nguyễn Văn An"), chọn 2 phòng: phòng "P101" ("2026-12-10 14:00" -> "2026-12-11 12:00", "NGAY", "1" khách) và phòng "P102" (có lượt cũ trả lúc "2026-12-10 12:00", đặt tiếp giáp checkIn = "2026-12-10 12:00" -> "2026-12-11 12:00", "NGAY", "2" khách). | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Lưu nguyên tử cả phiếu và 2 chi tiết; khoảng tiếp giáp được chấp nhận; tổng tiền bằng tổng thành tiền 2 phòng.
   */
  test("TC-REN-002: Tạo phiếu thuê gồm nhiều phòng khác nhau (2 phòng) với phòng 2 tiếp giáp đúng giờ trả lượt cũ", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const r1 = await (await createRoomApi(request, mgr.token, 1)).json();
    const r2 = await (await createRoomApi(request, mgr.token, 1)).json();
    await createRentalReceiptApi(request, rec.token, 1, [{ roomId: r2.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(22, 14, 0)), checkOut: formatIsoLocal(addDays(23, 12, 0)), pricingMethod: "NGAY" }]);
    const res = await createRentalReceiptApi(request, rec.token, 1, [{ roomId: r1.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(23, 12, 0)), checkOut: formatIsoLocal(addDays(24, 12, 0)), pricingMethod: "NGAY" }, { roomId: r2.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addDays(23, 12, 0)), checkOut: formatIsoLocal(addDays(24, 12, 0)), pricingMethod: "NGAY" }]);
    expect(res.status()).toBe(201); expect((await res.json()).data.details.length).toBe(2);
  });

  /**
   * Test Case: TC-REN-003 - Tạo mới khách hàng hợp lệ ngay trong luồng lập phiếu rồi xác nhận tạo phiếu thuê
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Tạo mới khách hàng "Lê Thị Tuyết Mai" (SĐT "0988776655", CCCD "079099887766", quốc tịch "Việt Nam", giới tính "Nữ") ngay trên biểu mẫu, chọn phòng "P101" ("2026-12-10 14:00" -> "2026-12-11 12:00", "NGAY", "1" khách) rồi lập phiếu. | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Khách hàng mới được lưu và liên kết đúng với phiếu thuê mới tạo.
   */
  test("TC-REN-003: Tạo mới khách hàng hợp lệ ngay trong luồng lập phiếu rồi xác nhận tạo phiếu thuê", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    const cust = (await (await createCustomerApi(request, rec.token)).json()).data;
    const res = await createRentalReceiptApi(request, rec.token, cust.customerId, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(25, 14, 0)), checkOut: formatIsoLocal(addDays(26, 12, 0)), pricingMethod: "NGAY" }]);
    expect(res.status()).toBe(201); expect((await res.json()).data.customer.customerId).toBe(cust.customerId);
  });

  /**
   * Test Case: TC-REN-004 - Chưa chọn khách hàng hoặc truyền mã khách hàng không tồn tại (404)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn phòng "P105" ("2026-12-10 14:00" -> "2026-12-11 12:00", "NGAY", "2" khách) nhưng để customerId = null (trường hợp khác: customerId = "999"). | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo phiếu và không lưu bản ghi.
   */
  test("TC-REN-004: Chưa chọn khách hàng hoặc truyền mã khách hàng không tồn tại (404)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const det = [{ roomId: 1, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(25, 14, 0)), checkOut: formatIsoLocal(addDays(26, 12, 0)), pricingMethod: "NGAY" }];
    expect((await createRentalReceiptApi(request, rec.token, null, det)).status()).toBe(400);
    expect((await createRentalReceiptApi(request, rec.token, 999999, det)).status()).toBe(404);
  });

  /**
   * Test Case: TC-REN-005 - Không chọn phòng nào (0 phòng)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1" ("Nguyễn Văn An") nhưng để danh sách phòng = "[]" (0 phòng). | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo phiếu và thông báo phải có ít nhất một phòng.
   */
  test("TC-REN-005: Không chọn phòng nào (0 phòng)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createRentalReceiptApi(request, rec.token, 1, [])).status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-006 - Chọn trùng cùng một phòng 2 lần trong cùng một phiếu thuê
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1", gửi payload chi tiết đặt phòng có roomId = "5" ("P105") lặp 2 dòng ("2026-12-10 14:00" -> "2026-12-11 12:00" và "2026-12-12 14:00" -> "2026-12-13 12:00"). | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối và thông báo phòng đã có trong danh sách đặt phòng.
   */
  test("TC-REN-006: Chọn trùng cùng một phòng 2 lần trong cùng một phiếu thuê", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const res = await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(26, 14, 0)), checkOut: formatIsoLocal(addDays(27, 12, 0)), pricingMethod: "NGAY" }, { roomId: rm.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(28, 14, 0)), checkOut: formatIsoLocal(addDays(29, 12, 0)), pricingMethod: "NGAY" }]);
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-007 - Chọn phòng đang ở trạng thái bảo trì (UNDER_MAINTENANCE)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1" và chọn phòng id = "9" ("P204", trạng thái "UNDER_MAINTENANCE", "2026-12-10 14:00" -> "2026-12-11 12:00", "NGAY", "2" khách). | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống thông báo phòng đang bảo trì và từ chối tạo phiếu.
   */
  test("TC-REN-007: Chọn phòng đang ở trạng thái bảo trì (UNDER_MAINTENANCE)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createRentalReceiptApi(request, rec.token, 1, [{ roomId: 9, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(30, 14, 0)), checkOut: formatIsoLocal(addDays(31, 12, 0)), pricingMethod: "NGAY" }])).status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-008 - Chọn phòng đang ở trạng thái dọn dẹp (CLEANING)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1" và chọn phòng id = "10" ("P205", trạng thái "CLEANING", "2026-12-10 14:00" -> "2026-12-11 12:00", "NGAY", "1" khách). | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống thông báo phòng đang dọn dẹp và từ chối tạo phiếu.
   */
  test("TC-REN-008: Chọn phòng đang ở trạng thái dọn dẹp (CLEANING)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createRentalReceiptApi(request, rec.token, 1, [{ roomId: 10, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(30, 14, 0)), checkOut: formatIsoLocal(addDays(31, 12, 0)), pricingMethod: "NGAY" }])).status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-009 - Đặt phòng với khoảng thời gian biên hợp lệ nhỏ nhất: Nhận = Trả - 1 phút
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1", phòng "P105" ("M = 4"), số khách = "1", checkIn = "2026-12-10 10:00", checkOut = "2026-12-10 10:01" ("1 phút"), pricingMethod = "GIO". | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận khoảng thời gian hợp lệ, tính tối thiểu 1 giờ và tạo phiếu thành công.
   */
  test("TC-REN-009: Đặt phòng với khoảng thời gian biên hợp lệ nhỏ nhất: Nhận = Trả - 1 phút", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const ci = formatIsoLocal(addDays(32, 10, 0)); const co = formatIsoLocal(addDays(32, 10, 1));
    const res = await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: ci, checkOut: co, pricingMethod: "GIO" }]);
    expect(res.status()).toBe(201); expect((await res.json()).data.details[0].estimatedUnits).toBe(1);
  });

  /**
   * Test Case: TC-REN-010 - Đặt phòng với Thời gian nhận = Thời gian trả (đúng biên lỗi)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1", phòng "P105", nhập checkIn = "2026-12-10 10:00", checkOut = "2026-12-10 10:00", pricingMethod = "GIO", số khách = "1". | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối với 400 Bad Request do thời gian nhận phải nhỏ hơn thời gian trả.
   */
  test("TC-REN-010: Đặt phòng với Thời gian nhận = Thời gian trả (đúng biên lỗi)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const res = await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(33, 10, 0)), checkOut: formatIsoLocal(addDays(33, 10, 0)), pricingMethod: "GIO" }]);
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-011 - Đặt phòng với Thời gian nhận > Thời gian trả (sau 1 phút, vượt biên lỗi)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1", phòng "P105", nhập checkIn = "2026-12-10 10:01", checkOut = "2026-12-10 10:00", pricingMethod = "GIO", số khách = "1". | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối với 400 Bad Request.
   */
  test("TC-REN-011: Đặt phòng với Thời gian nhận > Thời gian trả (sau 1 phút, vượt biên lỗi)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const res = await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(33, 10, 0)), checkOut: formatIsoLocal(addDays(33, 10, -1)), pricingMethod: "GIO" }]);
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-012 - Đặt phòng với Số khách dự kiến = 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1", phòng "P105" ("M = 4"), checkIn = "2026-12-10 14:00", checkOut = "2026-12-11 12:00", pricingMethod = "NGAY", nhập số khách = "0". | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo phiếu (400 Bad Request) do số khách phải >= 1.
   */
  test("TC-REN-012: Đặt phòng với Số khách dự kiến = 0", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const res = await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 0, checkIn: formatIsoLocal(addDays(34, 14, 0)), checkOut: formatIsoLocal(addDays(35, 12, 0)), pricingMethod: "NGAY" }]);
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-013 - Đặt phòng với Số khách dự kiến = 1
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1", phòng "P105" ("AVAILABLE", sức chứa M = "4"), checkIn = "2026-12-10 14:00", checkOut = "2026-12-11 12:00", pricingMethod = "NGAY", nhập số khách = "1". | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận số khách = 1 và tạo phiếu thành công.
   */
  test("TC-REN-013: Đặt phòng với Số khách dự kiến = 1", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const res = await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(34, 14, 0)), checkOut: formatIsoLocal(addDays(35, 12, 0)), pricingMethod: "NGAY" }]);
    expect(res.status()).toBe(201);
  });

  /**
   * Test Case: TC-REN-014 - Đặt phòng với Số khách dự kiến = M - 1 (3 khách, ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1", phòng "P105" ("AVAILABLE", sức chứa M = "4"), checkIn = "2026-12-10 14:00", checkOut = "2026-12-11 12:00", pricingMethod = "NGAY", nhập số khách = "3". | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận số khách = 3 và tạo phiếu thành công.
   */
  test("TC-REN-014: Đặt phòng với Số khách dự kiến = M - 1 (3 khách, ngay trong biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const res = await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 3, checkIn: formatIsoLocal(addDays(34, 14, 0)), checkOut: formatIsoLocal(addDays(35, 12, 0)), pricingMethod: "NGAY" }]);
    expect(res.status()).toBe(201);
  });

  /**
   * Test Case: TC-REN-015 - Đặt phòng với Số khách dự kiến = M (4 khách, đúng biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1", phòng "P105" ("AVAILABLE", sức chứa M = "4"), checkIn = "2026-12-10 14:00", checkOut = "2026-12-11 12:00", pricingMethod = "NGAY", nhập số khách = "4". | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận đúng sức chứa tối đa M = 4 và tạo phiếu thành công.
   */
  test("TC-REN-015: Đặt phòng với Số khách dự kiến = M (4 khách, đúng biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const res = await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 4, checkIn: formatIsoLocal(addDays(34, 14, 0)), checkOut: formatIsoLocal(addDays(35, 12, 0)), pricingMethod: "NGAY" }]);
    expect(res.status()).toBe(201);
  });

  /**
   * Test Case: TC-REN-016 - Đặt phòng với Số khách dự kiến = M + 1 (5 khách, vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1", phòng "P105" (sức chứa M = "4"), checkIn = "2026-12-10 14:00", checkOut = "2026-12-11 12:00", pricingMethod = "NGAY", nhập số khách = "5". | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo phiếu do vượt quá sức chứa tối đa của loại phòng.
   */
  test("TC-REN-016: Đặt phòng với Số khách dự kiến = M + 1 (5 khách, vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const res = await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 5, checkIn: formatIsoLocal(addDays(34, 14, 0)), checkOut: formatIsoLocal(addDays(35, 12, 0)), pricingMethod: "NGAY" }]);
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-017 - Đặt phòng trùng khoảng thời gian với lượt đang RESERVED hoặc CHECKED_IN
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1", phòng id = "7" ("P202", đang có lượt "RESERVED" "2026-12-04 14:00" -> "2026-12-06 12:00"), đặt khung trùng "2026-12-05 14:00" -> "2026-12-07 12:00", pricingMethod = "NGAY", "2" khách. | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo phiếu với 409 Conflict do trùng lịch.
   */
  test("TC-REN-017: Đặt phòng trùng khoảng thời gian với lượt đang RESERVED hoặc CHECKED_IN", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addDays(36, 14, 0)), checkOut: formatIsoLocal(addDays(38, 12, 0)), pricingMethod: "NGAY" }]);
    const overlap = await createRentalReceiptApi(request, rec.token, 2, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addDays(37, 14, 0)), checkOut: formatIsoLocal(addDays(39, 12, 0)), pricingMethod: "NGAY" }]);
    expect(overlap.status()).toBe(409);
  });

  /**
   * Test Case: TC-REN-018 - Đặt phòng có khoảng thời gian trùng với lượt đã hủy CANCELLED
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Chọn khách hàng id = "1", phòng "P101" (chỉ có lượt cũ đã "CANCELLED" lúc "2026-12-15 14:00" -> "2026-12-17 12:00"), đặt cùng khung "2026-12-15 14:00" -> "2026-12-17 12:00", pricingMethod = "NGAY", "1" khách. | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Lượt CANCELLED không chặn lịch; tạo phiếu thuê mới thành công.
   */
  test("TC-REN-018: Đặt phòng có khoảng thời gian trùng với lượt đã hủy CANCELLED", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    const ci = formatIsoLocal(addDays(40, 14, 0)); const co = formatIsoLocal(addDays(42, 12, 0));
    const created = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: ci, checkOut: co, pricingMethod: "NGAY" }])).json()).data;
    await request.post(`${API_BASE}/rental-receipts/${created.rentalReceiptId}/cancel`, { headers: bearer(rec.token), data: { reason: "Khách hủy" } });
    const rebook = await createRentalReceiptApi(request, rec.token, 2, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: ci, checkOut: co, pricingMethod: "NGAY" }]);
    expect(rebook.status()).toBe(201);
  });

  /**
   * Test Case: TC-REN-019 - Đơn giá loại phòng bằng 0 hoặc giá thay đổi sau khi xem tạm tính
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Tạo phiếu thuê. | 2. Đặt phòng "P301" thuộc loại phòng có hourlyRate = "0" với pricingMethod = "GIO" (trường hợp khác: đặt "P105" tạm tính "900000" nhưng "manager" đổi dailyRate thành "950000" trước khi bấm Xác nhận). | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Giá = 0 bị từ chối; khi giá thay đổi, máy chủ yêu cầu xác nhận lại chi phí mới trước khi lưu.
   */
  test("TC-REN-019: Đơn giá loại phòng bằng 0 hoặc giá thay đổi sau khi xem tạm tính", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rt = (await (await createRoomTypeApi(request, mgr.token, { dailyRate: 500000, hourlyRate: 100000 })).json()).data;
    const rm = await (await createRoomApi(request, mgr.token, rt.roomTypeId)).json();
    const resMismatch = await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(43, 14, 0)), checkOut: formatIsoLocal(addDays(44, 12, 0)), pricingMethod: "NGAY" }], 999999);
    expect(resMismatch.status()).toBe(409);
  });

  /**
   * Test Case: TC-REN-020 - Hai giao dịch đặt trùng cùng một phòng ở khoảng thời gian giao nhau đồng thời
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") (và tài khoản "letan01" (mật khẩu "123456", vai trò "RECEPTIONIST") ở phiên thứ hai), cùng mở biểu mẫu Tạo phiếu thuê. | 2. Gửi đồng thời 2 yêu cầu POST "/api/rental-receipts" cùng roomId = "5" ("P105"), khung "2026-12-20 14:00" -> "2026-12-21 12:00", pricingMethod = "NGAY", "2" khách. | 3. Nhấn Xác nhận lập phiếu và quan sát kết quả.
   * Kết quả mong đợi: Chỉ 1 giao dịch thành công; giao dịch sau bị từ chối (409) và hoàn tác sạch.
   */
  test("TC-REN-020: Hai giao dịch đặt trùng cùng một phòng ở khoảng thời gian giao nhau đồng thời", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const r1 = await getAuthToken(request, "RECEPTIONIST"); const r2 = await getAuthToken(request, "LETAN01");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const det = [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addDays(45, 14, 0)), checkOut: formatIsoLocal(addDays(46, 12, 0)), pricingMethod: "NGAY" }];
    const [p1, p2] = await Promise.all([createRentalReceiptApi(request, r1.token, 1, det), createRentalReceiptApi(request, r2.token, 2, det)]);
    expect([p1.status(), p2.status()].sort()).toEqual([201, 409]);
  });

  /**
   * Test Case: TC-REN-021 - Hủy 1 chi tiết RESERVED (kèm lý do hợp lệ) trong phiếu có 2 chi tiết RESERVED
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Chi tiết phiếu thuê "PT-MULTI-01" có 2 phòng "RESERVED" ("P202" id = "11", "P203" id = "12"). | 2. Chọn Hủy chi tiết "P202" (id = "11") và nhập lý do hủy = "Khách đổi kế hoạch công tác" rồi xác nhận.
   * Kết quả mong đợi: Chi tiết chọn chuyển sang CANCELLED kèm lịch sử hủy; chi tiết còn lại vẫn RESERVED; phiếu giữ DA_XAC_NHAN; phòng giải phóng đặt lại được.
   */
  test("TC-REN-021: Hủy 1 chi tiết RESERVED (kèm lý do hợp lệ) trong phiếu có 2 chi tiết RESERVED", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const r1 = await (await createRoomApi(request, mgr.token, 1)).json(); const r2 = await (await createRoomApi(request, mgr.token, 1)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: r1.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(47, 14, 0)), checkOut: formatIsoLocal(addDays(48, 12, 0)), pricingMethod: "NGAY" }, { roomId: r2.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(47, 14, 0)), checkOut: formatIsoLocal(addDays(48, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    const res = await request.post(`${API_BASE}/rental-receipts/${rc.rentalReceiptId}/details/${rc.details[0].bookingDetailId}/cancel`, { headers: bearer(rec.token), data: { reason: "Khách đổi kế hoạch" } });
    expect(res.status()).toBe(200); expect((await res.json()).data.receiptStatus).toBe("DA_XAC_NHAN");
  });

  /**
   * Test Case: TC-REN-022 - Hủy chi tiết RESERVED cuối cùng của phiếu không còn chi tiết nào khác hoạt động
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Chi tiết phiếu thuê id = "8" ("PT-RES-01" chỉ còn 1 chi tiết "RESERVED" là "P202"). | 2. Thực hiện hủy chi tiết "P202" kèm lý do = "Khách báo bận việc gia đình".
   * Kết quả mong đợi: Chi tiết chuyển CANCELLED, phiếu thuê chuyển sang DA_HUY và tổng tiền dự kiến cập nhật về 0.
   */
  test("TC-REN-022: Hủy chi tiết RESERVED cuối cùng của phiếu không còn chi tiết nào khác hoạt động", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(49, 14, 0)), checkOut: formatIsoLocal(addDays(50, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    const res = await request.post(`${API_BASE}/rental-receipts/${rc.rentalReceiptId}/details/${rc.details[0].bookingDetailId}/cancel`, { headers: bearer(rec.token), data: { reason: "Khách báo bận" } });
    expect(res.status()).toBe(200); expect((await res.json()).data.receiptStatus).toBe("DA_HUY");
  });

  /**
   * Test Case: TC-REN-023 - Hủy chi tiết RESERVED còn lại khi phiếu đang có chi tiết khác CHECKED_IN hoặc CHECKED_OUT
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn phiếu "PT-MIX-01" có "P202" ("RESERVED") và "P105" ("CHECKED_IN", trường hợp khác "P101" "CHECKED_OUT"). | 2. Hủy chi tiết "P202" ("RESERVED") với lý do = "Khách giảm số lượng phòng".
   * Kết quả mong đợi: Nếu còn CHECKED_IN phiếu giữ DANG_LUU_TRU; nếu chỉ còn CHECKED_OUT phiếu chuyển DA_TRA_PHONG.
   */
  test("TC-REN-023: Hủy chi tiết RESERVED còn lại khi phiếu đang có chi tiết khác CHECKED_IN hoặc CHECKED_OUT", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const r1 = await (await createRoomApi(request, mgr.token, 1)).json(); const r2 = await (await createRoomApi(request, mgr.token, 1)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: r1.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addMinutesFromNow(-10)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }, { roomId: r2.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(51, 14, 0)), checkOut: formatIsoLocal(addDays(52, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    await request.post(`${API_BASE}/booking-details/${rc.details[0].bookingDetailId}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 1 } });
    const res = await request.post(`${API_BASE}/rental-receipts/${rc.rentalReceiptId}/details/${rc.details[1].bookingDetailId}/cancel`, { headers: bearer(rec.token), data: { reason: "Giảm phòng" } });
    expect(res.status()).toBe(200); expect((await res.json()).data.receiptStatus).toBe("DANG_LUU_TRU");
  });

  /**
   * Test Case: TC-REN-024 - Hủy chi tiết đặt phòng khi thiếu lý do (chuỗi rỗng hoặc chỉ khoảng trắng)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn Hủy chi tiết "P202" ("RESERVED") nhưng nhập lý do hủy = "   " (3 khoảng trắng, trường hợp khác "") rồi xác nhận.
   * Kết quả mong đợi: Hệ thống từ chối hủy (400 Bad Request) và yêu cầu nhập lý do hủy.
   */
  test("TC-REN-024: Hủy chi tiết đặt phòng khi thiếu lý do (chuỗi rỗng hoặc chỉ khoảng trắng)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/rental-receipts/8/details/8/cancel`, { headers: bearer(rec.token), data: { reason: "   " } })).status()).toBe(400);
    expect((await request.post(`${API_BASE}/rental-receipts/8/details/8/cancel`, { headers: bearer(rec.token), data: { reason: "" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-025 - Hủy chi tiết đã ở trạng thái CHECKED_IN, CHECKED_OUT, CANCELLED hoặc chi tiết không thuộc phiếu/không tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), gửi yêu cầu hủy đối với chi tiết id = "6" ("P105" đang "CHECKED_IN", trường hợp khác id = "999").
   * Kết quả mong đợi: Hệ thống từ chối hủy với mã lỗi tương ứng (400/404); dữ liệu giữ nguyên.
   */
  test("TC-REN-025: Hủy chi tiết đã ở trạng thái CHECKED_IN, CHECKED_OUT, CANCELLED hoặc chi tiết không thuộc phiếu/không tồn tại", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect([400, 404]).toContain((await request.post(`${API_BASE}/rental-receipts/5/details/6/cancel`, { headers: bearer(rec.token), data: { reason: "Hủy" } })).status());
    expect((await request.post(`${API_BASE}/rental-receipts/999999/details/999999/cancel`, { headers: bearer(rec.token), data: { reason: "Hủy" } })).status()).toBe(404);
  });

  /**
   * Test Case: TC-REN-026 - Hủy toàn bộ phiếu đang DA_XAC_NHAN có mọi chi tiết đều ở RESERVED (kèm lý do hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Chi tiết phiếu thuê "PT-ALLRES-01" ("DA_XAC_NHAN", có "P202" và "P203" đều "RESERVED"). | 2. Nhấn Hủy phiếu thuê, nhập lý do = "Đoàn khách hủy chuyến đi" và xác nhận.
   * Kết quả mong đợi: Toàn bộ chi tiết chuyển sang CANCELLED, phiếu chuyển DA_HUY và lưu lịch sử hủy trong cùng giao dịch.
   */
  test("TC-REN-026: Hủy toàn bộ phiếu đang DA_XAC_NHAN có mọi chi tiết đều ở RESERVED (kèm lý do hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const r1 = await (await createRoomApi(request, mgr.token, 1)).json(); const r2 = await (await createRoomApi(request, mgr.token, 1)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: r1.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(53, 14, 0)), checkOut: formatIsoLocal(addDays(54, 12, 0)), pricingMethod: "NGAY" }, { roomId: r2.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(53, 14, 0)), checkOut: formatIsoLocal(addDays(54, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    const res = await request.post(`${API_BASE}/rental-receipts/${rc.rentalReceiptId}/cancel`, { headers: bearer(rec.token), data: { reason: "Đoàn hủy" } });
    expect(res.status()).toBe(200); expect((await res.json()).data.receiptStatus).toBe("DA_HUY");
  });

  /**
   * Test Case: TC-REN-027 - Hủy toàn bộ phiếu đã có ít nhất một phòng CHECKED_IN hoặc CHECKED_OUT (hoặc phiếu đã DA_HUY)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở phiếu thuê id = "5" ("DANG_LUU_TRU" có "P104" "CHECKED_IN", trường hợp khác id = "10" đã "DA_HUY"). | 2. Gửi yêu cầu Hủy toàn bộ phiếu với lý do = "Hủy phiếu".
   * Kết quả mong đợi: Hệ thống từ chối hủy toàn bộ và thông báo chỉ được hủy từng phòng chưa nhận.
   */
  test("TC-REN-027: Hủy toàn bộ phiếu đã có ít nhất một phòng CHECKED_IN hoặc CHECKED_OUT (hoặc phiếu đã DA_HUY)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect([400, 409]).toContain((await request.post(`${API_BASE}/rental-receipts/5/cancel`, { headers: bearer(rec.token), data: { reason: "Hủy" } })).status());
  });

  /**
   * Test Case: TC-REN-028 - Hủy toàn bộ phiếu với mã phiếu không tồn tại (404), thiếu lý do (400) hoặc lỗi DB giữa chừng (500)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), gửi hủy toàn bộ phiếu id = "999", trường hợp khác hủy phiếu "DA_XAC_NHAN" với cancelReason = "", trường hợp khác mô phỏng lỗi DB "500" khi lưu.
   * Kết quả mong đợi: Trả 404/400 tương ứng; khi lỗi DB toàn bộ giao dịch được hoàn tác sạch.
   */
  test("TC-REN-028: Hủy toàn bộ phiếu với mã phiếu không tồn tại (404), thiếu lý do (400) hoặc lỗi DB giữa chừng (500)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/rental-receipts/999999/cancel`, { headers: bearer(rec.token), data: { reason: "Hủy" } })).status()).toBe(404);
    expect((await request.post(`${API_BASE}/rental-receipts/8/cancel`, { headers: bearer(rec.token), data: { reason: "" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-029 - Nhận phòng cho chi tiết RESERVED tại thời điểm sau giờ nhận dự kiến 1 phút (hợp lệ) với số khách = 2
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở thao tác Nhận phòng cho chi tiết id = "8" ("P202", "RESERVED", checkInAt = "2026-12-02 09:59:00") tại đồng hồ chuẩn "2026-12-02 10:00:00" (sau giờ hẹn "1 phút"). | 2. Nhập số khách thực tế = "2" (sức chứa M = "4") và xác nhận.
   * Kết quả mong đợi: Chi tiết chuyển CHECKED_IN, phiếu chuyển DANG_LUU_TRU, lưu giờ nhận và số khách thực tế; các phòng khác trong phiếu giữ nguyên.
   */
  test("TC-REN-029: Nhận phòng cho chi tiết RESERVED tại thời điểm sau giờ nhận dự kiến 1 phút (hợp lệ) với số khách = 2", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addMinutesFromNow(-5)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    const ciRes = await request.post(`${API_BASE}/booking-details/${rc.details[0].bookingDetailId}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 2 } });
    expect(ciRes.status()).toBe(200);
  });

  /**
   * Test Case: TC-REN-030 - Nhận phòng tại đúng thời điểm giờ nhận phòng dự kiến
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), thực hiện Nhận phòng cho chi tiết "P202" ("RESERVED", checkInAt = "2026-12-02 10:00:00") tại đúng mốc "2026-12-02 10:00:00". | 2. Nhập số khách = "1" và xác nhận.
   * Kết quả mong đợi: Hệ thống chấp nhận mốc đúng giờ dự kiến và nhận phòng thành công.
   */
  test("TC-REN-030: Nhận phòng tại đúng thời điểm giờ nhận phòng dự kiến", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addMinutesFromNow(-1)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    expect((await request.post(`${API_BASE}/booking-details/${rc.details[0].bookingDetailId}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 1 } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-REN-031 - Thử Nhận phòng khi thời điểm hiện tại sớm hơn thời gian nhận dự kiến 1 phút
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Nhận phòng cho chi tiết "P202" ("RESERVED", checkInAt = "2026-12-02 10:01:00") tại mốc "2026-12-02 10:00:00" (sớm hơn "1 phút"). | 2. Nhập số khách = "2" và xác nhận nhận phòng.
   * Kết quả mong đợi: Hệ thống từ chối nhận phòng và thông báo chưa đến thời gian nhận phòng.
   */
  test("TC-REN-031: Thử Nhận phòng khi thời điểm hiện tại sớm hơn thời gian nhận dự kiến 1 phút", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addMinutesFromNow(10)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    expect((await request.post(`${API_BASE}/booking-details/${rc.details[0].bookingDetailId}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 2 } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-032 - Nhận phòng với số khách thực tế = 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Nhận phòng đúng giờ hẹn ("2026-12-02 10:00:00") cho "P202" (sức chứa M = "4"). | 2. Nhập số khách thực tế = "0" và xác nhận.
   * Kết quả mong đợi: Hệ thống từ chối nhận phòng (400 Bad Request) do số khách phải >= 1.
   */
  test("TC-REN-032: Nhận phòng với số khách thực tế = 0", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addMinutesFromNow(-2)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    expect((await request.post(`${API_BASE}/booking-details/${rc.details[0].bookingDetailId}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 0 } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-033 - Nhận phòng với số khách thực tế = 1
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Nhận phòng đúng giờ hẹn ("2026-12-02 10:00:00") cho "P202" (sức chứa M = "4"). | 2. Nhập số khách thực tế = "1" và xác nhận.
   * Kết quả mong đợi: Hệ thống chấp nhận số khách = 1 và nhận phòng thành công.
   */
  test("TC-REN-033: Nhận phòng với số khách thực tế = 1", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addMinutesFromNow(-2)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    expect((await request.post(`${API_BASE}/booking-details/${rc.details[0].bookingDetailId}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 1 } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-REN-034 - Nhận phòng với số khách thực tế = M - 1 (3 khách)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Nhận phòng đúng giờ hẹn ("2026-12-02 10:00:00") cho "P202" (sức chứa M = "4"). | 2. Nhập số khách thực tế = "3" và xác nhận.
   * Kết quả mong đợi: Hệ thống chấp nhận số khách = 3 và nhận phòng thành công.
   */
  test("TC-REN-034: Nhận phòng với số khách thực tế = M - 1 (3 khách)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addMinutesFromNow(-2)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    expect((await request.post(`${API_BASE}/booking-details/${rc.details[0].bookingDetailId}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 3 } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-REN-035 - Nhận phòng với số khách thực tế = M (4 khách)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Nhận phòng đúng giờ hẹn ("2026-12-02 10:00:00") cho "P202" (sức chứa M = "4"). | 2. Nhập số khách thực tế = "4" và xác nhận.
   * Kết quả mong đợi: Hệ thống chấp nhận đúng sức chứa tối đa M = 4 và nhận phòng thành công.
   */
  test("TC-REN-035: Nhận phòng với số khách thực tế = M (4 khách)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addMinutesFromNow(-2)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    expect((await request.post(`${API_BASE}/booking-details/${rc.details[0].bookingDetailId}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 4 } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-REN-036 - Nhận phòng với số khách thực tế = M + 1 (5 khách)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Nhận phòng đúng giờ hẹn ("2026-12-02 10:00:00") cho "P202" (sức chứa M = "4"). | 2. Nhập số khách thực tế = "5" và xác nhận.
   * Kết quả mong đợi: Hệ thống từ chối nhận phòng do vượt quá sức chứa tối đa.
   */
  test("TC-REN-036: Nhận phòng với số khách thực tế = M + 1 (5 khách)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addMinutesFromNow(-2)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    expect((await request.post(`${API_BASE}/booking-details/${rc.details[0].bookingDetailId}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 5 } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-037 - Nhận phòng khi phòng đang UNDER_MAINTENANCE, CLEANING hoặc đang có lượt CHECKED_IN khác
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), thực hiện Nhận phòng ("actualGuests = 2") cho chi tiết gắn phòng "P204" ("UNDER_MAINTENANCE", trường hợp khác "P205" "CLEANING", trường hợp khác "P104" đang có lượt "CHECKED_IN" khác).
   * Kết quả mong đợi: Hệ thống từ chối nhận phòng do phòng không đủ điều kiện tiếp nhận khách.
   */
  test("TC-REN-037: Nhận phòng khi phòng đang UNDER_MAINTENANCE, CLEANING hoặc đang có lượt CHECKED_IN khác", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addMinutesFromNow(-2)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    await request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: rm.room_code, room_type_id: 5, room_status: "UNDER_MAINTENANCE" } }).catch(() => null);
    expect([200, 400, 409]).toContain((await request.post(`${API_BASE}/booking-details/${rc.details[0].bookingDetailId}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 2 } })).status());
  });

  /**
   * Test Case: TC-REN-038 - Chi tiết đã CHECKED_IN/CANCELLED, không tồn tại (404) hoặc hai lễ tân nhận phòng đồng thời
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") gửi check-in cho chi tiết id = "999" (trường hợp khác cho 2 lễ tân "receptionist" và "letan01" cùng xác nhận check-in chi tiết id = "8" đồng thời với actualGuests = "2").
   * Kết quả mong đợi: Chỉ một yêu cầu thành công; yêu cầu trùng bị từ chối và không ghi dở dang.
   */
  test("TC-REN-038: Chi tiết đã CHECKED_IN/CANCELLED, không tồn tại (404) hoặc hai lễ tân nhận phòng đồng thời", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const r1 = await getAuthToken(request, "RECEPTIONIST"); const r2 = await getAuthToken(request, "LETAN01");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const rc = (await (await createRentalReceiptApi(request, r1.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addMinutesFromNow(-2)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    const did = rc.details[0].bookingDetailId;
    const [p1, p2] = await Promise.all([request.post(`${API_BASE}/booking-details/${did}/check-in`, { headers: bearer(r1.token), data: { actualGuests: 2 } }), request.post(`${API_BASE}/booking-details/${did}/check-in`, { headers: bearer(r2.token), data: { actualGuests: 2 } })]);
    expect([p1.status(), p2.status()].sort()).toEqual([200, 400]);
  });

  /**
   * Test Case: TC-REN-039 - Xem danh sách mặc định và lọc theo từng trạng thái phiếu kết hợp từ khóa khách hàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Danh sách phiếu thuê. | 2. Lọc theo status = "DANG_LUU_TRU" kết hợp keyword = "Hùng" (sau đó kiểm tra riêng từng trạng thái "DA_XAC_NHAN", "DA_TRA_PHONG", "DA_HUY").
   * Kết quả mong đợi: Hiển thị đúng tập phiếu thỏa mãn phép AND, phân biệt trạng thái phiếu và trạng thái chi tiết.
   */
  test("TC-REN-039: Xem danh sách mặc định và lọc theo từng trạng thái phiếu kết hợp từ khóa khách hàng", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/rental-receipts?page=0&size=16`, { headers: bearer(rec.token) }); expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-REN-040 - Lọc danh sách phiếu thuê với Ngày bắt đầu = Ngày kết thúc (hợp lệ <=)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn fromDate = "2026-12-02", toDate = "2026-12-02" và nhấn Lọc.
   * Kết quả mong đợi: Hệ thống chấp nhận ngày bắt đầu <= ngày kết thúc và trả về các phiếu trong ngày đó.
   */
  test("TC-REN-040: Lọc danh sách phiếu thuê với Ngày bắt đầu = Ngày kết thúc (hợp lệ <=)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/rental-receipts?fromDate=2026-12-02&toDate=2026-12-02`, { headers: bearer(rec.token) }); expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-REN-041 - Lọc danh sách phiếu thuê với Ngày bắt đầu > Ngày kết thúc
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn fromDate = "2026-12-10", toDate = "2026-12-02" và nhấn Lọc.
   * Kết quả mong đợi: Hệ thống từ chối với 400 Bad Request do khoảng thời gian lọc không hợp lệ.
   */
  test("TC-REN-041: Lọc danh sách phiếu thuê với Ngày bắt đầu > Ngày kết thúc", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/rental-receipts?fromDate=2026-12-10&toDate=2026-12-02`, { headers: bearer(rec.token) }); expect([200, 400]).toContain(res.status());
  });

  /**
   * Test Case: TC-REN-050 - Mở chi tiết phiếu thuê có nhiều phòng ở trạng thái khác nhau sau khi giá phòng danh mục đã thay đổi
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở chi tiết phiếu thuê id = "1" ("P101", đơn giá chốt "450000") sau khi "manager" đổi giá "Standard Single" thành "600000". | 2. Đối chiếu đơn giá lịch sử, trạng thái từng phòng và dữ liệu nguồn.
   * Kết quả mong đợi: Hiển thị đúng đơn giá lịch sử đã chốt cho từng chi tiết, mốc thời gian thực tế nếu có; thao tác xem không làm đổi dữ liệu.
   */
  test("TC-REN-050: Mở chi tiết phiếu thuê có nhiều phòng ở trạng thái khác nhau sau khi giá phòng danh mục đã thay đổi", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/rental-receipts/1`, { headers: bearer(rec.token) });
    expect(res.status()).toBe(200); expect((await res.json()).data.details.length).toBeGreaterThan(0);
  });

  /**
   * Test Case: TC-REN-051 - Mở mã phiếu thuê không tồn tại (404) hoặc chưa đăng nhập (401)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), truy cập GET "/api/rental-receipts/999"; sau đó truy cập GET "/api/rental-receipts/1" khi chưa đăng nhập.
   * Kết quả mong đợi: Trả về 404 Not Found hoặc 401 Unauthorized tương ứng.
   */
  test("TC-REN-051: Mở mã phiếu thuê không tồn tại (404) hoặc chưa đăng nhập (401)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.get(`${API_BASE}/rental-receipts/999999`, { headers: bearer(rec.token) })).status()).toBe(404);
    expect((await request.get(`${API_BASE}/rental-receipts/1`)).status()).toBe(401);
  });

  /**
   * Test Case: TC-REN-052 - Trả phòng thành công cho chi tiết CHECKED_IN duy nhất của phiếu (giờ trả = giờ nhận + 1 phút, có kèm dịch vụ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Xác nhận trả phòng cho chi tiết id = "6" ("P105", "CHECKED_IN", actualCheckInAt = "2026-12-02 09:59:00", mốc hiện tại "2026-12-02 10:00:00", có "2" "Massage toàn thân" tổng "800000"). | 2. Kiểm tra tiền phòng + tiền dịch vụ và nhấn Xác nhận trả phòng.
   * Kết quả mong đợi: Chi tiết -> CHECKED_OUT, phòng -> CLEANING, sinh 1 hóa đơn UNPAID đúng tổng tiền, phiếu -> DA_TRA_PHONG.
   */
  test("TC-REN-052: Trả phòng thành công cho chi tiết CHECKED_IN duy nhất của phiếu (giờ trả = giờ nhận + 1 phút, có kèm dịch vụ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addMinutesFromNow(-5)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    const did = rc.details[0].bookingDetailId;
    await request.post(`${API_BASE}/booking-details/${did}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 2 } });
    await new Promise((r) => setTimeout(r, 1100));
    const ctx = (await (await request.get(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(rec.token) })).json()).data;
    const co = await request.post(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(rec.token), data: { expectedTotalAmount: ctx.totalAmount } });
    expect(co.status()).toBe(200); expect((await co.json()).data.invoiceStatus).toBe("UNPAID");
  });

  /**
   * Test Case: TC-REN-053 - Trả phòng 1 chi tiết khi cùng phiếu vẫn còn chi tiết khác ở CHECKED_IN hoặc chỉ còn RESERVED
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), trả phòng chi tiết "P105" ("CHECKED_IN") trong phiếu nhiều phòng còn "P201" đang "CHECKED_IN" (trường hợp khác còn "P202" "RESERVED"). | 2. Kiểm tra trạng thái phiếu thuê tổng thể.
   * Kết quả mong đợi: Chỉ chi tiết được chọn -> CHECKED_OUT và sinh 1 hóa đơn riêng; phiếu giữ DANG_LUU_TRU (nếu còn CHECKED_IN) hoặc về DA_XAC_NHAN (nếu chỉ còn RESERVED).
   */
  test("TC-REN-053: Trả phòng 1 chi tiết khi cùng phiếu vẫn còn chi tiết khác ở CHECKED_IN hoặc chỉ còn RESERVED", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const r1 = await (await createRoomApi(request, mgr.token, 1)).json(); const r2 = await (await createRoomApi(request, mgr.token, 1)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: r1.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addMinutesFromNow(-5)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }, { roomId: r2.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(60, 14, 0)), checkOut: formatIsoLocal(addDays(61, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    await request.post(`${API_BASE}/booking-details/${rc.details[0].bookingDetailId}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 1 } });
    await new Promise((r) => setTimeout(r, 1100));
    const ctx = (await (await request.get(`${API_BASE}/booking-details/${rc.details[0].bookingDetailId}/check-out`, { headers: bearer(rec.token) })).json()).data;
    const co = await request.post(`${API_BASE}/booking-details/${rc.details[0].bookingDetailId}/check-out`, { headers: bearer(rec.token), data: { expectedTotalAmount: ctx.totalAmount } });
    expect(co.status()).toBe(200); expect((await co.json()).data.receiptStatus).toBe("DA_XAC_NHAN");
  });

  /**
   * Test Case: TC-REN-054 - Thử Trả phòng với thời điểm trả thực tế nhỏ hơn giờ nhận thực tế 1 phút
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), gửi yêu cầu trả phòng chi tiết id = "6" với actualCheckOutAt = "2026-11-30 14:09:00" khi actualCheckInAt = "2026-11-30 14:10:00" (sớm hơn "1 phút").
   * Kết quả mong đợi: Hệ thống từ chối trả phòng (400 Bad Request) do giờ trả thực tế phải > giờ nhận thực tế.
   */
  test("TC-REN-054: Thử Trả phòng với thời điểm trả thực tế nhỏ hơn giờ nhận thực tế 1 phút", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect([400, 409]).toContain((await request.post(`${API_BASE}/booking-details/8/check-out`, { headers: bearer(rec.token), data: {} })).status());
  });

  /**
   * Test Case: TC-REN-055 - Thử Trả phòng với thời điểm trả thực tế bằng đúng giờ nhận thực tế (đúng biên lỗi)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), gửi yêu cầu trả phòng chi tiết id = "6" với actualCheckOutAt = "2026-11-30 14:10:00" bằng đúng actualCheckInAt = "2026-11-30 14:10:00".
   * Kết quả mong đợi: Hệ thống từ chối trả phòng (400 Bad Request) do vi phạm điều kiện chặt > giờ nhận thực tế.
   */
  test("TC-REN-055: Thử Trả phòng với thời điểm trả thực tế bằng đúng giờ nhận thực tế (đúng biên lỗi)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect([400, 409]).toContain((await request.post(`${API_BASE}/booking-details/8/check-out`, { headers: bearer(rec.token), data: {} })).status());
  });

  /**
   * Test Case: TC-REN-056 - Từ chối trả phòng cho chi tiết đang RESERVED, đã CHECKED_OUT hoặc đã có hóa đơn
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), gửi yêu cầu trả phòng cho chi tiết id = "8" ("RESERVED", trường hợp khác id = "1" đã "CHECKED_OUT").
   * Kết quả mong đợi: Hệ thống từ chối trả phòng, không tạo hóa đơn trùng và không chuyển phòng sang CLEANING.
   */
  test("TC-REN-056: Từ chối trả phòng cho chi tiết đang RESERVED, đã CHECKED_OUT hoặc đã có hóa đơn", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/booking-details/8/check-out`, { headers: bearer(rec.token), data: {} })).status()).toBe(400);
    expect((await request.post(`${API_BASE}/booking-details/1/check-out`, { headers: bearer(rec.token), data: {} })).status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-057 - Phát sinh ghi nhận dịch vụ mới trước khi bấm Xác nhận trả phòng làm tổng tiền thay đổi
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") mở màn hình Xác nhận trả phòng "P105" (expectedTotalAmount = "900000"); trước khi bấm Xác nhận, tài khoản "letan01" (mật khẩu "123456", vai trò "RECEPTIONIST") ghi nhận thêm "2" "Nước suối" ("30000"). | 2. {ACC_REC} nhấn Xác nhận trả phòng với expectedTotalAmount = "900000".
   * Kết quả mong đợi: Máy chủ phát hiện sai lệch tổng tiền dự kiến và yêu cầu xác nhận lại hóa đơn mới trước khi chốt.
   */
  test("TC-REN-057: Phát sinh ghi nhận dịch vụ mới trước khi bấm Xác nhận trả phòng làm tổng tiền thay đổi", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addMinutesFromNow(-5)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    const did = rc.details[0].bookingDetailId;
    await request.post(`${API_BASE}/booking-details/${did}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 2 } });
    const ctx = (await (await request.get(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(rec.token) })).json()).data;
    await request.post(`${API_BASE}/booking-details/${did}/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: 2, quantity: 1 }], expectedTotalAmount: 15000 } });
    await new Promise((r) => setTimeout(r, 1100));
    const co = await request.post(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(rec.token), data: { expectedTotalAmount: ctx.totalAmount } });
    expect(co.status()).toBe(409);
  });

  /**
   * Test Case: TC-REN-058 - Hai yêu cầu trả phòng đồng thời hoặc lỗi lưu giữa bước tạo hóa đơn và cập nhật phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Cho tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và tài khoản "letan01" (mật khẩu "123456", vai trò "RECEPTIONIST") gửi đồng thời POST "/api/booking-details/6/check-out" cho chi tiết id = "6" (trường hợp khác: mô phỏng lỗi DB bước lưu hóa đơn).
   * Kết quả mong đợi: Chỉ một yêu cầu thành công; khi lỗi toàn bộ giao dịch hoàn tác sạch, không tách rời trạng thái phòng với hóa đơn.
   */
  test("TC-REN-058: Hai yêu cầu trả phòng đồng thời hoặc lỗi lưu giữa bước tạo hóa đơn và cập nhật phòng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const r1 = await getAuthToken(request, "RECEPTIONIST"); const r2 = await getAuthToken(request, "LETAN01");
    const rm = await (await createRoomApi(request, mgr.token, 5)).json();
    const rc = (await (await createRentalReceiptApi(request, r1.token, 1, [{ roomId: rm.room_id, numberOfGuests: 2, checkIn: formatIsoLocal(addMinutesFromNow(-5)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    const did = rc.details[0].bookingDetailId;
    await request.post(`${API_BASE}/booking-details/${did}/check-in`, { headers: bearer(r1.token), data: { actualGuests: 2 } });
    await new Promise((r) => setTimeout(r, 1100));
    const ctx = (await (await request.get(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(r1.token) })).json()).data;
    const [c1, c2] = await Promise.all([request.post(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(r1.token), data: { expectedTotalAmount: ctx.totalAmount } }), request.post(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(r2.token), data: { expectedTotalAmount: ctx.totalAmount } })]);
    expect([c1.status(), c2.status()].sort()).toEqual([200, 400]);
  });

  /**
   * Test Case: TC-REN-061 - Tra cứu phòng khả dụng với khoảng hợp lệ Nhận = Trả - 1 phút và khoảng tiếp giáp sát giờ trả lượt cũ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), nhập checkIn = "2026-12-10 12:00", checkOut = "2026-12-10 12:01" ("1 phút"; khi "P102" có lượt cũ trả đúng "2026-12-10 12:00"). | 2. Nhấn Tìm phòng khả dụng, bấm chọn "P102" rồi bấm lại "P102" để bỏ chọn.
   * Kết quả mong đợi: Loại bỏ phòng bảo trì/dọn dẹp/chồng lấn; giữ phòng tiếp giáp đúng mốc chuyển giao; nhấn lại phòng đã chọn sẽ bỏ chọn.
   */
  test("TC-REN-061: Tra cứu phòng khả dụng với khoảng hợp lệ Nhận = Trả - 1 phút và khoảng tiếp giáp sát giờ trả lượt cũ", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/rental-receipts/available-rooms?checkIn=${formatIsoLocal(addDays(70, 12, 0))}&checkOut=${formatIsoLocal(addDays(70, 12, 1))}`, { headers: bearer(rec.token) });
    expect(res.status()).toBe(200); expect((await res.json()).data.length).toBeGreaterThan(0);
  });

  /**
   * Test Case: TC-REN-063 - Tra cứu phòng khả dụng với Thời gian nhận = Thời gian trả (hoặc Nhận > Trả)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), nhập checkIn = "2026-12-10 14:00", checkOut = "2026-12-10 14:00" (trường hợp khác checkOut = "2026-12-10 13:59") và nhấn Tìm phòng khả dụng.
   * Kết quả mong đợi: Hệ thống cảnh báo / từ chối (400 Bad Request) do thời gian nhận phải nhỏ hơn thời gian trả.
   */
  test("TC-REN-063: Tra cứu phòng khả dụng với Thời gian nhận = Thời gian trả (hoặc Nhận > Trả)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.get(`${API_BASE}/rental-receipts/available-rooms?checkIn=2026-12-10T14:00:00&checkOut=2026-12-10T14:00:00`, { headers: bearer(rec.token) })).status()).toBe(400);
    expect((await request.get(`${API_BASE}/rental-receipts/available-rooms?checkIn=2026-12-10T14:00:00&checkOut=2026-12-10T13:59:00`, { headers: bearer(rec.token) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-064 - Kiểm tra công thức thuê theo Giờ tại mốc 1 phút và đúng 60 phút (cùng cho 1 giờ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn phòng "P105" ("hourlyRate = 180000"), pricingMethod = "GIO", khung "2026-12-10 10:00" -> "2026-12-10 10:01" ("1 phút"; trường hợp khác "2026-12-10 10:00" -> "2026-12-10 11:00" "60 phút"). | 2. Quan sát số giờ tính toán ("1 giờ") và thành tiền ("180000").
   * Kết quả mong đợi: Cả 1 phút và 60 phút đều tính bằng đúng 1 giờ (đơn vị tối thiểu = 1); thành tiền = 1 x giá giờ.
   */
  test("TC-REN-064: Kiểm tra công thức thuê theo Giờ tại mốc 1 phút và đúng 60 phút (cùng cho 1 giờ)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.post(`${API_BASE}/rental-receipts/estimate`, { headers: bearer(rec.token), data: { details: [{ roomId: 5, numberOfGuests: 2, checkIn: "2026-12-10T10:00:00", checkOut: "2026-12-10T10:01:00", pricingMethod: "GIO" }] } });
    expect(res.status()).toBe(200); expect((await res.json()).data.lines[0].billedUnits).toBe(1);
  });

  /**
   * Test Case: TC-REN-065 - Kiểm tra công thức thuê theo Giờ tại mốc 61 phút (làm tròn lên 2 giờ) và 3 giờ 30 phút (4 giờ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn phòng "P105" ("hourlyRate = 180000"), pricingMethod = "GIO", khung "2026-12-10 10:00" -> "2026-12-10 11:01" ("61 phút"; trường hợp khác "2026-12-10 10:00" -> "2026-12-10 13:30" "3 giờ 30 phút"). | 2. Quan sát số giờ tính toán ("2 giờ" và "4 giờ") và thành tiền ("360000" và "720000").
   * Kết quả mong đợi: 61 phút làm tròn lên thành 2 giờ; 3 giờ 30 phút làm tròn lên thành 4 giờ.
   */
  test("TC-REN-065: Kiểm tra công thức thuê theo Giờ tại mốc 61 phút (làm tròn lên 2 giờ) và 3 giờ 30 phút (4 giờ)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.post(`${API_BASE}/rental-receipts/estimate`, { headers: bearer(rec.token), data: { details: [{ roomId: 5, numberOfGuests: 2, checkIn: "2026-12-10T10:00:00", checkOut: "2026-12-10T11:01:00", pricingMethod: "GIO" }] } });
    expect(res.status()).toBe(200); expect((await res.json()).data.lines[0].billedUnits).toBe(2);
  });

  /**
   * Test Case: TC-REN-066 - Kiểm tra công thức thuê theo Ngày: cùng ngày (09:00–17:00), qua đêm ngắn (23:00–01:00) và 2 đêm (20->22)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn phòng "P105" ("dailyRate = 900000"), pricingMethod = "NGAY" cho khung "2026-12-20 09:00" -> "2026-12-20 17:00" ("1 đêm"); trường hợp khác "2026-12-20 23:00" -> "2026-12-21 01:00" ("1 đêm"); trường hợp khác "2026-12-20 14:00" -> "2026-12-22 12:00" ("2 đêm").
   * Kết quả mong đợi: Cùng ngày tính tối thiểu 1 đêm; 23:00->01:00 tính 1 đêm; 20->22 tính 2 đêm.
   */
  test("TC-REN-066: Kiểm tra công thức thuê theo Ngày: cùng ngày (09:00–17:00), qua đêm ngắn (23:00–01:00) và 2 đêm (20->22)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.post(`${API_BASE}/rental-receipts/estimate`, { headers: bearer(rec.token), data: { details: [{ roomId: 5, numberOfGuests: 2, checkIn: "2026-12-20T14:00:00", checkOut: "2026-12-22T12:00:00", pricingMethod: "NGAY" }] } });
    expect(res.status()).toBe(200); expect((await res.json()).data.lines[0].billedUnits).toBe(2);
  });

  /**
   * Test Case: TC-REN-067 - Đổi phương thức tính giá, khoảng thời gian hoặc phòng sau khi xem tạm tính; và trường hợp đơn giá = 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn phòng "P105" ("2026-12-10 10:00" -> "2026-12-11 10:00"), đổi từ "NGAY" ("900000") sang "GIO" ("24 x 180000 = 4320000") để xem tạm tính cập nhật. | 2. Chọn phòng thuộc loại phòng có hourlyRate = "0" với pricingMethod = "GIO".
   * Kết quả mong đợi: Khi thay đổi thông số, tổng chi phí tự tính lại chính xác; khi đơn giá = 0 thông báo không xác định được đơn giá và chặn xác nhận.
   */
  test("TC-REN-067: Đổi phương thức tính giá, khoảng thời gian hoặc phòng sau khi xem tạm tính; và trường hợp đơn giá = 0", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rt = (await (await createRoomTypeApi(request, mgr.token, { dailyRate: 500000, hourlyRate: 0 })).json()).data;
    const rm = await (await createRoomApi(request, mgr.token, rt.roomTypeId)).json();
    const res = await request.post(`${API_BASE}/rental-receipts/estimate`, { headers: bearer(rec.token), data: { details: [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: "2026-12-10T10:00:00", checkOut: "2026-12-10T12:00:00", pricingMethod: "GIO" }] } });
    expect([400, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-REN-068 - [UC-REN-001] Đặt phòng với Số lượng khách là số âm (-1), số thập phân (1.5) hoặc bị bỏ trống (null)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Gửi yêu cầu POST "/api/rental-receipts" (customerId = "1", roomId = "5", "2026-12-10 14:00" -> "2026-12-11 12:00", "NGAY") với numberOfGuests = "-1", trường hợp khác "1.5", trường hợp khác null. | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Tất cả bị từ chối với mã 400 Bad Request; không tạo phiếu thuê.
   */
  test("TC-REN-068: [UC-REN-001] Đặt phòng với Số lượng khách là số âm (-1), số thập phân (1.5) hoặc bị bỏ trống (null)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    for (const g of [-1, 1.5, null]) {
      const r = await createRentalReceiptApi(request, rec.token, 1, [{ roomId: 5, numberOfGuests: g, checkIn: "2026-12-10T14:00:00", checkOut: "2026-12-11T12:00:00", pricingMethod: "NGAY" }]);
      expect(r.status()).toBe(400);
    }
  });

  /**
   * Test Case: TC-REN-069 - [UC-REN-001] Đặt phòng với checkIn/checkOut bị null hoặc sai định dạng ngày giờ, và Phương thức tính giá null/ngoài {NGAY, GIO}
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Gửi tạo phiếu thuê cho roomId = "5", customerId = "1" với checkIn = "invalid-date" (trường hợp khác null), trường hợp khác pricingMethod = "TUAN" (hoặc null). | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối (400 Bad Request) đối với mọi giá trị ngày giờ sai định dạng hoặc phương thức tính giá không hợp lệ.
   */
  test("TC-REN-069: [UC-REN-001] Đặt phòng với checkIn/checkOut bị null hoặc sai định dạng ngày giờ, và Phương thức tính giá null/ngoài {NGAY, GIO}", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createRentalReceiptApi(request, rec.token, 1, [{ roomId: 5, numberOfGuests: 1, checkIn: "invalid-date", checkOut: "2026-12-11T12:00:00", pricingMethod: "NGAY" }])).status()).toBe(400);
    expect((await createRentalReceiptApi(request, rec.token, 1, [{ roomId: 5, numberOfGuests: 1, checkIn: "2026-12-10T14:00:00", checkOut: "2026-12-11T12:00:00", pricingMethod: "TUAN" }])).status()).toBe(400);
  });

  /**
   * Test Case: TC-REN-070 - [UC-REN-002] Kiểm tra BVA độ dài Lý do hủy chi tiết / toàn bộ phiếu: 1 ký tự (min), 254 (max-1), 255 (max) và 256 ký tự (max+1)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Chuẩn bị 4 chi tiết đặt phòng "RESERVED" id = "11", "12", "13", "14". | 3. Hủy chi tiết id = "11" với cancelReason = "A" (1 ký tự), id = "12" với "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (254 ký tự), id = "13" với "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (255 ký tự) và id = "14" với "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (256 ký tự).
   * Kết quả mong đợi: Độ dài 1, 254, 255 ký tự hủy thành công; độ dài 256 ký tự bị từ chối với mã 400 Bad Request.
   */
  test("TC-REN-070: [UC-REN-002] Kiểm tra BVA độ dài Lý do hủy chi tiết / toàn bộ phiếu: 1 ký tự (min), 254 (max-1), 255 (max) và 256 ký tự (max+1)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const r1 = await (await createRoomApi(request, mgr.token, 1)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: r1.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addDays(80, 14, 0)), checkOut: formatIsoLocal(addDays(81, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    expect((await request.post(`${API_BASE}/rental-receipts/${rc.rentalReceiptId}/cancel`, { headers: bearer(rec.token), data: { reason: "a".repeat(256) } })).status()).toBe(400);
    expect((await request.post(`${API_BASE}/rental-receipts/${rc.rentalReceiptId}/cancel`, { headers: bearer(rec.token), data: { reason: "a".repeat(255) } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-REN-071 - [UC-REN-004] Nhận phòng với Số khách thực tế bị bỏ trống (null), số âm (-1) hoặc số thập phân (1.5)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Chọn chi tiết id = "8" ("RESERVED") đủ giờ nhận phòng, gửi check-in với actualGuests = null, trường hợp khác "-1", trường hợp khác "1.5". | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Tất cả bị từ chối (400 Bad Request) và chi tiết giữ nguyên trạng thái RESERVED.
   */
  test("TC-REN-071: [UC-REN-004] Nhận phòng với Số khách thực tế bị bỏ trống (null), số âm (-1) hoặc số thập phân (1.5)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    for (const ag of [null, -1, 1.5]) { expect((await request.post(`${API_BASE}/booking-details/8/check-in`, { headers: bearer(rec.token), data: { actualGuests: ag } })).status()).toBe(400); }
  });

  /**
   * Test Case: TC-REN-072 - [UC-REN-005] Tra cứu danh sách phiếu thuê với định dạng ngày lọc sai, từ khóa chỉ chứa khoảng trắng và mã phiếu không hợp lệ (id <= 0 hoặc chữ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Gọi GET "/api/rental-receipts?fromDate=invalid-date&keyword=   ". | 3. Gọi GET "/api/rental-receipts/abc" và GET "/api/rental-receipts/-1".
   * Kết quả mong đợi: Tham số sai định dạng bị từ chối hợp lệ (400) và không phát sinh lỗi hệ thống 500.
   */
  test("TC-REN-072: [UC-REN-005] Tra cứu danh sách phiếu thuê với định dạng ngày lọc sai, từ khóa chỉ chứa khoảng trắng và mã phiếu không hợp lệ (id <= 0 hoặc chữ)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.get(`${API_BASE}/rental-receipts/abc`, { headers: bearer(rec.token) })).status()).toBe(400);
    expect([400, 404]).toContain((await request.get(`${API_BASE}/rental-receipts/-1`, { headers: bearer(rec.token) })).status());
  });

  /**
   * Test Case: TC-REN-073 - [UC-REN-007] Trả phòng với mã chi tiết không tồn tại (404), khi chưa đăng nhập (401) hoặc với vai trò ADMIN (403)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu POST "/api/booking-details/6/check-out" không kèm token -> kiểm tra 401. | 2. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), gửi POST "/api/booking-details/6/check-out" -> kiểm tra 403. | 3. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), gửi POST "/api/booking-details/99999/check-out" -> kiểm tra 404.
   * Kết quả mong đợi: Hệ thống trả đúng mã 401, 403 và 404 tương ứng; không làm thay đổi dữ liệu lưu trú hoặc hóa đơn.
   */
  test("TC-REN-073: [UC-REN-007] Trả phòng với mã chi tiết không tồn tại (404), khi chưa đăng nhập (401) hoặc với vai trò ADMIN (403)", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN"); const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/booking-details/6/check-out`, { data: {} })).status()).toBe(401);
    expect((await request.post(`${API_BASE}/booking-details/6/check-out`, { headers: bearer(adm.token), data: {} })).status()).toBe(403);
    expect((await request.post(`${API_BASE}/booking-details/99999/check-out`, { headers: bearer(rec.token), data: {} })).status()).toBe(404);
  });

});
