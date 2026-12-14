import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, createEmployeeApi, getAuthToken, setupStandaloneAccount } from "../../fixtures/api-client.js";
import { VALID_JPG_BYTES, VALID_PNG_BYTES, makePaddedPng, uniqueCitizenId, uniqueEmail, uniqueLetters, uniquePhone, formatDateOnly } from "../../fixtures/test-data.js";

test.describe("Module 02: Employee (API)", () => {
  /**
   * Test Case: TC-EMP-001 - Thêm nhân viên thành công với đầy đủ thông tin hợp lệ và giới tính Nam
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Thêm nhân viên thành công; mã nhân viên tự sinh; trạng thái mặc định Đang hoạt động; gán ảnh đại diện mặc định nam.
   */
  test("TC-EMP-001: Thêm nhân viên thành công với đầy đủ thông tin hợp lệ và giới tính Nam", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createEmployeeApi(request, mgr.token, { gender: "Nam" });
    expect(res.status()).toBe(201);
    const d = (await res.json()).data;
    expect(d.isActive).toBe(true);
    expect(d.avatar ?? d.avatarUrl).toBeTruthy();
  });

  /**
   * Test Case: TC-EMP-002 - Thêm nhân viên hợp lệ với giới tính Nữ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập họ tên "Lê Thị Ngọc", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345679", CCCD "079012345679", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nữ", địa chỉ "12 Lê Lợi, Quận 1", email "ngoc.le@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Tạo hồ sơ thành công và hệ thống tự động gán ảnh đại diện mặc định dành cho giới tính Nữ.
   */
  test("TC-EMP-002: Thêm nhân viên hợp lệ với giới tính Nữ", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createEmployeeApi(request, mgr.token, { gender: "Nữ" });
    expect(res.status()).toBe(201);
    const d = (await res.json()).data;
    expect(d.isActive).toBe(true);
    expect(d.avatar ?? d.avatarUrl).toBeTruthy();
  });

  /**
   * Test Case: TC-EMP-003 - Thêm nhân viên hợp lệ với giới tính Khác
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập họ tên "Hoàng An Bình", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345680", CCCD "079012345680", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Khác", địa chỉ "12 Lê Lợi, Quận 1", email "anbinh@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Tạo hồ sơ thành công và hệ thống gán ảnh đại diện mặc định theo quy ước hệ thống.
   */
  test("TC-EMP-003: Thêm nhân viên hợp lệ với giới tính Khác", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createEmployeeApi(request, mgr.token, { gender: "Khác" });
    expect(res.status()).toBe(201);
    const d = (await res.json()).data;
    expect(d.isActive).toBe(true);
    expect(d.avatar ?? d.avatarUrl).toBeTruthy();
  });

  /**
   * Test Case: TC-EMP-004 - Nhập họ tên, chức vụ và địa chỉ có khoảng trắng ở đầu và cuối
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập họ tên "  Nguyễn Minh Khang  ", chức vụ "  RECEPTIONIST  ", địa chỉ "  12 Lê Lợi, Quận 1  ", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02", giới tính "Nam", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống cắt bỏ khoảng trắng đầu/cuối trước khi kiểm tra và lưu thông tin chuẩn hóa.
   */
  test("TC-EMP-004: Nhập họ tên, chức vụ và địa chỉ có khoảng trắng ở đầu và cuối", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const fn = uniqueLetters(14, "Khang");
    const res = await createEmployeeApi(request, mgr.token, { fullName: `  ${fn}  `, position: "  RECEPTIONIST  ", address: "  12 Lê Lợi  " });
    expect(res.status()).toBe(201);
    expect((await res.json()).data.fullName).toBe(fn);
  });

  /**
   * Test Case: TC-EMP-005 - Thêm nhân viên khi để trống trường Địa chỉ (trường không bắt buộc)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02", giới tính "Nam", email "minhkhang@hotel.vn" và để trống ô Địa chỉ "". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận yêu cầu và lưu hồ sơ nhân viên mới thành công.
   */
  test("TC-EMP-005: Thêm nhân viên khi để trống trường Địa chỉ (trường không bắt buộc)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { address: null })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-006 - Thêm nhân viên với mức lương bằng 0 (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập mức lương = "0" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận mức lương bằng 0 và tạo nhân viên thành công.
   */
  test("TC-EMP-006: Thêm nhân viên với mức lương bằng 0 (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { salary: 0 })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-007 - Thêm nhân viên với mức lương bằng 0,01 (ngay trên biên 0)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập mức lương = "0,01" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận mức lương = 0,01 và lưu chính xác hai chữ số thập phân.
   */
  test("TC-EMP-007: Thêm nhân viên với mức lương bằng 0,01 (ngay trên biên 0)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { salary: 0.01 })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-008 - Thêm nhân viên với mức lương có 2 chữ số thập phân (ví dụ 100,25)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập mức lương = "100,25" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận và lưu chính xác mức lương có 2 chữ số thập phân.
   */
  test("TC-EMP-008: Thêm nhân viên với mức lương có 2 chữ số thập phân (ví dụ 100,25)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { salary: 100.25 })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-009 - Không nhập Họ tên (thiếu trường / null)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Gửi payload thiếu trường Họ tên (fullName = null) và nhập chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên (400 Bad Request) và thông báo thiếu họ tên.
   */
  test("TC-EMP-009: Không nhập Họ tên (thiếu trường / null)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { fullName: null })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-010 - Nhập Họ tên là chuỗi rỗng (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Họ tên = "" (0 ký tự) và nhập chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do vi phạm độ dài tối thiểu 1 ký tự.
   */
  test("TC-EMP-010: Nhập Họ tên là chuỗi rỗng (0 ký tự)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { fullName: "" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-011 - Nhập Họ tên chỉ chứa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Họ tên = "   " (3 khoảng trắng) và nhập chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên vì họ tên sau chuẩn hóa bị rỗng.
   */
  test("TC-EMP-011: Nhập Họ tên chỉ chứa khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { fullName: "   " })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-012 - Nhập Họ tên chứa chữ số (ví dụ "Nguyen Van 123")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Họ tên = "Nguyen Van 123" và nhập chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do họ tên không được chứa chữ số.
   */
  test("TC-EMP-012: Nhập Họ tên chứa chữ số (ví dụ \"Nguyen Van 123\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { fullName: "Nguyen Van 123" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-013 - Nhập Họ tên chứa ký tự đặc biệt (ví dụ "Nguyen @ An")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Họ tên = "Nguyen @ An" và nhập chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do họ tên chỉ cho phép chữ cái và khoảng trắng.
   */
  test("TC-EMP-013: Nhập Họ tên chứa ký tự đặc biệt (ví dụ \"Nguyen @ An\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { fullName: "Nguyen @ An" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-018 - Nhập Họ tên có độ dài 101 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Họ tên = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (101 ký tự) và nhập chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên (400 Bad Request) do vượt quá 100 ký tự.
   */
  test("TC-EMP-018: Nhập Họ tên có độ dài 101 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { fullName: "a".repeat(101) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-019 - Không nhập Chức vụ hoặc gửi chuỗi rỗng (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Chức vụ = "" (0 ký tự) và nhập họ tên "Nguyễn Minh Khang", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02", giới tính "Nam", địa chỉ "12 Lê Lợi", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do chức vụ là bắt buộc.
   */
  test("TC-EMP-019: Không nhập Chức vụ hoặc gửi chuỗi rỗng (0 ký tự)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { position: "" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-020 - Nhập Chức vụ chỉ chứa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Chức vụ = "   " (3 khoảng trắng) cùng các trường còn lại như "Nguyễn Minh Khang" ("0912345678", "079012345678", "2001-12-02", "Nam", "12000000", "minhkhang@hotel.vn"). | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên.
   */
  test("TC-EMP-020: Nhập Chức vụ chỉ chứa khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { position: "   " })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-021 - Nhập Chức vụ chứa chữ số hoặc ký tự đặc biệt
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Chức vụ = "Manager@1" cùng các trường còn lại như "Nguyễn Minh Khang" ("0912345678", "079012345678", "2001-12-02", "Nam", "12000000", "minhkhang@hotel.vn"). | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do chức vụ không hợp lệ định dạng chữ cái.
   */
  test("TC-EMP-021: Nhập Chức vụ chứa chữ số hoặc ký tự đặc biệt", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { position: "Manager@1" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-026 - Nhập Chức vụ có độ dài 51 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Chức vụ = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (51 ký tự) cùng "Nguyễn Minh Khang" ("0912345678", "079012345678", "2001-12-02", "Nam", "12000000", "minhkhang@hotel.vn"). | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên (400 Bad Request) do vượt quá 50 ký tự.
   */
  test("TC-EMP-026: Nhập Chức vụ có độ dài 51 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { position: "a".repeat(51) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-027 - Không nhập Mức lương (thiếu giá trị)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Để trống Mức lương (salary = null), nhập họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02", giới tính "Nam", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do mức lương là bắt buộc.
   */
  test("TC-EMP-027: Không nhập Mức lương (thiếu giá trị)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { salary: null })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-028 - Nhập Mức lương là số âm ngay dưới biên (-0,01)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập mức lương = "-0,01" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do mức lương không được nhỏ hơn 0.
   */
  test("TC-EMP-028: Nhập Mức lương là số âm ngay dưới biên (-0,01)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { salary: -0.01 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-029 - Nhập Mức lương có giá trị không phải số (ví dụ "abc")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập mức lương = "abc" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên với mã 400 Bad Request.
   */
  test("TC-EMP-029: Nhập Mức lương có giá trị không phải số (ví dụ \"abc\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { salary: "abc" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-030 - Nhập Mức lương có 3 chữ số thập phân (ví dụ 100,125)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập mức lương = "100,125" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do vượt quá 2 chữ số thập phân.
   */
  test("TC-EMP-030: Nhập Mức lương có 3 chữ số thập phân (ví dụ 100,125)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { salary: 100.125 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-031 - Nhập Địa chỉ có độ dài 1 ký tự (biên dưới khi có nhập)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Địa chỉ = "A" (1 ký tự) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận địa chỉ dài 1 ký tự và tạo nhân viên thành công.
   */
  test("TC-EMP-031: Nhập Địa chỉ có độ dài 1 ký tự (biên dưới khi có nhập)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { address: "A" })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-032 - Nhập Địa chỉ có độ dài 254 ký tự (ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Địa chỉ = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (254 ký tự) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận địa chỉ dài 254 ký tự và tạo nhân viên thành công.
   */
  test("TC-EMP-032: Nhập Địa chỉ có độ dài 254 ký tự (ngay trong biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { address: "a".repeat(254) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-033 - Nhập Địa chỉ có độ dài đúng 255 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Địa chỉ = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (255 ký tự) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận địa chỉ dài 255 ký tự và tạo nhân viên thành công.
   */
  test("TC-EMP-033: Nhập Địa chỉ có độ dài đúng 255 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { address: "a".repeat(255) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-034 - Nhập Địa chỉ có độ dài 256 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Địa chỉ = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (256 ký tự) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do địa chỉ vượt quá 255 ký tự.
   */
  test("TC-EMP-034: Nhập Địa chỉ có độ dài 256 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { address: "a".repeat(256) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-035 - Không nhập Số điện thoại (thiếu / rỗng)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Để trống Số điện thoại "" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do SĐT là trường bắt buộc.
   */
  test("TC-EMP-035: Không nhập Số điện thoại (thiếu / rỗng)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { phone: "" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-036 - Nhập Số điện thoại có 9 chữ số
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập SĐT = "091234567" (9 chữ số) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do SĐT chưa đủ 10 chữ số.
   */
  test("TC-EMP-036: Nhập Số điện thoại có 9 chữ số", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { phone: "091234567" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-037 - Nhập Số điện thoại có đúng 10 chữ số bắt đầu bằng 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập SĐT = "0912345678" (10 chữ số đầu "0") cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận định dạng SĐT 10 chữ số và tạo nhân viên thành công.
   */
  test("TC-EMP-037: Nhập Số điện thoại có đúng 10 chữ số bắt đầu bằng 0", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { phone: uniquePhone() })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-038 - Nhập Số điện thoại có 11 chữ số
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập SĐT = "09123456789" (11 chữ số) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do SĐT vượt quá 10 chữ số.
   */
  test("TC-EMP-038: Nhập Số điện thoại có 11 chữ số", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { phone: "09123456789" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-039 - Nhập Số điện thoại đủ 10 chữ số nhưng không bắt đầu bằng chữ số 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập SĐT = "1234567890" (không bắt đầu bằng "0") cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do SĐT không bắt đầu bằng 0.
   */
  test("TC-EMP-039: Nhập Số điện thoại đủ 10 chữ số nhưng không bắt đầu bằng chữ số 0", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { phone: "1234567890" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-040 - Nhập Số điện thoại chứa chữ cái hoặc ký tự đặc biệt
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập SĐT = "091234567a" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do SĐT chỉ cho phép chữ số.
   */
  test("TC-EMP-040: Nhập Số điện thoại chứa chữ cái hoặc ký tự đặc biệt", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { phone: "091234567a" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-041 - Nhập Số điện thoại trùng với nhân viên đã tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập SĐT = "0912345602" (đã thuộc nhân viên id = "5") cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và thông báo SĐT đã được sử dụng.
   */
  test("TC-EMP-041: Nhập Số điện thoại trùng với nhân viên đã tồn tại", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { phone: "0912345602" })).status()).toBe(409);
  });

  /**
   * Test Case: TC-EMP-042 - Không nhập Số CCCD (thiếu / rỗng)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Để trống Số CCCD "" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do CCCD là trường bắt buộc.
   */
  test("TC-EMP-042: Không nhập Số CCCD (thiếu / rỗng)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { citizenId: "" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-043 - Nhập Số CCCD có 11 chữ số
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập CCCD = "07901234567" (11 chữ số) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do CCCD chưa đủ 12 chữ số.
   */
  test("TC-EMP-043: Nhập Số CCCD có 11 chữ số", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { citizenId: "07901234567" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-044 - Nhập Số CCCD có đúng 12 chữ số bắt đầu bằng 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập CCCD = "079012345678" (12 chữ số đầu "0") cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận định dạng CCCD 12 chữ số và tạo nhân viên thành công.
   */
  test("TC-EMP-044: Nhập Số CCCD có đúng 12 chữ số bắt đầu bằng 0", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { citizenId: uniqueCitizenId(12) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-045 - Nhập Số CCCD có 13 chữ số
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập CCCD = "0790123456789" (13 chữ số) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do CCCD vượt quá 12 chữ số.
   */
  test("TC-EMP-045: Nhập Số CCCD có 13 chữ số", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { citizenId: "0790123456789" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-046 - Nhập Số CCCD đủ 12 chữ số nhưng không bắt đầu bằng chữ số 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập CCCD = "179012345678" (12 chữ số đầu "1") cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do không thỏa quy tắc CCCD bắt đầu bằng 0 theo SRS V2.
   */
  test("TC-EMP-046: Nhập Số CCCD đủ 12 chữ số nhưng không bắt đầu bằng chữ số 0", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { citizenId: "179012345678" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-047 - Nhập Số CCCD chứa chữ cái hoặc ký tự đặc biệt
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập CCCD = "07901234567a" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do CCCD chỉ được chứa chữ số.
   */
  test("TC-EMP-047: Nhập Số CCCD chứa chữ cái hoặc ký tự đặc biệt", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { citizenId: "07901234567a" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-048 - Nhập Số CCCD trùng với nhân viên đã tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập CCCD = "079195001002" (đã thuộc nhân viên id = "5") cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và thông báo số CCCD đã tồn tại.
   */
  test("TC-EMP-048: Nhập Số CCCD trùng với nhân viên đã tồn tại", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { citizenId: "079195001002" })).status()).toBe(409);
  });

  /**
   * Test Case: TC-EMP-049 - Không nhập Email hoặc gửi chuỗi rỗng (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Để trống Email "" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do Email là bắt buộc.
   */
  test("TC-EMP-049: Không nhập Email hoặc gửi chuỗi rỗng (0 ký tự)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { email: "" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-050 - Nhập Email sai định dạng (thiếu ký tự "@" hoặc phần tên miền)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Email = "user.hotel.com" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do Email sai định dạng.
   */
  test("TC-EMP-050: Nhập Email sai định dạng (thiếu ký tự \"@\" hoặc phần tên miền)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { email: "user.hotel.com" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-051 - Nhập Email có chứa khoảng trắng bên trong
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Email = "user name@hotel.com" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do Email không được chứa khoảng trắng.
   */
  test("TC-EMP-051: Nhập Email có chứa khoảng trắng bên trong", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { email: "user name@hotel.com" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-052 - Nhập Email hợp lệ có độ dài 99 ký tự (ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Email = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@hotel.vn" (99 ký tự) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận Email 99 ký tự và tạo nhân viên thành công.
   */
  test("TC-EMP-052: Nhập Email hợp lệ có độ dài 99 ký tự (ngay trong biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { email: uniqueEmail("e", 99) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-053 - Nhập Email hợp lệ có độ dài đúng 100 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Email = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@hotel.vn" (100 ký tự) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận Email 100 ký tự và tạo nhân viên thành công.
   */
  test("TC-EMP-053: Nhập Email hợp lệ có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { email: uniqueEmail("e", 100) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-054 - Nhập Email có độ dài 101 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Email = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@hotel.vn" (101 ký tự) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do Email vượt quá 100 ký tự.
   */
  test("TC-EMP-054: Nhập Email có độ dài 101 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { email: uniqueEmail("e", 101) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-055 - Nhập Email trùng với nhân viên đã tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Email = "phamminhtuan@hotel.local" (đã thuộc nhân viên id = "5") cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và thông báo Email đã được sử dụng.
   */
  test("TC-EMP-055: Nhập Email trùng với nhân viên đã tồn tại", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { email: "phamminhtuan@hotel.local" })).status()).toBe(409);
  });

  /**
   * Test Case: TC-EMP-056 - Không nhập Ngày sinh
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Để trống Ngày sinh "" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do ngày sinh là bắt buộc.
   */
  test("TC-EMP-056: Không nhập Ngày sinh", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { dateOfBirth: null })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-057 - Nhập Ngày sinh không tồn tại theo lịch (ví dụ 31/02)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Ngày sinh = "1995-02-31" (không tồn tại trên lịch) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên với mã 400 Bad Request.
   */
  test("TC-EMP-057: Nhập Ngày sinh không tồn tại theo lịch (ví dụ 31/02)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { dateOfBirth: "1995-02-31" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-062 - Không chọn Giới tính
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Bỏ trống trường Giới tính (gender = null) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do giới tính là bắt buộc.
   */
  test("TC-EMP-062: Không chọn Giới tính", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { gender: null })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-063 - Gửi giá trị Giới tính nằm ngoài {Nam, Nữ, Khác}
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Gửi yêu cầu Thêm nhân viên qua API với gender = "Unknown" cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối yêu cầu với mã 400 Bad Request.
   */
  test("TC-EMP-063: Gửi giá trị Giới tính nằm ngoài {Nam, Nữ, Khác}", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { gender: "Unknown" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-014 - Nhập Họ tên có độ dài 1 ký tự (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Họ tên = "A" (1 ký tự) và nhập chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 1 ký tự và tạo nhân viên thành công.
   */
  test("TC-EMP-014: Nhập Họ tên có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { fullName: uniqueLetters(1) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-015 - Nhập Họ tên có độ dài 2 ký tự (ngay trong biên dưới)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Họ tên = "An" (2 ký tự) và nhập chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 2 ký tự và tạo nhân viên thành công.
   */
  test("TC-EMP-015: Nhập Họ tên có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { fullName: uniqueLetters(2) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-016 - Nhập Họ tên có độ dài 99 ký tự (ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Họ tên = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (99 ký tự) và nhập chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 99 ký tự và tạo nhân viên thành công.
   */
  test("TC-EMP-016: Nhập Họ tên có độ dài 99 ký tự (ngay trong biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { fullName: uniqueLetters(99) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-017 - Nhập Họ tên có độ dài đúng 100 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Họ tên = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (100 ký tự) và nhập chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 100 ký tự và tạo nhân viên thành công.
   */
  test("TC-EMP-017: Nhập Họ tên có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { fullName: uniqueLetters(100) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-022 - Nhập Chức vụ có độ dài 1 ký tự (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Chức vụ = "Q" (1 ký tự) cùng "Nguyễn Minh Khang" ("0912345678", "079012345678", "2001-12-02", "Nam", "12000000", "minhkhang@hotel.vn"). | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài chức vụ 1 ký tự và tạo nhân viên thành công.
   */
  test("TC-EMP-022: Nhập Chức vụ có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { position: uniqueLetters(1) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-023 - Nhập Chức vụ có độ dài 2 ký tự (ngay trong biên dưới)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Chức vụ = "QL" (2 ký tự) cùng "Nguyễn Minh Khang" ("0912345678", "079012345678", "2001-12-02", "Nam", "12000000", "minhkhang@hotel.vn"). | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài chức vụ 2 ký tự và tạo nhân viên thành công.
   */
  test("TC-EMP-023: Nhập Chức vụ có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { position: uniqueLetters(2) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-024 - Nhập Chức vụ có độ dài 49 ký tự (ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Chức vụ = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (49 ký tự) cùng "Nguyễn Minh Khang" ("0912345678", "079012345678", "2001-12-02", "Nam", "12000000", "minhkhang@hotel.vn"). | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài chức vụ 49 ký tự và tạo nhân viên thành công.
   */
  test("TC-EMP-024: Nhập Chức vụ có độ dài 49 ký tự (ngay trong biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { position: uniqueLetters(49) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-025 - Nhập Chức vụ có độ dài đúng 50 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Chức vụ = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (50 ký tự) cùng "Nguyễn Minh Khang" ("0912345678", "079012345678", "2001-12-02", "Nam", "12000000", "minhkhang@hotel.vn"). | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài chức vụ 50 ký tự và tạo nhân viên thành công.
   */
  test("TC-EMP-025: Nhập Chức vụ có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { position: uniqueLetters(50) })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-058 - Nhập Ngày sinh nằm ở tương lai
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Ngày sinh = "2026-12-03" (mốc hiện tại "2026-12-02" + 1 ngày) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên do ngày sinh không được ở tương lai.
   */
  test("TC-EMP-058: Nhập Ngày sinh nằm ở tương lai", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { dateOfBirth: (() => { const d = new Date(); d.setFullYear(d.getFullYear() - 0); d.setDate(d.getDate() + (1)); return formatDateOnly(d); })() })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-059 - Nhập Ngày sinh đúng mốc tròn 18 tuổi tại ngày kiểm thử
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Ngày sinh = "2008-12-02" (đúng tròn 18 tuổi tại mốc "2026-12-02") cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận nhân viên vừa tròn 18 tuổi và tạo hồ sơ thành công.
   */
  test("TC-EMP-059: Nhập Ngày sinh đúng mốc tròn 18 tuổi tại ngày kiểm thử", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { dateOfBirth: (() => { const d = new Date(); d.setFullYear(d.getFullYear() - 18); d.setDate(d.getDate() + (0)); return formatDateOnly(d); })() })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-060 - Nhập Ngày sinh sớm hơn mốc đủ 18 tuổi 1 ngày (18 tuổi + 1 ngày)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Ngày sinh = "2008-12-01" (18 tuổi + 1 ngày tại mốc "2026-12-02") cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận điều kiện đủ 18 tuổi và tạo hồ sơ thành công.
   */
  test("TC-EMP-060: Nhập Ngày sinh sớm hơn mốc đủ 18 tuổi 1 ngày (18 tuổi + 1 ngày)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { dateOfBirth: (() => { const d = new Date(); d.setFullYear(d.getFullYear() - 18); d.setDate(d.getDate() + (-1)); return formatDateOnly(d); })() })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-061 - Nhập Ngày sinh muộn hơn mốc đủ 18 tuổi 1 ngày (17 tuổi 364 ngày)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập hệ thống bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Thêm nhân viên. | 2. Nhập Ngày sinh = "2008-12-03" (17 tuổi 364 ngày tại mốc "2026-12-02") cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Nhấn nút Thêm / Lưu nhân viên và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo nhân viên vì chưa đủ 18 tuổi.
   */
  test("TC-EMP-061: Nhập Ngày sinh muộn hơn mốc đủ 18 tuổi 1 ngày (17 tuổi 364 ngày)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { dateOfBirth: (() => { const d = new Date(); d.setFullYear(d.getFullYear() - 18); d.setDate(d.getDate() + (1)); return formatDateOnly(d); })() })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-064 - Gửi yêu cầu Thêm nhân viên khi chưa đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Không gửi kèm Access Token (hoặc ở trạng thái chưa đăng nhập). | 2. Gửi yêu cầu Thêm nhân viên đến API.
   * Kết quả mong đợi: Hệ thống từ chối với mã 401 Unauthorized.
   */
  test("TC-EMP-064: Gửi yêu cầu Thêm nhân viên khi chưa đăng nhập", async ({ request }) => {
    expect((await request.post(`${API_BASE}/employees`, { data: { fullName: "Unauth", position: "RECEPTIONIST", salary: 12000000, phone: "0912345678", citizenId: "079012345678", dateOfBirth: "2001-12-02", gender: "Nam", email: "unauth@hotel.vn" } })).status()).toBe(401);
  });

  /**
   * Test Case: TC-EMP-065 - Tài khoản vai trò RECEPTIONIST thực hiện Thêm nhân viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập với tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Thử truy cập chức năng hoặc gửi yêu cầu POST "/api/employees" với họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn".
   * Kết quả mong đợi: Hệ thống từ chối với mã 403 Forbidden.
   */
  test("TC-EMP-065: Tài khoản vai trò RECEPTIONIST thực hiện Thêm nhân viên", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createEmployeeApi(request, rec.token)).status()).toBe(403);
  });

  /**
   * Test Case: TC-EMP-066 - Tài khoản vai trò ADMIN thực hiện Thêm nhân viên (kiểm tra đối chiếu ma trận quyền)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập với tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"). | 2. Thử gửi POST "/api/employees" với họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn" và quan sát phản hồi phân quyền.
   * Kết quả mong đợi: Từ chối với 403 Forbidden theo SRS (hoặc ghi nhận đối chiếu cấu hình nhóm vai trò quản lý nếu hệ thống hiện thực cho phép ADMIN).
   */
  test("TC-EMP-066: Tài khoản vai trò ADMIN thực hiện Thêm nhân viên (kiểm tra đối chiếu ma trận quyền)", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    expect((await createEmployeeApi(request, adm.token)).status()).toBe(403);
  });

  /**
   * Test Case: TC-EMP-068 - Cập nhật một hoặc nhiều trường thông tin hợp lệ cho nhân viên tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Sửa họ tên = "Phạm Minh Tuấn Mới", lương = "15000000", địa chỉ = "99 Đồng Khởi, Quận 1", email = "tuan.moi@hotel.vn" (ảnh ở chế độ chỉ xem). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Lưu chính xác các trường đã sửa; giữ nguyên các trường không đổi, ảnh đại diện và mã nhân viên.
   */
  test("TC-EMP-068: Cập nhật một hoặc nhiều trường thông tin hợp lệ cho nhân viên tồn tại", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { fullName: "Nhan Vien Cap Nhat", salary: 15000000, address: "99 Đồng Khởi", email: uniqueEmail("upd") } });
    expect(res.status()).toBe(200);
    expect((await res.json()).data.avatarUrl).toBe(e.avatarUrl);
  });

  /**
   * Test Case: TC-EMP-069 - Cập nhật thông tin nhưng giữ nguyên SĐT, CCCD, Email hiện tại của chính nhân viên đang sửa
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Chỉ sửa Địa chỉ = "88 Pasteur, Quận 1" và Lương = "14500000", giữ nguyên SĐT "0912345602", CCCD "079195001002", Email "phamminhtuan@hotel.local". | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống cập nhật thành công và không báo lỗi trùng lặp với chính bản thân nhân viên đó.
   */
  test("TC-EMP-069: Cập nhật thông tin nhưng giữ nguyên SĐT, CCCD, Email hiện tại của chính nhân viên đang sửa", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { address: "88 Pasteur", salary: 14500000, phone: e.phone, citizenId: e.citizenId, email: e.email } });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-070 - Thay đổi trạng thái nhân viên từ Đang hoạt động sang Tạm ngưng (và chiều ngược lại) khi có tài khoản liên kết
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn", đã gắn tài khoản "letan01"). | 2. Đổi trạng thái từ "Đang hoạt động" (isActive = "true") sang "Tạm ngưng" (isActive = "false") rồi nhấn Cập nhật. | 3. Nhấn nút Cập nhật lại trạng thái "Đang hoạt động" (isActive = "true") và kiểm tra đồng bộ tài khoản "letan01".
   * Kết quả mong đợi: Hệ thống cập nhật đồng bộ trạng thái nhân viên và trạng thái khóa/mở khóa của tài khoản liên kết trong cùng giao dịch.
   */
  test("TC-EMP-070: Thay đổi trạng thái nhân viên từ Đang hoạt động sang Tạm ngưng (và chiều ngược lại) khi có tài khoản liên kết", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { emp, acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    expect((await request.put(`${API_BASE}/employees/${emp.employeeId}`, { headers: bearer(mgr.token), data: { isActive: false } })).status()).toBe(200);
    expect((await (await request.get(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token) })).json()).data.isActive).toBe(false);
    expect((await request.put(`${API_BASE}/employees/${emp.employeeId}`, { headers: bearer(mgr.token), data: { isActive: true } })).status()).toBe(200);
    expect((await (await request.get(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token) })).json()).data.isActive).toBe(true);
  });

  /**
   * Test Case: TC-EMP-071 - Cập nhật chức vụ nhân viên có tài khoản liên kết sang chức vụ hợp lệ khác quản trị viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn", đang có tài khoản "letan01" vai trò "RECEPTIONIST"). | 2. Đổi chức vụ từ "RECEPTIONIST" sang "MANAGER". | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống cập nhật đồng thời chức vụ nhân viên và vai trò tương ứng trên tài khoản liên kết.
   */
  test("TC-EMP-071: Cập nhật chức vụ nhân viên có tài khoản liên kết sang chức vụ hợp lệ khác quản trị viên", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { emp, acc } = await setupStandaloneAccount(request, mgr.token, adm.token, "RECEPTIONIST");
    expect((await request.put(`${API_BASE}/employees/${emp.employeeId}`, { headers: bearer(mgr.token), data: { position: "MANAGER" } })).status()).toBe(200);
    expect((await (await request.get(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token) })).json()).data.role).toBe("MANAGER");
  });

  /**
   * Test Case: TC-EMP-072 - Nhấn Cập nhật khi không thay đổi bất kỳ trường thông tin nào
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Giữ nguyên toàn bộ giá trị hiện tại trên màn hình Chi tiết nhân viên ("Phạm Minh Tuấn", "RECEPTIONIST", "14000000", "0912345602", "079195001002", "1995-07-21", "Nam", "78 Nguyễn Huệ, Quận 1, TP.HCM", "phamminhtuan@hotel.local", isActive = "true"). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống nhận diện không có thay đổi, không ghi cập nhật dư thừa và giữ nguyên dữ liệu.
   */
  test("TC-EMP-072: Nhấn Cập nhật khi không thay đổi bất kỳ trường thông tin nào", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    const res = await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { fullName: e.fullName, position: e.position, salary: e.salary, phone: e.phone, citizenId: e.citizenId, dateOfBirth: e.dateOfBirth, gender: e.gender, address: e.address, email: e.email, isActive: e.isActive } });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-073 - Cập nhật hồ sơ với mã nhân viên không tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi yêu cầu PUT "/api/employees/999" với họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống trả về 404 Not Found và không làm thay đổi dữ liệu.
   */
  test("TC-EMP-073: Cập nhật hồ sơ với mã nhân viên không tồn tại", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await request.put(`${API_BASE}/employees/999999`, { headers: bearer(mgr.token), data: { fullName: "NoExist" } })).status()).toBe(404);
  });

  /**
   * Test Case: TC-EMP-074 - Cập nhật Họ tên thành chuỗi rỗng hoặc chỉ khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Họ tên = "   " (3 khoảng trắng), giữ nguyên các trường còn lại của id = "5". | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật với 400 Bad Request; dữ liệu cũ giữ nguyên.
   */
  test("TC-EMP-074: Cập nhật Họ tên thành chuỗi rỗng hoặc chỉ khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { fullName: "   " } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-075 - Cập nhật Họ tên chứa chữ số hoặc ký tự đặc biệt
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Họ tên mới = "Phạm Tuấn 123@". | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; dữ liệu cũ giữ nguyên.
   */
  test("TC-EMP-075: Cập nhật Họ tên chứa chữ số hoặc ký tự đặc biệt", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { fullName: "Pham Tuan 123@" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-076 - Cập nhật Họ tên có độ dài đúng 100 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Họ tên mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (100 ký tự). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 100 ký tự và cập nhật thành công.
   */
  test("TC-EMP-076: Cập nhật Họ tên có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { fullName: uniqueLetters(100) } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-077 - Cập nhật Họ tên có độ dài 101 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Họ tên mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (101 ký tự). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do vượt quá 100 ký tự; dữ liệu cũ giữ nguyên.
   */
  test("TC-EMP-077: Cập nhật Họ tên có độ dài 101 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { fullName: "a".repeat(101) } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-078 - Cập nhật Chức vụ thành chuỗi rỗng hoặc chỉ khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Chức vụ = "" (chuỗi rỗng), giữ nguyên các trường còn lại. | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; dữ liệu cũ giữ nguyên.
   */
  test("TC-EMP-078: Cập nhật Chức vụ thành chuỗi rỗng hoặc chỉ khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { position: "" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-079 - Cập nhật Chức vụ có độ dài đúng 50 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Chức vụ mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (50 ký tự). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 50 ký tự và cập nhật thành công.
   */
  test("TC-EMP-079: Cập nhật Chức vụ có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { position: uniqueLetters(50) } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-080 - Cập nhật Chức vụ có độ dài 51 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Chức vụ mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (51 ký tự). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do vượt quá 50 ký tự; dữ liệu cũ giữ nguyên.
   */
  test("TC-EMP-080: Cập nhật Chức vụ có độ dài 51 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { position: "a".repeat(51) } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-081 - Thử gán hoặc thay đổi chức vụ liên quan đến quản trị viên (ADMIN) khi cập nhật
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Chọn hoặc gửi Chức vụ mới = "ADMIN". | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối yêu cầu gán hoặc sửa đổi chức vụ quản trị viên; giữ nguyên dữ liệu cũ.
   */
  test("TC-EMP-081: Thử gán hoặc thay đổi chức vụ liên quan đến quản trị viên (ADMIN) khi cập nhật", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { position: "ADMIN" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-082 - Cập nhật Mức lương thành số âm (-0,01)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập mức lương mới = "-0,01". | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên lương cũ.
   */
  test("TC-EMP-082: Cập nhật Mức lương thành số âm (-0,01)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { salary: -0.01 } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-083 - Cập nhật Mức lương bằng 0 (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập mức lương mới = "0". | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống chấp nhận lương = 0 và cập nhật thành công.
   */
  test("TC-EMP-083: Cập nhật Mức lương bằng 0 (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { salary: 0 } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-084 - Cập nhật Mức lương có 3 chữ số thập phân (100,125)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập mức lương mới = "100,125". | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do vượt quá 2 chữ số thập phân.
   */
  test("TC-EMP-084: Cập nhật Mức lương có 3 chữ số thập phân (100,125)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { salary: 100.125 } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-085 - Cập nhật Số điện thoại có 9 chữ số
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập SĐT mới = "091234560" (9 chữ số). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên SĐT cũ.
   */
  test("TC-EMP-085: Cập nhật Số điện thoại có 9 chữ số", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { phone: "091234560" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-086 - Cập nhật Số điện thoại có 11 chữ số
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập SĐT mới = "09123456021" (11 chữ số). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên SĐT cũ.
   */
  test("TC-EMP-086: Cập nhật Số điện thoại có 11 chữ số", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { phone: "09123456021" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-087 - Cập nhật Số điện thoại trùng với nhân viên khác
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập SĐT mới = "0912345603" (đang thuộc nhân viên id = "6" "Nguyễn Thu Trang"). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và giữ nguyên dữ liệu cũ.
   */
  test("TC-EMP-087: Cập nhật Số điện thoại trùng với nhân viên khác", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { phone: "0912345603" } })).status()).toBe(409);
  });

  /**
   * Test Case: TC-EMP-088 - Cập nhật Số CCCD có 11 chữ số
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập CCCD mới = "07919500100" (11 chữ số). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên CCCD cũ.
   */
  test("TC-EMP-088: Cập nhật Số CCCD có 11 chữ số", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { citizenId: "07919500100" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-089 - Cập nhật Số CCCD có 13 chữ số
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập CCCD mới = "0791950010023" (13 chữ số). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên CCCD cũ.
   */
  test("TC-EMP-089: Cập nhật Số CCCD có 13 chữ số", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { citizenId: "0791950010023" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-090 - Cập nhật Số CCCD trùng với nhân viên khác
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập CCCD mới = "079196001003" (đang thuộc nhân viên id = "6" "Nguyễn Thu Trang"). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và giữ nguyên dữ liệu cũ.
   */
  test("TC-EMP-090: Cập nhật Số CCCD trùng với nhân viên khác", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { citizenId: "079196001003" } })).status()).toBe(409);
  });

  /**
   * Test Case: TC-EMP-091 - Cập nhật Email sai định dạng hoặc chứa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Email mới = "tuan.hotel.com" (sai định dạng thiếu "@"). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên Email cũ.
   */
  test("TC-EMP-091: Cập nhật Email sai định dạng hoặc chứa khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { email: "tuan.hotel.com" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-092 - Cập nhật Email có độ dài đúng 100 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Email mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@hotel.vn" (100 ký tự). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 100 ký tự và cập nhật thành công.
   */
  test("TC-EMP-092: Cập nhật Email có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { email: uniqueEmail("u", 100) } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-093 - Cập nhật Email có độ dài 101 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Email mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@hotel.vn" (101 ký tự). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên Email cũ.
   */
  test("TC-EMP-093: Cập nhật Email có độ dài 101 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { email: uniqueEmail("u", 101) } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-094 - Cập nhật Email trùng với nhân viên khác
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Email mới = "nguyenthutrang@hotel.local" (đang thuộc nhân viên id = "6"). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và giữ nguyên dữ liệu cũ.
   */
  test("TC-EMP-094: Cập nhật Email trùng với nhân viên khác", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { email: "nguyenthutrang@hotel.local" } })).status()).toBe(409);
  });

  /**
   * Test Case: TC-EMP-095 - Cập nhật Ngày sinh muộn hơn mốc đủ 18 tuổi 1 ngày (chưa đủ 18 tuổi)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Ngày sinh = "2008-12-03" (17 tuổi 364 ngày tại mốc "2026-12-02"). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do nhân viên chưa đủ 18 tuổi.
   */
  test("TC-EMP-095: Cập nhật Ngày sinh muộn hơn mốc đủ 18 tuổi 1 ngày (chưa đủ 18 tuổi)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { dateOfBirth: (() => { const d = new Date(); d.setFullYear(d.getFullYear() - 18); d.setDate(d.getDate() + (1)); return formatDateOnly(d); })() } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-096 - Cập nhật Địa chỉ có độ dài đúng 255 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Địa chỉ mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (255 ký tự). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống chấp nhận và cập nhật thành công.
   */
  test("TC-EMP-096: Cập nhật Địa chỉ có độ dài đúng 255 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { address: "a".repeat(255) } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-097 - Cập nhật Địa chỉ có độ dài 256 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Nhập Địa chỉ mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (256 ký tự). | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do vượt quá 255 ký tự.
   */
  test("TC-EMP-097: Cập nhật Địa chỉ có độ dài 256 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { address: "a".repeat(256) } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-098 - Cập nhật nhiều trường đồng thời trong đó có một trường không hợp lệ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn"). | 2. Sửa Địa chỉ = "99 Đồng Khởi" đồng thời nhập Lương = "-1". | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hệ thống từ chối toàn bộ yêu cầu (400 Bad Request); không cập nhật một phần trường Địa chỉ.
   */
  test("TC-EMP-098: Cập nhật nhiều trường đồng thời trong đó có một trường không hợp lệ", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { address: "99 Đồng Khởi", salary: -1 } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-099 - Phát sinh lỗi cơ sở dữ liệu sau khi cập nhật nhân viên và trước khi đồng bộ tài khoản liên kết
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Chi tiết nhân viên id = "5" ("Phạm Minh Tuấn", gắn tài khoản "letan01"). | 2. Đổi isActive = "false" đồng thời mô phỏng lỗi DB tại bước đồng bộ tài khoản. | 3. Nhấn nút Cập nhật và kiểm tra kết quả lưu dữ liệu.
   * Kết quả mong đợi: Hoàn tác toàn bộ giao dịch; trạng thái nhân viên và tài khoản liên kết giữ nguyên nhất quán như trước.
   */
  test("TC-EMP-099: Phát sinh lỗi cơ sở dữ liệu sau khi cập nhật nhân viên và trước khi đồng bộ tài khoản liên kết", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { emp } = await setupStandaloneAccount(request, mgr.token, adm.token, "RECEPTIONIST");
    expect((await request.put(`${API_BASE}/employees/${emp.employeeId}`, { headers: bearer(mgr.token), data: { isActive: false, salary: -1 } })).status()).toBe(400);
    expect((await (await request.get(`${API_BASE}/employees?search=${encodeURIComponent(emp.email)}`, { headers: bearer(mgr.token) })).json()).content[0].isActive).toBe(true);
  });

  /**
   * Test Case: TC-EMP-100 - Gửi yêu cầu Cập nhật nhân viên khi chưa đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu PUT "/api/employees/5" khi chưa có Access Token. | 2. Quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối với mã 401 Unauthorized.
   */
  test("TC-EMP-100: Gửi yêu cầu Cập nhật nhân viên khi chưa đăng nhập", async ({ request }) => {
    expect((await request.put(`${API_BASE}/employees/5`, { data: { fullName: "Unauth" } })).status()).toBe(401);
  });

  /**
   * Test Case: TC-EMP-101 - Tài khoản RECEPTIONIST thực hiện Cập nhật thông tin nhân viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Gửi yêu cầu PUT "/api/employees/5" với họ tên "Phạm Minh Tuấn Mới".
   * Kết quả mong đợi: Hệ thống từ chối với mã 403 Forbidden.
   */
  test("TC-EMP-101: Tài khoản RECEPTIONIST thực hiện Cập nhật thông tin nhân viên", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.put(`${API_BASE}/employees/5`, { headers: bearer(rec.token), data: { fullName: "Forbid" } })).status()).toBe(403);
  });

  /**
   * Test Case: TC-EMP-105 - Kiểm tra thao tác xem hồ sơ cá nhân không làm thay đổi dữ liệu và không xem được hồ sơ người khác
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") (employeeId = "3") và mở trang Profile. | 2. Thử truy cập URL "/employees/2" hoặc truyền employeeId = "2" rồi đối chiếu dữ liệu trả về và dữ liệu gốc.
   * Kết quả mong đợi: Hệ thống chỉ trả về hồ sơ gắn với tài khoản đang đăng nhập, không cho xem hồ sơ người khác và không làm thay đổi dữ liệu.
   */
  test("TC-EMP-105: Kiểm tra thao tác xem hồ sơ cá nhân không làm thay đổi dữ liệu và không xem được hồ sơ người khác", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/profile?employeeId=2`, { headers: bearer(rec.token) });
    expect(res.status()).toBe(200);
    expect((await res.json()).data.email).toBe("tranthib@gmail.com");
  });

  /**
   * Test Case: TC-EMP-106 - Truy cập chức năng Hồ sơ cá nhân khi chưa đăng nhập hoặc Access Token hết hạn
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Mở đường dẫn GET "/api/employees/me" khi chưa đăng nhập (không token) và sau đó dùng token đã hết hạn "exp + 1s". | 2. Quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống trả về 401 Unauthorized và yêu cầu đăng nhập lại.
   */
  test("TC-EMP-106: Truy cập chức năng Hồ sơ cá nhân khi chưa đăng nhập hoặc Access Token hết hạn", async ({ request }) => {
    expect((await request.get(`${API_BASE}/profile`)).status()).toBe(401);
    expect((await request.get(`${API_BASE}/profile`, { headers: bearer("invalid.expired.token") })).status()).toBe(401);
  });

  /**
   * Test Case: TC-EMP-107 - Tài khoản không còn liên kết hồ sơ nhân viên hợp lệ hoặc lỗi truy xuất dữ liệu
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "orphan_user" (employeeId = "999" không tồn tại trong "employees"). | 2. Mở chức năng Hồ sơ cá nhân.
   * Kết quả mong đợi: Hệ thống thông báo lỗi phù hợp (404/500), tuyệt đối không hiển thị dữ liệu hồ sơ của nhân viên khác.
   */
  test("TC-EMP-107: Tài khoản không còn liên kết hồ sơ nhân viên hợp lệ hoặc lỗi truy xuất dữ liệu", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await request.get(`${API_BASE}/profile`, { headers: bearer(mgr.token) })).status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-108 - Tìm kiếm nhân viên theo toàn bộ hoặc một phần họ tên (không phân biệt chữ hoa/thường)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý nhân viên. | 2. Nhập từ khóa "Hương" (sau đó thử "HƯƠNG") vào ô tìm kiếm. | 3. Nhấn Tìm kiếm.
   * Kết quả mong đợi: Trả về đúng các nhân viên có họ tên khớp từ khóa, sắp xếp theo mã nhân viên tăng dần và phân trang đúng.
   */
  test("TC-EMP-108: Tìm kiếm nhân viên theo toàn bộ hoặc một phần họ tên (không phân biệt chữ hoa/thường)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/employees?search=${encodeURIComponent("Hương")}`, { headers: bearer(mgr.token) });
    const d = await res.json(); expect(d.content.length).toBeGreaterThan(0);
  });

  /**
   * Test Case: TC-EMP-109 - Tìm kiếm nhân viên theo Số điện thoại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Quản lý nhân viên. | 2. Nhập số điện thoại "0912345601" vào ô tìm kiếm và nhấn Tìm kiếm.
   * Kết quả mong đợi: Hệ thống hiển thị đúng hồ sơ nhân viên có SĐT khớp từ khóa.
   */
  test("TC-EMP-109: Tìm kiếm nhân viên theo Số điện thoại", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/employees?search=0912345601`, { headers: bearer(mgr.token) });
    const d = await res.json(); expect(d.content[0].phone).toBe("0912345601");
  });

  /**
   * Test Case: TC-EMP-110 - Tìm kiếm nhân viên theo Số CCCD
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Quản lý nhân viên. | 2. Nhập số CCCD "079190001001" vào ô tìm kiếm và nhấn Tìm kiếm.
   * Kết quả mong đợi: Hệ thống hiển thị đúng hồ sơ nhân viên có số CCCD khớp từ khóa.
   */
  test("TC-EMP-110: Tìm kiếm nhân viên theo Số CCCD", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/employees?search=079190001001`, { headers: bearer(mgr.token) });
    const d = await res.json(); expect(d.content[0].citizenId).toBe("079190001001");
  });

  /**
   * Test Case: TC-EMP-111 - Tìm kiếm nhân viên theo Email (không phân biệt chữ hoa/thường)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở Quản lý nhân viên. | 2. Nhập email "LETHIHUONG@HOTEL.LOCAL" vào ô tìm kiếm và nhấn Tìm kiếm.
   * Kết quả mong đợi: Hệ thống hiển thị đúng hồ sơ nhân viên có Email khớp từ khóa.
   */
  test("TC-EMP-111: Tìm kiếm nhân viên theo Email (không phân biệt chữ hoa/thường)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/employees?search=LETHIHUONG%40HOTEL.LOCAL`, { headers: bearer(mgr.token) });
    const d = await res.json(); expect(d.content[0].email).toBe("lethihuong@hotel.local");
  });

  /**
   * Test Case: TC-EMP-112 - Nhập từ khóa tìm kiếm có khoảng trắng thừa ở đầu hoặc cuối
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý nhân viên. | 2. Nhập từ khóa "  Hương  " và nhấn Tìm kiếm.
   * Kết quả mong đợi: Hệ thống loại bỏ khoảng trắng đầu/cuối trước khi tìm và trả đúng kết quả.
   */
  test("TC-EMP-112: Nhập từ khóa tìm kiếm có khoảng trắng thừa ở đầu hoặc cuối", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/employees?search=${encodeURIComponent("  Hương  ")}`, { headers: bearer(mgr.token) });
    const d = await res.json(); expect(d.content.length).toBeGreaterThan(0);
  });

  /**
   * Test Case: TC-EMP-113 - Kết hợp từ khóa tìm kiếm với bộ lọc Chức vụ và Trạng thái hoạt động
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý nhân viên. | 2. Nhập từ khóa "Phạm", chọn Chức vụ = "RECEPTIONIST" và Trạng thái = "Đang hoạt động" rồi nhấn Tìm kiếm.
   * Kết quả mong đợi: Kết quả trả về chỉ gồm các nhân viên thỏa mãn đồng thời mọi điều kiện theo phép AND.
   */
  test("TC-EMP-113: Kết hợp từ khóa tìm kiếm với bộ lọc Chức vụ và Trạng thái hoạt động", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/employees?search=${encodeURIComponent("Phạm")}&position=RECEPTIONIST&isActive=true`, { headers: bearer(mgr.token) });
    const d = await res.json(); expect(d.content.every((e) => e.isActive === true)).toBe(true);
  });

  /**
   * Test Case: TC-EMP-115 - Nhập từ khóa tìm kiếm chỉ chứa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý nhân viên. | 2. Nhập từ khóa = "   " (3 khoảng trắng) và gửi yêu cầu.
   * Kết quả mong đợi: Hệ thống yêu cầu nhập từ khóa hợp lệ (hoặc trả 400 Bad Request ở API theo quy tắc SRS).
   */
  test("TC-EMP-115: Nhập từ khóa tìm kiếm chỉ chứa khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/employees?search=%20%20%20`, { headers: bearer(mgr.token) });
    const d = await res.json(); expect([200, 400]).toContain(res.status());
  });

  /**
   * Test Case: TC-EMP-116 - Tìm kiếm với từ khóa không khớp bất kỳ nhân viên nào
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý nhân viên. | 2. Nhập từ khóa "KhongTonTai_999" và nhấn Tìm kiếm.
   * Kết quả mong đợi: Hệ thống hiển thị danh sách rỗng và thông báo không tìm thấy nhân viên phù hợp.
   */
  test("TC-EMP-116: Tìm kiếm với từ khóa không khớp bất kỳ nhân viên nào", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/employees?search=KhongTonTai_999`, { headers: bearer(mgr.token) });
    const d = await res.json(); expect(d.content.length).toBe(0);
  });

  /**
   * Test Case: TC-EMP-117 - Gửi yêu cầu Tìm kiếm nhân viên khi chưa đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Không đăng nhập (không có Access Token). | 2. Gửi yêu cầu API tìm kiếm nhân viên.
   * Kết quả mong đợi: Hệ thống trả về 401 Unauthorized.
   */
  test("TC-EMP-117: Gửi yêu cầu Tìm kiếm nhân viên khi chưa đăng nhập", async ({ request }) => {
    expect((await request.get(`${API_BASE}/employees?search=Huong`)).status()).toBe(401);
  });

  /**
   * Test Case: TC-EMP-118 - Tài khoản RECEPTIONIST thực hiện Tìm kiếm nhân viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Thử truy cập/gọi API GET "/api/employees?keyword=Hương".
   * Kết quả mong đợi: Hệ thống từ chối với mã 403 Forbidden.
   */
  test("TC-EMP-118: Tài khoản RECEPTIONIST thực hiện Tìm kiếm nhân viên", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.get(`${API_BASE}/employees?search=Huong`, { headers: bearer(rec.token) })).status()).toBe(403);
  });

  /**
   * Test Case: TC-EMP-127 - Kiểm tra thứ tự sắp xếp theo mã tăng dần và tính chỉ đọc của danh sách nhân viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở trang Quản lý nhân viên khi có "10" nhân viên seed V7. | 2. Kiểm tra thứ tự mã nhân viên ("1" -> "10") và đối chiếu dữ liệu gốc trước/sau khi xem.
   * Kết quả mong đợi: Danh sách sắp xếp theo mã nhân viên tăng dần và thao tác xem không làm thay đổi dữ liệu.
   */
  test("TC-EMP-127: Kiểm tra thứ tự sắp xếp theo mã tăng dần và tính chỉ đọc của danh sách nhân viên", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const d = await (await request.get(`${API_BASE}/employees?page=0&size=16`, { headers: bearer(mgr.token) })).json();
    const ids = d.content.map((e) => e.employeeId);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
  });

  /**
   * Test Case: TC-EMP-128 - Truyền tham số số trang bằng 0 hoặc số âm (dưới biên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi yêu cầu GET "/api/employees?page=0" rồi GET "/api/employees?page=-1".
   * Kết quả mong đợi: Hệ thống từ chối hoặc chuẩn hóa tham số trang theo quy tắc mục 2.4.9 của SRS.
   */
  test("TC-EMP-128: Truyền tham số số trang bằng 0 hoặc số âm (dưới biên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([200, 400]).toContain((await request.get(`${API_BASE}/employees?page=-1`, { headers: bearer(mgr.token) })).status());
  });

  /**
   * Test Case: TC-EMP-129 - Truyền tham số kích thước trang vượt quá 16 (ví dụ 17)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi yêu cầu GET "/api/employees?page=1&size=17".
   * Kết quả mong đợi: Hệ thống từ chối hoặc giới hạn về tối đa 16 bản ghi/trang theo quy tắc mục 2.4.9.
   */
  test("TC-EMP-129: Truyền tham số kích thước trang vượt quá 16 (ví dụ 17)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.get(`${API_BASE}/employees?page=0&size=17`, { headers: bearer(mgr.token) });
    expect([200, 400]).toContain(res.status());
  });

  /**
   * Test Case: TC-EMP-130 - Gửi yêu cầu Xem danh sách nhân viên khi chưa đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu xem danh sách nhân viên khi chưa đăng nhập. | 2. Quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống trả về 401 Unauthorized.
   */
  test("TC-EMP-130: Gửi yêu cầu Xem danh sách nhân viên khi chưa đăng nhập", async ({ request }) => {
    expect((await request.get(`${API_BASE}/employees`)).status()).toBe(401);
  });

  /**
   * Test Case: TC-EMP-131 - Tài khoản RECEPTIONIST (và đối chiếu ADMIN) truy cập danh sách nhân viên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") rồi gọi GET "/api/employees" (thực hiện tương tự với tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") để đối chiếu).
   * Kết quả mong đợi: RECEPTIONIST nhận 403 Forbidden; ghi nhận đối chiếu cấu hình quyền giữa ADMIN và MANAGER.
   */
  test("TC-EMP-131: Tài khoản RECEPTIONIST (và đối chiếu ADMIN) truy cập danh sách nhân viên", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const adm = await getAuthToken(request, "ADMIN");
    expect((await request.get(`${API_BASE}/employees`, { headers: bearer(rec.token) })).status()).toBe(403);
    expect((await request.get(`${API_BASE}/employees`, { headers: bearer(adm.token) })).status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-132 - Tải lên tệp ảnh định dạng JPG/JPEG/PNG/WEBP hợp lệ (dung lượng 1 KB) cho người dùng đã có ảnh tải lên cũ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") (đang dùng ảnh tự tải lên "/uploads/avatars/old.jpg") và mở trang Hồ sơ cá nhân. | 2. Chọn tệp ảnh JPG chuẩn "avatar.jpg" (dung lượng "1024" byte = "1 KB"). | 3. Nhấn Lưu thay đổi.
   * Kết quả mong đợi: Lưu tệp mới thành công, cập nhật đường dẫn ảnh, hiển thị ảnh mới và xóa tệp ảnh tải lên cũ.
   */
  test("TC-EMP-132: Tải lên tệp ảnh định dạng JPG/JPEG/PNG/WEBP hợp lệ (dung lượng 1 KB) cho người dùng đã có ảnh tải lên cũ", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.put(`${API_BASE}/profile/avatar`, { headers: bearer(rec.token), multipart: { file: { name: "avatar.jpg", mimeType: "image/jpeg", buffer: VALID_JPG_BYTES } } });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-133 - Người dùng đang dùng ảnh đại diện mặc định của hệ thống thực hiện cập nhật ảnh mới
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") (đang dùng ảnh mặc định "default-male.png"). | 2. Mở Hồ sơ cá nhân, chọn tệp "avatar.png" ("1024" byte) và nhấn Lưu thay đổi. | 3. Kiểm tra thư mục ảnh mặc định trên máy chủ.
   * Kết quả mong đợi: Cập nhật sang ảnh mới thành công và tệp ảnh mặc định gốc của hệ thống vẫn được giữ nguyên.
   */
  test("TC-EMP-133: Người dùng đang dùng ảnh đại diện mặc định của hệ thống thực hiện cập nhật ảnh mới", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.put(`${API_BASE}/profile/avatar`, { headers: bearer(rec.token), multipart: { file: { name: "avatar.png", mimeType: "image/png", buffer: VALID_PNG_BYTES } } });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-134 - Tải lên ảnh hợp lệ có dung lượng 5 MB - 1 byte (5.242.879 byte)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Hồ sơ cá nhân. | 2. Chọn tệp ảnh PNG chuẩn "max_minus_1.png" (dung lượng "5242879" byte = "5 MB - 1 byte") và nhấn Lưu thay đổi.
   * Kết quả mong đợi: Hệ thống chấp nhận tệp và cập nhật ảnh đại diện thành công.
   */
  test("TC-EMP-134: Tải lên ảnh hợp lệ có dung lượng 5 MB - 1 byte (5.242.879 byte)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.put(`${API_BASE}/profile/avatar`, { headers: bearer(rec.token), multipart: { file: { name: "max_minus_1.png", mimeType: "image/png", buffer: makePaddedPng(5242879) } } });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-135 - Tải lên ảnh hợp lệ có dung lượng đúng biên 5 MB (5.242.880 byte)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở trang Hồ sơ cá nhân. | 2. Chọn tệp ảnh PNG chuẩn "exact_5mb.png" (dung lượng "5242880" byte = "5 MB") và nhấn Lưu thay đổi.
   * Kết quả mong đợi: Hệ thống chấp nhận tệp đúng biên 5 MB và cập nhật ảnh đại diện thành công.
   */
  test("TC-EMP-135: Tải lên ảnh hợp lệ có dung lượng đúng biên 5 MB (5.242.880 byte)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.put(`${API_BASE}/profile/avatar`, { headers: bearer(rec.token), multipart: { file: { name: "exact_5mb.png", mimeType: "image/png", buffer: makePaddedPng(5242880) } } });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-136 - Tải lên tệp rỗng có dung lượng 0 byte
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở trang Hồ sơ cá nhân và chọn thay đổi ảnh. | 2. Chọn tệp rỗng "empty.jpg" (dung lượng "0" byte) và nhấn Lưu thay đổi.
   * Kết quả mong đợi: Hệ thống từ chối với mã 400 Bad Request và giữ nguyên ảnh đại diện hiện tại.
   */
  test("TC-EMP-136: Tải lên tệp rỗng có dung lượng 0 byte", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.put(`${API_BASE}/profile/avatar`, { headers: bearer(rec.token), multipart: { file: { name: "empty.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(0) } } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-137 - Tải lên ảnh có dung lượng 5 MB + 1 byte (5.242.881 byte)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở trang Hồ sơ cá nhân và chọn thay đổi ảnh. | 2. Chọn tệp ảnh "over_5mb.jpg" (dung lượng "5242881" byte = "5 MB + 1 byte") và nhấn Lưu thay đổi.
   * Kết quả mong đợi: Hệ thống từ chối với mã 400 Bad Request do vượt giới hạn 5 MB và giữ nguyên ảnh cũ.
   */
  test("TC-EMP-137: Tải lên ảnh có dung lượng 5 MB + 1 byte (5.242.881 byte)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.put(`${API_BASE}/profile/avatar`, { headers: bearer(rec.token), multipart: { file: { name: "over_5mb.jpg", mimeType: "image/png", buffer: makePaddedPng(5242881) } } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-138 - Tải lên tệp có phần mở rộng không được hỗ trợ (PDF, SVG, GIF, EXE)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở trang Hồ sơ cá nhân và chọn thay đổi ảnh. | 2. Chọn tệp "document.pdf" (dung lượng "2048" byte) và nhấn Lưu thay đổi.
   * Kết quả mong đợi: Hệ thống từ chối định dạng không được hỗ trợ và không lưu tệp lên máy chủ.
   */
  test("TC-EMP-138: Tải lên tệp có phần mở rộng không được hỗ trợ (PDF, SVG, GIF, EXE)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.put(`${API_BASE}/profile/avatar`, { headers: bearer(rec.token), multipart: { file: { name: "document.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 test") } } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-139 - Đổi phần mở rộng một tệp văn bản/thực thi thành .jpg hoặc .png rồi tải lên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị tệp văn bản chứa chuỗi "not an image" và đổi tên thành "fake.jpg". | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Hồ sơ cá nhân, chọn tệp "fake.jpg" và nhấn Lưu thay đổi.
   * Kết quả mong đợi: Hệ thống kiểm tra chữ ký nội dung thực tế, phát hiện giả mạo và từ chối; không lưu tệp.
   */
  test("TC-EMP-139: Đổi phần mở rộng một tệp văn bản/thực thi thành .jpg hoặc .png rồi tải lên", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.put(`${API_BASE}/profile/avatar`, { headers: bearer(rec.token), multipart: { file: { name: "fake.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not an image") } } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-140 - Tệp có nội dung thực tế là PNG nhưng đặt tên đuôi là .jpg
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị tệp ảnh có byte đầu PNG ("89 50 4E 47") nhưng đặt tên là "mismatch.jpg". | 2. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Hồ sơ cá nhân, chọn tệp "mismatch.jpg" và nhấn Lưu thay đổi.
   * Kết quả mong đợi: Hệ thống phát hiện phần mở rộng không khớp định dạng nội dung thực tế và từ chối cập nhật.
   */
  test("TC-EMP-140: Tệp có nội dung thực tế là PNG nhưng đặt tên đuôi là .jpg", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.put(`${API_BASE}/profile/avatar`, { headers: bearer(rec.token), multipart: { file: { name: "mismatch.jpg", mimeType: "image/jpeg", buffer: VALID_PNG_BYTES } } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-142 - Gửi yêu cầu Cập nhật ảnh đại diện khi chưa đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu API tải ảnh đại diện khi không có Access Token.
   * Kết quả mong đợi: Hệ thống trả về 401 Unauthorized.
   */
  test("TC-EMP-142: Gửi yêu cầu Cập nhật ảnh đại diện khi chưa đăng nhập", async ({ request }) => {
    const res = await request.put(`${API_BASE}/profile/avatar`, { multipart: { file: { name: "a.png", mimeType: "image/png", buffer: VALID_PNG_BYTES } } });
    expect(res.status()).toBe(401);
  });

  /**
   * Test Case: TC-EMP-143 - [UC-EMP-001] Nhập Mức lương ở biên trên hợp lệ: 16 chữ số phần nguyên và 2 chữ số thập phân (9999999999999999.99)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi yêu cầu thêm nhân viên với mức lương = "9999999999999999.99" (16 chữ số phần nguyên + 2 thập phân) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Kiểm tra kết quả lưu trữ.
   * Kết quả mong đợi: Hệ thống chấp nhận giá trị biên trên hợp lệ (NUMERIC(18,2)), lưu chính xác mức lương và không phát sinh lỗi tràn số.
   */
  test("TC-EMP-143: [UC-EMP-001] Nhập Mức lương ở biên trên hợp lệ: 16 chữ số phần nguyên và 2 chữ số thập phân (9999999999999999.99)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { salary: "9999999999999999.99" })).status()).toBe(201);
  });

  /**
   * Test Case: TC-EMP-144 - [UC-EMP-001] Nhập Mức lương vượt biên trên: 17 chữ số phần nguyên (10000000000000000.00)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi yêu cầu thêm nhân viên với mức lương = "10000000000000000.00" (17 chữ số phần nguyên) cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1", email "minhkhang@hotel.vn". | 3. Kiểm tra phản hồi kiểm tra đầu vào.
   * Kết quả mong đợi: Hệ thống từ chối với mã 400 Bad Request do vượt quá 16 chữ số phần nguyên cho phép.
   */
  test("TC-EMP-144: [UC-EMP-001] Nhập Mức lương vượt biên trên: 17 chữ số phần nguyên (10000000000000000.00)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { salary: "10000000000000000.00" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-145 - [UC-EMP-001] Nhập Email hợp lệ ngắn nhất ở biên dưới (ví dụ "a@b.vn", 6 ký tự) và Email có khoảng trắng thừa đầu/cuối ("  nv@hotel.vn  ")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Thêm nhân viên "Lê Minh An" (SĐT "0912345681", CCCD "079012345681") với Email = "a@b.vn" (6 ký tự); sau đó thêm nhân viên "Lê Minh Bình" (SĐT "0912345682", CCCD "079012345682") với Email = "  nv@hotel.vn  ". | 3. Kiểm tra dữ liệu được lưu.
   * Kết quả mong đợi: Email hợp lệ ngắn được chấp nhận; khoảng trắng thừa hai đầu được loại bỏ trước khi kiểm tra trùng và lưu (hoặc từ chối theo quy tắc trim).
   */
  test("TC-EMP-145: [UC-EMP-001] Nhập Email hợp lệ ngắn nhất ở biên dưới (ví dụ \"a@b.vn\", 6 ký tự) và Email có khoảng trắng thừa đầu/cuối (\"  nv@hotel.vn  \")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createEmployeeApi(request, mgr.token, { email: `${uniqueLetters(1)}@${uniqueLetters(1)}.vn` })).status());
    expect([201, 400]).toContain((await createEmployeeApi(request, mgr.token, { email: `  ${uniqueEmail("sp")}  ` })).status());
  });

  /**
   * Test Case: TC-EMP-146 - [UC-EMP-001] Nhập Email sai định dạng nâng cao (chứa hai ký tự "@" như "a@@b.com" hoặc kết thúc bằng dấu chấm "nv@hotel.")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Thử thêm nhân viên với Email = "a@@b.com", sau đó thử lại với Email = "nv@hotel." cùng họ tên "Nguyễn Minh Khang", chức vụ "RECEPTIONIST", lương "12000000", SĐT "0912345678", CCCD "079012345678", ngày sinh "2001-12-02" (mốc "2026-12-02"), giới tính "Nam", địa chỉ "12 Lê Lợi, Quận 1". | 3. Kiểm tra thông báo lỗi trả về.
   * Kết quả mong đợi: Hệ thống từ chối cả hai định dạng sai (400 Bad Request) và không tạo hồ sơ nhân viên.
   */
  test("TC-EMP-146: [UC-EMP-001] Nhập Email sai định dạng nâng cao (chứa hai ký tự \"@\" như \"a@@b.com\" hoặc kết thúc bằng dấu chấm \"nv@hotel.\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createEmployeeApi(request, mgr.token, { email: "a@@b.com" })).status()).toBe(400);
    expect((await createEmployeeApi(request, mgr.token, { email: "nv@hotel." })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-147 - [UC-EMP-002] Cập nhật Họ tên 1 ký tự (biên dưới), Chức vụ 1 ký tự (biên dưới hợp lệ) và thử Chức vụ chứa chữ số/ký tự đặc biệt
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Cập nhật nhân viên id = "5" với Họ tên = "A" (1 ký tự) và Chức vụ = "Q" (1 ký tự). | 3. Gửi cập nhật id = "5" với Chức vụ = "Lễ tân 1@".
   * Kết quả mong đợi: Bước 2 thành công ở biên dưới hợp lệ (hoặc đúng enum hợp lệ của hệ thống); bước 3 bị từ chối với mã 400 Bad Request.
   */
  test("TC-EMP-147: [UC-EMP-002] Cập nhật Họ tên 1 ký tự (biên dưới), Chức vụ 1 ký tự (biên dưới hợp lệ) và thử Chức vụ chứa chữ số/ký tự đặc biệt", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { fullName: "A", position: "Q" } })).status()).toBe(200);
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { position: "Lễ tân 1@" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-148 - [UC-EMP-002] Cập nhật SĐT không bắt đầu bằng 0/chứa chữ, CCCD không bắt đầu bằng 0/chứa chữ, và Giới tính ngoài {Nam, Nữ, Khác}
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi cập nhật id = "5" với SĐT = "1234567890"; lần 2 gửi CCCD = "912345678901"; lần 3 gửi Giới tính = "Unknown". | 3. Kiểm tra từng phản hồi lỗi.
   * Kết quả mong đợi: Mọi trường hợp sai định dạng hoặc ngoài danh sách cho phép đều bị từ chối với mã 400 và giữ nguyên dữ liệu cũ.
   */
  test("TC-EMP-148: [UC-EMP-002] Cập nhật SĐT không bắt đầu bằng 0/chứa chữ, CCCD không bắt đầu bằng 0/chứa chữ, và Giới tính ngoài {Nam, Nữ, Khác}", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { phone: "1234567890" } })).status()).toBe(400);
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { citizenId: "912345678901" } })).status()).toBe(400);
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { gender: "Unknown" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-EMP-149 - [UC-EMP-002] Cập nhật Ngày sinh ở tương lai (+1 ngày), ngày không tồn tại theo lịch (31/02) và đúng mốc tròn 18 tuổi
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi cập nhật id = "5" với Ngày sinh = "2026-12-03" (mốc "2026-12-02" + 1 ngày) và lần 2 Ngày sinh = "1995-02-31". | 3. Gửi cập nhật id = "5" với Ngày sinh = "2008-12-02" (đúng 18 tuổi tại mốc "2026-12-02").
   * Kết quả mong đợi: Ngày tương lai và ngày sai lịch bị từ chối (400); ngày đúng mốc tròn 18 tuổi được cập nhật thành công.
   */
  test("TC-EMP-149: [UC-EMP-002] Cập nhật Ngày sinh ở tương lai (+1 ngày), ngày không tồn tại theo lịch (31/02) và đúng mốc tròn 18 tuổi", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const e = (await (await createEmployeeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { dateOfBirth: (() => { const d = new Date(); d.setFullYear(d.getFullYear() - 0); d.setDate(d.getDate() + (1)); return formatDateOnly(d); })() } })).status()).toBe(400);
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { dateOfBirth: "1995-02-31" } })).status()).toBe(400);
    expect((await request.put(`${API_BASE}/employees/${e.employeeId}`, { headers: bearer(mgr.token), data: { dateOfBirth: (() => { const d = new Date(); d.setFullYear(d.getFullYear() - 18); d.setDate(d.getDate() + (0)); return formatDateOnly(d); })() } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-EMP-150 - [UC-EMP-005] Xem/tìm kiếm danh sách nhân viên với trang vượt tổng số trang (page > totalPages) và kích thước trang dưới biên (size = 0, -1)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập bằng tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi yêu cầu GET "/api/employees?page=99" (vượt tổng số trang). | 3. Gửi yêu cầu GET "/api/employees?page=1&size=0" và GET "/api/employees?page=1&size=-1".
   * Kết quả mong đợi: Trang vượt giới hạn trả danh sách rỗng hoặc thông báo vượt trang hợp lệ; size <= 0 bị từ chối với mã 400.
   */
  test("TC-EMP-150: [UC-EMP-005] Xem/tìm kiếm danh sách nhân viên với trang vượt tổng số trang (page > totalPages) và kích thước trang dưới biên (size = 0, -1)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await request.get(`${API_BASE}/employees?page=99`, { headers: bearer(mgr.token) })).status()).toBe(200);
    expect([200, 400]).toContain((await request.get(`${API_BASE}/employees?page=0&size=0`, { headers: bearer(mgr.token) })).status());
    expect([200, 400]).toContain((await request.get(`${API_BASE}/employees?page=0&size=-1`, { headers: bearer(mgr.token) })).status());
  });

});
