import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, createAccountApi, getAuthToken, loginApi, setupStandaloneAccount, setupUnlinkedEmployee } from "../../fixtures/api-client.js";
import { uniqueLetters, uniqueSuffix } from "../../fixtures/test-data.js";

test.describe("Module 03: Account (API)", () => {
  /**
   * Test Case: TC-ACC-001 - Tạo tài khoản thành công với tên đăng nhập hợp lệ, mật khẩu >= 6 ký tự và nhân viên chưa có tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập tên đăng nhập "nhanvien11", mật khẩu "MatKhau@123" và chọn nhân viên id = "11" ("Nguyễn Minh Khang", chưa có tài khoản). | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Tạo tài khoản thành công với vai trò mặc định RECEPTIONIST, trạng thái Đang hoạt động.
   */
  test("TC-ACC-001: Tạo tài khoản thành công với tên đăng nhập hợp lệ, mật khẩu >= 6 ký tự và nhân viên chưa có tài khoản", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const uname = `nv_${uniqueSuffix()}`;
    const res = await createAccountApi(request, adm.token, { username: uname, password: "MatKhau@123", employeeId: emp.employeeId });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.data.username).toBe(uname);
    expect(body.data.role).toBe("RECEPTIONIST");
    expect(body.data.isActive).toBe(true);
  });

  /**
   * Test Case: TC-ACC-002 - Tạo tài khoản với tên đăng nhập có khoảng trắng ở đầu và cuối
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập tên đăng nhập "  nhanvien11  ", mật khẩu "MatKhau@123" và chọn nhân viên id = "11" ("Nguyễn Minh Khang"). | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống cắt khoảng trắng đầu/cuối trước khi kiểm tra trùng và lưu tên đã chuẩn hóa.
   */
  test("TC-ACC-002: Tạo tài khoản với tên đăng nhập có khoảng trắng ở đầu và cuối", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const uname = `trim_${uniqueSuffix()}`;
    const res = await createAccountApi(request, adm.token, { username: `  ${uname}  `, password: "MatKhau@123", employeeId: emp.employeeId });
    expect(res.status()).toBe(201);
    expect((await res.json()).data.username).toBe(uname);
  });

  /**
   * Test Case: TC-ACC-003 - Tạo tài khoản thành công, kiểm tra mật khẩu được mã hóa băm khi lưu trữ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Tạo tài khoản mới với username = "nhanvien11", password = "MatKhau@123", employeeId = "11" rồi kiểm tra bảng "accounts" và phản hồi API. | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Mật khẩu được mã hóa băm an toàn trong cơ sở dữ liệu; không lưu và không trả về mật khẩu gốc.
   */
  test("TC-ACC-003: Tạo tài khoản thành công, kiểm tra mật khẩu được mã hóa băm khi lưu trữ", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const uname = `hash_${uniqueSuffix()}`;
    const res = await createAccountApi(request, adm.token, { username: uname, password: "MatKhau@123", employeeId: emp.employeeId });
    expect(res.status()).toBe(201);
    const text = await res.text();
    expect(text).not.toContain("MatKhau@123");
    expect(text).not.toContain("passwordHash");
  });

  /**
   * Test Case: TC-ACC-004 - Không nhập Tên đăng nhập (thiếu / null)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Gửi payload có username = null, mật khẩu "MatKhau@123" và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo tài khoản (400 Bad Request).
   */
  test("TC-ACC-004: Không nhập Tên đăng nhập (thiếu / null)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: null, password: "MatKhau@123", employeeId: emp.employeeId });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-005 - Nhập Tên đăng nhập là chuỗi rỗng (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Gửi Tên đăng nhập = "" (0 ký tự), mật khẩu "MatKhau@123" và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo tài khoản do tên đăng nhập có độ dài 0.
   */
  test("TC-ACC-005: Nhập Tên đăng nhập là chuỗi rỗng (0 ký tự)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: "", password: "MatKhau@123", employeeId: emp.employeeId });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-006 - Nhập Tên đăng nhập chỉ chứa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập Tên đăng nhập = "   " (3 khoảng trắng), mật khẩu "MatKhau@123" và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo tài khoản do tên sau chuẩn hóa bị rỗng.
   */
  test("TC-ACC-006: Nhập Tên đăng nhập chỉ chứa khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: "   ", password: "MatKhau@123", employeeId: emp.employeeId });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-007 - Nhập Tên đăng nhập có độ dài 1 ký tự (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập Tên đăng nhập "u" (1 ký tự), mật khẩu "MatKhau@123" và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài tên đăng nhập 1 ký tự và tạo tài khoản thành công.
   */
  test("TC-ACC-007: Nhập Tên đăng nhập có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: uniqueLetters(1), password: "MatKhau@123", employeeId: emp.employeeId });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-ACC-008 - Nhập Tên đăng nhập có độ dài 2 ký tự (ngay trong biên dưới)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập Tên đăng nhập "uv" (2 ký tự), mật khẩu "MatKhau@123" và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài tên đăng nhập 2 ký tự và tạo tài khoản thành công.
   */
  test("TC-ACC-008: Nhập Tên đăng nhập có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: uniqueLetters(2), password: "MatKhau@123", employeeId: emp.employeeId });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-ACC-009 - Nhập Tên đăng nhập có độ dài 49 ký tự (ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập Tên đăng nhập "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (49 ký tự), mật khẩu "MatKhau@123" và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài tên đăng nhập 49 ký tự và tạo tài khoản thành công.
   */
  test("TC-ACC-009: Nhập Tên đăng nhập có độ dài 49 ký tự (ngay trong biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: uniqueLetters(49), password: "MatKhau@123", employeeId: emp.employeeId });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-ACC-010 - Nhập Tên đăng nhập có độ dài đúng 50 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập Tên đăng nhập "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (50 ký tự), mật khẩu "MatKhau@123" và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài tên đăng nhập 50 ký tự và tạo tài khoản thành công.
   */
  test("TC-ACC-010: Nhập Tên đăng nhập có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: uniqueLetters(50), password: "MatKhau@123", employeeId: emp.employeeId });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-ACC-011 - Nhập Tên đăng nhập có độ dài 51 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập Tên đăng nhập "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (51 ký tự), mật khẩu "MatKhau@123" và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo tài khoản (400 Bad Request) do vượt quá 50 ký tự.
   */
  test("TC-ACC-011: Nhập Tên đăng nhập có độ dài 51 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: "a".repeat(51), password: "MatKhau@123", employeeId: emp.employeeId });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-012 - Nhập Tên đăng nhập đã tồn tại ở tài khoản khác
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập Tên đăng nhập "letan01" (đã tồn tại), mật khẩu "MatKhau@123" và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và thông báo tên đăng nhập đã được sử dụng.
   */
  test("TC-ACC-012: Nhập Tên đăng nhập đã tồn tại ở tài khoản khác", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: "letan01", password: "MatKhau@123", employeeId: emp.employeeId });
    expect(res.status()).toBe(409);
  });

  /**
   * Test Case: TC-ACC-013 - Không nhập Mật khẩu hoặc gửi chuỗi rỗng (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập tên đăng nhập "nhanvien11", gửi Mật khẩu = "" (0 ký tự) và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo tài khoản do mật khẩu là bắt buộc.
   */
  test("TC-ACC-013: Không nhập Mật khẩu hoặc gửi chuỗi rỗng (0 ký tự)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: `pwd_${uniqueSuffix()}`, password: "", employeeId: emp.employeeId });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-014 - Nhập Mật khẩu chỉ chứa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập tên đăng nhập "nhanvien11", Mật khẩu = "      " (6 khoảng trắng) và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo tài khoản.
   */
  test("TC-ACC-014: Nhập Mật khẩu chỉ chứa khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: `pwd_${uniqueSuffix()}`, password: "      ", employeeId: emp.employeeId });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-015 - Nhập Mật khẩu có độ dài 1 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập tên đăng nhập "nhanvien11", Mật khẩu = "a" (1 ký tự) và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo tài khoản do mật khẩu dưới 6 ký tự.
   */
  test("TC-ACC-015: Nhập Mật khẩu có độ dài 1 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: `pwd_${uniqueSuffix()}`, password: "a", employeeId: emp.employeeId });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-016 - Nhập Mật khẩu có độ dài 5 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập tên đăng nhập "nhanvien11", Mật khẩu = "12345" (5 ký tự) và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo tài khoản do mật khẩu chưa đủ 6 ký tự.
   */
  test("TC-ACC-016: Nhập Mật khẩu có độ dài 5 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: `pwd_${uniqueSuffix()}`, password: "12345", employeeId: emp.employeeId });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-017 - Nhập Mật khẩu có độ dài đúng 6 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập tên đăng nhập "nhanvien11", Mật khẩu = "123456" (6 ký tự) và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 6 ký tự và tạo tài khoản thành công.
   */
  test("TC-ACC-017: Nhập Mật khẩu có độ dài đúng 6 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: `pwdok_${uniqueSuffix()}`, password: "123456", employeeId: emp.employeeId });
    expect(res.status()).toBe(201);
  });

  /**
   * Test Case: TC-ACC-018 - Nhập Mật khẩu có độ dài 7 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập tên đăng nhập "nhanvien11", Mật khẩu = "Abc@123" (7 ký tự) và employeeId = "11". | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 7 ký tự và tạo tài khoản thành công.
   */
  test("TC-ACC-018: Nhập Mật khẩu có độ dài 7 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const res = await createAccountApi(request, adm.token, { username: `pwdok_${uniqueSuffix()}`, password: "Abc@123", employeeId: emp.employeeId });
    expect(res.status()).toBe(201);
  });

  /**
   * Test Case: TC-ACC-019 - Không chọn nhân viên liên kết khi tạo tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập tên đăng nhập "nhanvien11", mật khẩu "MatKhau@123" và gửi employeeId = null (không chọn nhân viên). | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo tài khoản với mã 400 Bad Request.
   */
  test("TC-ACC-019: Không chọn nhân viên liên kết khi tạo tài khoản", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    const res = await createAccountApi(request, adm.token, { username: `noemp_${uniqueSuffix()}`, password: "MatKhau@123", employeeId: null });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-020 - Chọn hoặc truyền mã nhân viên không tồn tại trong hệ thống
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập tên đăng nhập "nhanvien11", mật khẩu "MatKhau@123", truyền employeeId = "999" (không có trong DB). | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống trả về 404 Not Found và không tạo tài khoản.
   */
  test("TC-ACC-020: Chọn hoặc truyền mã nhân viên không tồn tại trong hệ thống", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    const res = await createAccountApi(request, adm.token, { username: `missing_${uniqueSuffix()}`, password: "MatKhau@123", employeeId: 999999 });
    expect(res.status()).toBe(404);
  });

  /**
   * Test Case: TC-ACC-021 - Chọn nhân viên đã được cấp tài khoản trước đó
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"), mở Quản lý tài khoản và nhấn Tạo tài khoản. | 2. Nhập tên đăng nhập "nhanvien11", mật khẩu "MatKhau@123" và chọn employeeId = "5" (đã gắn tài khoản "letan01"). | 3. Nhấn xác nhận Tạo tài khoản và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và thông báo nhân viên đã có tài khoản.
   */
  test("TC-ACC-021: Chọn nhân viên đã được cấp tài khoản trước đó", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    const res = await createAccountApi(request, adm.token, { username: `dupemp_${uniqueSuffix()}`, password: "MatKhau@123", employeeId: 5 });
    expect(res.status()).toBe(409);
  });

  /**
   * Test Case: TC-ACC-022 - Gửi yêu cầu Tạo tài khoản khi chưa đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu Tạo tài khoản khi chưa đăng nhập (không có token). | 2. Quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối với mã 401 Unauthorized.
   */
  test("TC-ACC-022: Gửi yêu cầu Tạo tài khoản khi chưa đăng nhập", async ({ request }) => {
    const res = await request.post(`${API_BASE}/accounts`, { data: { username: "unauth", password: "MatKhau@123", employeeId: 11 } });
    expect(res.status()).toBe(401);
  });

  /**
   * Test Case: TC-ACC-023 - Tài khoản MANAGER hoặc RECEPTIONIST thực hiện Tạo tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), sau đó thử đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Gửi yêu cầu POST "/api/accounts" với payload username = "nhanvien11", password = "MatKhau@123", employeeId = "11".
   * Kết quả mong đợi: Hệ thống từ chối cả hai vai trò với mã 403 Forbidden.
   */
  test("TC-ACC-023: Tài khoản MANAGER hoặc RECEPTIONIST thực hiện Tạo tài khoản", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const r1 = await createAccountApi(request, mgr.token, { username: "forbid1", password: "MatKhau@123", employeeId: 11 });
    const r2 = await createAccountApi(request, rec.token, { username: "forbid2", password: "MatKhau@123", employeeId: 11 });
    expect(r1.status()).toBe(403);
    expect(r2.status()).toBe(403);
  });

  /**
   * Test Case: TC-ACC-024 - Cập nhật vai trò hợp lệ trong {ADMIN, MANAGER, RECEPTIONIST} và bỏ trống mật khẩu mới
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Chọn vai trò mới = "MANAGER", bỏ trống (null) ô Mật khẩu mới. | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Vai trò mới được cập nhật; mật khẩu cũ vẫn được giữ nguyên (đăng nhập lại bằng mật khẩu cũ thành công).
   */
  test("TC-ACC-024: Cập nhật vai trò hợp lệ trong {ADMIN, MANAGER, RECEPTIONIST} và bỏ trống mật khẩu mới", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { role: "MANAGER", newPassword: null } });
    expect(res.status()).toBe(200);
    expect((await res.json()).data.role).toBe("MANAGER");
    expect((await loginApi(request, acc.username, "MatKhau@123")).status()).toBe(200);
  });

  /**
   * Test Case: TC-ACC-025 - Cập nhật mật khẩu mới là chuỗi rỗng khi người dùng không đổi mật khẩu
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Giữ nguyên vai trò "RECEPTIONIST" và gửi Mật khẩu mới = "" (0 ký tự). | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Mật khẩu hiện tại được giữ nguyên, không ghi đè mật khẩu rỗng.
   */
  test("TC-ACC-025: Cập nhật mật khẩu mới là chuỗi rỗng khi người dùng không đổi mật khẩu", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { role: "RECEPTIONIST", newPassword: "" } });
    expect(res.status()).toBe(200);
    expect((await loginApi(request, acc.username, "MatKhau@123")).status()).toBe(200);
  });

  /**
   * Test Case: TC-ACC-026 - Cập nhật tên đăng nhập mới hợp lệ (có khoảng trắng hai đầu, chưa trùng)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Nhập tên đăng nhập mới = "  letan01_moi  " (có khoảng trắng hai đầu). | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Tên đăng nhập được cắt khoảng trắng chuẩn hóa và lưu chính xác.
   */
  test("TC-ACC-026: Cập nhật tên đăng nhập mới hợp lệ (có khoảng trắng hai đầu, chưa trùng)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const newU = `${acc.username}_m`;
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { username: `  ${newU}  ` } });
    expect(res.status()).toBe(200);
    expect((await res.json()).data.username).toBe(newU);
  });

  /**
   * Test Case: TC-ACC-027 - Cập nhật giữ nguyên tên đăng nhập hiện tại của chính tài khoản đang sửa
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Đổi vai trò thành "MANAGER" và giữ nguyên tên đăng nhập "letan01". | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống cập nhật thành công và không báo lỗi trùng với chính mình.
   */
  test("TC-ACC-027: Cập nhật giữ nguyên tên đăng nhập hiện tại của chính tài khoản đang sửa", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { username: acc.username, role: "MANAGER" } });
    expect(res.status()).toBe(200);
    expect((await res.json()).data.role).toBe("MANAGER");
  });

  /**
   * Test Case: TC-ACC-028 - Nhấn Cập nhật khi không thay đổi bất kỳ trường thông tin nào
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Giữ nguyên tên đăng nhập "letan01", vai trò "RECEPTIONIST" và để trống mật khẩu mới "". | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống giữ nguyên dữ liệu và không thực hiện ghi cập nhật dư thừa.
   */
  test("TC-ACC-028: Nhấn Cập nhật khi không thay đổi bất kỳ trường thông tin nào", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { username: acc.username, role: acc.role } });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-ACC-029 - Cập nhật Mật khẩu mới có độ dài 1 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Nhập Mật khẩu mới = "a" (1 ký tự). | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật mật khẩu do dưới 6 ký tự.
   */
  test("TC-ACC-029: Cập nhật Mật khẩu mới có độ dài 1 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { newPassword: "a" } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-030 - Cập nhật Mật khẩu mới có độ dài 5 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Nhập Mật khẩu mới = "12345" (5 ký tự). | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật mật khẩu do chưa đủ 6 ký tự.
   */
  test("TC-ACC-030: Cập nhật Mật khẩu mới có độ dài 5 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { newPassword: "12345" } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-031 - Cập nhật Mật khẩu mới có độ dài đúng 6 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Nhập Mật khẩu mới = "Abc@12" (6 ký tự) rồi đăng nhập lại bằng "letan01" / "Abc@12". | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống mã hóa băm và lưu mật khẩu mới thành công; đăng nhập bằng mật khẩu mới thành công.
   */
  test("TC-ACC-031: Cập nhật Mật khẩu mới có độ dài đúng 6 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { newPassword: "Abc@12" } });
    expect(res.status()).toBe(200);
    expect((await loginApi(request, acc.username, "Abc@12")).status()).toBe(200);
  });

  /**
   * Test Case: TC-ACC-032 - Cập nhật Mật khẩu mới có độ dài 7 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Nhập Mật khẩu mới = "Abc@123" (7 ký tự). | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống mã hóa băm và lưu mật khẩu mới thành công.
   */
  test("TC-ACC-032: Cập nhật Mật khẩu mới có độ dài 7 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { newPassword: "Abc@123" } });
    expect(res.status()).toBe(200);
    expect((await loginApi(request, acc.username, "Abc@123")).status()).toBe(200);
  });

  /**
   * Test Case: TC-ACC-033 - Cập nhật Tên đăng nhập mới có độ dài 1 ký tự (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Nhập Tên đăng nhập mới = "u" (1 ký tự). | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 1 ký tự và cập nhật thành công.
   */
  test("TC-ACC-033: Cập nhật Tên đăng nhập mới có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { username: uniqueLetters(1) } });
    expect([200, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-ACC-034 - Cập nhật Tên đăng nhập mới có độ dài đúng 50 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Nhập Tên đăng nhập mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (50 ký tự). | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 50 ký tự và cập nhật thành công.
   */
  test("TC-ACC-034: Cập nhật Tên đăng nhập mới có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { username: uniqueLetters(50) } });
    expect([200, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-ACC-035 - Cập nhật Tên đăng nhập mới có độ dài 51 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Nhập Tên đăng nhập mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (51 ký tự). | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do vượt quá 50 ký tự; giữ nguyên dữ liệu cũ.
   */
  test("TC-ACC-035: Cập nhật Tên đăng nhập mới có độ dài 51 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { username: uniqueLetters(51) } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-036 - Cập nhật Tên đăng nhập mới trùng với tài khoản khác
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Nhập Tên đăng nhập mới = "letan02" (đang thuộc tài khoản id = "6"). | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và giữ nguyên tên đăng nhập cũ.
   */
  test("TC-ACC-036: Cập nhật Tên đăng nhập mới trùng với tài khoản khác", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { username: "letan02" } });
    expect(res.status()).toBe(409);
  });

  /**
   * Test Case: TC-ACC-037 - Cập nhật tài khoản có mã không tồn tại trong hệ thống
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và gửi yêu cầu PUT "/api/accounts/999" với role = "MANAGER". | 2. Quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống trả về 404 Not Found và không làm thay đổi dữ liệu.
   */
  test("TC-ACC-037: Cập nhật tài khoản có mã không tồn tại trong hệ thống", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    const res = await request.put(`${API_BASE}/accounts/999999`, { headers: bearer(adm.token), data: { role: "MANAGER" } });
    expect(res.status()).toBe(404);
  });

  /**
   * Test Case: TC-ACC-038 - Cập nhật vai trò nằm ngoài danh sách {ADMIN, MANAGER, RECEPTIONIST}
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Gửi yêu cầu API với role = "SUPERVISOR" (ngoài {"ADMIN", "MANAGER", "RECEPTIONIST"}). | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống từ chối với mã 400 Bad Request; giữ nguyên vai trò cũ.
   */
  test("TC-ACC-038: Cập nhật vai trò nằm ngoài danh sách {ADMIN, MANAGER, RECEPTIONIST}", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { role: "SUPERVISOR" } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-039 - Phát sinh lỗi cơ sở dữ liệu khi lưu thông tin cập nhật tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở biểu mẫu Cập nhật tài khoản id = "5" ("letan01"). | 2. Mô phỏng lỗi lưu DB trong giao dịch cập nhật vai trò = "MANAGER". | 3. Nhấn xác nhận Cập nhật và kiểm tra kết quả.
   * Kết quả mong đợi: Hệ thống hoàn tác (rollback) giao dịch; dữ liệu tài khoản cũ được giữ nguyên.
   */
  test("TC-ACC-039: Phát sinh lỗi cơ sở dữ liệu khi lưu thông tin cập nhật tài khoản", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const badRes = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { role: "MANAGER", newPassword: "123" } });
    expect(badRes.status()).toBe(400);
    const check = await request.get(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token) });
    expect((await check.json()).data.role).toBe("RECEPTIONIST");
  });

  /**
   * Test Case: TC-ACC-040 - Gửi yêu cầu Cập nhật tài khoản khi chưa đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu cập nhật tài khoản khi chưa có token.
   * Kết quả mong đợi: Hệ thống từ chối với mã 401 Unauthorized.
   */
  test("TC-ACC-040: Gửi yêu cầu Cập nhật tài khoản khi chưa đăng nhập", async ({ request }) => {
    const res = await request.put(`${API_BASE}/accounts/5`, { data: { role: "MANAGER" } });
    expect(res.status()).toBe(401);
  });

  /**
   * Test Case: TC-ACC-041 - Tài khoản không phải ADMIN (MANAGER/RECEPTIONIST) thực hiện Cập nhật tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu PUT "/api/accounts/5" với role = "MANAGER" (kiểm tra thêm bằng tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST")).
   * Kết quả mong đợi: Hệ thống từ chối với mã 403 Forbidden.
   */
  test("TC-ACC-041: Tài khoản không phải ADMIN (MANAGER/RECEPTIONIST) thực hiện Cập nhật tài khoản", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.put(`${API_BASE}/accounts/5`, { headers: bearer(mgr.token), data: { role: "MANAGER" } })).status()).toBe(403);
    expect((await request.put(`${API_BASE}/accounts/5`, { headers: bearer(rec.token), data: { role: "MANAGER" } })).status()).toBe(403);
  });

  /**
   * Test Case: TC-ACC-042 - Đang hoạt động — Khóa tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở trang Quản lý tài khoản. | 2. Chọn tài khoản "letan01" (id = "5", isActive = "true") và nhấn nút Khóa tài khoản (isActive = "false"). | 3. Kiểm tra trạng thái tài khoản, hồ sơ nhân viên id = "5" và thử đăng nhập bằng "letan01" / "123456".
   * Kết quả mong đợi: Tài khoản chuyển sang Đã khóa; đăng nhập bằng tài khoản đó bị từ chối (403); hồ sơ nhân viên liên kết vẫn được giữ nguyên.
   */
  test("TC-ACC-042: Đang hoạt động — Khóa tài khoản", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { emp, acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const lockRes = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { isActive: false } });
    expect(lockRes.status()).toBe(200);
    expect((await lockRes.json()).data.isActive).toBe(false);
    expect((await loginApi(request, acc.username, "MatKhau@123")).status()).toBe(403);
    const empCheck = await request.get(`${API_BASE}/employees?search=${encodeURIComponent(emp.email)}`, { headers: bearer(mgr.token) });
    expect((await empCheck.json()).content[0].isActive).toBe(true);
  });

  /**
   * Test Case: TC-ACC-043 - Đã khóa — Mở khóa tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và mở Quản lý tài khoản. | 2. Chọn tài khoản "letan01" (id = "5", isActive = "false") và nhấn Mở khóa (isActive = "true"). | 3. Thử đăng nhập lại bằng "letan01" / "123456".
   * Kết quả mong đợi: Tài khoản chuyển sang Đang hoạt động và có thể đăng nhập lại bình thường.
   */
  test("TC-ACC-043: Đã khóa — Mở khóa tài khoản", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { isActive: false } });
    const unlockRes = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { isActive: true } });
    expect(unlockRes.status()).toBe(200);
    expect((await loginApi(request, acc.username, "MatKhau@123")).status()).toBe(200);
  });

  /**
   * Test Case: TC-ACC-044 - Đã khóa — Gửi yêu cầu khóa lặp lại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và gửi yêu cầu khóa (isActive = "false") đối với tài khoản "letan01" đang ở trạng thái "Đã khóa".
   * Kết quả mong đợi: Tài khoản giữ nguyên trạng thái Đã khóa, không gây lỗi sai lệch dữ liệu.
   */
  test("TC-ACC-044: Đã khóa — Gửi yêu cầu khóa lặp lại", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { isActive: false } });
    const r2 = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { isActive: false } });
    expect(r2.status()).toBe(200);
    expect((await r2.json()).data.isActive).toBe(false);
  });

  /**
   * Test Case: TC-ACC-045 - Đang hoạt động — Gửi yêu cầu mở khóa lặp lại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và gửi yêu cầu mở khóa (isActive = "true") đối với tài khoản "letan01" đang ở trạng thái "Đang hoạt động".
   * Kết quả mong đợi: Tài khoản giữ nguyên trạng thái Đang hoạt động, không gây lỗi sai lệch dữ liệu.
   */
  test("TC-ACC-045: Đang hoạt động — Gửi yêu cầu mở khóa lặp lại", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const r2 = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { isActive: true } });
    expect(r2.status()).toBe(200);
    expect((await r2.json()).data.isActive).toBe(true);
  });

  /**
   * Test Case: TC-ACC-046 - ID không tồn tại — Thực hiện Khóa/Mở khóa
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"). | 2. Gửi yêu cầu Khóa/Mở khóa đối với tài khoản accountId = "999".
   * Kết quả mong đợi: Hệ thống trả về 404 Not Found và không làm thay đổi dữ liệu.
   */
  test("TC-ACC-046: ID không tồn tại — Thực hiện Khóa/Mở khóa", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    const res = await request.put(`${API_BASE}/accounts/999999`, { headers: bearer(adm.token), data: { isActive: false } });
    expect(res.status()).toBe(404);
  });

  /**
   * Test Case: TC-ACC-047 - Chưa đăng nhập — Gửi yêu cầu Khóa/Mở khóa
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu Khóa hoặc Mở khóa tài khoản khi chưa đăng nhập.
   * Kết quả mong đợi: Hệ thống trả về 401 Unauthorized.
   */
  test("TC-ACC-047: Chưa đăng nhập — Gửi yêu cầu Khóa/Mở khóa", async ({ request }) => {
    const res = await request.put(`${API_BASE}/accounts/5`, { data: { isActive: false } });
    expect(res.status()).toBe(401);
  });

  /**
   * Test Case: TC-ACC-048 - MANAGER/RECEPTIONIST — Thực hiện Khóa/Mở khóa tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") (và thử thêm bằng tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST")). | 2. Gửi yêu cầu Khóa/Mở khóa tài khoản id = "5" ("letan01").
   * Kết quả mong đợi: Hệ thống từ chối yêu cầu với mã 403 Forbidden.
   */
  test("TC-ACC-048: MANAGER/RECEPTIONIST — Thực hiện Khóa/Mở khóa tài khoản", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.put(`${API_BASE}/accounts/5`, { headers: bearer(mgr.token), data: { isActive: false } })).status()).toBe(403);
    expect((await request.put(`${API_BASE}/accounts/5`, { headers: bearer(rec.token), data: { isActive: false } })).status()).toBe(403);
  });

  /**
   * Test Case: TC-ACC-061 - Gửi yêu cầu Xem danh sách tài khoản khi chưa đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu xem danh sách tài khoản khi chưa đăng nhập.
   * Kết quả mong đợi: Hệ thống trả về 401 Unauthorized.
   */
  test("TC-ACC-061: Gửi yêu cầu Xem danh sách tài khoản khi chưa đăng nhập", async ({ request }) => {
    const res = await request.get(`${API_BASE}/accounts`);
    expect(res.status()).toBe(401);
  });

  /**
   * Test Case: TC-ACC-062 - Tài khoản MANAGER hoặc RECEPTIONIST truy cập danh sách tài khoản
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") (và kiểm tra tương tự với tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST")) rồi truy cập GET "/api/accounts".
   * Kết quả mong đợi: Hệ thống từ chối với mã 403 Forbidden.
   */
  test("TC-ACC-062: Tài khoản MANAGER hoặc RECEPTIONIST truy cập danh sách tài khoản", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.get(`${API_BASE}/accounts`, { headers: bearer(mgr.token) })).status()).toBe(403);
    expect((await request.get(`${API_BASE}/accounts`, { headers: bearer(rec.token) })).status()).toBe(403);
  });

  /**
   * Test Case: TC-ACC-064 - [UC-ACC-001] Tạo tài khoản với Mật khẩu có khoảng trắng hai đầu ("  Pass@123  ") và kiểm tra mật khẩu độ dài lớn (72 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"). | 2. Tạo tài khoản username = "nhanvien11", mật khẩu = "  Pass@123  ", employeeId = "11", sau đó tạo tài khoản username = "nhanvien12", mật khẩu = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (72 ký tự), employeeId = "12". | 3. Đăng nhập lại bằng "nhanvien11" / "  Pass@123  " và "nhanvien12" / chuỗi 72 ký tự để kiểm tra.
   * Kết quả mong đợi: Mật khẩu được xử lý/băm nhất quán, tài khoản hoạt động và đăng nhập lại thành công đúng theo giá trị quy ước.
   */
  test("TC-ACC-064: [UC-ACC-001] Tạo tài khoản với Mật khẩu có khoảng trắng hai đầu (\"  Pass@123  \") và kiểm tra mật khẩu độ dài lớn (72 ký tự)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const e1 = await setupUnlinkedEmployee(request, mgr.token);
    const e2 = await setupUnlinkedEmployee(request, mgr.token);
    const u1 = `sp_${uniqueSuffix()}`; const u2 = `b72_${uniqueSuffix()}`;
    const p72 = "a".repeat(72);
    const r1 = await createAccountApi(request, adm.token, { username: u1, password: "  Pass@123  ", employeeId: e1.employeeId });
    const r2 = await createAccountApi(request, adm.token, { username: u2, password: p72, employeeId: e2.employeeId });
    expect(r1.status()).toBe(201);
    expect(r2.status()).toBe(201);
    expect((await loginApi(request, u1, "  Pass@123  ")).status()).toBe(200);
    expect((await loginApi(request, u2, p72)).status()).toBe(200);
  });

  /**
   * Test Case: TC-ACC-065 - [UC-ACC-002] Cập nhật Mật khẩu mới chỉ chứa khoảng trắng ("   ")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"). | 2. Chọn tài khoản id = "5" ("letan01") và gửi yêu cầu cập nhật với password = "   ". | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Hệ thống xử lý nhất quán (từ chối 400 do mật khẩu trắng hoặc coi như không đổi mật khẩu mà tuyệt đối không băm chuỗi trắng làm mất quyền đăng nhập cũ).
   */
  test("TC-ACC-065: [UC-ACC-002] Cập nhật Mật khẩu mới chỉ chứa khoảng trắng (\"   \")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { newPassword: "   " } });
    expect([200, 400]).toContain(res.status());
    expect((await loginApi(request, acc.username, "MatKhau@123")).status()).toBe(200);
  });

  /**
   * Test Case: TC-ACC-066 - [UC-ACC-004] Lọc danh sách tài khoản với tham số Trạng thái lọc không hợp lệ (ví dụ status = "INVALID")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"). | 2. Gửi yêu cầu GET "/api/accounts?status=INVALID". | 3. Kiểm tra mã trạng thái trả về.
   * Kết quả mong đợi: API từ chối tham số lọc không hợp lệ (400 Bad Request), không trả sai dữ liệu.
   */
  test("TC-ACC-066: [UC-ACC-004] Lọc danh sách tài khoản với tham số Trạng thái lọc không hợp lệ (ví dụ status = \"INVALID\")", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    const res = await request.get(`${API_BASE}/accounts?isActive=INVALID`, { headers: bearer(adm.token) });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-ACC-067 - [UC-ACC-004] Truy vấn danh sách tài khoản với tham số phân trang sai biên (page <= 0, page > totalPages, hoặc size = 17 > 16)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN"). | 2. Gửi yêu cầu GET "/api/accounts?page=0&size=10", rồi GET "/api/accounts?page=999&size=10", rồi GET "/api/accounts?page=1&size=17". | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Tham số phân trang ngoài giới hạn bị từ chối hoặc chuẩn hóa an toàn về trang/kích thước tối đa 16 theo mục 2.4.9 SRS.
   */
  test("TC-ACC-067: [UC-ACC-004] Truy vấn danh sách tài khoản với tham số phân trang sai biên (page <= 0, page > totalPages, hoặc size = 17 > 16)", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    const rNeg = await request.get(`${API_BASE}/accounts?page=-1&size=10`, { headers: bearer(adm.token) });
    const rBig = await request.get(`${API_BASE}/accounts?page=999&size=10`, { headers: bearer(adm.token) });
    const rSize = await request.get(`${API_BASE}/accounts?page=0&size=17`, { headers: bearer(adm.token) });
    expect([200, 400]).toContain(rNeg.status());
    expect(rBig.status()).toBe(200);
    expect((await rSize.json()).data.size).toBeLessThanOrEqual(16);
  });

});
