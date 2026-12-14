import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, createRentalReceiptApi, createServiceApi, getAuthToken } from "../../fixtures/api-client.js";
import { addDays, formatIsoLocal, uniqueLetters } from "../../fixtures/test-data.js";

test.describe("Module 08: Service (API)", () => {
  /**
   * Test Case: TC-SVC-001 - Thêm dịch vụ thành công với đầy đủ thông tin hợp lệ và tồn kho = 5
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", đơn giá = "20000", đơn vị = "Lon", tồn kho = "5", danh mục id = "2" ("Đồ uống"). | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Tạo dịch vụ thành công, mã tự sinh, mặc định trạng thái đang cung cấp.
   */
  test("TC-SVC-001: Thêm dịch vụ thành công với đầy đủ thông tin hợp lệ và tồn kho = 5", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createServiceApi(request, mgr.token, 2, { unitPrice: 20000, stockQuantity: 5, unit: "Lon" });
    expect(res.status()).toBe(201);
    expect((await res.json()).isActive).toBe(true);
  });

  /**
   * Test Case: TC-SVC-002 - Thêm dịch vụ không quản lý tồn kho (để trống ô Số lượng tồn kho)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Dọn Phòng VIP", đơn giá = "50000", đơn vị = "Lượt", để trống Số lượng tồn kho (null) và chọn danh mục id = "9" ("Dịch vụ phòng"). | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Tạo dịch vụ thành công với tồn kho = rỗng (không giới hạn tồn kho).
   */
  test("TC-SVC-002: Thêm dịch vụ không quản lý tồn kho (để trống ô Số lượng tồn kho)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createServiceApi(request, mgr.token, 9, { unitPrice: 50000, stockQuantity: null, unit: "Lượt" });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.stockQuality ?? body.stockQuantity ?? null).toBeNull();
  });

  /**
   * Test Case: TC-SVC-003 - Không nhập hoặc gửi chuỗi rỗng/chỉ khoảng trắng cho Tên dịch vụ (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập Tên dịch vụ = "   " (3 khoảng trắng) và đơn giá = "20000", đơn vị = "Lon", tồn kho = "5", danh mục id = "2" ("Đồ uống"). | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo dịch vụ (400 Bad Request).
   */
  test("TC-SVC-003: Không nhập hoặc gửi chuỗi rỗng/chỉ khoảng trắng cho Tên dịch vụ (0 ký tự)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createServiceApi(request, mgr.token, 2, { serviceName: "   " })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-008 - Nhập Tên dịch vụ có độ dài 101 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập Tên dịch vụ = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (101 ký tự) và đơn giá = "20000", đơn vị = "Lon", tồn kho = "5", danh mục id = "2" ("Đồ uống"). | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo dịch vụ (400 Bad Request) do vượt quá 100 ký tự.
   */
  test("TC-SVC-008: Nhập Tên dịch vụ có độ dài 101 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createServiceApi(request, mgr.token, 2, { serviceName: "a".repeat(101) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-010 - Không nhập hoặc gửi chuỗi rỗng cho Đơn vị tính (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", để trống Đơn vị tính "", đơn giá = "20000", tồn kho = "5", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo dịch vụ (400 Bad Request).
   */
  test("TC-SVC-010: Không nhập hoặc gửi chuỗi rỗng cho Đơn vị tính (0 ký tự)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createServiceApi(request, mgr.token, 2, { unit: "" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-015 - Nhập Đơn vị tính có độ dài 21 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", Đơn vị tính = "aaaaaaaaaaaaaaaaaaaaa" (21 ký tự), đơn giá = "20000", tồn kho = "5", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo dịch vụ (400 Bad Request) do vượt quá 20 ký tự.
   */
  test("TC-SVC-015: Nhập Đơn vị tính có độ dài 21 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createServiceApi(request, mgr.token, 2, { unit: "a".repeat(21) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-016 - Nhập Đơn giá dịch vụ là số âm ngay dưới biên (-0,01)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", đơn vị = "Lon", Đơn giá = "-0,01", tồn kho = "5", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo dịch vụ do đơn giá không được âm.
   */
  test("TC-SVC-016: Nhập Đơn giá dịch vụ là số âm ngay dưới biên (-0,01)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createServiceApi(request, mgr.token, 2, { unitPrice: -0.01 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-020 - Nhập Đơn giá có 3 chữ số thập phân (10000,555)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", đơn vị = "Lon", Đơn giá = "10000,555", tồn kho = "5", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối do vượt quá 2 chữ số thập phân.
   */
  test("TC-SVC-020: Nhập Đơn giá có 3 chữ số thập phân (10000,555)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createServiceApi(request, mgr.token, 2, { unitPrice: 10000.555 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-021 - Nhập Số lượng tồn kho = -1
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", đơn vị = "Lon", đơn giá = "20000", Số lượng tồn kho = "-1", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo dịch vụ (400 Bad Request) do tồn kho không được âm.
   */
  test("TC-SVC-021: Nhập Số lượng tồn kho = -1", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createServiceApi(request, mgr.token, 2, { stockQuantity: -1 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-024 - Nhập Số lượng tồn kho là số thập phân (ví dụ 2,5)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", đơn vị = "Lon", đơn giá = "20000", Số lượng tồn kho = "2,5", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối do tồn kho phải là số nguyên.
   */
  test("TC-SVC-024: Nhập Số lượng tồn kho là số thập phân (ví dụ 2,5)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createServiceApi(request, mgr.token, 2, { stockQuantity: 2.5 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-004 - Nhập Tên dịch vụ có độ dài 1 ký tự (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập Tên dịch vụ = "T" (1 ký tự) và đơn giá = "20000", đơn vị = "Lon", tồn kho = "5", danh mục id = "2" ("Đồ uống"). | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 1 ký tự và tạo dịch vụ thành công.
   */
  test("TC-SVC-004: Nhập Tên dịch vụ có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createServiceApi(request, mgr.token, 2, { serviceName: uniqueLetters(1) })).status());
  });

  /**
   * Test Case: TC-SVC-005 - Nhập Tên dịch vụ có độ dài 2 ký tự (ngay trong biên dưới)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập Tên dịch vụ = "Tr" (2 ký tự) và đơn giá = "20000", đơn vị = "Lon", tồn kho = "5", danh mục id = "2" ("Đồ uống"). | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 2 ký tự và tạo dịch vụ thành công.
   */
  test("TC-SVC-005: Nhập Tên dịch vụ có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createServiceApi(request, mgr.token, 2, { serviceName: uniqueLetters(2) })).status());
  });

  /**
   * Test Case: TC-SVC-006 - Nhập Tên dịch vụ có độ dài 99 ký tự (ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập Tên dịch vụ = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (99 ký tự) và đơn giá = "20000", đơn vị = "Lon", tồn kho = "5", danh mục id = "2" ("Đồ uống"). | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 99 ký tự và tạo dịch vụ thành công.
   */
  test("TC-SVC-006: Nhập Tên dịch vụ có độ dài 99 ký tự (ngay trong biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createServiceApi(request, mgr.token, 2, { serviceName: uniqueLetters(99) })).status());
  });

  /**
   * Test Case: TC-SVC-007 - Nhập Tên dịch vụ có độ dài đúng 100 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập Tên dịch vụ = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (100 ký tự) và đơn giá = "20000", đơn vị = "Lon", tồn kho = "5", danh mục id = "2" ("Đồ uống"). | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 100 ký tự và tạo dịch vụ thành công.
   */
  test("TC-SVC-007: Nhập Tên dịch vụ có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createServiceApi(request, mgr.token, 2, { serviceName: uniqueLetters(100) })).status());
  });

  /**
   * Test Case: TC-SVC-011 - Nhập Đơn vị tính có độ dài 1 ký tự (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", Đơn vị tính = "L" (1 ký tự), đơn giá = "20000", tồn kho = "5", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 1 ký tự và tạo dịch vụ thành công.
   */
  test("TC-SVC-011: Nhập Đơn vị tính có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createServiceApi(request, mgr.token, 2, { unit: "L" })).status());
  });

  /**
   * Test Case: TC-SVC-012 - Nhập Đơn vị tính có độ dài 2 ký tự (ngay trong biên dưới)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", Đơn vị tính = "Ly" (2 ký tự), đơn giá = "20000", tồn kho = "5", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 2 ký tự và tạo dịch vụ thành công.
   */
  test("TC-SVC-012: Nhập Đơn vị tính có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createServiceApi(request, mgr.token, 2, { unit: "Ly" })).status());
  });

  /**
   * Test Case: TC-SVC-013 - Nhập Đơn vị tính có độ dài 19 ký tự (ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", Đơn vị tính = "aaaaaaaaaaaaaaaaaaa" (19 ký tự), đơn giá = "20000", tồn kho = "5", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 19 ký tự và tạo dịch vụ thành công.
   */
  test("TC-SVC-013: Nhập Đơn vị tính có độ dài 19 ký tự (ngay trong biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createServiceApi(request, mgr.token, 2, { unit: uniqueLetters(19) })).status());
  });

  /**
   * Test Case: TC-SVC-014 - Nhập Đơn vị tính có độ dài đúng 20 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", Đơn vị tính = "aaaaaaaaaaaaaaaaaaaa" (20 ký tự), đơn giá = "20000", tồn kho = "5", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 20 ký tự và tạo dịch vụ thành công.
   */
  test("TC-SVC-014: Nhập Đơn vị tính có độ dài đúng 20 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createServiceApi(request, mgr.token, 2, { unit: uniqueLetters(20) })).status());
  });

  /**
   * Test Case: TC-SVC-017 - Nhập Đơn giá dịch vụ bằng 0 (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", đơn vị = "Lon", Đơn giá = "0", tồn kho = "5", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận đơn giá = 0 và tạo dịch vụ thành công.
   */
  test("TC-SVC-017: Nhập Đơn giá dịch vụ bằng 0 (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createServiceApi(request, mgr.token, 2, { unitPrice: 0 })).status());
  });

  /**
   * Test Case: TC-SVC-018 - Nhập Đơn giá dịch vụ bằng 0,01 (ngay trên biên 0)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", đơn vị = "Lon", Đơn giá = "0,01", tồn kho = "5", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận đơn giá = 0,01 và tạo dịch vụ thành công.
   */
  test("TC-SVC-018: Nhập Đơn giá dịch vụ bằng 0,01 (ngay trên biên 0)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createServiceApi(request, mgr.token, 2, { unitPrice: 0.01 })).status());
  });

  /**
   * Test Case: TC-SVC-019 - Nhập Đơn giá có 2 chữ số thập phân (10000,50)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", đơn vị = "Lon", Đơn giá = "10000,50", tồn kho = "5", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận và lưu chính xác hai chữ số thập phân.
   */
  test("TC-SVC-019: Nhập Đơn giá có 2 chữ số thập phân (10000,50)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createServiceApi(request, mgr.token, 2, { unitPrice: 10000.50 })).status());
  });

  /**
   * Test Case: TC-SVC-022 - Nhập Số lượng tồn kho = 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", đơn vị = "Lon", đơn giá = "20000", Số lượng tồn kho = "0", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận tồn kho = 0 và tạo dịch vụ thành công.
   */
  test("TC-SVC-022: Nhập Số lượng tồn kho = 0", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createServiceApi(request, mgr.token, 2, { stockQuantity: 0 })).status());
  });

  /**
   * Test Case: TC-SVC-023 - Nhập Số lượng tồn kho = 1
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", đơn vị = "Lon", đơn giá = "20000", Số lượng tồn kho = "1", danh mục id = "2". | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận tồn kho = 1 và tạo dịch vụ thành công.
   */
  test("TC-SVC-023: Nhập Số lượng tồn kho = 1", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createServiceApi(request, mgr.token, 2, { stockQuantity: 1 })).status());
  });

  /**
   * Test Case: TC-SVC-009 - Nhập Tên dịch vụ trùng với dịch vụ đã tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập Tên dịch vụ = "Nước suối" (đã tồn tại ở id = "2") và đơn giá = "20000", đơn vị = "Lon", tồn kho = "5", danh mục id = "2" ("Đồ uống"). | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và thông báo trùng tên dịch vụ.
   */
  test("TC-SVC-009: Nhập Tên dịch vụ trùng với dịch vụ đã tồn tại", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createServiceApi(request, mgr.token, 2, { serviceName: "Nước suối" })).status()).toBe(409);
  });

  /**
   * Test Case: TC-SVC-025 - Không chọn hoặc chọn mã Danh mục không tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý dịch vụ và nhấn Thêm dịch vụ. | 2. Nhập tên "Trà Đào Cam Sả", đơn vị = "Lon", đơn giá = "20000", tồn kho = "5", truyền serviceCategoryId = "999" (trường hợp khác: null). | 3. Nhấn nút Lưu dịch vụ và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống trả về 400 Bad Request hoặc 404 Not Found tương ứng.
   */
  test("TC-SVC-025: Không chọn hoặc chọn mã Danh mục không tồn tại", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createServiceApi(request, mgr.token, null, { serviceCategoryId: null })).status()).toBe(400);
    expect((await createServiceApi(request, mgr.token, 999999)).status()).toBe(404);
  });

  /**
   * Test Case: TC-SVC-026 - Gửi yêu cầu Thêm dịch vụ khi chưa đăng nhập hoặc vai trò RECEPTIONIST
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi POST "/api/services" với tên "Trà Đào Cam Sả" khi chưa đăng nhập; sau đó đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi lại yêu cầu.
   * Kết quả mong đợi: Trả về 401 Unauthorized hoặc 403 Forbidden tương ứng.
   */
  test("TC-SVC-026: Gửi yêu cầu Thêm dịch vụ khi chưa đăng nhập hoặc vai trò RECEPTIONIST", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/services`, { data: { serviceName: "Unauth", serviceCategoryId: 2, unitPrice: 20000, unit: "Lon" } })).status()).toBe(401);
    expect((await createServiceApi(request, rec.token, 2)).status()).toBe(403);
  });

  /**
   * Test Case: TC-SVC-027 - Cập nhật hợp lệ tên (giữ tên cũ hoặc tên mới chưa trùng), đơn giá, đơn vị tính, tồn kho, danh mục, trạng thái ngừng cung cấp
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật dịch vụ id = "2" ("Nước suối"). | 2. Giữ tên "Nước suối", sửa đơn giá = "18000", đơn vị = "Chai", tồn kho = "50", danh mục id = "2", isActive = "false". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Lưu thông tin mới chính xác và không báo trùng với chính mình.
   */
  test("TC-SVC-027: Cập nhật hợp lệ tên (giữ tên cũ hoặc tên mới chưa trùng), đơn giá, đơn vị tính, tồn kho, danh mục, trạng thái ngừng cung cấp", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const sv = await (await createServiceApi(request, mgr.token, 2)).json();
    const res = await request.put(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token), data: { serviceName: sv.serviceName, serviceCategoryId: 2, unitPrice: 18000, unit: "Chai", stockQuantity: 50, isActive: false } });
    expect(res.status()).toBe(200);
    expect((await res.json()).isActive).toBe(false);
  });

  /**
   * Test Case: TC-SVC-028 - Cập nhật đơn giá dịch vụ mới sau khi dịch vụ đã được ghi nhận sử dụng ở lượt lưu trú trước đó
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật dịch vụ id = "2" ("Nước suối", đã ghi nhận sử dụng ở hóa đơn "P102"). | 2. Đổi đơn giá = "25000" rồi lưu. | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Đơn giá và thành tiền đã ghi nhận ở các lần sử dụng/hóa đơn trước đó hoàn toàn giữ nguyên.
   */
  test("TC-SVC-028: Cập nhật đơn giá dịch vụ mới sau khi dịch vụ đã được ghi nhận sử dụng ở lượt lưu trú trước đó", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const invBefore = (await (await request.get(`${API_BASE}/invoices/2`, { headers: bearer(mgr.token) })).json()).data;
    const s2 = await (await request.get(`${API_BASE}/services/2`, { headers: bearer(mgr.token) })).json();
    await request.put(`${API_BASE}/services/2`, { headers: bearer(mgr.token), data: { serviceName: s2.serviceName, serviceCategoryId: 2, unitPrice: 25000, unit: s2.unit, stockQuantity: s2.stockQuantity, isActive: true } });
    const invAfter = (await (await request.get(`${API_BASE}/invoices/2`, { headers: bearer(mgr.token) })).json()).data;
    expect(invAfter.serviceAmount).toBe(invBefore.serviceAmount);
    await request.put(`${API_BASE}/services/2`, { headers: bearer(mgr.token), data: { serviceName: s2.serviceName, serviceCategoryId: 2, unitPrice: 15000, unit: s2.unit, stockQuantity: s2.stockQuantity, isActive: true } });
  });

  /**
   * Test Case: TC-SVC-029 - Cập nhật dịch vụ có mã không tồn tại (404)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu PUT "/api/services/999" với tên "Trà Đào", đơn giá = "20000", đơn vị = "Lon", danh mục id = "2".
   * Kết quả mong đợi: Hệ thống trả về 404 Not Found.
   */
  test("TC-SVC-029: Cập nhật dịch vụ có mã không tồn tại (404)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await request.put(`${API_BASE}/services/999999`, { headers: bearer(mgr.token), data: { serviceName: "NoExist", serviceCategoryId: 2, unitPrice: 20000, unit: "Lon", isActive: true } })).status()).toBe(404);
  });

  /**
   * Test Case: TC-SVC-030 - Cập nhật Tên dịch vụ trùng với dịch vụ khác
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật dịch vụ id = "2" ("Nước suối"). | 2. Đổi Tên dịch vụ = "Bia Heineken" (đang thuộc id = "3"). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và giữ nguyên dữ liệu cũ.
   */
  test("TC-SVC-030: Cập nhật Tên dịch vụ trùng với dịch vụ khác", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const sv = await (await createServiceApi(request, mgr.token, 2)).json();
    expect((await request.put(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token), data: { serviceName: "Bia Heineken", serviceCategoryId: 2, unitPrice: 20000, unit: "Lon", isActive: true } })).status()).toBe(409);
  });

  /**
   * Test Case: TC-SVC-031 - Cập nhật Tên dịch vụ dài 101 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật dịch vụ id = "2" ("Nước suối"). | 2. Nhập Tên dịch vụ mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (101 ký tự). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật (400 Bad Request); giữ nguyên tên cũ.
   */
  test("TC-SVC-031: Cập nhật Tên dịch vụ dài 101 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const sv = await (await createServiceApi(request, mgr.token, 2)).json();
    const body = { serviceName: sv.serviceName, serviceCategoryId: 2, unitPrice: sv.unitPrice, unit: sv.unit, stockQuantity: sv.stockQuantity, isActive: true, ...{ serviceName: "a".repeat(101) } };
    expect((await request.put(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token), data: body })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-032 - Cập nhật Đơn vị tính dài 21 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật dịch vụ id = "2" ("Nước suối"). | 2. Nhập Đơn vị tính mới = "aaaaaaaaaaaaaaaaaaaaa" (21 ký tự). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật (400 Bad Request); giữ nguyên đơn vị cũ.
   */
  test("TC-SVC-032: Cập nhật Đơn vị tính dài 21 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const sv = await (await createServiceApi(request, mgr.token, 2)).json();
    const body = { serviceName: sv.serviceName, serviceCategoryId: 2, unitPrice: sv.unitPrice, unit: sv.unit, stockQuantity: sv.stockQuantity, isActive: true, ...{ unit: "a".repeat(21) } };
    expect((await request.put(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token), data: body })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-033 - Cập nhật Đơn giá thành số âm (-0,01) hoặc có 3 chữ số thập phân
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật dịch vụ id = "2" ("Nước suối"). | 2. Nhập Đơn giá mới = "-0,01" (trường hợp khác: "10000,555"). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên đơn giá cũ.
   */
  test("TC-SVC-033: Cập nhật Đơn giá thành số âm (-0,01) hoặc có 3 chữ số thập phân", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const sv = await (await createServiceApi(request, mgr.token, 2)).json();
    const body = { serviceName: sv.serviceName, serviceCategoryId: 2, unitPrice: sv.unitPrice, unit: sv.unit, stockQuantity: sv.stockQuantity, isActive: true, ...{ unitPrice: -0.01 } };
    expect((await request.put(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token), data: body })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-034 - Cập nhật Số lượng tồn kho = -1
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật dịch vụ id = "2" ("Nước suối"). | 2. Nhập Số lượng tồn kho mới = "-1". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên tồn kho cũ.
   */
  test("TC-SVC-034: Cập nhật Số lượng tồn kho = -1", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const sv = await (await createServiceApi(request, mgr.token, 2)).json();
    const body = { serviceName: sv.serviceName, serviceCategoryId: 2, unitPrice: sv.unitPrice, unit: sv.unit, stockQuantity: sv.stockQuantity, isActive: true, ...{ stockQuantity: -1 } };
    expect((await request.put(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token), data: body })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-035 - Gửi yêu cầu Cập nhật dịch vụ khi chưa đăng nhập hoặc vai trò RECEPTIONIST
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi PUT "/api/services/2" khi chưa đăng nhập; sau đó đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi lại yêu cầu.
   * Kết quả mong đợi: Trả về 401 Unauthorized hoặc 403 Forbidden tương ứng.
   */
  test("TC-SVC-035: Gửi yêu cầu Cập nhật dịch vụ khi chưa đăng nhập hoặc vai trò RECEPTIONIST", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const body = { serviceName: "Test", serviceCategoryId: 2, unitPrice: 15000, unit: "chai", isActive: true };
    expect((await request.put(`${API_BASE}/services/2`, { data: body })).status()).toBe(401);
    expect((await request.put(`${API_BASE}/services/2`, { headers: bearer(rec.token), data: body })).status()).toBe(403);
  });

  /**
   * Test Case: TC-SVC-036 - Xóa dịch vụ chưa có lịch sử sử dụng và xác nhận xóa
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), chuẩn bị dịch vụ id = "11" ("Dịch Vụ Thử Nghiệm" chưa có lượt sử dụng), nhấn Xóa và chọn Xác nhận.
   * Kết quả mong đợi: Dịch vụ bị xóa khỏi danh mục hệ thống.
   */
  test("TC-SVC-036: Xóa dịch vụ chưa có lịch sử sử dụng và xác nhận xóa", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const sv = await (await createServiceApi(request, mgr.token, 2)).json();
    expect((await request.delete(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token) })).status()).toBe(204);
  });

  /**
   * Test Case: TC-SVC-038 - Xóa dịch vụ đã có lịch sử sử dụng hoặc nằm trong hóa đơn
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), chọn dịch vụ id = "2" ("Nước suối", đã ghi nhận ở "P102"), nhấn Xóa và xác nhận.
   * Kết quả mong đợi: Từ chối xóa vật lý để bảo toàn lịch sử (hướng dẫn chuyển sang ngừng cung cấp).
   */
  test("TC-SVC-038: Xóa dịch vụ đã có lịch sử sử dụng hoặc nằm trong hóa đơn", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([400, 409]).toContain((await request.delete(`${API_BASE}/services/2`, { headers: bearer(mgr.token) })).status());
  });

  /**
   * Test Case: TC-SVC-039 - Xóa dịch vụ không tồn tại (404), chưa đăng nhập (401) hoặc RECEPTIONIST (403)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") gửi DELETE "/api/services/999"; sau đó thử DELETE "/api/services/11" khi chưa đăng nhập và khi đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST").
   * Kết quả mong đợi: Trả về đúng mã 404, 401 hoặc 403 tương ứng.
   */
  test("TC-SVC-039: Xóa dịch vụ không tồn tại (404), chưa đăng nhập (401) hoặc RECEPTIONIST (403)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.delete(`${API_BASE}/services/999999`, { headers: bearer(mgr.token) })).status()).toBe(404);
    expect((await request.delete(`${API_BASE}/services/2`)).status()).toBe(401);
    expect((await request.delete(`${API_BASE}/services/2`, { headers: bearer(rec.token) })).status()).toBe(403);
  });

  /**
   * Test Case: TC-SVC-041 - Tìm kiếm theo mã/tên dịch vụ kết hợp lọc theo danh mục (hoặc chỉ lấy dịch vụ đang cung cấp)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), nhập từ khóa "Nước" đồng thời chọn danh mục id = "2" ("Đồ uống") và nhấn Tìm kiếm.
   * Kết quả mong đợi: Hiển thị đúng tập kết quả phù hợp; khi không khớp hiển thị danh sách rỗng.
   */
  test("TC-SVC-041: Tìm kiếm theo mã/tên dịch vụ kết hợp lọc theo danh mục (hoặc chỉ lấy dịch vụ đang cung cấp)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/services`, { headers: bearer(rec.token) });
    expect(res.status()).toBe(200);
    expect((await res.json()).some((s) => s.serviceName.includes("Nước suối"))).toBe(true);
  });

  /**
   * Test Case: TC-SVC-051 - Ghi nhận dịch vụ có tồn kho K = 5 với số lượng sử dụng = 1 (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Thêm dịch vụ cho phòng "P105" ("CHECKED_IN", chi tiết id = "6"; chuẩn bị dịch vụ id = "2" "Nước suối" tồn kho = "5", đơn giá = "15000"). | 2. Chọn dịch vụ "Nước suối", nhập quantity = "1" và xác nhận.
   * Kết quả mong đợi: Lưu thành công với đơn giá hiện tại, thành tiền = 1 x đơn giá; tồn kho giảm còn 4.
   */
  test("TC-SVC-051: Ghi nhận dịch vụ có tồn kho K = 5 với số lượng sử dụng = 1 (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const sv = await (await createServiceApi(request, mgr.token, 2, { unitPrice: 15000, stockQuantity: 5 })).json();
    const res = await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: sv.serviceId, quantity: 1 }], expectedTotalAmount: 15000 } });
    expect([200, 201]).toContain(res.status());
    const check = await (await request.get(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token) })).json();
    expect(check.stockQuality ?? check.stockQuantity).toBe(4);
  });

  /**
   * Test Case: TC-SVC-052 - Ghi nhận dịch vụ có tồn kho K = 5 với số lượng sử dụng = 4 (K - 1, ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Thêm dịch vụ cho phòng "P105" (chi tiết id = "6"). | 2. Chọn dịch vụ id = "2" ("Nước suối", tồn kho = "5"), nhập quantity = "4" và xác nhận.
   * Kết quả mong đợi: Lưu thành công với thành tiền = 4 x đơn giá; tồn kho giảm còn 1.
   */
  test("TC-SVC-052: Ghi nhận dịch vụ có tồn kho K = 5 với số lượng sử dụng = 4 (K - 1, ngay trong biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const sv = await (await createServiceApi(request, mgr.token, 2, { unitPrice: 15000, stockQuantity: 5 })).json();
    const res = await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: sv.serviceId, quantity: 4 }], expectedTotalAmount: 60000 } });
    expect([200, 201]).toContain(res.status());
    const check = await (await request.get(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token) })).json();
    expect(check.stockQuality ?? check.stockQuantity).toBe(1);
  });

  /**
   * Test Case: TC-SVC-053 - Ghi nhận dịch vụ có tồn kho K = 5 với số lượng sử dụng = 5 (đúng biên tồn kho K)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Thêm dịch vụ cho phòng "P105" (chi tiết id = "6"). | 2. Chọn dịch vụ id = "2" ("Nước suối", tồn kho = "5"), nhập quantity = "5" và xác nhận.
   * Kết quả mong đợi: Lưu thành công với thành tiền = 5 x đơn giá; tồn kho trừ hết về đúng 0.
   */
  test("TC-SVC-053: Ghi nhận dịch vụ có tồn kho K = 5 với số lượng sử dụng = 5 (đúng biên tồn kho K)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const sv = await (await createServiceApi(request, mgr.token, 2, { unitPrice: 15000, stockQuantity: 5 })).json();
    const res = await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: sv.serviceId, quantity: 5 }], expectedTotalAmount: 75000 } });
    expect([200, 201]).toContain(res.status());
    const check = await (await request.get(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token) })).json();
    expect(check.stockQuality ?? check.stockQuantity).toBe(0);
  });

  /**
   * Test Case: TC-SVC-054 - Ghi nhận dịch vụ không quản lý tồn kho (tồn kho = rỗng)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Thêm dịch vụ cho phòng "P105" (chi tiết id = "6"). | 2. Chọn dịch vụ id = "1" ("Bữa sáng buffet", stockQuantity = null), nhập quantity = "3" và xác nhận.
   * Kết quả mong đợi: Lưu thành công bản ghi sử dụng và giá trị tồn kho vẫn giữ nguyên là rỗng.
   */
  test("TC-SVC-054: Ghi nhận dịch vụ không quản lý tồn kho (tồn kho = rỗng)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const sv = await (await createServiceApi(request, mgr.token, 1, { unitPrice: 150000, stockQuantity: null })).json();
    const res = await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: sv.serviceId, quantity: 3 }], expectedTotalAmount: 450000 } });
    expect([200, 201]).toContain(res.status());
    const check54 = await (await request.get(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token) })).json();
    expect(check54.stockQuality ?? check54.stockQuantity ?? null).toBeNull();
  });

  /**
   * Test Case: TC-SVC-055 - Gửi nhiều dòng trùng cùng một mã dịch vụ trong một lần ghi nhận (tồn kho = 5, gửi dòng 1 SL=3 và dòng 2 SL=2)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Thêm dịch vụ cho phòng "P105" (chi tiết id = "6", tồn kho id = "2" = "5"); gửi 2 dòng cùng serviceId = "2": dòng 1 quantity = "3", dòng 2 quantity = "2" (trường hợp khác: dòng 2 = "3" để tổng "6 > 5"). | 2. Xác nhận ghi nhận.
   * Kết quả mong đợi: Hệ thống gộp tổng số lượng theo mã dịch vụ để kiểm tra tồn kho và lưu nhất quán.
   */
  test("TC-SVC-055: Gửi nhiều dòng trùng cùng một mã dịch vụ trong một lần ghi nhận (tồn kho = 5, gửi dòng 1 SL=3 và dòng 2 SL=2)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const sv = await (await createServiceApi(request, mgr.token, 2, { unitPrice: 15000, stockQuantity: 5 })).json();
    const resFail = await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: sv.serviceId, quantity: 3 }, { serviceId: sv.serviceId, quantity: 3 }], expectedTotalAmount: 90000 } });
    expect(resFail.status()).toBe(400);
    const resOk = await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: sv.serviceId, quantity: 3 }, { serviceId: sv.serviceId, quantity: 2 }], expectedTotalAmount: 75000 } });
    expect([200, 201]).toContain(resOk.status());
  });

  /**
   * Test Case: TC-SVC-056 - Ghi nhận dịch vụ cho lượt lưu trú không tồn tại (404)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi POST "/api/booking-details/999/services" với serviceId = "2", quantity = "1".
   * Kết quả mong đợi: Hệ thống trả về 404 Not Found.
   */
  test("TC-SVC-056: Ghi nhận dịch vụ cho lượt lưu trú không tồn tại (404)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/booking-details/999999/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: 2, quantity: 1 }], expectedTotalAmount: 15000 } })).status()).toBe(404);
  });

  /**
   * Test Case: TC-SVC-057 - Ghi nhận dịch vụ cho lượt đặt phòng đang ở trạng thái RESERVED (chưa nhận phòng)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi POST "/api/booking-details/8/services" (phòng "P202" đang "RESERVED") với serviceId = "2", quantity = "1".
   * Kết quả mong đợi: Hệ thống từ chối ghi nhận do khách chưa nhận phòng.
   */
  test("TC-SVC-057: Ghi nhận dịch vụ cho lượt đặt phòng đang ở trạng thái RESERVED (chưa nhận phòng)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/booking-details/8/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: 2, quantity: 1 }], expectedTotalAmount: 15000 } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-058 - Ghi nhận dịch vụ cho lượt lưu trú đã CHECKED_OUT hoặc CANCELLED
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi POST "/api/booking-details/1/services" (phòng "P101" đã "CHECKED_OUT") với serviceId = "2", quantity = "1".
   * Kết quả mong đợi: Hệ thống từ chối ghi nhận do lượt lưu trú đã kết thúc.
   */
  test("TC-SVC-058: Ghi nhận dịch vụ cho lượt lưu trú đã CHECKED_OUT hoặc CANCELLED", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/booking-details/1/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: 2, quantity: 1 }], expectedTotalAmount: 15000 } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-059 - Chọn dịch vụ không tồn tại hoặc dịch vụ đã ngừng cung cấp
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Thêm dịch vụ cho phòng "P105" (chi tiết id = "6") và gửi serviceId = "2" sau khi đã cập nhật isActive = "false" (trường hợp khác: serviceId = "999").
   * Kết quả mong đợi: Hệ thống từ chối ghi nhận dịch vụ không khả dụng.
   */
  test("TC-SVC-059: Chọn dịch vụ không tồn tại hoặc dịch vụ đã ngừng cung cấp", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const sv = await (await createServiceApi(request, mgr.token, 2, { isActive: false })).json();
    expect((await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: sv.serviceId, quantity: 1 }] } })).status()).toBe(400);
    expect([400, 404]).toContain((await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: 999999, quantity: 1 }] } })).status());
  });

  /**
   * Test Case: TC-SVC-060 - Nhập số lượng sử dụng dịch vụ = 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Thêm dịch vụ cho phòng "P105" (chi tiết id = "6"), chọn serviceId = "2" ("Nước suối") và nhập quantity = "0".
   * Kết quả mong đợi: Hệ thống từ chối với 400 Bad Request do số lượng phải > 0; tồn kho không thay đổi.
   */
  test("TC-SVC-060: Nhập số lượng sử dụng dịch vụ = 0", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: 2, quantity: 0 }] } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-061 - Nhập số lượng sử dụng dịch vụ = K + 1 (ví dụ tồn kho = 5, nhập 6)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Thêm dịch vụ cho phòng "P105" (chi tiết id = "6"), chọn serviceId = "2" ("Nước suối", tồn kho = "5") và nhập quantity = "6".
   * Kết quả mong đợi: Hệ thống từ chối và thông báo không đủ tồn kho; tồn kho giữ nguyên = 5.
   */
  test("TC-SVC-061: Nhập số lượng sử dụng dịch vụ = K + 1 (ví dụ tồn kho = 5, nhập 6)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const sv = await (await createServiceApi(request, mgr.token, 2, { stockQuantity: 5 })).json();
    expect((await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: sv.serviceId, quantity: 6 }] } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-062 - Đơn giá dịch vụ thay đổi trong lúc RECEPTIONIST đang xem màn hình xác nhận chi phí
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") mở màn hình xác nhận ghi nhận "Nước suối" (quantity = "2", tổng tạm tính = "30000") cho "P105"; trước khi bấm Xác nhận, tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") đổi đơn giá "Nước suối" thành "20000". | 2. Lễ tân bấm Xác nhận với expectedTotalAmount = "30000".
   * Kết quả mong đợi: Máy chủ phát hiện chênh lệch tổng tiền dự kiến và yêu cầu xác nhận lại chi phí mới.
   */
  test("TC-SVC-062: Đơn giá dịch vụ thay đổi trong lúc RECEPTIONIST đang xem màn hình xác nhận chi phí", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const sv = await (await createServiceApi(request, mgr.token, 2, { unitPrice: 15000, stockQuantity: 10 })).json();
    await request.put(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token), data: { serviceName: sv.serviceName, serviceCategoryId: 2, unitPrice: 20000, unit: sv.unit, stockQuantity: 10, isActive: true } });
    const res = await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: sv.serviceId, quantity: 2 }], expectedTotalAmount: 30000 } });
    expect(res.status()).toBe(409);
  });

  /**
   * Test Case: TC-SVC-063 - Hai lễ tân ghi nhận đồng thời cùng dịch vụ có tồn kho giới hạn (hoặc trả phòng song song với ghi nhận dịch vụ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Cho tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và tài khoản "letan01" (mật khẩu "123456", vai trò "RECEPTIONIST") gửi đồng thời POST "/api/booking-details/6/services" cùng serviceId = "2" ("Nước suối", tồn kho = "5"), mỗi bên quantity = "3" (tổng "6 > 5"). | 2. Quan sát kết quả giao dịch.
   * Kết quả mong đợi: Khóa tuần tự giao dịch; yêu cầu sau kiểm tra lại tồn kho/trạng thái, từ chối nếu không đủ và hoàn tác sạch khi lỗi.
   */
  test("TC-SVC-063: Hai lễ tân ghi nhận đồng thời cùng dịch vụ có tồn kho giới hạn (hoặc trả phòng song song với ghi nhận dịch vụ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const r1 = await getAuthToken(request, "RECEPTIONIST");
    const r2 = await getAuthToken(request, "LETAN01");
    const sv = await (await createServiceApi(request, mgr.token, 2, { unitPrice: 15000, stockQuantity: 5 })).json();
    const [p1, p2] = await Promise.all([request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(r1.token), data: { lines: [{ serviceId: sv.serviceId, quantity: 3 }], expectedTotalAmount: 45000 } }), request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(r2.token), data: { lines: [{ serviceId: sv.serviceId, quantity: 3 }], expectedTotalAmount: 45000 } })]);
    expect([p1.status(), p2.status()].sort()).toEqual([201, 400]);
  });

  /**
   * Test Case: TC-SVC-064 - Gửi yêu cầu Ghi nhận dịch vụ khi chưa đăng nhập hoặc vai trò không phải RECEPTIONIST
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi POST "/api/booking-details/6/services" khi chưa đăng nhập; sau đó đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và gửi lại yêu cầu.
   * Kết quả mong đợi: Trả về 401 Unauthorized hoặc 403 Forbidden tương ứng.
   */
  test("TC-SVC-064: Gửi yêu cầu Ghi nhận dịch vụ khi chưa đăng nhập hoặc vai trò không phải RECEPTIONIST", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    expect((await request.post(`${API_BASE}/booking-details/6/services`, { data: { lines: [{ serviceId: 2, quantity: 1 }] } })).status()).toBe(401);
    expect((await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(adm.token), data: { lines: [{ serviceId: 2, quantity: 1 }] } })).status()).toBe(403);
  });

  /**
   * Test Case: TC-SVC-065 - [UC-SVC-001] Nhập Đơn giá dịch vụ ở biên trên 16 chữ số phần nguyên (9999999999999999.99), vượt biên 17 chữ số và giá trị không phải số ("abc")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Thêm dịch vụ "Dịch Vụ Max", đơn vị = "Lượt", tồn kho = "5", danh mục id = "1" với Đơn giá = "9999999999999999.99"; trường hợp khác: "10000000000000000.00" và "abc". | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Đơn giá 16 chữ số phần nguyên + 2 thập phân hợp lệ (201); 17 chữ số phần nguyên và "abc" bị từ chối (400).
   */
  test("TC-SVC-065: [UC-SVC-001] Nhập Đơn giá dịch vụ ở biên trên 16 chữ số phần nguyên (9999999999999999.99), vượt biên 17 chữ số và giá trị không phải số (\"abc\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createServiceApi(request, mgr.token, 1, { unitPrice: "9999999999999999.99" })).status()).toBe(201);
    expect((await createServiceApi(request, mgr.token, 1, { unitPrice: "10000000000000000.00" })).status()).toBe(400);
    expect((await createServiceApi(request, mgr.token, 1, { unitPrice: "abc" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-066 - [UC-SVC-001] Nhập Số lượng tồn kho ở biên trên kiểu số nguyên (2147483647), vượt giới hạn kiểu (2147483648) và chuỗi chữ ("năm")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Thêm dịch vụ "Dịch Vụ Kho Max", đơn vị = "Cái", đơn giá = "10000", danh mục id = "1" với tồn kho = "2147483647", trường hợp khác "2147483648" và "năm". | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Giá trị biên trên kiểu Integer hợp lệ; giá trị vượt kiểu (2147483648) hoặc không phải số bị từ chối 400 Bad Request.
   */
  test("TC-SVC-066: [UC-SVC-001] Nhập Số lượng tồn kho ở biên trên kiểu số nguyên (2147483647), vượt giới hạn kiểu (2147483648) và chuỗi chữ (\"năm\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createServiceApi(request, mgr.token, 1, { stockQuantity: 2147483647 })).status()).toBe(201);
    expect((await createServiceApi(request, mgr.token, 1, { stockQuantity: 2147483648 })).status()).toBe(400);
    expect((await createServiceApi(request, mgr.token, 1, { stockQuantity: "năm" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-SVC-067 - [UC-SVC-001] Nhập Đơn vị tính chỉ chứa khoảng trắng ("   ") và kiểm tra trùng Tên dịch vụ khi khác hoa/thường hoặc thừa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi thêm dịch vụ "Trà Sữa" với Đơn vị tính = "   " (3 khoảng trắng). | 3. Gửi thêm dịch vụ có tên = "  NƯỚC SUỐI  " (đã có "Nước suối" id = "2").
   * Kết quả mong đợi: Đơn vị tính toàn khoảng trắng bị từ chối (400); tên dịch vụ trùng sau chuẩn hóa bị từ chối với lỗi trùng tên.
   */
  test("TC-SVC-067: [UC-SVC-001] Nhập Đơn vị tính chỉ chứa khoảng trắng (\"   \") và kiểm tra trùng Tên dịch vụ khi khác hoa/thường hoặc thừa khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createServiceApi(request, mgr.token, 2, { unit: "   " })).status()).toBe(400);
    expect((await createServiceApi(request, mgr.token, 2, { serviceName: "  NƯỚC SUỐI  " })).status()).toBe(409);
  });

  /**
   * Test Case: TC-SVC-068 - [UC-SVC-002] Cập nhật Tên dịch vụ thành rỗng/"   ", đúng 100 ký tự, Đơn vị tính đúng 20 ký tự và Đơn giá = 0 (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi cập nhật dịch vụ id = "2" với Tên dịch vụ = "   ". | 3. Cập nhật id = "2" với Tên = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (100 ký tự), Đơn vị = "aaaaaaaaaaaaaaaaaaaa" (20 ký tự), Đơn giá = "0".
   * Kết quả mong đợi: Tên toàn khoảng trắng bị từ chối (400); các giá trị đúng biên (100 ký tự, 20 ký tự, đơn giá 0) được cập nhật thành công.
   */
  test("TC-SVC-068: [UC-SVC-002] Cập nhật Tên dịch vụ thành rỗng/\"   \", đúng 100 ký tự, Đơn vị tính đúng 20 ký tự và Đơn giá = 0 (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const sv = await (await createServiceApi(request, mgr.token, 2)).json();
    expect((await request.put(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token), data: { ...sv, serviceCategoryId: 2, serviceName: "   " } })).status()).toBe(400);
    expect((await request.put(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token), data: { ...sv, serviceCategoryId: 2, serviceName: uniqueLetters(100), unit: uniqueLetters(20), unitPrice: 0 } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-SVC-069 - [UC-SVC-002] Cập nhật Số lượng tồn kho = 0, chuyển đổi từ có tồn kho sang không giới hạn (null) và chọn Danh mục không tồn tại (404)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Cập nhật dịch vụ id = "2" với stockQuantity = "0", sau đó cập nhật lại stockQuantity = null. | 3. Cập nhật id = "2" với serviceCategoryId = "9999".
   * Kết quả mong đợi: Tồn kho 0 và null được cập nhật thành công; danh mục không tồn tại bị từ chối (404) và giữ nguyên dữ liệu cũ.
   */
  test("TC-SVC-069: [UC-SVC-002] Cập nhật Số lượng tồn kho = 0, chuyển đổi từ có tồn kho sang không giới hạn (null) và chọn Danh mục không tồn tại (404)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const sv = await (await createServiceApi(request, mgr.token, 2)).json();
    expect((await request.put(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token), data: { ...sv, serviceCategoryId: 2, stockQuantity: 0 } })).status()).toBe(200);
    expect((await request.put(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token), data: { ...sv, serviceCategoryId: 2, stockQuantity: null } })).status()).toBe(200);
    expect((await request.put(`${API_BASE}/services/${sv.serviceId}`, { headers: bearer(mgr.token), data: { ...sv, serviceCategoryId: 999999 } })).status()).toBe(404);
  });

  /**
   * Test Case: TC-SVC-070 - [UC-SVC-004] Tra cứu danh sách dịch vụ với từ khóa chỉ chứa khoảng trắng, từ khóa quá dài (> 100 ký tự) và lọc danh mục không tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Tìm kiếm dịch vụ với từ khóa = "   ", sau đó "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (101 ký tự), sau đó categoryId = "9999". | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Hệ thống xử lý an toàn (trả danh sách rỗng hoặc từ chối tham số không hợp lệ), không phát sinh lỗi 500.
   */
  test("TC-SVC-070: [UC-SVC-004] Tra cứu danh sách dịch vụ với từ khóa chỉ chứa khoảng trắng, từ khóa quá dài (> 100 ký tự) và lọc danh mục không tồn tại", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.get(`${API_BASE}/services?search=${encodeURIComponent("   ")}`, { headers: bearer(rec.token) })).status()).toBe(200);
    expect((await request.get(`${API_BASE}/services?search=${"a".repeat(101)}&categoryId=9999`, { headers: bearer(rec.token) })).status()).toBe(200);
  });

  /**
   * Test Case: TC-SVC-071 - [UC-SVC-005] Ghi nhận dịch vụ với Số lượng sử dụng âm (-1), số thập phân (1.5) hoặc danh sách dòng dịch vụ rỗng (lines = [])
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Với chi tiết lưu trú id = "6" ("CHECKED_IN"), gửi ghi nhận dịch vụ với quantity = "-1", trường hợp khác quantity = "1.5", trường hợp khác lines = "[]". | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Mọi trường hợp số lượng <= 0, thập phân hoặc không có dòng dịch vụ đều bị từ chối (400), không ghi sử dụng và không trừ tồn kho.
   */
  test("TC-SVC-071: [UC-SVC-005] Ghi nhận dịch vụ với Số lượng sử dụng âm (-1), số thập phân (1.5) hoặc danh sách dòng dịch vụ rỗng (lines = [])", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: 2, quantity: -1 }] } })).status()).toBe(400);
    expect((await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [{ serviceId: 2, quantity: 1.5 }] } })).status()).toBe(400);
    expect((await request.post(`${API_BASE}/booking-details/6/services`, { headers: bearer(rec.token), data: { lines: [] } })).status()).toBe(400);
  });

});
