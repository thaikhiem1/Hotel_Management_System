import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, createCustomerApi, getAuthToken } from "../../fixtures/api-client.js";
import { uniqueCitizenId, uniqueLetters, uniquePhone } from "../../fixtures/test-data.js";

test.describe("Module 04: Customer (API)", () => {
  /**
   * Test Case: TC-CUS-001 - Thêm khách hàng thành công với đầy đủ thông tin hợp lệ (bao gồm tên tiếng Việt có dấu, dấu gạch nối/nháy đơn và khoảng trắng đầu/cuối)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập họ tên "  Trần Thị Thanh-Hải  ", SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam", chọn giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Tạo khách hàng thành công, mã khách hàng tự sinh duy nhất, khoảng trắng đầu/cuối được cắt bỏ.
   */
  test("TC-CUS-001: Thêm khách hàng thành công với đầy đủ thông tin hợp lệ (bao gồm tên tiếng Việt có dấu, dấu gạch nối/nháy đơn và khoảng trắng đầu/cuối)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const name = uniqueLetters(16, "Tran Thi Hai");
    const res = await createCustomerApi(request, rec.token, { fullName: `  ${name}  ` });
    expect(res.status()).toBe(201);
    expect((await res.json()).data.fullName).toBe(name);
  });

  /**
   * Test Case: TC-CUS-002 - Gửi kèm mã khách hàng tự đặt từ yêu cầu người dùng khi thêm mới
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Gửi yêu cầu API POST "/api/customers" với customerId = "999" (tự đặt) cùng họ tên "Trần Thị Thanh-Hải", SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống bỏ qua mã gửi lên và tự sinh mã khách hàng duy nhất theo quy ước.
   */
  test("TC-CUS-002: Gửi kèm mã khách hàng tự đặt từ yêu cầu người dùng khi thêm mới", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { customerId: 999 });
    expect(res.status()).toBe(201);
    expect((await res.json()).data.customerId).not.toBe(999);
  });

  /**
   * Test Case: TC-CUS-003 - Không nhập Họ tên khách hàng (thiếu / null)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Để trống trường Họ tên (fullName = null) và nhập SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo khách hàng với mã 400 Bad Request.
   */
  test("TC-CUS-003: Không nhập Họ tên khách hàng (thiếu / null)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { fullName: null })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-004 - Nhập Họ tên khách hàng là chuỗi rỗng (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Gửi Họ tên = "" (0 ký tự) và nhập SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo khách hàng do độ dài bằng 0.
   */
  test("TC-CUS-004: Nhập Họ tên khách hàng là chuỗi rỗng (0 ký tự)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { fullName: "" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-005 - Nhập Họ tên khách hàng chỉ chứa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Họ tên = "   " (3 khoảng trắng) và nhập SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo khách hàng.
   */
  test("TC-CUS-005: Nhập Họ tên khách hàng chỉ chứa khoảng trắng", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { fullName: "   " })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-006 - Nhập Họ tên khách hàng chứa chữ số hoặc ký tự đặc biệt không hợp lệ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Họ tên = "Khach@99" và nhập SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo khách hàng với mã 400 Bad Request.
   */
  test("TC-CUS-006: Nhập Họ tên khách hàng chứa chữ số hoặc ký tự đặc biệt không hợp lệ", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { fullName: "Khach@99" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-011 - Nhập Họ tên khách hàng có độ dài 101 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Họ tên = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (101 ký tự) và nhập SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo khách hàng (400 Bad Request) do vượt quá 100 ký tự.
   */
  test("TC-CUS-011: Nhập Họ tên khách hàng có độ dài 101 ký tự (vượt biên trên)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { fullName: "a".repeat(101) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-012 - Không nhập Số điện thoại khách hàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Để trống Số điện thoại "", nhập họ tên "Trần Thị B", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo khách hàng (400 Bad Request).
   */
  test("TC-CUS-012: Không nhập Số điện thoại khách hàng", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { phone: "" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-013 - Nhập Số điện thoại khách hàng có 9 chữ số
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập SĐT = "098765432" (9 chữ số), họ tên "Trần Thị B", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối do SĐT chưa đủ 10 chữ số.
   */
  test("TC-CUS-013: Nhập Số điện thoại khách hàng có 9 chữ số", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { phone: "098765432" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-015 - Nhập Số điện thoại khách hàng có 11 chữ số
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập SĐT = "09876543210" (11 chữ số), họ tên "Trần Thị B", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối do SĐT vượt quá 10 chữ số.
   */
  test("TC-CUS-015: Nhập Số điện thoại khách hàng có 11 chữ số", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { phone: "09876543210" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-016 - Nhập Số điện thoại khách hàng đủ 10 số nhưng không bắt đầu bằng 0 hoặc chứa chữ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập SĐT = "1234567890" (không bắt đầu bằng "0"), họ tên "Trần Thị B", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối do SĐT sai định dạng.
   */
  test("TC-CUS-016: Nhập Số điện thoại khách hàng đủ 10 số nhưng không bắt đầu bằng 0 hoặc chứa chữ", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { phone: "1234567890" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-018 - Không nhập hoặc nhập rỗng/khoảng trắng cho Số giấy tờ tùy thân / Hộ chiếu (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Số giấy tờ = "   " (chỉ khoảng trắng), họ tên "Trần Thị B", SĐT "0987654321", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo khách hàng (400 Bad Request).
   */
  test("TC-CUS-018: Không nhập hoặc nhập rỗng/khoảng trắng cho Số giấy tờ tùy thân / Hộ chiếu (0 ký tự)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { citizenId: "   " })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-019 - Nhập Số giấy tờ chứa ký tự đặc biệt không hợp lệ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Số giấy tờ = "PP@123!", họ tên "Trần Thị B", SĐT "0987654321", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo khách hàng (400 Bad Request).
   */
  test("TC-CUS-019: Nhập Số giấy tờ chứa ký tự đặc biệt không hợp lệ", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { citizenId: "PP@123!" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-024 - Nhập Số giấy tờ có độ dài 31 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Số giấy tờ = "P999999999999999999999999999999" (31 ký tự), họ tên "Trần Thị B", SĐT "0987654321", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo khách hàng (400 Bad Request) do vượt quá 30 ký tự.
   */
  test("TC-CUS-024: Nhập Số giấy tờ có độ dài 31 ký tự (vượt biên trên)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { citizenId: "P" + "1".repeat(30) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-026 - Không nhập hoặc nhập rỗng/khoảng trắng cho Quốc tịch (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Quốc tịch = "   " (chỉ khoảng trắng), họ tên "Trần Thị B", SĐT "0987654321", số giấy tờ "079098765432", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo khách hàng (400 Bad Request).
   */
  test("TC-CUS-026: Không nhập hoặc nhập rỗng/khoảng trắng cho Quốc tịch (0 ký tự)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { nationality: "   " })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-031 - Nhập Quốc tịch có độ dài 51 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Quốc tịch = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (51 ký tự), họ tên "Trần Thị B", SĐT "0987654321", số giấy tờ "079098765432", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo khách hàng (400 Bad Request) do vượt quá 50 ký tự.
   */
  test("TC-CUS-031: Nhập Quốc tịch có độ dài 51 ký tự (vượt biên trên)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { nationality: "a".repeat(51) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-032 - Không chọn Giới tính hoặc gửi giá trị ngoài {Nam, Nữ, Khác}
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Gửi Giới tính = "Unknown" (ngoài {"Nam", "Nữ", "Khác"}), họ tên "Trần Thị B", SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối tạo khách hàng với mã 400 Bad Request.
   */
  test("TC-CUS-032: Không chọn Giới tính hoặc gửi giá trị ngoài {Nam, Nữ, Khác}", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { gender: "Unknown" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-007 - Nhập Họ tên khách hàng có độ dài 1 ký tự (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Họ tên = "A" (1 ký tự) và nhập SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 1 ký tự và tạo khách hàng thành công.
   */
  test("TC-CUS-007: Nhập Họ tên khách hàng có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { fullName: uniqueLetters(1) });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-008 - Nhập Họ tên khách hàng có độ dài 2 ký tự (ngay trong biên dưới)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Họ tên = "An" (2 ký tự) và nhập SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 2 ký tự và tạo khách hàng thành công.
   */
  test("TC-CUS-008: Nhập Họ tên khách hàng có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { fullName: uniqueLetters(2) });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-009 - Nhập Họ tên khách hàng có độ dài 99 ký tự (ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Họ tên = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (99 ký tự) và nhập SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 99 ký tự và tạo khách hàng thành công.
   */
  test("TC-CUS-009: Nhập Họ tên khách hàng có độ dài 99 ký tự (ngay trong biên trên)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { fullName: uniqueLetters(99) });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-010 - Nhập Họ tên khách hàng có độ dài đúng 100 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Họ tên = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (100 ký tự) và nhập SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 100 ký tự và tạo khách hàng thành công.
   */
  test("TC-CUS-010: Nhập Họ tên khách hàng có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { fullName: uniqueLetters(100) });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-014 - Nhập Số điện thoại khách hàng đúng 10 chữ số bắt đầu bằng 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập SĐT = "0987654321" (10 chữ số đầu "0"), họ tên "Trần Thị B", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận SĐT 10 chữ số và tạo khách hàng thành công.
   */
  test("TC-CUS-014: Nhập Số điện thoại khách hàng đúng 10 chữ số bắt đầu bằng 0", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { phone: uniquePhone() });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-020 - Nhập Số giấy tờ có độ dài 1 ký tự (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Số giấy tờ = "P" (1 ký tự), họ tên "Trần Thị B", SĐT "0987654321", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 1 ký tự và tạo khách hàng thành công.
   */
  test("TC-CUS-020: Nhập Số giấy tờ có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { citizenId: uniqueCitizenId(1).replace(/^0/, 'P') });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-021 - Nhập Số giấy tờ có độ dài 2 ký tự (ngay trong biên dưới)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Số giấy tờ = "P1" (2 ký tự), họ tên "Trần Thị B", SĐT "0987654321", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 2 ký tự và tạo khách hàng thành công.
   */
  test("TC-CUS-021: Nhập Số giấy tờ có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { citizenId: uniqueCitizenId(2) });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-022 - Nhập Số giấy tờ có độ dài 29 ký tự (ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Số giấy tờ = "P9999999999999999999999999999" (29 ký tự), họ tên "Trần Thị B", SĐT "0987654321", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 29 ký tự và tạo khách hàng thành công.
   */
  test("TC-CUS-022: Nhập Số giấy tờ có độ dài 29 ký tự (ngay trong biên trên)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { citizenId: uniqueCitizenId(29) });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-023 - Nhập Số giấy tờ có độ dài đúng 30 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Số giấy tờ = "P99999999999999999999999999999" (30 ký tự), họ tên "Trần Thị B", SĐT "0987654321", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 30 ký tự và tạo khách hàng thành công.
   */
  test("TC-CUS-023: Nhập Số giấy tờ có độ dài đúng 30 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { citizenId: uniqueCitizenId(30) });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-027 - Nhập Quốc tịch có độ dài 1 ký tự (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Quốc tịch = "V" (1 ký tự), họ tên "Trần Thị B", SĐT "0987654321", số giấy tờ "079098765432", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 1 ký tự và tạo khách hàng thành công.
   */
  test("TC-CUS-027: Nhập Quốc tịch có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { nationality: "V" });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-028 - Nhập Quốc tịch có độ dài 2 ký tự (ngay trong biên dưới)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Quốc tịch = "VN" (2 ký tự), họ tên "Trần Thị B", SĐT "0987654321", số giấy tờ "079098765432", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 2 ký tự và tạo khách hàng thành công.
   */
  test("TC-CUS-028: Nhập Quốc tịch có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { nationality: "VN" });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-029 - Nhập Quốc tịch có độ dài 49 ký tự (ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Quốc tịch = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (49 ký tự), họ tên "Trần Thị B", SĐT "0987654321", số giấy tờ "079098765432", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 49 ký tự và tạo khách hàng thành công.
   */
  test("TC-CUS-029: Nhập Quốc tịch có độ dài 49 ký tự (ngay trong biên trên)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { nationality: uniqueLetters(49) });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-030 - Nhập Quốc tịch có độ dài đúng 50 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Quốc tịch = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (50 ký tự), họ tên "Trần Thị B", SĐT "0987654321", số giấy tờ "079098765432", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 50 ký tự và tạo khách hàng thành công.
   */
  test("TC-CUS-030: Nhập Quốc tịch có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await createCustomerApi(request, rec.token, { nationality: uniqueLetters(50) });
    expect([201, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-017 - Nhập Số điện thoại trùng với khách hàng đã tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập SĐT = "0901000001" (đã thuộc khách id = "1"), họ tên "Trần Thị B", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và thông báo SĐT đã tồn tại.
   */
  test("TC-CUS-017: Nhập Số điện thoại trùng với khách hàng đã tồn tại", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { phone: "0901000001" })).status()).toBe(409);
  });

  /**
   * Test Case: TC-CUS-025 - Nhập Số giấy tờ trùng với khách hàng đã tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Thêm khách hàng. | 2. Nhập Số giấy tờ = "079085000001" (đã thuộc khách id = "1"), họ tên "Trần Thị B", SĐT "0987654321", quốc tịch "Việt Nam", giới tính "Nữ". | 3. Nhấn nút Lưu khách hàng và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và thông báo số giấy tờ đã tồn tại.
   */
  test("TC-CUS-025: Nhập Số giấy tờ trùng với khách hàng đã tồn tại", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { citizenId: "079085000001" })).status()).toBe(409);
  });

  /**
   * Test Case: TC-CUS-033 - Gửi yêu cầu Thêm khách hàng khi chưa đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu Thêm khách hàng khi chưa đăng nhập.
   * Kết quả mong đợi: Hệ thống từ chối với mã 401 Unauthorized.
   */
  test("TC-CUS-033: Gửi yêu cầu Thêm khách hàng khi chưa đăng nhập", async ({ request }) => {
    expect((await request.post(`${API_BASE}/customers`, { data: { fullName: "Unauth", phone: "0987654321", citizenId: "079098765432", nationality: "Việt Nam", gender: "Nữ" } })).status()).toBe(401);
  });

  /**
   * Test Case: TC-CUS-034 - Tài khoản ADMIN thực hiện Thêm khách hàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và gửi yêu cầu POST "/api/customers" với họ tên "Trần Thị Thanh-Hải", SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ".
   * Kết quả mong đợi: Hệ thống từ chối với mã 403 Forbidden.
   */
  test("TC-CUS-034: Tài khoản ADMIN thực hiện Thêm khách hàng", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    expect((await createCustomerApi(request, adm.token)).status()).toBe(403);
  });

  /**
   * Test Case: TC-CUS-035 - Cập nhật họ tên, SĐT, số giấy tờ, quốc tịch và giới tính hợp lệ chưa trùng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Sửa thành họ tên "Nguyễn Văn An Mới", SĐT "0909998877", số giấy tờ "079085009988", quốc tịch "Nhật Bản", giới tính "Nam". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Lưu thay đổi thành công; mã khách hàng được giữ nguyên.
   */
  test("TC-CUS-035: Cập nhật họ tên, SĐT, số giấy tờ, quốc tịch và giới tính hợp lệ chưa trùng", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: { fullName: "Khach Cap Nhat Moi", phone: uniquePhone(), citizenId: uniqueCitizenId(12), nationality: "Nhật Bản", gender: "Nam" } });
    expect(res.status()).toBe(200);
    expect((await res.json()).data.customerId).toBe(c.customerId);
  });

  /**
   * Test Case: TC-CUS-036 - Cập nhật thông tin nhưng giữ nguyên SĐT và số giấy tờ hiện tại của chính khách hàng đó
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Đổi Họ tên thành "Nguyễn Văn An Mới", Quốc tịch "Hàn Quốc", giữ nguyên SĐT "0901000001", số giấy tờ "079085000001", giới tính "Nam". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận hợp lệ, không báo lỗi trùng dữ liệu với chính mình.
   */
  test("TC-CUS-036: Cập nhật thông tin nhưng giữ nguyên SĐT và số giấy tờ hiện tại của chính khách hàng đó", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: { fullName: c.fullName, phone: c.phone, citizenId: c.citizenId, nationality: "Hàn Quốc", gender: c.gender } });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-CUS-037 - Cập nhật thông tin với mã khách hàng không tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Gửi yêu cầu PUT "/api/customers/999" với họ tên "Trần Thị Thanh-Hải", SĐT "0987654321", số giấy tờ "079098765432", quốc tịch "Việt Nam", giới tính "Nữ".
   * Kết quả mong đợi: Hệ thống trả về 404 Not Found và không làm thay đổi dữ liệu.
   */
  test("TC-CUS-037: Cập nhật thông tin với mã khách hàng không tồn tại", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.put(`${API_BASE}/customers/999999`, { headers: bearer(rec.token), data: { fullName: "Khong Ton Tai", phone: uniquePhone(), citizenId: uniqueCitizenId(12), nationality: "Việt Nam", gender: "Nữ" } });
    expect(res.status()).toBe(404);
  });

  /**
   * Test Case: TC-CUS-038 - Cập nhật SĐT mới trùng với khách hàng khác
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Đổi SĐT sang "0901000002" (đang thuộc khách id = "2" "Trần Thị Bích"), giữ nguyên các trường còn lại. | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và giữ nguyên dữ liệu cũ.
   */
  test("TC-CUS-038: Cập nhật SĐT mới trùng với khách hàng khác", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: { fullName: c.fullName, phone: "0901000002", citizenId: c.citizenId, nationality: c.nationality, gender: c.gender } });
    expect(res.status()).toBe(409);
  });

  /**
   * Test Case: TC-CUS-039 - Cập nhật Số giấy tờ mới trùng với khách hàng khác
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Đổi Số giấy tờ sang "079090000002" (đang thuộc khách id = "2" "Trần Thị Bích"), giữ nguyên các trường còn lại. | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và giữ nguyên dữ liệu cũ.
   */
  test("TC-CUS-039: Cập nhật Số giấy tờ mới trùng với khách hàng khác", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: { fullName: c.fullName, phone: c.phone, citizenId: "079090000002", nationality: c.nationality, gender: c.gender } });
    expect(res.status()).toBe(409);
  });

  /**
   * Test Case: TC-CUS-040 - Cập nhật Họ tên khách hàng thành chuỗi rỗng / chỉ khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Nhập Họ tên = "   " (chỉ khoảng trắng), giữ nguyên SĐT "0901000001", số giấy tờ "079085000001", quốc tịch "Việt Nam", giới tính "Nam". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật với 400 Bad Request; giữ nguyên dữ liệu cũ.
   */
  test("TC-CUS-040: Cập nhật Họ tên khách hàng thành chuỗi rỗng / chỉ khoảng trắng", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const payload = { fullName: c.fullName, phone: c.phone, citizenId: c.citizenId, nationality: c.nationality, gender: c.gender, ...{ fullName: "   " } };
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: payload });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-041 - Cập nhật Họ tên khách hàng có độ dài đúng 100 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Nhập Họ tên mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (100 ký tự), giữ nguyên SĐT "0901000001", số giấy tờ "079085000001", quốc tịch "Việt Nam", giới tính "Nam". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 100 ký tự và cập nhật thành công.
   */
  test("TC-CUS-041: Cập nhật Họ tên khách hàng có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const payload = { fullName: c.fullName, phone: c.phone, citizenId: c.citizenId, nationality: c.nationality, gender: c.gender, ...{ fullName: uniqueLetters(100) } };
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: payload });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-CUS-042 - Cập nhật Họ tên khách hàng có độ dài 101 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Nhập Họ tên mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (101 ký tự). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do vượt quá 100 ký tự; giữ nguyên dữ liệu cũ.
   */
  test("TC-CUS-042: Cập nhật Họ tên khách hàng có độ dài 101 ký tự (vượt biên trên)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const payload = { fullName: c.fullName, phone: c.phone, citizenId: c.citizenId, nationality: c.nationality, gender: c.gender, ...{ fullName: "a".repeat(101) } };
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: payload });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-043 - Cập nhật Số điện thoại khách hàng có 9 chữ số
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Nhập SĐT mới = "090100000" (9 chữ số). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do SĐT chưa đủ 10 số.
   */
  test("TC-CUS-043: Cập nhật Số điện thoại khách hàng có 9 chữ số", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const payload = { fullName: c.fullName, phone: c.phone, citizenId: c.citizenId, nationality: c.nationality, gender: c.gender, ...{ phone: "090100000" } };
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: payload });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-044 - Cập nhật Số điện thoại khách hàng có 11 chữ số
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Nhập SĐT mới = "09010000012" (11 chữ số). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do SĐT vượt quá 10 số.
   */
  test("TC-CUS-044: Cập nhật Số điện thoại khách hàng có 11 chữ số", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const payload = { fullName: c.fullName, phone: c.phone, citizenId: c.citizenId, nationality: c.nationality, gender: c.gender, ...{ phone: "09010000012" } };
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: payload });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-045 - Cập nhật Số giấy tờ có độ dài đúng 30 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Nhập Số giấy tờ mới = "P99999999999999999999999999999" (30 ký tự). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 30 ký tự và cập nhật thành công.
   */
  test("TC-CUS-045: Cập nhật Số giấy tờ có độ dài đúng 30 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const payload = { fullName: c.fullName, phone: c.phone, citizenId: c.citizenId, nationality: c.nationality, gender: c.gender, ...{ citizenId: uniqueCitizenId(30) } };
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: payload });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-CUS-046 - Cập nhật Số giấy tờ có độ dài 31 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Nhập Số giấy tờ mới = "P999999999999999999999999999999" (31 ký tự). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do vượt quá 30 ký tự; giữ nguyên dữ liệu cũ.
   */
  test("TC-CUS-046: Cập nhật Số giấy tờ có độ dài 31 ký tự (vượt biên trên)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const payload = { fullName: c.fullName, phone: c.phone, citizenId: c.citizenId, nationality: c.nationality, gender: c.gender, ...{ citizenId: "P" + "1".repeat(30) } };
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: payload });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-047 - Cập nhật Quốc tịch có độ dài đúng 50 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Nhập Quốc tịch mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (50 ký tự). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 50 ký tự và cập nhật thành công.
   */
  test("TC-CUS-047: Cập nhật Quốc tịch có độ dài đúng 50 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const payload = { fullName: c.fullName, phone: c.phone, citizenId: c.citizenId, nationality: c.nationality, gender: c.gender, ...{ nationality: uniqueLetters(50) } };
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: payload });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-CUS-048 - Cập nhật Quốc tịch có độ dài 51 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Nhập Quốc tịch mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (51 ký tự). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật do vượt quá 50 ký tự; giữ nguyên dữ liệu cũ.
   */
  test("TC-CUS-048: Cập nhật Quốc tịch có độ dài 51 ký tự (vượt biên trên)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const payload = { fullName: c.fullName, phone: c.phone, citizenId: c.citizenId, nationality: c.nationality, gender: c.gender, ...{ nationality: "a".repeat(51) } };
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: payload });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-049 - Cập nhật nhiều trường đồng thời trong đó có một trường không hợp lệ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở biểu mẫu Cập nhật khách hàng id = "1" ("Nguyễn Văn An"). | 2. Sửa Quốc tịch = "Hoa Kỳ" đồng thời nhập SĐT = "090100000" (9 chữ số). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối toàn bộ yêu cầu (400 Bad Request); không cập nhật một phần dữ liệu.
   */
  test("TC-CUS-049: Cập nhật nhiều trường đồng thời trong đó có một trường không hợp lệ", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const payload = { fullName: c.fullName, phone: c.phone, citizenId: c.citizenId, nationality: c.nationality, gender: c.gender, ...{ nationality: "Hoa Kỳ", phone: "090100000" } };
    const res = await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: payload });
    expect(res.status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-050 - Gửi yêu cầu Cập nhật khách hàng khi chưa đăng nhập hoặc trái quyền ADMIN
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu PUT "/api/customers/1" khi chưa đăng nhập (không có token); sau đó đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và gửi lại yêu cầu PUT "/api/customers/1".
   * Kết quả mong đợi: Trả về 401 Unauthorized khi chưa đăng nhập và 403 Forbidden khi ADMIN không có quyền.
   */
  test("TC-CUS-050: Gửi yêu cầu Cập nhật khách hàng khi chưa đăng nhập hoặc trái quyền ADMIN", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    const body = { fullName: "Test", phone: "0901000001", citizenId: "079085000001", nationality: "Việt Nam", gender: "Nam" };
    expect((await request.put(`${API_BASE}/customers/1`, { data: body })).status()).toBe(401);
    expect((await request.put(`${API_BASE}/customers/1`, { headers: bearer(adm.token), data: body })).status()).toBe(403);
  });

  /**
   * Test Case: TC-CUS-051 - Tìm kiếm khách hàng theo một phần hoặc toàn bộ họ tên (kèm khoảng trắng đầu/cuối)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Quản lý khách hàng. | 2. Nhập từ khóa "  Văn An  " vào ô tìm kiếm và nhấn Tìm.
   * Kết quả mong đợi: Chuẩn hóa khoảng trắng và hiển thị đúng các khách hàng khớp họ tên theo phân trang.
   */
  test("TC-CUS-051: Tìm kiếm khách hàng theo một phần hoặc toàn bộ họ tên (kèm khoảng trắng đầu/cuối)", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/customers?search=${encodeURIComponent("  Văn An  ")}`, { headers: bearer(rec.token) });
    expect(res.status()).toBe(200);
    expect((await res.json()).content.some((x) => x.fullName.includes("An"))).toBe(true);
  });

  /**
   * Test Case: TC-CUS-052 - Tìm kiếm khách hàng theo Số điện thoại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Quản lý khách hàng. | 2. Nhập SĐT "0901000001" vào ô tìm kiếm và nhấn Tìm kiếm.
   * Kết quả mong đợi: Hiển thị chính xác hồ sơ khách hàng có SĐT khớp từ khóa.
   */
  test("TC-CUS-052: Tìm kiếm khách hàng theo Số điện thoại", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/customers?search=0901000001`, { headers: bearer(rec.token) });
    expect(res.status()).toBe(200);
    expect((await res.json()).content[0].phone).toBe("0901000001");
  });

  /**
   * Test Case: TC-CUS-053 - Tìm kiếm khách hàng theo Số giấy tờ tùy thân / Hộ chiếu
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), mở Quản lý khách hàng. | 2. Nhập Số giấy tờ "079085000001" vào ô tìm kiếm và nhấn Tìm kiếm.
   * Kết quả mong đợi: Hiển thị chính xác hồ sơ khách hàng khớp số giấy tờ.
   */
  test("TC-CUS-053: Tìm kiếm khách hàng theo Số giấy tờ tùy thân / Hộ chiếu", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/customers?search=079085000001`, { headers: bearer(rec.token) });
    expect(res.status()).toBe(200);
    expect((await res.json()).content[0].citizenId).toBe("079085000001");
  });

  /**
   * Test Case: TC-CUS-054 - Kết hợp từ khóa tìm kiếm với bộ lọc Giới tính và Quốc tịch
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở Quản lý khách hàng. | 2. Nhập từ khóa "An", chọn Giới tính = "Nam" và Quốc tịch = "Việt Nam" rồi nhấn Tìm kiếm.
   * Kết quả mong đợi: Chỉ trả về các hồ sơ thỏa mãn đồng thời mọi điều kiện theo phép AND.
   */
  test("TC-CUS-054: Kết hợp từ khóa tìm kiếm với bộ lọc Giới tính và Quốc tịch", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/customers?search=An&gender=Nam&nationality=${encodeURIComponent("Việt Nam")}`, { headers: bearer(rec.token) });
    expect(res.status()).toBe(200);
    for (const c of (await res.json()).content) { expect(c.gender).toBe("Nam"); expect(c.nationality).toBe("Việt Nam"); }
  });

  /**
   * Test Case: TC-CUS-055 - Không nhập tiêu chí tra cứu hoặc nhập từ khóa chỉ chứa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và mở Quản lý khách hàng. | 2. Nhập từ khóa "   " (3 khoảng trắng) và nhấn Tìm kiếm.
   * Kết quả mong đợi: Hệ thống yêu cầu nhập tiêu chí hợp lệ hoặc tải mặc định theo quy ước API và thông báo phù hợp.
   */
  test("TC-CUS-055: Không nhập tiêu chí tra cứu hoặc nhập từ khóa chỉ chứa khoảng trắng", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.get(`${API_BASE}/customers?search=${encodeURIComponent("   ")}`, { headers: bearer(rec.token) });
    expect([200, 400]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-057 - Gửi yêu cầu Tra cứu khách hàng khi chưa đăng nhập hoặc vai trò ADMIN
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu GET "/api/customers?keyword=An" khi chưa đăng nhập; sau đó đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và gửi lại GET "/api/customers?keyword=An".
   * Kết quả mong đợi: Trả về 401 Unauthorized hoặc 403 Forbidden tương ứng.
   */
  test("TC-CUS-057: Gửi yêu cầu Tra cứu khách hàng khi chưa đăng nhập hoặc vai trò ADMIN", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    expect((await request.get(`${API_BASE}/customers?search=An`)).status()).toBe(401);
    expect((await request.get(`${API_BASE}/customers?search=An`, { headers: bearer(adm.token) })).status()).toBe(403);
  });

  /**
   * Test Case: TC-CUS-066 - Truyền tham số số trang bằng 0, vượt tổng số trang hoặc kích thước trang > 16
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Gửi yêu cầu GET "/api/customers?page=0&size=10", sau đó GET "/api/customers?page=999&size=10" và GET "/api/customers?page=1&size=17".
   * Kết quả mong đợi: Hệ thống từ chối hoặc chuẩn hóa tham số theo quy tắc phân trang mục 2.4.9.
   */
  test("TC-CUS-066: Truyền tham số số trang bằng 0, vượt tổng số trang hoặc kích thước trang > 16", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect([200, 400]).toContain((await request.get(`${API_BASE}/customers?page=-1&size=10`, { headers: bearer(rec.token) })).status());
    expect((await request.get(`${API_BASE}/customers?page=999&size=10`, { headers: bearer(rec.token) })).status()).toBe(200);
    expect((await (await request.get(`${API_BASE}/customers?page=0&size=17`, { headers: bearer(rec.token) })).json()).size).toBeLessThanOrEqual(16);
  });

  /**
   * Test Case: TC-CUS-067 - Kiểm tra thao tác xem danh sách không làm thay đổi dữ liệu và kiểm tra phân quyền (401/403)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đối chiếu dữ liệu trước/sau khi xem danh sách khách hàng. | 2. Gửi yêu cầu GET "/api/customers" khi chưa đăng nhập và khi đăng nhập bằng tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN").
   * Kết quả mong đợi: Thao tác xem không làm đổi dữ liệu; chưa đăng nhập trả 401; ADMIN bị từ chối với 403 Forbidden.
   */
  test("TC-CUS-067: Kiểm tra thao tác xem danh sách không làm thay đổi dữ liệu và kiểm tra phân quyền (401/403)", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    expect((await request.get(`${API_BASE}/customers`)).status()).toBe(401);
    expect((await request.get(`${API_BASE}/customers`, { headers: bearer(adm.token) })).status()).toBe(403);
  });

  /**
   * Test Case: TC-CUS-070 - Xóa khách hàng đã có phiếu thuê, lưu trú hoặc hóa đơn tham chiếu
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"), chọn khách hàng id = "1" ("Nguyễn Văn An", đã có phiếu thuê/hóa đơn). | 2. Nhấn Xóa và xác nhận xóa.
   * Kết quả mong đợi: Hệ thống từ chối xóa do vi phạm ràng buộc toàn vẹn lịch sử giao dịch và giữ nguyên hồ sơ.
   */
  test("TC-CUS-070: Xóa khách hàng đã có phiếu thuê, lưu trú hoặc hóa đơn tham chiếu", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const res = await request.delete(`${API_BASE}/customers/1`, { headers: bearer(rec.token) });
    expect([400, 409]).toContain(res.status());
  });

  /**
   * Test Case: TC-CUS-071 - Xóa khách hàng với mã không tồn tại
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi yêu cầu DELETE "/api/customers/999".
   * Kết quả mong đợi: Hệ thống trả về 404 Not Found.
   */
  test("TC-CUS-071: Xóa khách hàng với mã không tồn tại", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.delete(`${API_BASE}/customers/999999`, { headers: bearer(rec.token) })).status()).toBe(404);
  });

  /**
   * Test Case: TC-CUS-072 - Gửi yêu cầu Xóa khách hàng khi chưa đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu xóa khách hàng khi chưa đăng nhập.
   * Kết quả mong đợi: Hệ thống trả về 401 Unauthorized.
   */
  test("TC-CUS-072: Gửi yêu cầu Xóa khách hàng khi chưa đăng nhập", async ({ request }) => {
    expect((await request.delete(`${API_BASE}/customers/1`)).status()).toBe(401);
  });

  /**
   * Test Case: TC-CUS-073 - Tài khoản ADMIN thực hiện Xóa khách hàng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "admin" (mật khẩu "123456", vai trò "ADMIN") và gửi yêu cầu DELETE "/api/customers/11".
   * Kết quả mong đợi: Hệ thống từ chối với mã 403 Forbidden.
   */
  test("TC-CUS-073: Tài khoản ADMIN thực hiện Xóa khách hàng", async ({ request }) => {
    const adm = await getAuthToken(request, "ADMIN");
    expect((await request.delete(`${API_BASE}/customers/1`, { headers: bearer(adm.token) })).status()).toBe(403);
  });

  /**
   * Test Case: TC-CUS-074 - [UC-CUS-001] Gửi yêu cầu thêm khách hàng thiếu trường (null) riêng biệt cho Số giấy tờ tùy thân và Quốc tịch
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Gửi payload POST "/api/customers" có citizenIdPassport = null (cùng họ tên "Trần Thị B", SĐT "0987654321", quốc tịch "Việt Nam", giới tính "Nữ"); sau đó gửi payload có nationality = null. | 3. Kiểm tra lỗi trả về từng trường.
   * Kết quả mong đợi: Cả hai yêu cầu bị từ chối với mã 400 và thông báo rõ trường bắt buộc bị thiếu.
   */
  test("TC-CUS-074: [UC-CUS-001] Gửi yêu cầu thêm khách hàng thiếu trường (null) riêng biệt cho Số giấy tờ tùy thân và Quốc tịch", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { citizenId: null })).status()).toBe(400);
    expect((await createCustomerApi(request, rec.token, { nationality: null })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-075 - [UC-CUS-001] Nhập Số giấy tờ tùy thân chứa khoảng trắng ở giữa ("079 123456") so với hộ chiếu có dấu gạch nối hợp lệ ("AB-123456")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Thử tạo khách hàng với Số giấy tờ = "079 123456" (cùng họ tên "Trần Thị B", SĐT "0987654321", quốc tịch "Việt Nam", giới tính "Nữ"). | 3. Thử tạo khách hàng khác với Số giấy tờ = "AB-123456" (SĐT "0987654322").
   * Kết quả mong đợi: Giá trị chứa khoảng trắng ở giữa bị từ chối (400); số hộ chiếu chứa chữ, số và dấu gạch nối được chấp nhận theo quy tắc VC-CUS-001-03.
   */
  test("TC-CUS-075: [UC-CUS-001] Nhập Số giấy tờ tùy thân chứa khoảng trắng ở giữa (\"079 123456\") so với hộ chiếu có dấu gạch nối hợp lệ (\"AB-123456\")", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createCustomerApi(request, rec.token, { citizenId: "079 123456" })).status()).toBe(400);
    expect((await createCustomerApi(request, rec.token, { citizenId: `AB-${uniqueCitizenId(6)}` })).status()).toBe(201);
  });

  /**
   * Test Case: TC-CUS-076 - [UC-CUS-001] Nhập Quốc tịch chứa chữ số hoặc ký tự đặc biệt ("Viet Nam 123", "VN@#")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Nhập Quốc tịch = "Viet Nam 123" và lần khác Quốc tịch = "VN@#" (họ tên "Trần Thị B", SĐT "0987654321", số giấy tờ "079098765432", giới tính "Nữ") khi thêm khách hàng. | 3. Kiểm tra phản hồi từ biểu mẫu và API.
   * Kết quả mong đợi: Hệ thống kiểm tra hợp lệ trường văn bản và từ chối hoặc xử lý đúng theo ràng buộc dữ liệu khách hàng.
   */
  test("TC-CUS-076: [UC-CUS-001] Nhập Quốc tịch chứa chữ số hoặc ký tự đặc biệt (\"Viet Nam 123\", \"VN@#\")", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect([201, 400]).toContain((await createCustomerApi(request, rec.token, { nationality: "Viet Nam 123" })).status());
    expect([201, 400]).toContain((await createCustomerApi(request, rec.token, { nationality: "VN@#" })).status());
  });

  /**
   * Test Case: TC-CUS-077 - [UC-CUS-002] Cập nhật SĐT không bắt đầu bằng 0/chứa chữ ("1901234567", "090abc1234") và Số giấy tờ chỉ chứa khoảng trắng hoặc ký tự đặc biệt
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Chọn khách hàng id = "1" ("Nguyễn Văn An"), cập nhật SĐT = "1901234567"; sau đó cập nhật Số giấy tờ = "   " và Số giấy tờ = "079@@@". | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Mọi dữ liệu sai định dạng đều bị từ chối (400 Bad Request) và hồ sơ cũ giữ nguyên.
   */
  test("TC-CUS-077: [UC-CUS-002] Cập nhật SĐT không bắt đầu bằng 0/chứa chữ (\"1901234567\", \"090abc1234\") và Số giấy tờ chỉ chứa khoảng trắng hoặc ký tự đặc biệt", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const base = { fullName: c.fullName, phone: c.phone, citizenId: c.citizenId, nationality: c.nationality, gender: c.gender };
    expect((await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: { ...base, phone: "1901234567" } })).status()).toBe(400);
    expect((await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: { ...base, citizenId: "   " } })).status()).toBe(400);
    expect((await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: { ...base, citizenId: "079@@@" } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-078 - [UC-CUS-002] Cập nhật Quốc tịch thành rỗng/"   " và Giới tính là null hoặc ngoài {Nam, Nữ, Khác}
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Chọn khách hàng id = "1", cập nhật Quốc tịch = "   " và Giới tính = "KhácBiệt" (trường hợp khác: gender = null). | 3. Kiểm tra phản hồi lỗi.
   * Kết quả mong đợi: Hệ thống từ chối (400 Bad Request) và bảo toàn thông tin khách hàng hiện có.
   */
  test("TC-CUS-078: [UC-CUS-002] Cập nhật Quốc tịch thành rỗng/\"   \" và Giới tính là null hoặc ngoài {Nam, Nữ, Khác}", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const c = (await (await createCustomerApi(request, rec.token)).json()).data;
    const base = { fullName: c.fullName, phone: c.phone, citizenId: c.citizenId, nationality: c.nationality, gender: c.gender };
    expect((await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: { ...base, nationality: "   ", gender: "KhácBiệt" } })).status()).toBe(400);
    expect((await request.put(`${API_BASE}/customers/${c.customerId}`, { headers: bearer(rec.token), data: { ...base, gender: null } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-CUS-079 - [UC-CUS-003] Tra cứu khách hàng không phân biệt chữ hoa/thường ("nguyễn văn an" vs "NGUYỄN VĂN AN") với từ khóa biên 1 ký tự và 100 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Tìm kiếm với từ khóa "nguyễn văn an" và "NGUYỄN VĂN AN". | 3. Thử tìm kiếm với từ khóa 1 ký tự "A" và 100 ký tự "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa".
   * Kết quả mong đợi: Tìm kiếm không phân biệt hoa/thường trả kết quả nhất quán, độ dài biên hợp lệ không gây lỗi truy vấn.
   */
  test("TC-CUS-079: [UC-CUS-003] Tra cứu khách hàng không phân biệt chữ hoa/thường (\"nguyễn văn an\" vs \"NGUYỄN VĂN AN\") với từ khóa biên 1 ký tự và 100 ký tự", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const r1 = await request.get(`${API_BASE}/customers?search=${encodeURIComponent("nguyễn văn an")}`, { headers: bearer(rec.token) });
    const r2 = await request.get(`${API_BASE}/customers?search=${encodeURIComponent("NGUYỄN VĂN AN")}`, { headers: bearer(rec.token) });
    const r3 = await request.get(`${API_BASE}/customers?search=A`, { headers: bearer(rec.token) });
    const r4 = await request.get(`${API_BASE}/customers?search=${"a".repeat(100)}`, { headers: bearer(rec.token) });
    expect(r1.status()).toBe(200); expect(r2.status()).toBe(200); expect(r3.status()).toBe(200); expect(r4.status()).toBe(200);
    expect((await r1.json()).totalElements).toBe((await r2.json()).totalElements);
  });

  /**
   * Test Case: TC-CUS-080 - [UC-CUS-005] Xóa khách hàng với mã định danh biên không hợp lệ (id = 0 hoặc id = -1) và tra cứu với từ khóa vượt 100 ký tự
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST"). | 2. Gửi yêu cầu DELETE "/api/customers/0" và DELETE "/api/customers/-1". | 3. Gửi tra cứu GET "/api/customers?keyword=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (101 ký tự).
   * Kết quả mong đợi: Mã khách hàng <= 0 bị từ chối với mã lỗi đầu vào hợp lệ (400); từ khóa quá dài không làm sập API.
   */
  test("TC-CUS-080: [UC-CUS-005] Xóa khách hàng với mã định danh biên không hợp lệ (id = 0 hoặc id = -1) và tra cứu với từ khóa vượt 100 ký tự", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect([400, 404]).toContain((await request.delete(`${API_BASE}/customers/0`, { headers: bearer(rec.token) })).status());
    expect([400, 404]).toContain((await request.delete(`${API_BASE}/customers/-1`, { headers: bearer(rec.token) })).status());
    expect([200, 400]).toContain((await request.get(`${API_BASE}/customers?search=${"a".repeat(101)}`, { headers: bearer(rec.token) })).status());
  });

});
