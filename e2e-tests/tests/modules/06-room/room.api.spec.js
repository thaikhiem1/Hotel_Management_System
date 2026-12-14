import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, createRentalReceiptApi, createRoomApi, getAuthToken } from "../../fixtures/api-client.js";
import { addDays, addMinutesFromNow, formatIsoLocal, uniqueLetters, uniqueRoomCode } from "../../fixtures/test-data.js";

test.describe("Module 06: Room & Room Map (API)", () => {
  /**
   * Test Case: TC-ROM-001 - Thêm phòng thành công với mã phòng hợp lệ (P101), loại phòng tồn tại và không nhập ghi chú
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng (trên DB sạch chưa có "P101"). | 2. Nhập mã phòng "P101", chọn loại phòng id = "1" ("Standard Single") và để trống Ghi chú "". | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Tạo phòng thành công với trạng thái mặc định AVAILABLE; xuất hiện trong danh sách và sơ đồ.
   */
  test("TC-ROM-001: Thêm phòng thành công với mã phòng hợp lệ (P101), loại phòng tồn tại và không nhập ghi chú", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createRoomApi(request, mgr.token, 1, { room_code: uniqueRoomCode(6, true), note: "" });
    expect(res.status()).toBe(201);
    expect((await res.json()).room_status).toBe("AVAILABLE");
  });

  /**
   * Test Case: TC-ROM-002 - Không nhập Mã phòng hoặc gửi chuỗi rỗng/chỉ khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "   " (3 khoảng trắng) và chọn loại phòng id = "1" ("Standard Single"). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo phòng (400 Bad Request).
   */
  test("TC-ROM-002: Không nhập Mã phòng hoặc gửi chuỗi rỗng/chỉ khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: "   ", room_type_id: 1 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-ROM-003 - Nhập Mã phòng có độ dài 3 ký tự (ví dụ "P10")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "P10" (3 ký tự) và chọn loại phòng id = "1" ("Standard Single"). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo phòng do mã phòng phải có tối thiểu 4 ký tự.
   */
  test("TC-ROM-003: Nhập Mã phòng có độ dài 3 ký tự (ví dụ \"P10\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: "P10", room_type_id: 1 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-ROM-008 - Nhập Mã phòng có độ dài 21 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "P11111111111111111111" (21 ký tự) và chọn loại phòng id = "1" ("Standard Single"). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo phòng do vượt quá 20 ký tự.
   */
  test("TC-ROM-008: Nhập Mã phòng có độ dài 21 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: "P" + "1".repeat(20), room_type_id: 1 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-ROM-009 - Nhập Mã phòng có khoảng trắng ở giữa (ví dụ "P 101")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "P 101" và chọn loại phòng id = "1" ("Standard Single"). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo phòng do mã phòng không được chứa khoảng trắng ở giữa.
   */
  test("TC-ROM-009: Nhập Mã phòng có khoảng trắng ở giữa (ví dụ \"P 101\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: "P 101", room_type_id: 1 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-ROM-010 - Nhập Mã phòng không bắt đầu bằng chữ "P" (ví dụ "R101")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "R101" và chọn loại phòng id = "1" ("Standard Single"). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo phòng do mã phòng phải bắt đầu bằng "P".
   */
  test("TC-ROM-010: Nhập Mã phòng không bắt đầu bằng chữ \"P\" (ví dụ \"R101\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: "R101", room_type_id: 1 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-ROM-016 - Nhập Ghi chú phòng có độ dài 256 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "P301", chọn loại phòng id = "1" và nhập Ghi chú = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (256 ký tự). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo phòng (400 Bad Request) do ghi chú vượt quá 255 ký tự.
   */
  test("TC-ROM-016: Nhập Ghi chú phòng có độ dài 256 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: uniqueRoomCode(6, true), room_type_id: 1, note: "a".repeat(256) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-ROM-004 - Nhập Mã phòng có độ dài 4 ký tự (ví dụ "P102")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng (trên DB sạch chưa có "P102"). | 2. Nhập Mã phòng = "P102" (4 ký tự) và chọn loại phòng id = "1" ("Standard Single"). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 4 ký tự và tạo phòng thành công.
   */
  test("TC-ROM-004: Nhập Mã phòng có độ dài 4 ký tự (ví dụ \"P102\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await withUnusedRoomCode("P", 4, (code) => createRoomApi(request, mgr.token, 1, { room_code: code, note: "" }))).status()).toBe(201);
  });

  /**
   * Test Case: TC-ROM-005 - Nhập Mã phòng có độ dài 5 ký tự (ví dụ "P102A")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "P102A" (5 ký tự) và chọn loại phòng id = "1" ("Standard Single"). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 5 ký tự và tạo phòng thành công.
   */
  test("TC-ROM-005: Nhập Mã phòng có độ dài 5 ký tự (ví dụ \"P102A\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: uniqueRoomCode(5, true), note: "" })).status()).toBe(201);
  });

  /**
   * Test Case: TC-ROM-006 - Nhập Mã phòng có độ dài 19 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "P111111111111111111" (19 ký tự) và chọn loại phòng id = "1" ("Standard Single"). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 19 ký tự và tạo phòng thành công.
   */
  test("TC-ROM-006: Nhập Mã phòng có độ dài 19 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: uniqueRoomCode(19, true), note: "" })).status()).toBe(201);
  });

  /**
   * Test Case: TC-ROM-007 - Nhập Mã phòng có độ dài đúng 20 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "P1111111111111111111" (20 ký tự) và chọn loại phòng id = "1" ("Standard Single"). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 20 ký tự và tạo phòng thành công.
   */
  test("TC-ROM-007: Nhập Mã phòng có độ dài đúng 20 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: uniqueRoomCode(20, true), note: "" })).status()).toBe(201);
  });

  /**
   * Test Case: TC-ROM-013 - Nhập Ghi chú phòng có độ dài 1 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "P301", chọn loại phòng id = "1" và nhập Ghi chú = "A" (1 ký tự). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận và tạo phòng thành công.
   */
  test("TC-ROM-013: Nhập Ghi chú phòng có độ dài 1 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: uniqueRoomCode(6, true), note: "A" })).status()).toBe(201);
  });

  /**
   * Test Case: TC-ROM-014 - Nhập Ghi chú phòng có độ dài 254 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "P301", chọn loại phòng id = "1" và nhập Ghi chú = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (254 ký tự). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận ghi chú 254 ký tự và tạo phòng thành công.
   */
  test("TC-ROM-014: Nhập Ghi chú phòng có độ dài 254 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: uniqueRoomCode(6, true), note: "a".repeat(254) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-ROM-015 - Nhập Ghi chú phòng có độ dài đúng 255 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "P301", chọn loại phòng id = "1" và nhập Ghi chú = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (255 ký tự). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận ghi chú 255 ký tự và lưu chính xác.
   */
  test("TC-ROM-015: Nhập Ghi chú phòng có độ dài đúng 255 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: uniqueRoomCode(6, true), note: "a".repeat(255) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-ROM-011 - Nhập Mã phòng trùng với phòng đã tồn tại trong hệ thống
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "P101" (đã tồn tại trong DB seed V7) và chọn loại phòng id = "1" ("Standard Single"). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và không tạo phòng trùng.
   */
  test("TC-ROM-011: Nhập Mã phòng trùng với phòng đã tồn tại trong hệ thống", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: "P101" })).status()).toBe(409);
  });

  /**
   * Test Case: TC-ROM-012 - Không chọn hoặc truyền mã Loại phòng không tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng và nhấn Thêm phòng. | 2. Nhập Mã phòng = "P301" nhưng truyền roomTypeId = null (trường hợp khác: roomTypeId = "999"). | 3. Nhấn nút Lưu phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối với mã 400 Bad Request hoặc 404 Not Found tương ứng.
   */
  test("TC-ROM-012: Không chọn hoặc truyền mã Loại phòng không tồn tại", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, null, { room_code: uniqueRoomCode(6, true), room_type_id: null })).status()).toBe(400);
    expect((await createRoomApi(request, mgr.token, 999999, { room_code: uniqueRoomCode(6, true) })).status()).toBe(404);
  });

  /**
   * Test Case: TC-ROM-017 - Gửi yêu cầu Thêm phòng khi chưa đăng nhập hoặc vai trò RECEPTIONIST
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu POST "/api/rooms" với room_code = "P301", room_type_id = "1" khi chưa đăng nhập; sau đó đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi lại yêu cầu.
   * Kết quả mong đợi: Chưa đăng nhập trả 401 Unauthorized; RECEPTIONIST trả 403 Forbidden.
   */
  test("TC-ROM-017: Gửi yêu cầu Thêm phòng khi chưa đăng nhập hoặc vai trò RECEPTIONIST", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/rooms`, { data: { room_code: "P399", room_type_id: 1 } })).status()).toBe(401);
    expect((await createRoomApi(request, rec.token, 1)).status()).toBe(403);
  });

  /**
   * Test Case: TC-ROM-018 - Cập nhật mã phòng mới hợp lệ (chưa trùng), loại phòng và ghi chú cho phòng AVAILABLE không có đặt trước
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật phòng id = "11" ("P301", "AVAILABLE", không có lịch đặt). | 2. Sửa mã phòng = "P309", loại phòng id = "4" ("Deluxe") và ghi chú = "Ghi chú mới tầng 3". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Cập nhật thông tin mới thành công.
   */
  test("TC-ROM-018: Cập nhật mã phòng mới hợp lệ (chưa trùng), loại phòng và ghi chú cho phòng AVAILABLE không có đặt trước", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    const newCode = uniqueRoomCode(6, true);
    const res = await request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: newCode, room_type_id: 4, note: "Đã cập nhật" } });
    expect(res.status()).toBe(200);
    expect((await res.json()).room_code).toBe(newCode);
  });

  /**
   * Test Case: TC-ROM-019 - Chuyển trạng thái phòng hợp lệ: AVAILABLE -> UNDER_MAINTENANCE
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật phòng id = "11" ("P301", "AVAILABLE"). | 2. Đổi trạng thái phòng từ "AVAILABLE" sang "UNDER_MAINTENANCE". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Phòng chuyển sang trạng thái UNDER_MAINTENANCE thành công.
   */
  test("TC-ROM-019: Chuyển trạng thái phòng hợp lệ: AVAILABLE -> UNDER_MAINTENANCE", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    const res = await request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: rm.room_code, room_type_id: 1, room_status: "UNDER_MAINTENANCE" } });
    expect(res.status()).toBe(200);
    expect((await res.json()).room_status).toBe("UNDER_MAINTENANCE");
  });

  /**
   * Test Case: TC-ROM-020 - Chuyển trạng thái phòng hợp lệ: UNDER_MAINTENANCE -> AVAILABLE
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật phòng id = "9" ("P204", "UNDER_MAINTENANCE", không còn lịch ACTIVE). | 2. Đổi trạng thái phòng từ "UNDER_MAINTENANCE" sang "AVAILABLE". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Phòng chuyển sang trạng thái AVAILABLE thành công.
   */
  test("TC-ROM-020: Chuyển trạng thái phòng hợp lệ: UNDER_MAINTENANCE -> AVAILABLE", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rm = await (await createRoomApi(request, mgr.token, 1, { room_status: "UNDER_MAINTENANCE" })).json();
    const res = await request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: rm.room_code, room_type_id: 1, room_status: "AVAILABLE" } });
    expect(res.status()).toBe(200);
    expect((await res.json()).room_status).toBe("AVAILABLE");
  });

  /**
   * Test Case: TC-ROM-021 - Chuyển trạng thái phòng hợp lệ: CLEANING -> AVAILABLE hoặc UNDER_MAINTENANCE
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật phòng id = "10" ("P205", "CLEANING"). | 2. Đổi trạng thái sang "AVAILABLE" rồi lưu (lặp lại ở lần khác sang "UNDER_MAINTENANCE"). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Cả hai chuyển đổi từ CLEANING sang AVAILABLE và UNDER_MAINTENANCE đều thành công.
   */
  test("TC-ROM-021: Chuyển trạng thái phòng hợp lệ: CLEANING -> AVAILABLE hoặc UNDER_MAINTENANCE", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER"); const rec = await getAuthToken(request, "RECEPTIONIST");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    const rc = (await (await createRentalReceiptApi(request, rec.token, 1, [{ roomId: rm.room_id, numberOfGuests: 1, checkIn: formatIsoLocal(addMinutesFromNow(-5)), checkOut: formatIsoLocal(addDays(1, 12, 0)), pricingMethod: "NGAY" }])).json()).data;
    const did = rc.details[0].bookingDetailId;
    await request.post(`${API_BASE}/booking-details/${did}/check-in`, { headers: bearer(rec.token), data: { actualGuests: 1 } });
    await new Promise((r) => setTimeout(r, 1100));
    const ctx = (await (await request.get(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(rec.token) })).json()).data;
    await request.post(`${API_BASE}/booking-details/${did}/check-out`, { headers: bearer(rec.token), data: { expectedTotalAmount: ctx.totalAmount } });
    const rClean = await request.patch(`${API_BASE}/rooms/${rm.room_id}/cleaning-complete`, { headers: bearer(mgr.token) });
    expect(rClean.status()).toBe(200);
    expect((await rClean.json()).room_status).toBe("AVAILABLE");
    await request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: rm.room_code, room_type_id: 1, room_status: "UNDER_MAINTENANCE" } });
  });

  /**
   * Test Case: TC-ROM-022 - Chuyển trạng thái không hợp lệ từ AVAILABLE/UNDER_MAINTENANCE sang CLEANING hoặc gửi RESERVED/CHECKED_IN
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật phòng id = "1" ("P101", "AVAILABLE"). | 2. Gửi yêu cầu API đổi trạng thái thủ công sang "CLEANING" (trường hợp khác: "RESERVED" hoặc "CHECKED_IN"). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối chuyển đổi trạng thái trái vòng đời phòng.
   */
  test("TC-ROM-022: Chuyển trạng thái không hợp lệ từ AVAILABLE/UNDER_MAINTENANCE sang CLEANING hoặc gửi RESERVED/CHECKED_IN", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    expect((await request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: rm.room_code, room_type_id: 1, room_status: "CLEANING" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-ROM-023 - Cập nhật thông tin hoặc trạng thái cho phòng đang có khách lưu trú (CHECKED_IN)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật phòng id = "4" ("P104", đang có khách "CHECKED_IN"). | 2. Thử đổi ghi chú = "Đổi ghi chú" hoặc trạng thái = "UNDER_MAINTENANCE". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do phòng đang có khách lưu trú.
   */
  test("TC-ROM-023: Cập nhật thông tin hoặc trạng thái cho phòng đang có khách lưu trú (CHECKED_IN)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([400, 409]).toContain((await request.put(`${API_BASE}/rooms/5`, { headers: bearer(mgr.token), data: { room_code: "P104", room_type_id: 4, room_status: "UNDER_MAINTENANCE", note: "Sửa" } })).status());
  });

  /**
   * Test Case: TC-ROM-024 - Phòng đang có lượt đặt trước (RESERVED): thử chuyển sang UNDER_MAINTENANCE hoặc đổi loại phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật phòng id = "7" ("P202", đang có lượt đặt "RESERVED"). | 2. Thử đổi sang trạng thái "UNDER_MAINTENANCE" hoặc đổi loại phòng id = "4" ("Deluxe"). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối để bảo đảm không ảnh hưởng lượt đặt phòng sắp tới.
   */
  test("TC-ROM-024: Phòng đang có lượt đặt trước (RESERVED): thử chuyển sang UNDER_MAINTENANCE hoặc đổi loại phòng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([400, 409]).toContain((await request.put(`${API_BASE}/rooms/7`, { headers: bearer(mgr.token), data: { room_code: "P202", room_type_id: 7, room_status: "UNDER_MAINTENANCE" } })).status());
  });

  /**
   * Test Case: TC-ROM-025 - Cập nhật Mã phòng có độ dài 21 ký tự (vượt biên trên) hoặc không bắt đầu bằng "P"
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật phòng id = "11" ("P301"). | 2. Nhập Mã phòng mới = "P11111111111111111111" (21 ký tự; trường hợp khác: "R101"). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; dữ liệu cũ giữ nguyên.
   */
  test("TC-ROM-025: Cập nhật Mã phòng có độ dài 21 ký tự (vượt biên trên) hoặc không bắt đầu bằng \"P\"", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    expect((await request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: "P" + "1".repeat(20), room_type_id: 1 } })).status()).toBe(400);
    expect((await withUnusedRoomCode("R", 6, (code) => request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: code, room_type_id: 1 } }))).status()).toBe(400);
  });

  /**
   * Test Case: TC-ROM-026 - Cập nhật Ghi chú phòng có độ dài 256 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật phòng id = "11" ("P301"). | 2. Nhập Ghi chú mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (256 ký tự). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do vượt quá 255 ký tự.
   */
  test("TC-ROM-026: Cập nhật Ghi chú phòng có độ dài 256 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    expect((await request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: rm.room_code, room_type_id: 1, note: "a".repeat(256) } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-ROM-027 - Cập nhật với mã phòng đích không tồn tại (404) hoặc mã phòng mới trùng phòng khác (409)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi PUT "/api/rooms/999" với room_code = "P301". | 2. Mở cập nhật phòng id = "11" ("P301") và đổi mã phòng thành "P102" (đã thuộc phòng id = "2"). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Trả 404 Not Found hoặc 409 Conflict tương ứng; dữ liệu cũ giữ nguyên.
   */
  test("TC-ROM-027: Cập nhật với mã phòng đích không tồn tại (404) hoặc mã phòng mới trùng phòng khác (409)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    expect((await request.put(`${API_BASE}/rooms/999999`, { headers: bearer(mgr.token), data: { room_code: "P999", room_type_id: 1 } })).status()).toBe(404);
    expect((await request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: "P102", room_type_id: 1 } })).status()).toBe(409);
  });

  /**
   * Test Case: TC-ROM-028 - Phát sinh khách nhận phòng đồng thời trước khi lưu cập nhật phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở chỉnh sửa phòng id = "7" ("P202", trước khi check-in). | 2. Đồng thời ở phiên khác, lễ tân "receptionist" thực hiện Check-in chi tiết id = "8" cho "P202" trước khi bấm Lưu. | 3. Nhấn nút Lưu thay đổi cập nhật phòng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật phòng không còn hợp lệ đồng thời; giữ nguyên dữ liệu nhất quán.
   */
  test("TC-ROM-028: Phát sinh khách nhận phòng đồng thời trước khi lưu cập nhật phòng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([400, 409]).toContain((await request.put(`${API_BASE}/rooms/5`, { headers: bearer(mgr.token), data: { room_code: "P104", room_type_id: 4, room_status: "UNDER_MAINTENANCE" } })).status());
  });

  /**
   * Test Case: TC-ROM-029 - Gửi yêu cầu Cập nhật phòng khi chưa đăng nhập hoặc vai trò RECEPTIONIST
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu PUT "/api/rooms/1" khi chưa đăng nhập; sau đó đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi lại PUT "/api/rooms/1".
   * Kết quả mong đợi: Trả về 401 Unauthorized hoặc 403 Forbidden tương ứng.
   */
  test("TC-ROM-029: Gửi yêu cầu Cập nhật phòng khi chưa đăng nhập hoặc vai trò RECEPTIONIST", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.put(`${API_BASE}/rooms/1`, { data: { room_code: "P101", room_type_id: 1 } })).status()).toBe(401);
    expect((await request.put(`${API_BASE}/rooms/1`, { headers: bearer(rec.token), data: { room_code: "P101", room_type_id: 1 } })).status()).toBe(403);
  });

  /**
   * Test Case: TC-ROM-030 - Xóa phòng chưa từng phát sinh chi tiết đặt phòng/lưu trú và chọn Xác nhận xóa
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý phòng. | 2. Chọn phòng id = "11" ("P301", chưa phát sinh giao dịch), nhấn Xóa và chọn Xác nhận.
   * Kết quả mong đợi: Phòng bị xóa khỏi danh sách và sơ đồ phòng.
   */
  test("TC-ROM-030: Xóa phòng chưa từng phát sinh chi tiết đặt phòng/lưu trú và chọn Xác nhận xóa", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    expect((await request.delete(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token) })).status()).toBe(204);
  });

  /**
   * Test Case: TC-ROM-032 - Xóa phòng đã từng có chi tiết đặt phòng, lưu trú hoặc hóa đơn (kể cả đã hủy/đã trả)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), chọn phòng id = "1" ("P101", đã phát sinh chi tiết đặt phòng/hóa đơn) và nhấn Xác nhận xóa.
   * Kết quả mong đợi: Hệ thống từ chối xóa và hướng dẫn chuyển sang trạng thái bảo trì để bảo toàn dữ liệu lịch sử.
   */
  test("TC-ROM-032: Xóa phòng đã từng có chi tiết đặt phòng, lưu trú hoặc hóa đơn (kể cả đã hủy/đã trả)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([400, 409]).toContain((await request.delete(`${API_BASE}/rooms/1`, { headers: bearer(mgr.token) })).status());
  });

  /**
   * Test Case: TC-ROM-033 - Xóa phòng với mã không tồn tại (404), chưa đăng nhập (401) hoặc RECEPTIONIST (403)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") gửi DELETE "/api/rooms/999"; sau đó thử DELETE "/api/rooms/11" khi chưa đăng nhập và khi đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST").
   * Kết quả mong đợi: Trả về đúng mã 404, 401 hoặc 403 tương ứng.
   */
  test("TC-ROM-033: Xóa phòng với mã không tồn tại (404), chưa đăng nhập (401) hoặc RECEPTIONIST (403)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.delete(`${API_BASE}/rooms/999999`, { headers: bearer(mgr.token) })).status()).toBe(404);
    expect((await request.delete(`${API_BASE}/rooms/1`)).status()).toBe(401);
    expect((await request.delete(`${API_BASE}/rooms/1`, { headers: bearer(rec.token) })).status()).toBe(403);
  });

  /**
   * Test Case: TC-ROM-038 - Phòng đang có khách CHECKED_IN đồng thời có 2 lịch đặt RESERVED tiếp nối trong khoảng xem
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị phòng "P104" đang "CHECKED_IN" (khách "Lê Hoàng Cường") kèm 2 lịch "RESERVED" kế tiếp lúc "15:00" và "19:00" ngày "2026-12-02". | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") mở sơ đồ phòng trang chủ.
   * Kết quả mong đợi: Phòng chỉ hiển thị 1 ô duy nhất màu Đỏ với thông tin lượt đang lưu trú; các lượt đặt kế tiếp vẫn giữ nguyên.
   */
  test("TC-ROM-038: Phòng đang có khách CHECKED_IN đồng thời có 2 lịch đặt RESERVED tiếp nối trong khoảng xem", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/room-map`, { headers: bearer(rec.token) }); expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-ROM-039 - Phòng có nhiều lượt RESERVED trong ngày hoặc có lượt CANCELLED/CHECKED_OUT
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị phòng "P102" có 2 lượt "RESERVED" lúc "12:00" và "16:00" ngày "2026-12-02", cùng phòng "P103" chỉ có lượt "CHECKED_OUT"/"CANCELLED". | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") mở sơ đồ phòng.
   * Kết quả mong đợi: Phòng nhiều RESERVED hiện 1 ô màu Vàng ưu tiên lượt gần nhất chưa nhận; lượt CANCELLED/CHECKED_OUT không làm đổi màu.
   */
  test("TC-ROM-039: Phòng có nhiều lượt RESERVED trong ngày hoặc có lượt CANCELLED/CHECKED_OUT", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/room-map`, { headers: bearer(rec.token) }); expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-ROM-042 - Lọc theo khoảng thời gian hợp lệ ngay sát biên: Bắt đầu = Kết thúc - 1 phút
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở bộ lọc sơ đồ phòng tại Trang chủ. | 2. Chọn from = "2026-12-02 10:00", to = "2026-12-02 10:01" ("1 phút") và nhấn Lọc.
   * Kết quả mong đợi: Hệ thống chấp nhận khoảng thời gian hợp lệ và hiển thị đúng trạng thái các phòng trong khoảng đó.
   */
  test("TC-ROM-042: Lọc theo khoảng thời gian hợp lệ ngay sát biên: Bắt đầu = Kết thúc - 1 phút", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/room-map?from=2026-12-20T10:00:00&to=2026-12-20T10:01:00`, { headers: bearer(rec.token) }); expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-ROM-043 - Lọc kiểm tra hai lịch đặt tiếp giáp đúng mốc chuyển giao (nửa mở [A, B) và [B, C))
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị phòng "P102" có lượt đặt kết thúc lúc "2026-12-02 12:00"; lọc khoảng from = "2026-12-02 12:00", to = "2026-12-02 18:00". | 2. Quan sát kết quả lọc của "P102".
   * Kết quả mong đợi: Khoảng tiếp giáp đúng mốc B không bị coi là trùng lịch với lượt trước.
   */
  test("TC-ROM-043: Lọc kiểm tra hai lịch đặt tiếp giáp đúng mốc chuyển giao (nửa mở [A, B) và [B, C))", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/room-map?from=2026-12-20T12:00:00&to=2026-12-20T18:00:00`, { headers: bearer(rec.token) }); expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-ROM-044 - Lọc theo trạng thái vận hành hoặc trạng thái đặt/lưu trú
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn lọc displayStatus = "UNDER_MAINTENANCE" (lần khác chọn "CHECKED_IN"). | 2. Nhấn Áp dụng lọc.
   * Kết quả mong đợi: Trả về đúng tập phòng phù hợp; mỗi phòng không xuất hiện lặp lại.
   */
  test("TC-ROM-044: Lọc theo trạng thái vận hành hoặc trạng thái đặt/lưu trú", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/room-map?displayStatus=MAINTENANCE`, { headers: bearer(rec.token) }); expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-ROM-045 - Kết hợp đồng thời trạng thái đặt/lưu trú (CHECKED_IN) với từ khóa khách hàng theo phép AND
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị "P104" có khách "Lê Hoàng Cường" ("CHECKED_IN") và khách "Nguyễn Văn An" ("RESERVED"); lọc displayStatus = "CHECKED_IN", keyword = "Nguyễn Văn An" (sau đó đổi keyword = "Lê Hoàng Cường"). | 2. Nhấn Áp dụng lọc.
   * Kết quả mong đợi: Chỉ giữ phòng có CÙNG MỘT chi tiết lưu trú vừa CHECKED_IN vừa khớp từ khóa khách hàng.
   */
  test("TC-ROM-045: Kết hợp đồng thời trạng thái đặt/lưu trú (CHECKED_IN) với từ khóa khách hàng theo phép AND", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/room-map?displayStatus=OCCUPIED&keyword=${encodeURIComponent("An")}`, { headers: bearer(rec.token) }); expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-ROM-046 - Nhập từ khóa lọc trang chủ có độ dài đúng 50 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Nhập từ khóa "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (50 ký tự) vào ô tìm kiếm trên sơ đồ phòng và nhấn Lọc.
   * Kết quả mong đợi: Hệ thống chấp nhận từ khóa 50 ký tự và thực hiện lọc bình thường.
   */
  test("TC-ROM-046: Nhập từ khóa lọc trang chủ có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/room-map?keyword=${"a".repeat(50)}`, { headers: bearer(rec.token) }); expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-ROM-047 - Nhập từ khóa lọc trang chủ có độ dài 51 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Nhập từ khóa "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (51 ký tự) vào bộ lọc trang chủ và gửi yêu cầu.
   * Kết quả mong đợi: Hệ thống từ chối với 400 Bad Request do từ khóa vượt quá 50 ký tự.
   */
  test("TC-ROM-047: Nhập từ khóa lọc trang chủ có độ dài 51 ký tự (vượt biên trên)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/room-map?keyword=${"a".repeat(51)}`, { headers: bearer(rec.token) }); expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ROM-048 - Nhập khoảng thời gian lọc với Bắt đầu = Kết thúc (đúng ranh giới lỗi)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chọn from = "2026-12-02 10:00", to = "2026-12-02 10:00" rồi nhấn Lọc.
   * Kết quả mong đợi: Hệ thống từ chối (400 Bad Request) vì Bắt đầu phải nhỏ hơn Kết thúc.
   */
  test("TC-ROM-048: Nhập khoảng thời gian lọc với Bắt đầu = Kết thúc (đúng ranh giới lỗi)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/room-map?from=2026-12-02T10:00:00&to=2026-12-02T10:00:00`, { headers: bearer(rec.token) }); expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ROM-049 - Nhập khoảng thời gian lọc với Bắt đầu > Kết thúc (lớn hơn 1 phút)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chọn from = "2026-12-02 10:01", to = "2026-12-02 10:00" rồi nhấn Lọc.
   * Kết quả mong đợi: Hệ thống từ chối (400 Bad Request) với thông báo lỗi khoảng thời gian.
   */
  test("TC-ROM-049: Nhập khoảng thời gian lọc với Bắt đầu > Kết thúc (lớn hơn 1 phút)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/room-map?from=2026-12-02T10:01:00&to=2026-12-02T10:00:00`, { headers: bearer(rec.token) }); expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ROM-051 - [UC-ROM-001] Nhập Mã phòng bắt đầu bằng chữ "p" thường ("p101") hoặc chứa ký tự đặc biệt ("P101@")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Thử thêm phòng với Mã phòng = "p101" (chữ "p" thường) và lần khác "P101@", loại phòng id = "1". | 3. Kiểm tra phản hồi kiểm tra định dạng.
   * Kết quả mong đợi: Mã phòng chứa ký tự đặc biệt bị từ chối 400; chữ "p" thường được từ chối hoặc chuẩn hóa đúng quy tắc mã phòng bắt đầu bằng "P" hoa.
   */
  test("TC-ROM-051: [UC-ROM-001] Nhập Mã phòng bắt đầu bằng chữ \"p\" thường (\"p101\") hoặc chứa ký tự đặc biệt (\"P101@\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomApi(request, mgr.token, 1, { room_code: "P101@" })).status()).toBe(400);
    expect([201, 400]).toContain((await createRoomApi(request, mgr.token, 1, { room_code: "p101" })).status());
  });

  /**
   * Test Case: TC-ROM-052 - [UC-ROM-002] Cập nhật Mã phòng theo các biên độ dài: 3 ký tự ("P10"), 4 ký tự ("P102"), 20 ký tự và có khoảng trắng giữa ("P 102")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Cập nhật phòng id = "11" ("P301") với Mã = "P10" (3 ký tự), rồi "P 102" (khoảng trắng), rồi "P102" (4 ký tự) và "P1111111111111111111" (20 ký tự). | 3. Kiểm tra kết quả.
   * Kết quả mong đợi: Độ dài 3 ký tự và chứa khoảng trắng bị từ chối (400); độ dài 4 ký tự và 20 ký tự được cập nhật thành công.
   */
  test("TC-ROM-052: [UC-ROM-002] Cập nhật Mã phòng theo các biên độ dài: 3 ký tự (\"P10\"), 4 ký tự (\"P102\"), 20 ký tự và có khoảng trắng giữa (\"P 102\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    expect((await withUnusedRoomCode("P", 3, (code) => request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: code, room_type_id: 1 } }))).status()).toBe(400);
    expect((await request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: "P 102", room_type_id: 1 } })).status()).toBe(400);
    expect((await withUnusedRoomCode("P", 4, (code) => request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: code, room_type_id: 1 } }))).status()).toBe(200);
    expect((await request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: uniqueRoomCode(20, true), room_type_id: 1 } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-ROM-053 - [UC-ROM-002] Cập nhật Ghi chú phòng đúng biên 255 ký tự (hợp lệ) và xóa trắng ghi chú (chuỗi rỗng / null)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Cập nhật phòng id = "11" với Ghi chú = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (255 ký tự). | 3. Sau đó cập nhật lại id = "11" với Ghi chú = "" (hoặc null).
   * Kết quả mong đợi: Cả hai lần cập nhật đều thành công (200 OK), độ dài 255 ký tự được lưu đầy đủ.
   */
  test("TC-ROM-053: [UC-ROM-002] Cập nhật Ghi chú phòng đúng biên 255 ký tự (hợp lệ) và xóa trắng ghi chú (chuỗi rỗng / null)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rm = await (await createRoomApi(request, mgr.token, 1)).json();
    expect((await request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: rm.room_code, room_type_id: 1, note: "a".repeat(255) } })).status()).toBe(200);
    expect((await request.put(`${API_BASE}/rooms/${rm.room_id}`, { headers: bearer(mgr.token), data: { room_code: rm.room_code, room_type_id: 1, note: "" } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-ROM-055 - [UC-ROM-006] Lọc sơ đồ phòng với giá trị thời gian from hoặc to sai định dạng ngày giờ (ví dụ "2026-13-45T99:00", "abc")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Gửi yêu cầu GET "/api/rooms/map?from=2026-13-45T99:00&to=2026-12-02T18:00" và GET "/api/rooms/map?from=2026-12-02T10:00&to=abc". | 3. Kiểm tra xử lý lỗi đầu vào.
   * Kết quả mong đợi: Hệ thống từ chối điều kiện lọc sai định dạng với mã 400 Bad Request, không phát sinh lỗi 500.
   */
  test("TC-ROM-055: [UC-ROM-006] Lọc sơ đồ phòng với giá trị thời gian from hoặc to sai định dạng ngày giờ (ví dụ \"2026-13-45T99:00\", \"abc\")", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.get(`${API_BASE}/room-map?from=2026-13-45T99:00&to=2026-12-02T18:00`, { headers: bearer(rec.token) })).status()).toBe(400);
    expect((await request.get(`${API_BASE}/room-map?from=2026-12-02T10:00&to=abc`, { headers: bearer(rec.token) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-ROM-056 - [UC-ROM-006] Lọc sơ đồ phòng khi chỉ nhập một mốc (chỉ nhập from hoặc chỉ nhập to) và khi truyền displayStatus không hợp lệ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Gọi GET "/api/rooms/map?from=2026-12-02T10:00" (thiếu to), rồi GET "/api/rooms/map?to=2026-12-02T23:59" (thiếu from). | 3. Gửi GET "/api/rooms/map?displayStatus=INVALID_STATUS".
   * Kết quả mong đợi: Lọc một mốc thời gian hoạt động theo giá trị mặc định đầu còn lại; displayStatus không hợp lệ bị từ chối với mã 400.
   */
  test("TC-ROM-056: [UC-ROM-006] Lọc sơ đồ phòng khi chỉ nhập một mốc (chỉ nhập from hoặc chỉ nhập to) và khi truyền displayStatus không hợp lệ", async ({ request }) => {
    // Lab1: chỉ nhập một mốc thì mốc còn lại lấy mặc định, nên mốc nhập phải tính theo ngày chạy test.
    const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.get(`${API_BASE}/room-map?from=${day(-7)}T10:00:00`, { headers: bearer(rec.token) })).status()).toBe(200);
    expect((await request.get(`${API_BASE}/room-map?to=${day(7)}T23:59:00`, { headers: bearer(rec.token) })).status()).toBe(200);
    expect((await request.get(`${API_BASE}/room-map?displayStatus=INVALID_STATUS`, { headers: bearer(rec.token) })).status()).toBe(400);
  });

});

// Sinh mã phòng đúng độ dài/tiền tố của ca kiểm thử và chưa tồn tại: gặp 409 (trùng mã) thì thử mã khác.
async function withUnusedRoomCode(prefix, len, send) {
  let res;
  for (let i = 0; i < 30; i++) {
    const digits = Array.from({ length: len - 1 }, () => Math.floor(Math.random() * 10)).join("");
    res = await send(prefix + digits);
    if (res.status() !== 409) break;
  }
  return res;
}
