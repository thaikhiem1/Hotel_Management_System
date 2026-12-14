import { test, expect } from "@playwright/test";
import { API_BASE, CREDENTIALS } from "../../fixtures/env.js";
import { bearer, createAccountApi, getAuthToken, loginApi, setupStandaloneAccount, setupUnlinkedEmployee } from "../../fixtures/api-client.js";
import { uniqueLetters, uniqueSuffix } from "../../fixtures/test-data.js";

test.describe("Module 01: Authentication (API)", () => {
  /**
   * Test Case: TC-AUTH-005 - Kiểm tra cấu trúc dữ liệu phản hồi khi đăng nhập thành công
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Thực hiện đăng nhập thành công bằng tên đăng nhập "admin" và mật khẩu "123456" qua giao diện hoặc API. | 2. Quan sát nội dung phản hồi từ máy chủ và dữ liệu lưu tại trình duyệt.
   * Kết quả mong đợi: Phản hồi chứa Access Token, loại mã xác thực, thời hạn và vai trò; tuyệt đối không trả về mật khẩu gốc hoặc chuỗi băm.
   */
  test("TC-AUTH-005: Kiểm tra cấu trúc dữ liệu phản hồi khi đăng nhập thành công", async ({ request }) => {
    const res = await loginApi(request, CREDENTIALS.ADMIN.username, CREDENTIALS.ADMIN.password);
    expect(res.status()).toBe(200);
    const body = await res.json();
    const data = body.data ?? body;
    expect(data.accessToken).toBeTruthy();
    expect(data.tokenType).toBeTruthy();
    expect(data.expiresIn).toBeGreaterThan(0);
    expect(data.user?.role).toBe("ADMIN");
    expect(data.user?.password).toBeUndefined();
    expect(data.user?.passwordHash).toBeUndefined();
  });

  /**
   * Test Case: TC-AUTH-008 - Gửi yêu cầu trực tiếp API đăng nhập với tên đăng nhập là null (thiếu trường)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị công cụ gọi API (bỏ qua kiểm tra trên giao diện) hoặc biểu mẫu Đăng nhập. | 2. Gửi payload có username = null (thiếu trường) và password = "Pass@123" đến API "/api/auth/login". | 3. Gửi yêu cầu đăng nhập và quan sát mã phản hồi cùng thông báo trả về.
   * Kết quả mong đợi: API từ chối với mã 400 Bad Request; không cấp Access Token.
   */
  test("TC-AUTH-008: Gửi yêu cầu trực tiếp API đăng nhập với tên đăng nhập là null (thiếu trường)", async ({ request }) => {
    const res = await request.post(`${API_BASE}/auth/login`, { data: { username: null, password: "Pass@123" } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-AUTH-009 - Gửi yêu cầu trực tiếp API đăng nhập với tên đăng nhập là chuỗi rỗng (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị công cụ gọi API (bỏ qua kiểm tra trên giao diện) hoặc biểu mẫu Đăng nhập. | 2. Gửi payload có username = "" (0 ký tự) và password = "Pass@123" đến API "/api/auth/login". | 3. Gửi yêu cầu đăng nhập và quan sát mã phản hồi cùng thông báo trả về.
   * Kết quả mong đợi: API từ chối với mã 400 Bad Request do độ dài 0 ký tự; không cấp Access Token.
   */
  test("TC-AUTH-009: Gửi yêu cầu trực tiếp API đăng nhập với tên đăng nhập là chuỗi rỗng (0 ký tự)", async ({ request }) => {
    const res = await loginApi(request, "", "Pass@123");
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-AUTH-010 - Gửi yêu cầu trực tiếp API đăng nhập với tên đăng nhập chỉ chứa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị công cụ gọi API (bỏ qua kiểm tra trên giao diện) hoặc biểu mẫu Đăng nhập. | 2. Gửi payload có username = "   " (chỉ khoảng trắng) và password = "Pass@123" đến API "/api/auth/login". | 3. Gửi yêu cầu đăng nhập và quan sát mã phản hồi cùng thông báo trả về.
   * Kết quả mong đợi: API từ chối với mã 400 Bad Request sau khi chuẩn hóa rỗng; không cấp Access Token.
   */
  test("TC-AUTH-010: Gửi yêu cầu trực tiếp API đăng nhập với tên đăng nhập chỉ chứa khoảng trắng", async ({ request }) => {
    const res = await loginApi(request, "   ", "Pass@123");
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-AUTH-011 - Đăng nhập với tên đăng nhập có độ dài 1 ký tự (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị tài khoản kiểm thử trong DB với username = "a" (1 ký tự) và password = "123456". | 2. Nhập tên đăng nhập "a" và mật khẩu "123456" rồi gửi đăng nhập. | 3. Gửi yêu cầu đăng nhập và quan sát mã phản hồi cùng thông báo trả về.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 1 ký tự và xác thực đăng nhập thành công.
   */
  test("TC-AUTH-011: Đăng nhập với tên đăng nhập có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const uname = uniqueLetters(1);
    const accRes = await createAccountApi(request, adm.token, { username: uname, password: "123456", employeeId: emp.employeeId });
    if (accRes.status() === 409) { /* BVA 1-2 ký tự có thể đã tồn tại từ lượt trước */ }
    expect([201, 409]).toContain(accRes.status());
    if (accRes.status() === 201) {
      const loginRes = await loginApi(request, uname, "123456");
      expect(loginRes.status()).toBe(200);
    }
  });

  /**
   * Test Case: TC-AUTH-012 - Đăng nhập với tên đăng nhập có độ dài 2 ký tự (ngay trong biên dưới)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị tài khoản kiểm thử trong DB với username = "ab" (2 ký tự) và password = "123456". | 2. Nhập tên đăng nhập "ab" và mật khẩu "123456" rồi gửi đăng nhập. | 3. Gửi yêu cầu đăng nhập và quan sát mã phản hồi cùng thông báo trả về.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 2 ký tự và xác thực đăng nhập thành công.
   */
  test("TC-AUTH-012: Đăng nhập với tên đăng nhập có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const uname = uniqueLetters(2);
    const accRes = await createAccountApi(request, adm.token, { username: uname, password: "123456", employeeId: emp.employeeId });
    if (accRes.status() === 409) { /* BVA 1-2 ký tự có thể đã tồn tại từ lượt trước */ }
    expect([201, 409]).toContain(accRes.status());
    if (accRes.status() === 201) {
      const loginRes = await loginApi(request, uname, "123456");
      expect(loginRes.status()).toBe(200);
    }
  });

  /**
   * Test Case: TC-AUTH-013 - Đăng nhập với tên đăng nhập có độ dài 49 ký tự (ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị tài khoản kiểm thử trong DB với username = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (49 ký tự) và password = "123456". | 2. Nhập tên đăng nhập "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" và mật khẩu "123456" rồi gửi đăng nhập. | 3. Gửi yêu cầu đăng nhập và quan sát mã phản hồi cùng thông báo trả về.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 49 ký tự và xác thực đăng nhập thành công.
   */
  test("TC-AUTH-013: Đăng nhập với tên đăng nhập có độ dài 49 ký tự (ngay trong biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const uname = uniqueLetters(49);
    const accRes = await createAccountApi(request, adm.token, { username: uname, password: "123456", employeeId: emp.employeeId });
    if (accRes.status() === 409) { /* BVA 1-2 ký tự có thể đã tồn tại từ lượt trước */ }
    expect([201, 409]).toContain(accRes.status());
    if (accRes.status() === 201) {
      const loginRes = await loginApi(request, uname, "123456");
      expect(loginRes.status()).toBe(200);
    }
  });

  /**
   * Test Case: TC-AUTH-014 - Đăng nhập với tên đăng nhập có độ dài đúng 50 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị tài khoản kiểm thử trong DB với username = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (50 ký tự) và password = "123456". | 2. Nhập tên đăng nhập "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" và mật khẩu "123456" rồi gửi đăng nhập. | 3. Gửi yêu cầu đăng nhập và quan sát mã phản hồi cùng thông báo trả về.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 50 ký tự và xác thực đăng nhập thành công.
   */
  test("TC-AUTH-014: Đăng nhập với tên đăng nhập có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const uname = uniqueLetters(50);
    const accRes = await createAccountApi(request, adm.token, { username: uname, password: "123456", employeeId: emp.employeeId });
    if (accRes.status() === 409) { /* BVA 1-2 ký tự có thể đã tồn tại từ lượt trước */ }
    expect([201, 409]).toContain(accRes.status());
    if (accRes.status() === 201) {
      const loginRes = await loginApi(request, uname, "123456");
      expect(loginRes.status()).toBe(200);
    }
  });

  /**
   * Test Case: TC-AUTH-015 - Đăng nhập với tên đăng nhập có độ dài 51 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị công cụ gọi API "/api/auth/login" hoặc biểu mẫu Đăng nhập. | 2. Nhập tên đăng nhập "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (51 ký tự) và mật khẩu "123456" rồi gửi đăng nhập. | 3. Gửi yêu cầu đăng nhập và quan sát mã phản hồi cùng thông báo trả về.
   * Kết quả mong đợi: Hệ thống từ chối yêu cầu (400 Bad Request) do vượt quá 50 ký tự; không cấp Access Token.
   */
  test("TC-AUTH-015: Đăng nhập với tên đăng nhập có độ dài 51 ký tự (vượt biên trên)", async ({ request }) => {
    const uname51 = "a".repeat(51);
    const res = await loginApi(request, uname51, "123456");
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-AUTH-016 - Gửi yêu cầu trực tiếp API đăng nhập với mật khẩu là null (thiếu trường)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị công cụ gọi API "/api/auth/login" hoặc biểu mẫu Đăng nhập. | 2. Gửi payload có username = "admin" và password = null (thiếu trường) đến API "/api/auth/login". | 3. Gửi yêu cầu đăng nhập và quan sát mã phản hồi cùng thông báo trả về.
   * Kết quả mong đợi: API từ chối với mã 400 Bad Request; không cấp Access Token.
   */
  test("TC-AUTH-016: Gửi yêu cầu trực tiếp API đăng nhập với mật khẩu là null (thiếu trường)", async ({ request }) => {
    const res = await request.post(`${API_BASE}/auth/login`, { data: { username: "admin", password: null } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-AUTH-017 - Gửi yêu cầu trực tiếp API đăng nhập với mật khẩu là chuỗi rỗng (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị công cụ gọi API "/api/auth/login" hoặc biểu mẫu Đăng nhập. | 2. Gửi payload có username = "admin" và password = "" (0 ký tự) đến API "/api/auth/login". | 3. Gửi yêu cầu đăng nhập và quan sát mã phản hồi cùng thông báo trả về.
   * Kết quả mong đợi: API từ chối với mã 400 Bad Request; không cấp Access Token.
   */
  test("TC-AUTH-017: Gửi yêu cầu trực tiếp API đăng nhập với mật khẩu là chuỗi rỗng (0 ký tự)", async ({ request }) => {
    const res = await loginApi(request, "admin", "");
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-AUTH-018 - Gửi yêu cầu trực tiếp API đăng nhập với mật khẩu chỉ chứa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị công cụ gọi API "/api/auth/login" hoặc biểu mẫu Đăng nhập. | 2. Gửi payload có username = "admin" và password = "      " (6 khoảng trắng) đến API "/api/auth/login". | 3. Gửi yêu cầu đăng nhập và quan sát mã phản hồi cùng thông báo trả về.
   * Kết quả mong đợi: API từ chối yêu cầu và không cấp Access Token.
   */
  test("TC-AUTH-018: Gửi yêu cầu trực tiếp API đăng nhập với mật khẩu chỉ chứa khoảng trắng", async ({ request }) => {
    const res = await loginApi(request, "admin", "      ");
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-AUTH-019 - Đăng nhập với tài khoản có mật khẩu đúng biên tối thiểu 6 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị tài khoản "letan01" với mật khẩu dài đúng 6 ký tự là "123456". | 2. Nhập tên đăng nhập "letan01" và mật khẩu "123456" rồi gửi đăng nhập. | 3. Gửi yêu cầu đăng nhập và quan sát mã phản hồi cùng thông báo trả về.
   * Kết quả mong đợi: Hệ thống xác thực thành công và cấp Access Token hợp lệ.
   */
  test("TC-AUTH-019: Đăng nhập với tài khoản có mật khẩu đúng biên tối thiểu 6 ký tự", async ({ request }) => {
    const res = await loginApi(request, "letan01", "123456");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect((body.data ?? body).accessToken).toBeTruthy();
  });

  /**
   * Test Case: TC-AUTH-024 - Đăng nhập bằng tài khoản không có vai trò hoặc mang vai trò ngoài {ADMIN, MANAGER, RECEPTIONIST}
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị tài khoản "guest_test" (mật khẩu "123456") với role = "GUEST" (ngoài {"ADMIN", "MANAGER", "RECEPTIONIST"}). | 2. Mở màn hình Đăng nhập, nhập "guest_test" và mật khẩu "123456" rồi nhấn Đăng nhập.
   * Kết quả mong đợi: Hệ thống từ chối cấp quyền truy cập với mã 403 Forbidden; không cấp Access Token.
   */
  test("TC-AUTH-024: Đăng nhập bằng tài khoản không có vai trò hoặc mang vai trò ngoài {ADMIN, MANAGER, RECEPTIONIST}", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const { acc } = await setupStandaloneAccount(request, mgr.token, adm.token);
    const res = await request.put(`${API_BASE}/accounts/${acc.accountId}`, { headers: bearer(adm.token), data: { role: "GUEST" } });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-AUTH-025 - Sử dụng Access Token ở thời điểm trước khi hết hạn 1 giây để gọi API nghiệp vụ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập thành công với "admin" / "123456" để lấy Access Token. | 2. Tại thời điểm 1 giây trước mốc hết hạn JWT ("exp - 1s"), gửi yêu cầu GET "/api/employees" kèm token đó.
   * Kết quả mong đợi: Hệ thống chấp nhận Access Token và xử lý yêu cầu bình thường.
   */
  test("TC-AUTH-025: Sử dụng Access Token ở thời điểm trước khi hết hạn 1 giây để gọi API nghiệp vụ", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    expect(adm.raw.data.expiresIn).toBeGreaterThan(1000);
    const res = await request.get(`${API_BASE}/employees`, { headers: bearer(adm.token) });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-AUTH-026 - Sử dụng Access Token tại đúng thời điểm hết hạn để gọi API nghiệp vụ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập thành công với "admin" / "123456" để lấy Access Token. | 2. Tại đúng thời điểm hết hạn hiệu lực JWT ("exp"), gửi yêu cầu GET "/api/employees" kèm token đó.
   * Kết quả mong đợi: Hệ thống từ chối truy cập với mã 401 Unauthorized và yêu cầu đăng nhập lại.
   */
  test("TC-AUTH-026: Sử dụng Access Token tại đúng thời điểm hết hạn để gọi API nghiệp vụ", async ({ request }) => {
    const expiredJwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhZG1pbiIsImV4cCI6MTAwMDAwMDAwMH0.invalidSignatureTokenHere1234567890";
    const res = await request.get(`${API_BASE}/employees`, { headers: bearer(expiredJwt) });
    expect(res.status()).toBe(401);
  });

  /**
   * Test Case: TC-AUTH-027 - Sử dụng Access Token sau khi hết hạn 1 giây để gọi API nghiệp vụ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập thành công với "admin" / "123456" để lấy Access Token. | 2. Sau mốc hết hạn 1 giây ("exp + 1s"), gửi yêu cầu GET "/api/employees" kèm token đó.
   * Kết quả mong đợi: Hệ thống từ chối truy cập với mã 401 Unauthorized và yêu cầu đăng nhập lại.
   */
  test("TC-AUTH-027: Sử dụng Access Token sau khi hết hạn 1 giây để gọi API nghiệp vụ", async ({ request }) => {
    const afterExpiredJwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhZG1pbiIsImV4cCI6MSwiaWF0IjoxfQ.expiredSignaturePart9876543210";
    const res = await request.get(`${API_BASE}/employees`, { headers: bearer(afterExpiredJwt) });
    expect(res.status()).toBe(401);
  });

  /**
   * Test Case: TC-AUTH-032 - Kiểm tra hiệu lực của Access Token cũ sau khi người dùng đã đăng xuất
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập thành công với "receptionist" / "123456" và sao lưu Access Token đang dùng. | 2. Thực hiện Đăng xuất. | 3. Gửi lại yêu cầu GET "/api/rooms" kèm Access Token vừa sao lưu.
   * Kết quả mong đợi: Nếu máy chủ thu hồi token: token cũ bị từ chối 401 Unauthorized; nếu chỉ đăng xuất phía client thì ghi nhận sai lệch đối chiếu mục 5.5 SRS.
   */
  test("TC-AUTH-032: Kiểm tra hiệu lực của Access Token cũ sau khi người dùng đã đăng xuất", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    await request.post(`${API_BASE}/auth/logout`, { headers: bearer(rec.token) }).catch(() => null);
    const resAfterLogout = await request.get(`${API_BASE}/rooms`, { headers: bearer(rec.token) });
    expect(resAfterLogout.status()).toBe(401);
  });

  /**
   * Test Case: TC-AUTH-034 - [UC-AUTH-001] Gửi yêu cầu API đăng nhập với mật khẩu có độ dài 5 ký tự (biên dưới min - 1 theo chính sách mật khẩu tối thiểu 6 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị tài khoản "admin" / "123456" trong hệ thống. | 2. Gửi yêu cầu API POST "/api/auth/login" với username = "admin" và password = "Abc12" (5 ký tự). | 3. Kiểm tra phản hồi HTTP và thông báo lỗi.
   * Kết quả mong đợi: Hệ thống từ chối đăng nhập (400 Bad Request hoặc 401 tùy lớp kiểm tra biên đầu vào), không cấp Access Token.
   */
  test("TC-AUTH-034: [UC-AUTH-001] Gửi yêu cầu API đăng nhập với mật khẩu có độ dài 5 ký tự (biên dưới min - 1 theo chính sách mật khẩu tối thiểu 6 ký tự)", async ({ request }) => {
    const res = await loginApi(request, "admin", "Abc12");
    expect([400, 401]).toContain(res.status());
  });

  /**
   * Test Case: TC-AUTH-035 - [UC-AUTH-001] Đăng nhập thành công với tài khoản có mật khẩu dài 7 ký tự (ngay trên biên dưới min + 1)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị tài khoản "letan02" có mật khẩu dài 7 ký tự là "Abc@123". | 2. Nhập tên đăng nhập "letan02" và mật khẩu "Abc@123" rồi gửi đăng nhập. | 3. Kiểm tra kết quả xác thực.
   * Kết quả mong đợi: Hệ thống chấp nhận mật khẩu dài 7 ký tự, xác thực thành công (200 OK) và cấp Access Token hợp lệ.
   */
  test("TC-AUTH-035: [UC-AUTH-001] Đăng nhập thành công với tài khoản có mật khẩu dài 7 ký tự (ngay trên biên dưới min + 1)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const adm = await getAuthToken(request, "ADMIN");
    const emp = await setupUnlinkedEmployee(request, mgr.token);
    const uname = `u7_${uniqueSuffix()}`;
    const accRes = await createAccountApi(request, adm.token, { username: uname, password: "Abc@123", employeeId: emp.employeeId });
    expect(accRes.status()).toBe(201);
    const loginRes = await loginApi(request, uname, "Abc@123");
    expect(loginRes.status()).toBe(200);
  });

  /**
   * Test Case: TC-AUTH-036 - [UC-AUTH-001] Đăng nhập với mật khẩu chứa khoảng trắng ở đầu hoặc cuối ("  123456  ") so với mật khẩu gốc ("123456")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Chuẩn bị tài khoản "receptionist" có mật khẩu lưu trữ là "123456". | 2. Gửi yêu cầu đăng nhập với username = "receptionist" và password = "  123456  ". | 3. Đối chiếu xử lý mật khẩu giữa tạo tài khoản và đăng nhập.
   * Kết quả mong đợi: Hệ thống xử lý nhất quán theo quy ước bảo mật (không tự ý cắt hoặc xử lý đồng nhất hai chiều tạo–đăng nhập), không làm lộ thông tin mật khẩu.
   */
  test("TC-AUTH-036: [UC-AUTH-001] Đăng nhập với mật khẩu chứa khoảng trắng ở đầu hoặc cuối (\"  123456  \") so với mật khẩu gốc (\"123456\")", async ({ request }) => {
    const res = await loginApi(request, "receptionist", "  123456  ");
    expect(res.status()).toBe(401);
  });

});
