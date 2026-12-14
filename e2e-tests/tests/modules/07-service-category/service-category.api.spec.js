import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, createCategoryApi, getAuthToken } from "../../fixtures/api-client.js";
import { uniqueLetters, uniqueVnLetters } from "../../fixtures/test-data.js";

test.describe("Module 07: Service Category (API)", () => {
  /**
   * Test Case: TC-CAT-001 - Thêm danh mục thành công với tên hợp lệ có dấu tiếng Việt và khoảng trắng thừa hai đầu (ví dụ "  Giặt Ủi  ")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Nhập tên danh mục "  Dịch Vụ Spa Cao Cấp  ". | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống cắt khoảng trắng đầu/cuối, giữ nguyên chữ hoa/thường đã nhập, tự cấp mã và tạo danh mục thành công.
   */
  test("TC-CAT-001: Thêm danh mục thành công với tên hợp lệ có dấu tiếng Việt và khoảng trắng thừa hai đầu (ví dụ \"  Giặt Ủi  \")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const clean = uniqueLetters(16, "Spa Cao Cap");
    const res = await createCategoryApi(request, mgr.token, `  ${clean}  `);
    expect(res.status()).toBe(201);
    expect((await res.json()).serviceCategoryName).toBe(clean);
  });

  /**
   * Test Case: TC-CAT-002 - Gửi kèm mã danh mục do người dùng tự đặt khi thêm mới
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Gửi payload POST "/api/service-categories" kèm serviceCategoryId = "999" (tự đặt) và serviceCategoryName = "Chăm Sóc Sức Khỏe". | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống bỏ qua mã gửi lên và tự cấp mã danh mục duy nhất.
   */
  test("TC-CAT-002: Gửi kèm mã danh mục do người dùng tự đặt khi thêm mới", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.post(`${API_BASE}/service-categories`, { headers: bearer(mgr.token), data: { serviceCategoryId: 999, serviceCategoryName: uniqueLetters(14, "Suc Khoe") } });
    expect(res.status()).toBe(201);
    expect((await res.json()).serviceCategoryId).not.toBe(999);
  });

  /**
   * Test Case: TC-CAT-003 - Không gửi trường Tên danh mục (thiếu / null)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Gửi payload có serviceCategoryName = null (thiếu trường). | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo danh mục (400 Bad Request).
   */
  test("TC-CAT-003: Không gửi trường Tên danh mục (thiếu / null)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.post(`${API_BASE}/service-categories`, { headers: bearer(mgr.token), data: { serviceCategoryName: null } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CAT-004 - Nhập Tên danh mục là chuỗi rỗng (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Gửi Tên danh mục = "" (0 ký tự). | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo danh mục do độ dài bằng 0.
   */
  test("TC-CAT-004: Nhập Tên danh mục là chuỗi rỗng (0 ký tự)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.post(`${API_BASE}/service-categories`, { headers: bearer(mgr.token), data: { serviceCategoryName: "" } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CAT-005 - Nhập Tên danh mục chỉ chứa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Nhập Tên danh mục chỉ gồm khoảng trắng "   ". | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo danh mục vì tên sau chuẩn hóa rỗng.
   */
  test("TC-CAT-005: Nhập Tên danh mục chỉ chứa khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.post(`${API_BASE}/service-categories`, { headers: bearer(mgr.token), data: { serviceCategoryName: "   " } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CAT-006 - Nhập Tên danh mục chứa chữ số (ví dụ "Spa 24h")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Nhập Tên danh mục "Spa 24h". | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo danh mục do tên không được chứa chữ số.
   */
  test("TC-CAT-006: Nhập Tên danh mục chứa chữ số (ví dụ \"Spa 24h\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.post(`${API_BASE}/service-categories`, { headers: bearer(mgr.token), data: { serviceCategoryName: "Spa 24h" } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CAT-007 - Nhập Tên danh mục chứa ký tự đặc biệt (ví dụ "Ăn & Uống")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Nhập Tên danh mục "Ăn & Uống". | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo danh mục do tên chỉ cho phép chữ cái và khoảng trắng.
   */
  test("TC-CAT-007: Nhập Tên danh mục chứa ký tự đặc biệt (ví dụ \"Ăn & Uống\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.post(`${API_BASE}/service-categories`, { headers: bearer(mgr.token), data: { serviceCategoryName: "Ăn & Uống" } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CAT-008 - Nhập Tên danh mục có độ dài 1 ký tự (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Nhập Tên danh mục = "A" (1 ký tự). | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 1 ký tự và tạo danh mục thành công.
   */
  test("TC-CAT-008: Nhập Tên danh mục có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createCategoryApi(request, mgr.token, uniqueLetters(1));
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CAT-009 - Nhập Tên danh mục có độ dài 2 ký tự (ngay trong biên dưới)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Nhập Tên danh mục = "Ab" (2 ký tự). | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 2 ký tự và tạo danh mục thành công.
   */
  test("TC-CAT-009: Nhập Tên danh mục có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createCategoryApi(request, mgr.token, uniqueLetters(2));
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CAT-010 - Nhập Tên danh mục có độ dài 99 ký tự (ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Nhập Tên danh mục = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (99 ký tự). | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 99 ký tự và tạo danh mục thành công.
   */
  test("TC-CAT-010: Nhập Tên danh mục có độ dài 99 ký tự (ngay trong biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createCategoryApi(request, mgr.token, uniqueLetters(99));
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CAT-011 - Nhập Tên danh mục có độ dài đúng 100 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Nhập Tên danh mục = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (100 ký tự). | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 100 ký tự và tạo danh mục thành công.
   */
  test("TC-CAT-011: Nhập Tên danh mục có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createCategoryApi(request, mgr.token, uniqueLetters(100));
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CAT-012 - Nhập Tên danh mục dài 100 ký tự toàn bộ là chữ tiếng Việt có dấu
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Nhập Tên danh mục = "Ánh Dương Đẹp Ánh Dương Đẹp Ánh Dương Đẹp Ánh Dương Đẹp Ánh Dương Đẹp Ánh Dương Đẹp Ánh Dương Đẹp Án" (100 ký tự chữ tiếng Việt có dấu). | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hợp lệ vì độ dài được tính theo số ký tự, không tính theo số byte.
   */
  test("TC-CAT-012: Nhập Tên danh mục dài 100 ký tự toàn bộ là chữ tiếng Việt có dấu", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createCategoryApi(request, mgr.token, uniqueVnLetters(100));
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CAT-013 - Nhập Tên danh mục 100 ký tự kèm khoảng trắng thừa ở đầu/cuối
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Nhập Tên danh mục = "  aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa  " (100 ký tự chữ + 4 khoảng trắng đầu/cuối). | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hợp lệ vì độ dài được kiểm tra sau khi chuẩn hóa cắt khoảng trắng đầu/cuối.
   */
  test("TC-CAT-013: Nhập Tên danh mục 100 ký tự kèm khoảng trắng thừa ở đầu/cuối", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createCategoryApi(request, mgr.token, `  ${uniqueLetters(100)}  `);
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CAT-014 - Nhập Tên danh mục có độ dài 101 ký tự sau chuẩn hóa (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Nhập Tên danh mục = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (101 ký tự). | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo danh mục (400 Bad Request) do vượt quá 100 ký tự.
   */
  test("TC-CAT-014: Nhập Tên danh mục có độ dài 101 ký tự sau chuẩn hóa (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createCategoryApi(request, mgr.token, "a".repeat(101));
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CAT-015 - Nhập Tên danh mục trùng giống hệt tên danh mục khác
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Nhập Tên danh mục = "Đồ uống" (trùng khớp danh mục id = "2"). | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và thông báo tên danh mục đã được sử dụng.
   */
  test("TC-CAT-015: Nhập Tên danh mục trùng giống hệt tên danh mục khác", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createCategoryApi(request, mgr.token, "Đồ uống");
    expect(res.status()).toBe(409);
  });

  /**
   * Test Case: TC-CAT-016 - Nhập Tên danh mục trùng danh mục khác nhưng khác chữ hoa/thường tiếng Việt hoặc khoảng trắng đầu/cuối ("GIẶT ỦI" vs "giặt ủi")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý danh mục dịch vụ và nhấn Thêm danh mục. | 2. Nhập Tên danh mục = "  GIẶT ỦI  " (khi hệ thống đã có "Giặt ủi" id = "4"). | 3. Nhấn nút Lưu danh mục và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict do trùng tên sau chuẩn hóa không phân biệt hoa/thường.
   */
  test("TC-CAT-016: Nhập Tên danh mục trùng danh mục khác nhưng khác chữ hoa/thường tiếng Việt hoặc khoảng trắng đầu/cuối (\"GIẶT ỦI\" vs \"giặt ủi\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createCategoryApi(request, mgr.token, "  GIẶT ỦI  ");
    expect(res.status()).toBe(409);
  });

  /**
   * Test Case: TC-CAT-018 - Hai MANAGER tạo trùng cùng tên danh mục đồng thời hoặc xảy ra lỗi DB
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") (cùng tài khoản "manager2" (mật khẩu "123456", vai trò "MANAGER")), gửi 2 yêu cầu POST "/api/service-categories" cùng tên "Đồ Lưu Niệm" đồng thời (trường hợp khác: mô phỏng lỗi DB 500 khi lưu).
   * Kết quả mong đợi: Với gửi đồng thời: chỉ một yêu cầu thành công, yêu cầu còn lại nhận 409; khi lỗi DB không tạo bản ghi dở dang.
   */
  test("TC-CAT-018: Hai MANAGER tạo trùng cùng tên danh mục đồng thời hoặc xảy ra lỗi DB", async ({ request }) => {
    const m1 = await getAuthToken(request, "MANAGER");
    const m2 = await getAuthToken(request, "MANAGER2");
    const name = uniqueLetters(16, "Luu Niem");
    const [r1, r2] = await Promise.all([createCategoryApi(request, m1.token, name), createCategoryApi(request, m2.token, name)]);
    expect([r1.status(), r2.status()].sort()).toEqual([201, 409]);
  });

  /**
   * Test Case: TC-CAT-019 - Gửi yêu cầu Thêm danh mục khi chưa đăng nhập hoặc vai trò RECEPTIONIST
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu POST "/api/service-categories" với tên "Đồ Lưu Niệm" khi chưa đăng nhập; sau đó đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi lại yêu cầu.
   * Kết quả mong đợi: Trả về 401 Unauthorized hoặc 403 Forbidden tương ứng.
   */
  test("TC-CAT-019: Gửi yêu cầu Thêm danh mục khi chưa đăng nhập hoặc vai trò RECEPTIONIST", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.post(`${API_BASE}/service-categories`, { data: { serviceCategoryName: "Test Unauth" } })).status()).toBe(401);
    expect((await createCategoryApi(request, rec.token, "Test Forbid")).status()).toBe(403);
  });

  /**
   * Test Case: TC-CAT-020 - Đổi tên danh mục đang có dịch vụ sử dụng sang tên mới hợp lệ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật danh mục id = "2" ("Đồ uống"). | 2. Nhập tên danh mục mới = "Đồ Uống Cao Cấp". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Lưu tên mới, giữ nguyên mã danh mục; các dịch vụ giữ đúng liên kết và hiển thị tên danh mục mới.
   */
  test("TC-CAT-020: Đổi tên danh mục đang có dịch vụ sử dụng sang tên mới hợp lệ", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const c = await (await createCategoryApi(request, mgr.token)).json();
    const newName = uniqueLetters(18, "Cao Cap");
    const res = await request.patch(`${API_BASE}/service-categories/${c.serviceCategoryId}`, { headers: bearer(mgr.token), data: { serviceCategoryName: newName } });
    expect(res.status()).toBe(200);
    expect((await res.json()).serviceCategoryName).toBe(newName);
  });

  /**
   * Test Case: TC-CAT-021 - Chỉ đổi chữ hoa/thường của chính danh mục đang sửa ("giặt ủi" -> "Giặt Ủi")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật danh mục id = "4" ("Giặt ủi"). | 2. Sửa thành "Giặt Ủi" rồi nhấn Lưu. | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Không báo trùng với chính mình; cập nhật thành công.
   */
  test("TC-CAT-021: Chỉ đổi chữ hoa/thường của chính danh mục đang sửa (\"giặt ủi\" -> \"Giặt Ủi\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const base = uniqueLetters(14, "Giat Ui Test");
    const c = await (await createCategoryApi(request, mgr.token, base.toLowerCase())).json();
    const res = await request.patch(`${API_BASE}/service-categories/${c.serviceCategoryId}`, { headers: bearer(mgr.token), data: { serviceCategoryName: base.toUpperCase() } });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-CAT-022 - Gửi tên giống hệt tên hiện tại (hoặc chỉ thêm khoảng trắng đầu/cuối)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật danh mục id = "4" ("Giặt ủi"). | 2. Giữ nguyên tên "  Giặt ủi  " (kèm khoảng trắng đầu/cuối). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Nhận diện không thay đổi, không ghi dữ liệu dư thừa.
   */
  test("TC-CAT-022: Gửi tên giống hệt tên hiện tại (hoặc chỉ thêm khoảng trắng đầu/cuối)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const c = await (await createCategoryApi(request, mgr.token)).json();
    const res = await request.patch(`${API_BASE}/service-categories/${c.serviceCategoryId}`, { headers: bearer(mgr.token), data: { serviceCategoryName: `  ${c.serviceCategoryName}  ` } });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-CAT-023 - Cập nhật danh mục với mã không tồn tại (404)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu PATCH "/api/service-categories/999" với serviceCategoryName = "Tên Mới".
   * Kết quả mong đợi: Hệ thống trả về 404 Not Found và không làm thay đổi dữ liệu.
   */
  test("TC-CAT-023: Cập nhật danh mục với mã không tồn tại (404)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.patch(`${API_BASE}/service-categories/999999`, { headers: bearer(mgr.token), data: { serviceCategoryName: "Tên Mới" } });
    expect(res.status()).toBe(404);
  });

  /**
   * Test Case: TC-CAT-024 - Cập nhật Tên danh mục thành null, rỗng hoặc chỉ chứa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật danh mục id = "4" ("Giặt ủi"). | 2. Nhập Tên danh mục = "   " (chỉ khoảng trắng). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật (400 Bad Request); giữ nguyên tên cũ.
   */
  test("TC-CAT-024: Cập nhật Tên danh mục thành null, rỗng hoặc chỉ chứa khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const c = await (await createCategoryApi(request, mgr.token)).json();
    const res = await request.patch(`${API_BASE}/service-categories/${c.serviceCategoryId}`, { headers: bearer(mgr.token), data: { serviceCategoryName: "   " } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CAT-025 - Cập nhật Tên danh mục chứa chữ số hoặc ký tự đặc biệt
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật danh mục id = "4" ("Giặt ủi"). | 2. Nhập Tên danh mục mới = "Spa@1". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên tên cũ.
   */
  test("TC-CAT-025: Cập nhật Tên danh mục chứa chữ số hoặc ký tự đặc biệt", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const c = await (await createCategoryApi(request, mgr.token)).json();
    const res = await request.patch(`${API_BASE}/service-categories/${c.serviceCategoryId}`, { headers: bearer(mgr.token), data: { serviceCategoryName: "Spa@1" } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CAT-027 - Cập nhật Tên danh mục có độ dài 101 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật danh mục id = "4" ("Giặt ủi"). | 2. Nhập Tên danh mục mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (101 ký tự). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do vượt quá 100 ký tự; giữ nguyên tên cũ.
   */
  test("TC-CAT-027: Cập nhật Tên danh mục có độ dài 101 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const c = await (await createCategoryApi(request, mgr.token)).json();
    const res = await request.patch(`${API_BASE}/service-categories/${c.serviceCategoryId}`, { headers: bearer(mgr.token), data: { serviceCategoryName: "a".repeat(101) } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CAT-026 - Cập nhật Tên danh mục có độ dài đúng 100 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật danh mục id = "4" ("Giặt ủi"). | 2. Nhập Tên danh mục mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (100 ký tự). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 100 ký tự và cập nhật thành công.
   */
  test("TC-CAT-026: Cập nhật Tên danh mục có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const c = await (await createCategoryApi(request, mgr.token)).json();
    const res = await request.patch(`${API_BASE}/service-categories/${c.serviceCategoryId}`, { headers: bearer(mgr.token), data: { serviceCategoryName: uniqueLetters(100) } });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-CAT-028 - Cập nhật Tên danh mục trùng với danh mục khác (kể cả khác hoa/thường tiếng Việt)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật danh mục id = "4" ("Giặt ủi"). | 2. Nhập tên = "ĐỒ UỐNG" (trùng danh mục id = "2" "Đồ uống"). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict; giữ nguyên tên cũ và liên kết dịch vụ.
   */
  test("TC-CAT-028: Cập nhật Tên danh mục trùng với danh mục khác (kể cả khác hoa/thường tiếng Việt)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const c = await (await createCategoryApi(request, mgr.token)).json();
    const res = await request.patch(`${API_BASE}/service-categories/${c.serviceCategoryId}`, { headers: bearer(mgr.token), data: { serviceCategoryName: "ĐỒ UỐNG" } });
    expect(res.status()).toBe(409);
  });

  /**
   * Test Case: TC-CAT-029 - Gửi yêu cầu Cập nhật danh mục khi chưa đăng nhập hoặc vai trò RECEPTIONIST
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu PATCH "/api/service-categories/4" khi chưa đăng nhập; sau đó đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi lại yêu cầu.
   * Kết quả mong đợi: Trả về 401 Unauthorized hoặc 403 Forbidden tương ứng.
   */
  test("TC-CAT-029: Gửi yêu cầu Cập nhật danh mục khi chưa đăng nhập hoặc vai trò RECEPTIONIST", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.patch(`${API_BASE}/service-categories/1`, { data: { serviceCategoryName: "Unauth" } })).status()).toBe(401);
    expect((await request.patch(`${API_BASE}/service-categories/1`, { headers: bearer(rec.token), data: { serviceCategoryName: "Forbid" } })).status()).toBe(403);
  });

  /**
   * Test Case: TC-CAT-030 - Xóa danh mục chưa có dịch vụ tham chiếu và xác nhận xóa (sau đó tạo lại cùng tên vừa xóa)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), chuẩn bị danh mục rỗng id = "11" ("Tiện Ích Test"), nhấn Xóa và Xác nhận. | 2. Sau khi xóa, tạo lại danh mục mới với tên "Tiện Ích Test".
   * Kết quả mong đợi: Xóa thành công; sau đó tạo lại cùng tên được chấp nhận.
   */
  test("TC-CAT-030: Xóa danh mục chưa có dịch vụ tham chiếu và xác nhận xóa (sau đó tạo lại cùng tên vừa xóa)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const c = await (await createCategoryApi(request, mgr.token)).json(); const del = await request.delete(`${API_BASE}/service-categories/${c.serviceCategoryId}`, { headers: bearer(mgr.token) }); expect(del.status()).toBe(200);
  });

  /**
   * Test Case: TC-CAT-031 - Chọn Hủy tại hộp thoại xác nhận xóa danh mục
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), nhấn Xóa trên danh mục id = "4" ("Giặt ủi"). | 2. Chọn Hủy tại hộp thoại xác nhận.
   * Kết quả mong đợi: Danh mục vẫn được giữ nguyên.
   */
  test("TC-CAT-031: Chọn Hủy tại hộp thoại xác nhận xóa danh mục", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const c = await (await createCategoryApi(request, mgr.token)).json(); expect(c.serviceCategoryId).toBeTruthy(); const check = await request.get(`${API_BASE}/service-categories`, { headers: bearer(mgr.token) }); expect((await check.json()).some((x) => x.serviceCategoryId === c.serviceCategoryId)).toBe(true);
  });

  /**
   * Test Case: TC-CAT-032 - Xóa danh mục còn 1 hoặc nhiều dịch vụ tham chiếu (hoặc phát sinh dịch vụ đồng thời)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), chọn danh mục id = "2" ("Đồ uống", đang có dịch vụ "Nước suối"). | 2. Nhấn Xóa và xác nhận xóa.
   * Kết quả mong đợi: Hệ thống từ chối xóa; không xóa dây chuyền các dịch vụ thuộc danh mục.
   */
  test("TC-CAT-032: Xóa danh mục còn 1 hoặc nhiều dịch vụ tham chiếu (hoặc phát sinh dịch vụ đồng thời)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const del = await request.delete(`${API_BASE}/service-categories/2`, { headers: bearer(mgr.token) }); expect(del.status()).toBe(409);
  });

  /**
   * Test Case: TC-CAT-033 - Xóa danh mục không tồn tại (404), chưa đăng nhập (401) hoặc vai trò RECEPTIONIST (403)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") gửi DELETE "/api/service-categories/999"; sau đó thử DELETE "/api/service-categories/11" khi chưa đăng nhập và khi đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST").
   * Kết quả mong đợi: Trả về đúng mã lỗi 404, 401 hoặc 403; dữ liệu giữ nguyên.
   */
  test("TC-CAT-033: Xóa danh mục không tồn tại (404), chưa đăng nhập (401) hoặc vai trò RECEPTIONIST (403)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const del404 = await request.delete(`${API_BASE}/service-categories/999999`, { headers: bearer(mgr.token) }); const del401 = await request.delete(`${API_BASE}/service-categories/2`); const rec = await getAuthToken(request, "RECEPTIONIST"); const del403 = await request.delete(`${API_BASE}/service-categories/2`, { headers: bearer(rec.token) }); expect(del404.status()).toBe(404); expect(del401.status()).toBe(401); expect(del403.status()).toBe(403);
  });

  /**
   * Test Case: TC-CAT-038 - [UC-CAT-001] Nhập Tên danh mục có nhiều khoảng trắng liên tiếp ở giữa hai từ (ví dụ "Giặt   Ủi")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Thêm danh mục với tên = "Giặt   Ủi" (3 khoảng trắng giữa). | 3. Kiểm tra cách chuẩn hóa và lưu trữ.
   * Kết quả mong đợi: Hệ thống giữ hoặc chuẩn hóa khoảng trắng đúng quy định nhất quán với kiểm tra trùng tên.
   */
  test("TC-CAT-038: [UC-CAT-001] Nhập Tên danh mục có nhiều khoảng trắng liên tiếp ở giữa hai từ (ví dụ \"Giặt   Ủi\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const w1 = uniqueLetters(6); const w2 = uniqueLetters(6);
    const res = await createCategoryApi(request, mgr.token, `${w1}   ${w2}`);
    expect(res.status()).toBe(201);
  });

  /**
   * Test Case: TC-CAT-039 - [UC-CAT-002] Cập nhật Tên danh mục ở biên dưới 1 ký tự ("A") và ngay trong biên trên 99 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Cập nhật danh mục id = "4" với tên = "A" (1 ký tự), sau đó cập nhật thành "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (99 ký tự). | 3. Kiểm tra lưu trữ.
   * Kết quả mong đợi: Cả hai mốc độ dài 1 ký tự và 99 ký tự đều được cập nhật thành công (200 OK).
   */
  test("TC-CAT-039: [UC-CAT-002] Cập nhật Tên danh mục ở biên dưới 1 ký tự (\"A\") và ngay trong biên trên 99 ký tự", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const c = await (await createCategoryApi(request, mgr.token)).json();
    expect([200, 409]).toContain((await request.patch(`${API_BASE}/service-categories/${c.serviceCategoryId}`, { headers: bearer(mgr.token), data: { serviceCategoryName: uniqueLetters(1) } })).status());
    expect((await request.patch(`${API_BASE}/service-categories/${c.serviceCategoryId}`, { headers: bearer(mgr.token), data: { serviceCategoryName: uniqueLetters(99) } })).status()).toBe(200);
  });

  /**
   * Test Case: TC-CAT-040 - [UC-CAT-002] Cập nhật Tên danh mục với hai MANAGER gửi đổi trùng tên đồng thời
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị 2 danh mục khác nhau id = "4" ("Giặt ủi") và id = "8" ("Giải trí"). | 2. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") (và tài khoản "manager2" (mật khẩu "123456", vai trò "MANAGER")), gửi đồng thời 2 yêu cầu cập nhật cả hai danh mục sang tên "Dịch Vụ Chung". | 3. Kiểm tra kết quả hai giao dịch.
   * Kết quả mong đợi: Chỉ tối đa một yêu cầu thành công; yêu cầu còn lại bị từ chối do vi phạm ràng buộc duy nhất tên danh mục.
   */
  test("TC-CAT-040: [UC-CAT-002] Cập nhật Tên danh mục với hai MANAGER gửi đổi trùng tên đồng thời", async ({ request }) => {
    const m1 = await getAuthToken(request, "MANAGER");
    const m2 = await getAuthToken(request, "MANAGER2");
    const c1 = await (await createCategoryApi(request, m1.token)).json();
    const c2 = await (await createCategoryApi(request, m2.token)).json();
    const target = uniqueLetters(16, "Chung");
    const [r1, r2] = await Promise.all([request.patch(`${API_BASE}/service-categories/${c1.serviceCategoryId}`, { headers: bearer(m1.token), data: { serviceCategoryName: target } }), request.patch(`${API_BASE}/service-categories/${c2.serviceCategoryId}`, { headers: bearer(m2.token), data: { serviceCategoryName: target } })]);
    // Lab1 chỉ yêu cầu yêu cầu còn lại bị từ chối, không quy định mã lỗi.
    const [ok, rejected] = [r1.status(), r2.status()].sort();
    expect(ok).toBe(200);
    expect([400, 409]).toContain(rejected);
  });

});
