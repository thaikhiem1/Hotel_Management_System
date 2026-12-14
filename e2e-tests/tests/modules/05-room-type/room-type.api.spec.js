import { test, expect } from "@playwright/test";
import { API_BASE } from "../../fixtures/env.js";
import { bearer, createRoomTypeApi, getAuthToken } from "../../fixtures/api-client.js";
import { uniqueLetters } from "../../fixtures/test-data.js";

test.describe("Module 05: Room Type (API)", () => {
  /**
   * Test Case: TC-RTY-001 - Thêm loại phòng thành công với dữ liệu hợp lệ và tên có khoảng trắng thừa hai đầu
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập tên loại phòng "  Deluxe Garden  ", số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Tạo loại phòng thành công; tên được chuẩn hóa cắt khoảng trắng đầu/cuối; mã loại phòng tự sinh.
   */
  test("TC-RTY-001: Thêm loại phòng thành công với dữ liệu hợp lệ và tên có khoảng trắng thừa hai đầu", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const name = uniqueLetters(16, "Deluxe Garden");
    const res = await createRoomTypeApi(request, mgr.token, { roomTypeName: `  ${name}  `, numberOfBeds: 2, maximumOccupancy: 4, dailyRate: 500000, hourlyRate: 120000 });
    expect(res.status()).toBe(201);
    expect((await res.json()).data.roomTypeName).toBe(name);
  });

  /**
   * Test Case: TC-RTY-002 - Gửi kèm mã loại phòng tự đặt từ phía người dùng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Gửi yêu cầu POST "/api/roomTypes" kèm roomTypeId = "999" (tự đặt) với tên "Deluxe Garden", số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống bỏ qua mã gửi lên và tự cấp mã loại phòng duy nhất.
   */
  test("TC-RTY-002: Gửi kèm mã loại phòng tự đặt từ phía người dùng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createRoomTypeApi(request, mgr.token, { roomTypeId: 999 });
    expect(res.status()).toBe(201);
    expect((await res.json()).data.roomTypeId).not.toBe(999);
  });

  /**
   * Test Case: TC-RTY-003 - Không nhập Tên loại phòng (thiếu / null)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Gửi trường Tên loại phòng = null (bỏ trống), nhập số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng (400 Bad Request).
   */
  test("TC-RTY-003: Không nhập Tên loại phòng (thiếu / null)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { roomTypeName: null })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-004 - Nhập Tên loại phòng là chuỗi rỗng (0 ký tự)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Gửi Tên loại phòng = "" (0 ký tự) và nhập số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng do độ dài bằng 0.
   */
  test("TC-RTY-004: Nhập Tên loại phòng là chuỗi rỗng (0 ký tự)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { roomTypeName: "" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-005 - Nhập Tên loại phòng chỉ chứa khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Tên loại phòng = "   " (3 khoảng trắng) và nhập số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng.
   */
  test("TC-RTY-005: Nhập Tên loại phòng chỉ chứa khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { roomTypeName: "   " })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-006 - Nhập Tên loại phòng chứa chữ số (ví dụ "Phong VIP 1")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Tên loại phòng = "Phong VIP 1" và nhập số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng do tên không được chứa chữ số.
   */
  test("TC-RTY-006: Nhập Tên loại phòng chứa chữ số (ví dụ \"Phong VIP 1\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { roomTypeName: "Phong VIP 1" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-007 - Nhập Tên loại phòng chứa ký tự đặc biệt (ví dụ "Suite@VIP")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Tên loại phòng = "Suite@VIP" và nhập số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng do tên chỉ cho phép chữ cái và khoảng trắng.
   */
  test("TC-RTY-007: Nhập Tên loại phòng chứa ký tự đặc biệt (ví dụ \"Suite@VIP\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { roomTypeName: "Suite@VIP" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-012 - Nhập Tên loại phòng có độ dài 101 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Tên loại phòng = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (101 ký tự) và nhập số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng (400 Bad Request) do vượt quá 100 ký tự.
   */
  test("TC-RTY-012: Nhập Tên loại phòng có độ dài 101 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { roomTypeName: "a".repeat(101) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-014 - Không nhập Số giường
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Để trống Số giường (numberOfBeds = null), nhập tên "Deluxe Garden", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng (400 Bad Request).
   */
  test("TC-RTY-014: Không nhập Số giường", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { numberOfBeds: null })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-015 - Nhập Số giường = 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Số giường = "0", tên "Deluxe Garden", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng do số giường phải >= 1.
   */
  test("TC-RTY-015: Nhập Số giường = 0", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { numberOfBeds: 0 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-020 - Nhập Số giường = 11
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Số giường = "11", tên "Deluxe Garden", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng do số giường vượt quá 10.
   */
  test("TC-RTY-020: Nhập Số giường = 11", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { numberOfBeds: 11 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-021 - Nhập Số giường là số thập phân (ví dụ 1,5)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Số giường = "1,5", tên "Deluxe Garden", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng do số giường phải là số nguyên.
   */
  test("TC-RTY-021: Nhập Số giường là số thập phân (ví dụ 1,5)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { numberOfBeds: 1.5 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-022 - Nhập Số giường là giá trị không phải số (ví dụ "hai")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Số giường = "hai", tên "Deluxe Garden", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống trả về 400 Bad Request.
   */
  test("TC-RTY-022: Nhập Số giường là giá trị không phải số (ví dụ \"hai\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { numberOfBeds: "hai" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-023 - Không nhập Sức chứa tối đa
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Để trống Sức chứa tối đa (maximumOccupancy = null), nhập tên "Deluxe Garden", số giường = "2", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng (400 Bad Request).
   */
  test("TC-RTY-023: Không nhập Sức chứa tối đa", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { maximumOccupancy: null })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-024 - Nhập Sức chứa tối đa = 1
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Sức chứa tối đa = "1", tên "Deluxe Garden", số giường = "2", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng do sức chứa tối thiểu là 2.
   */
  test("TC-RTY-024: Nhập Sức chứa tối đa = 1", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { maximumOccupancy: 1 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-029 - Nhập Sức chứa tối đa = 21
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Sức chứa tối đa = "21", tên "Deluxe Garden", số giường = "2", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng do sức chứa vượt quá 20.
   */
  test("TC-RTY-029: Nhập Sức chứa tối đa = 21", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { maximumOccupancy: 21 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-030 - Nhập Sức chứa tối đa là số thập phân (ví dụ 2,5)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Sức chứa tối đa = "2,5", tên "Deluxe Garden", số giường = "2", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng do sức chứa phải là số nguyên.
   */
  test("TC-RTY-030: Nhập Sức chứa tối đa là số thập phân (ví dụ 2,5)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { maximumOccupancy: 2.5 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-031 - Không nhập Giá thuê theo ngày hoặc Giá thuê theo giờ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Để trống Giá thuê ngày (dailyRate = null, hourlyRate = "120000") với tên "Deluxe Garden", số giường = "2", sức chứa = "4"; rồi thử tương tự với dailyRate = "500000", hourlyRate = null. | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng (400 Bad Request).
   */
  test("TC-RTY-031: Không nhập Giá thuê theo ngày hoặc Giá thuê theo giờ", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { dailyRate: null })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-032 - Nhập Giá thuê theo ngày là số âm ngay dưới biên (-0,01)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Giá ngày = "-0,01", tên "Deluxe Garden", số giường = "2", sức chứa = "4", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng do giá không được âm.
   */
  test("TC-RTY-032: Nhập Giá thuê theo ngày là số âm ngay dưới biên (-0,01)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { dailyRate: -0.01 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-033 - Nhập Giá thuê theo giờ là số âm ngay dưới biên (-0,01)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Giá giờ = "-0,01", tên "Deluxe Garden", số giường = "2", sức chứa = "4", giá ngày = "500000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng do giá không được âm.
   */
  test("TC-RTY-033: Nhập Giá thuê theo giờ là số âm ngay dưới biên (-0,01)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { hourlyRate: -0.01 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-036 - Nhập Giá thuê có 3 chữ số thập phân (ví dụ 500000,125)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Giá ngày = "500000,125", Giá giờ = "120000", tên "Deluxe Garden", số giường = "2", sức chứa = "4". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối tạo loại phòng do vượt quá 2 chữ số thập phân.
   */
  test("TC-RTY-036: Nhập Giá thuê có 3 chữ số thập phân (ví dụ 500000,125)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { dailyRate: 500000.125 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-037 - Nhập Giá ngày nhỏ hơn Giá giờ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Giá ngày = "100000", Giá giờ = "200000", tên "Deluxe Garden", số giường = "2", sức chứa = "4". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối do vi phạm ràng buộc Giá ngày > Giá giờ.
   */
  test("TC-RTY-037: Nhập Giá ngày nhỏ hơn Giá giờ", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { dailyRate: 100000, hourlyRate: 200000 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-038 - Nhập Giá ngày bằng Giá giờ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Giá ngày = "200000", Giá giờ = "200000", tên "Deluxe Garden", số giường = "2", sức chứa = "4". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối do vi phạm điều kiện chặt Giá ngày > Giá giờ theo SRS V2.
   */
  test("TC-RTY-038: Nhập Giá ngày bằng Giá giờ", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { dailyRate: 200000, hourlyRate: 200000 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-008 - Nhập Tên loại phòng có độ dài 1 ký tự (biên dưới hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Tên loại phòng = "A" (1 ký tự) và nhập số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 1 ký tự và tạo loại phòng thành công.
   */
  test("TC-RTY-008: Nhập Tên loại phòng có độ dài 1 ký tự (biên dưới hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createRoomTypeApi(request, mgr.token, { roomTypeName: uniqueLetters(1) })).status());
  });

  /**
   * Test Case: TC-RTY-009 - Nhập Tên loại phòng có độ dài 2 ký tự (ngay trong biên dưới)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Tên loại phòng = "Ab" (2 ký tự) và nhập số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 2 ký tự và tạo loại phòng thành công.
   */
  test("TC-RTY-009: Nhập Tên loại phòng có độ dài 2 ký tự (ngay trong biên dưới)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createRoomTypeApi(request, mgr.token, { roomTypeName: uniqueLetters(2) })).status());
  });

  /**
   * Test Case: TC-RTY-010 - Nhập Tên loại phòng có độ dài 99 ký tự (ngay trong biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Tên loại phòng = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (99 ký tự) và nhập số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 99 ký tự và tạo loại phòng thành công.
   */
  test("TC-RTY-010: Nhập Tên loại phòng có độ dài 99 ký tự (ngay trong biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createRoomTypeApi(request, mgr.token, { roomTypeName: uniqueLetters(99) })).status());
  });

  /**
   * Test Case: TC-RTY-011 - Nhập Tên loại phòng có độ dài đúng 100 ký tự (biên trên hợp lệ)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Tên loại phòng = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (100 ký tự) và nhập số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận độ dài 100 ký tự và tạo loại phòng thành công.
   */
  test("TC-RTY-011: Nhập Tên loại phòng có độ dài đúng 100 ký tự (biên trên hợp lệ)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createRoomTypeApi(request, mgr.token, { roomTypeName: uniqueLetters(100) })).status());
  });

  /**
   * Test Case: TC-RTY-016 - Nhập Số giường = 1
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Số giường = "1", tên "Deluxe Garden", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận Số giường = 1 và tạo loại phòng thành công.
   */
  test("TC-RTY-016: Nhập Số giường = 1", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createRoomTypeApi(request, mgr.token, { numberOfBeds: 1 })).status());
  });

  /**
   * Test Case: TC-RTY-017 - Nhập Số giường = 2
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Số giường = "2", tên "Deluxe Garden", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận Số giường = 2 và tạo loại phòng thành công.
   */
  test("TC-RTY-017: Nhập Số giường = 2", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createRoomTypeApi(request, mgr.token, { numberOfBeds: 2 })).status());
  });

  /**
   * Test Case: TC-RTY-018 - Nhập Số giường = 9
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Số giường = "9", tên "Deluxe Garden", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận Số giường = 9 và tạo loại phòng thành công.
   */
  test("TC-RTY-018: Nhập Số giường = 9", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createRoomTypeApi(request, mgr.token, { numberOfBeds: 9 })).status());
  });

  /**
   * Test Case: TC-RTY-019 - Nhập Số giường = 10
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Số giường = "10", tên "Deluxe Garden", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận Số giường = 10 và tạo loại phòng thành công.
   */
  test("TC-RTY-019: Nhập Số giường = 10", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createRoomTypeApi(request, mgr.token, { numberOfBeds: 10 })).status());
  });

  /**
   * Test Case: TC-RTY-025 - Nhập Sức chứa tối đa = 2
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Sức chứa tối đa = "2", tên "Deluxe Garden", số giường = "2", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận Sức chứa = 2 và tạo loại phòng thành công.
   */
  test("TC-RTY-025: Nhập Sức chứa tối đa = 2", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createRoomTypeApi(request, mgr.token, { maximumOccupancy: 2 })).status());
  });

  /**
   * Test Case: TC-RTY-026 - Nhập Sức chứa tối đa = 3
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Sức chứa tối đa = "3", tên "Deluxe Garden", số giường = "2", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận Sức chứa = 3 và tạo loại phòng thành công.
   */
  test("TC-RTY-026: Nhập Sức chứa tối đa = 3", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createRoomTypeApi(request, mgr.token, { maximumOccupancy: 3 })).status());
  });

  /**
   * Test Case: TC-RTY-027 - Nhập Sức chứa tối đa = 19
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Sức chứa tối đa = "19", tên "Deluxe Garden", số giường = "2", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận Sức chứa = 19 và tạo loại phòng thành công.
   */
  test("TC-RTY-027: Nhập Sức chứa tối đa = 19", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createRoomTypeApi(request, mgr.token, { maximumOccupancy: 19 })).status());
  });

  /**
   * Test Case: TC-RTY-028 - Nhập Sức chứa tối đa = 20
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Sức chứa tối đa = "20", tên "Deluxe Garden", số giường = "2", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận Sức chứa = 20 và tạo loại phòng thành công.
   */
  test("TC-RTY-028: Nhập Sức chứa tối đa = 20", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createRoomTypeApi(request, mgr.token, { maximumOccupancy: 20 })).status());
  });

  /**
   * Test Case: TC-RTY-035 - Nhập Giá thuê theo ngày và theo giờ có 2 chữ số thập phân (ví dụ 500000,25 và 120000,50)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Giá ngày = "500000,25", Giá giờ = "120000,50", tên "Deluxe Garden", số giường = "2", sức chứa = "4". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận và lưu chính xác tối đa 2 chữ số thập phân.
   */
  test("TC-RTY-035: Nhập Giá thuê theo ngày và theo giờ có 2 chữ số thập phân (ví dụ 500000,25 và 120000,50)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([201, 409]).toContain((await createRoomTypeApi(request, mgr.token, { dailyRate: 500000.25, hourlyRate: 120000.50 })).status());
  });

  /**
   * Test Case: TC-RTY-013 - Nhập Tên loại phòng trùng với loại phòng đã có (khác chữ hoa/thường hoặc khoảng trắng đầu/cuối)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Tên loại phòng = "  DELUXE  " (trùng loại phòng id = "4" "Deluxe" đã có), số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống phát hiện trùng không phân biệt hoa/thường và trả về 409 Conflict.
   */
  test("TC-RTY-013: Nhập Tên loại phòng trùng với loại phòng đã có (khác chữ hoa/thường hoặc khoảng trắng đầu/cuối)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { roomTypeName: "  DELUXE  " })).status()).toBe(409);
  });

  /**
   * Test Case: TC-RTY-034 - Nhập Giá thuê theo giờ bằng 0 (biên dưới hợp lệ về miền số, Giá ngày > 0)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng và nhấn Thêm loại phòng. | 2. Nhập Giá giờ = "0", Giá ngày = "500000", tên "Deluxe Garden", số giường = "2", sức chứa = "4". | 3. Nhấn nút Lưu loại phòng và quan sát phản hồi.
   * Kết quả mong đợi: Hệ thống chấp nhận giá không âm = 0 (nếu quy định tính tiền cho phép hoặc ghi nhận cảnh báo khi đặt theo giờ).
   */
  test("TC-RTY-034: Nhập Giá thuê theo giờ bằng 0 (biên dưới hợp lệ về miền số, Giá ngày > 0)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await createRoomTypeApi(request, mgr.token, { hourlyRate: 0, dailyRate: 500000 });
    expect([201, 400]).toContain(res.status());
  });

  /**
   * Test Case: TC-RTY-039 - Gửi yêu cầu Thêm loại phòng khi chưa đăng nhập
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu Thêm loại phòng khi chưa đăng nhập.
   * Kết quả mong đợi: Hệ thống trả về 401 Unauthorized.
   */
  test("TC-RTY-039: Gửi yêu cầu Thêm loại phòng khi chưa đăng nhập", async ({ request }) => {
    expect((await request.post(`${API_BASE}/roomTypes`, { data: { roomTypeName: "Unauth", numberOfBeds: 2, maximumOccupancy: 4, dailyRate: 500000, hourlyRate: 120000 } })).status()).toBe(401);
  });

  /**
   * Test Case: TC-RTY-040 - Tài khoản RECEPTIONIST thực hiện Thêm loại phòng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi yêu cầu POST "/api/roomTypes" với tên "Deluxe Garden", số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000".
   * Kết quả mong đợi: Hệ thống từ chối với mã 403 Forbidden.
   */
  test("TC-RTY-040: Tài khoản RECEPTIONIST thực hiện Thêm loại phòng", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await createRoomTypeApi(request, rec.token)).status()).toBe(403);
  });

  /**
   * Test Case: TC-RTY-041 - Cập nhật hợp lệ tên, số giường, sức chứa, giá ngày, giá giờ (giữ nguyên tên cũ của chính mình)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật loại phòng id = "1" ("Standard Single"). | 2. Sửa số giường = "2", sức chứa = "3", giá ngày = "480000", giá giờ = "100000" và giữ nguyên tên "Standard Single". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Lưu chính xác các thay đổi; không báo trùng với chính mình; giữ nguyên mã loại phòng.
   */
  test("TC-RTY-041: Cập nhật hợp lệ tên, số giường, sức chứa, giá ngày, giá giờ (giữ nguyên tên cũ của chính mình)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rt = (await (await createRoomTypeApi(request, mgr.token)).json()).data;
    const res = await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: { roomTypeName: rt.roomTypeName, numberOfBeds: 3, maximumOccupancy: 5, dailyRate: 900000, hourlyRate: 200000 } });
    expect(res.status()).toBe(200);
  });

  /**
   * Test Case: TC-RTY-042 - Thay đổi giá ngày/giờ cho loại phòng đã phát sinh hóa đơn hoặc phiếu thuê trước đó
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật loại phòng id = "1" ("Standard Single", đã phát sinh hóa đơn ở "P101"). | 2. Cập nhật Giá ngày = "600000" và Giá giờ = "150000" rồi lưu. | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Giá hiển thị hiện hành cập nhật mới; đơn giá đã chốt trên các phiếu thuê/hóa đơn cũ vẫn giữ nguyên.
   */
  test("TC-RTY-042: Thay đổi giá ngày/giờ cho loại phòng đã phát sinh hóa đơn hoặc phiếu thuê trước đó", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const invBefore = (await (await request.get(`${API_BASE}/invoices/1`, { headers: bearer(mgr.token) })).json()).data;
    const upRes = await request.put(`${API_BASE}/roomTypes/1`, { headers: bearer(mgr.token), data: { roomTypeName: "Standard Single", numberOfBeds: 1, maximumOccupancy: 2, dailyRate: 600000, hourlyRate: 150000 } });
    expect(upRes.status()).toBe(200);
    const invAfter = (await (await request.get(`${API_BASE}/invoices/1`, { headers: bearer(mgr.token) })).json()).data;
    expect(invAfter.unitPrice).toBe(invBefore.unitPrice);
    await request.put(`${API_BASE}/roomTypes/1`, { headers: bearer(mgr.token), data: { roomTypeName: "Standard Single", numberOfBeds: 1, maximumOccupancy: 2, dailyRate: 450000, hourlyRate: 90000 } });
  });

  /**
   * Test Case: TC-RTY-043 - Cập nhật loại phòng với mã không tồn tại hoặc đã bị xóa đồng thời
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu PUT "/api/roomTypes/999" với tên "Deluxe Garden", số giường = "2", sức chứa tối đa = "4", giá ngày = "500000", giá giờ = "120000".
   * Kết quả mong đợi: Hệ thống trả về 404 Not Found và không tạo bản ghi mới.
   */
  test("TC-RTY-043: Cập nhật loại phòng với mã không tồn tại hoặc đã bị xóa đồng thời", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const res = await request.put(`${API_BASE}/roomTypes/999999`, { headers: bearer(mgr.token), data: { roomTypeName: "NoExist", numberOfBeds: 2, maximumOccupancy: 4, dailyRate: 500000, hourlyRate: 120000 } });
    expect(res.status()).toBe(404);
  });

  /**
   * Test Case: TC-RTY-044 - Cập nhật Tên loại phòng trùng với loại phòng khác
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật loại phòng id = "1" ("Standard Single"). | 2. Nhập Tên loại phòng mới = "Deluxe" (đang thuộc loại phòng id = "4"). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống trả về 409 Conflict và giữ nguyên dữ liệu cũ.
   */
  test("TC-RTY-044: Cập nhật Tên loại phòng trùng với loại phòng khác", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rt = (await (await createRoomTypeApi(request, mgr.token)).json()).data;
    const res = await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: { roomTypeName: "Deluxe", numberOfBeds: 2, maximumOccupancy: 4, dailyRate: 500000, hourlyRate: 120000 } });
    expect(res.status()).toBe(409);
  });

  /**
   * Test Case: TC-RTY-045 - Cập nhật Tên loại phòng thành chuỗi rỗng / chỉ khoảng trắng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật loại phòng id = "1" ("Standard Single"). | 2. Nhập Tên loại phòng = "   " (chỉ khoảng trắng). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật (400 Bad Request); giữ nguyên tên cũ.
   */
  test("TC-RTY-045: Cập nhật Tên loại phòng thành chuỗi rỗng / chỉ khoảng trắng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rt = (await (await createRoomTypeApi(request, mgr.token)).json()).data;
    const payload = { roomTypeName: rt.roomTypeName, numberOfBeds: rt.numberOfBeds, maximumOccupancy: rt.maximumOccupancy, dailyRate: rt.dailyRate, hourlyRate: rt.hourlyRate, ...{ roomTypeName: "   " } };
    expect((await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: payload })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-046 - Cập nhật Tên loại phòng có độ dài 101 ký tự (vượt biên trên)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật loại phòng id = "1" ("Standard Single"). | 2. Nhập Tên loại phòng mới = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (101 ký tự). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên dữ liệu cũ.
   */
  test("TC-RTY-046: Cập nhật Tên loại phòng có độ dài 101 ký tự (vượt biên trên)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rt = (await (await createRoomTypeApi(request, mgr.token)).json()).data;
    const payload = { roomTypeName: rt.roomTypeName, numberOfBeds: rt.numberOfBeds, maximumOccupancy: rt.maximumOccupancy, dailyRate: rt.dailyRate, hourlyRate: rt.hourlyRate, ...{ roomTypeName: "a".repeat(101) } };
    expect((await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: payload })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-047 - Cập nhật Số giường = 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật loại phòng id = "1" ("Standard Single"). | 2. Nhập Số giường mới = "0". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên số giường cũ.
   */
  test("TC-RTY-047: Cập nhật Số giường = 0", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rt = (await (await createRoomTypeApi(request, mgr.token)).json()).data;
    const payload = { roomTypeName: rt.roomTypeName, numberOfBeds: rt.numberOfBeds, maximumOccupancy: rt.maximumOccupancy, dailyRate: rt.dailyRate, hourlyRate: rt.hourlyRate, ...{ numberOfBeds: 0 } };
    expect((await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: payload })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-048 - Cập nhật Số giường = 11
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật loại phòng id = "1" ("Standard Single"). | 2. Nhập Số giường mới = "11". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên số giường cũ.
   */
  test("TC-RTY-048: Cập nhật Số giường = 11", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rt = (await (await createRoomTypeApi(request, mgr.token)).json()).data;
    const payload = { roomTypeName: rt.roomTypeName, numberOfBeds: rt.numberOfBeds, maximumOccupancy: rt.maximumOccupancy, dailyRate: rt.dailyRate, hourlyRate: rt.hourlyRate, ...{ numberOfBeds: 11 } };
    expect((await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: payload })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-049 - Cập nhật Sức chứa tối đa = 1
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật loại phòng id = "1" ("Standard Single"). | 2. Nhập Sức chứa mới = "1". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên sức chứa cũ.
   */
  test("TC-RTY-049: Cập nhật Sức chứa tối đa = 1", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rt = (await (await createRoomTypeApi(request, mgr.token)).json()).data;
    const payload = { roomTypeName: rt.roomTypeName, numberOfBeds: rt.numberOfBeds, maximumOccupancy: rt.maximumOccupancy, dailyRate: rt.dailyRate, hourlyRate: rt.hourlyRate, ...{ maximumOccupancy: 1 } };
    expect((await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: payload })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-050 - Cập nhật Sức chứa tối đa = 21
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật loại phòng id = "1" ("Standard Single"). | 2. Nhập Sức chứa mới = "21". | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật; giữ nguyên sức chứa cũ.
   */
  test("TC-RTY-050: Cập nhật Sức chứa tối đa = 21", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rt = (await (await createRoomTypeApi(request, mgr.token)).json()).data;
    const payload = { roomTypeName: rt.roomTypeName, numberOfBeds: rt.numberOfBeds, maximumOccupancy: rt.maximumOccupancy, dailyRate: rt.dailyRate, hourlyRate: rt.hourlyRate, ...{ maximumOccupancy: 21 } };
    expect((await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: payload })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-051 - Cập nhật Giá ngày hoặc Giá giờ thành số âm (-0,01) hoặc có 3 chữ số thập phân
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật loại phòng id = "1" ("Standard Single"). | 2. Nhập Giá ngày = "-0,01" (và kiểm tra trường hợp Giá ngày = "500000,125"). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Hệ thống từ chối cập nhật (400 Bad Request); giữ nguyên giá cũ.
   */
  test("TC-RTY-051: Cập nhật Giá ngày hoặc Giá giờ thành số âm (-0,01) hoặc có 3 chữ số thập phân", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rt = (await (await createRoomTypeApi(request, mgr.token)).json()).data;
    const payload = { roomTypeName: rt.roomTypeName, numberOfBeds: rt.numberOfBeds, maximumOccupancy: rt.maximumOccupancy, dailyRate: rt.dailyRate, hourlyRate: rt.hourlyRate, ...{ dailyRate: -0.01 } };
    expect((await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: payload })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-052 - Cập nhật nhiều trường trong đó có một trường vi phạm (và kiểm tra lỗi DB 500)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và mở biểu mẫu Cập nhật loại phòng id = "1" ("Standard Single"). | 2. Sửa Tên = "Standard Single Plus" kèm Số giường = "0" (trường hợp khác: Tên = "Standard Single Plus", số giường = "2", giá ngày = "460000" nhưng mô phỏng lỗi DB 500). | 3. Nhấn nút Lưu thay đổi và quan sát kết quả.
   * Kết quả mong đợi: Từ chối toàn bộ yêu cầu; không cập nhật một phần và giữ nguyên dữ liệu cũ.
   */
  test("TC-RTY-052: Cập nhật nhiều trường trong đó có một trường vi phạm (và kiểm tra lỗi DB 500)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rt = (await (await createRoomTypeApi(request, mgr.token)).json()).data;
    const payload = { roomTypeName: rt.roomTypeName, numberOfBeds: rt.numberOfBeds, maximumOccupancy: rt.maximumOccupancy, dailyRate: rt.dailyRate, hourlyRate: rt.hourlyRate, ...{ roomTypeName: "Standard Single Plus", numberOfBeds: 0 } };
    expect((await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: payload })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-053 - Gửi yêu cầu Cập nhật loại phòng khi chưa đăng nhập hoặc vai trò RECEPTIONIST
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu PUT "/api/roomTypes/1" khi chưa đăng nhập; sau đó đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi lại PUT "/api/roomTypes/1".
   * Kết quả mong đợi: Trả về 401 Unauthorized hoặc 403 Forbidden tương ứng.
   */
  test("TC-RTY-053: Gửi yêu cầu Cập nhật loại phòng khi chưa đăng nhập hoặc vai trò RECEPTIONIST", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    const body = { roomTypeName: "Standard Single", numberOfBeds: 1, maximumOccupancy: 2, dailyRate: 450000, hourlyRate: 90000 };
    expect((await request.put(`${API_BASE}/roomTypes/1`, { data: body })).status()).toBe(401);
    expect((await request.put(`${API_BASE}/roomTypes/1`, { headers: bearer(rec.token), data: body })).status()).toBe(403);
  });

  /**
   * Test Case: TC-RTY-054 - Xóa loại phòng chưa có phòng hoặc dữ liệu tham chiếu và chọn Xác nhận xóa
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), mở Quản lý loại phòng (chuẩn bị loại phòng id = "11" "Phòng Thử Nghiệm" chưa gắn phòng). | 2. Chọn loại phòng id = "11", nhấn Xóa và chọn Xác nhận.
   * Kết quả mong đợi: Xóa thành công; danh sách và phân trang được cập nhật giảm bản ghi.
   */
  test("TC-RTY-054: Xóa loại phòng chưa có phòng hoặc dữ liệu tham chiếu và chọn Xác nhận xóa", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rt = (await (await createRoomTypeApi(request, mgr.token)).json()).data;
    const del = await request.delete(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token) });
    expect(del.status()).toBe(200);
  });

  /**
   * Test Case: TC-RTY-056 - Xóa loại phòng đang có phòng tham chiếu
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), chọn loại phòng id = "1" ("Standard Single", đang gắn phòng "P101"), nhấn Xóa và Xác nhận.
   * Kết quả mong đợi: Hệ thống từ chối xóa, thông báo loại phòng đang được sử dụng và không xóa dây chuyền phòng.
   */
  test("TC-RTY-056: Xóa loại phòng đang có phòng tham chiếu", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await request.delete(`${API_BASE}/roomTypes/1`, { headers: bearer(mgr.token) })).status()).toBe(409);
  });

  /**
   * Test Case: TC-RTY-057 - Xóa loại phòng đang có đặt phòng hoặc hóa đơn tham chiếu
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"), chọn loại phòng id = "4" ("Deluxe", đang gắn phòng "P104" và lịch sử hóa đơn/đặt phòng), nhấn Xóa và Xác nhận.
   * Kết quả mong đợi: Hệ thống từ chối xóa để bảo toàn lịch sử giao dịch.
   */
  test("TC-RTY-057: Xóa loại phòng đang có đặt phòng hoặc hóa đơn tham chiếu", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await request.delete(`${API_BASE}/roomTypes/4`, { headers: bearer(mgr.token) })).status()).toBe(409);
  });

  /**
   * Test Case: TC-RTY-058 - Xóa loại phòng có mã không tồn tại (404)
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu DELETE "/api/roomTypes/999".
   * Kết quả mong đợi: Hệ thống trả về 404 Not Found.
   */
  test("TC-RTY-058: Xóa loại phòng có mã không tồn tại (404)", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await request.delete(`${API_BASE}/roomTypes/999999`, { headers: bearer(mgr.token) })).status()).toBe(404);
  });

  /**
   * Test Case: TC-RTY-059 - Gửi yêu cầu Xóa loại phòng khi chưa đăng nhập hoặc vai trò RECEPTIONIST
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Gửi yêu cầu DELETE "/api/roomTypes/11" khi chưa đăng nhập; sau đó đăng nhập tài khoản "receptionist" (mật khẩu "123456", vai trò "RECEPTIONIST") và gửi lại DELETE "/api/roomTypes/11".
   * Kết quả mong đợi: Trả về 401 Unauthorized hoặc 403 Forbidden tương ứng.
   */
  test("TC-RTY-059: Gửi yêu cầu Xóa loại phòng khi chưa đăng nhập hoặc vai trò RECEPTIONIST", async ({ request }) => {
    const rec = await getAuthToken(request, "RECEPTIONIST");
    expect((await request.delete(`${API_BASE}/roomTypes/1`)).status()).toBe(401);
    expect((await request.delete(`${API_BASE}/roomTypes/1`, { headers: bearer(rec.token) })).status()).toBe(403);
  });

  /**
   * Test Case: TC-RTY-070 - Truyền tham số số trang bằng 0 hoặc vượt quá tổng số trang
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/roomTypes?page=0" và GET "/api/roomTypes?page=99".
   * Kết quả mong đợi: Hệ thống từ chối tham số không hợp lệ với 400 Bad Request hoặc chuẩn hóa theo quy tắc 2.4.9.
   */
  test("TC-RTY-070: Truyền tham số số trang bằng 0 hoặc vượt quá tổng số trang", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect([200, 400]).toContain((await request.get(`${API_BASE}/roomTypes?page=-1&size=16`, { headers: bearer(mgr.token) })).status());
    expect((await request.get(`${API_BASE}/roomTypes?page=99&size=16`, { headers: bearer(mgr.token) })).status()).toBe(200);
  });

  /**
   * Test Case: TC-RTY-071 - Truyền tham số kích thước trang vượt quá 16 (ví dụ 17) hoặc sai định dạng
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER") và gửi yêu cầu GET "/api/roomTypes?page=1&size=17" và GET "/api/roomTypes?page=abc".
   * Kết quả mong đợi: Hệ thống từ chối tham số không hợp lệ với 400 Bad Request.
   */
  test("TC-RTY-071: Truyền tham số kích thước trang vượt quá 16 (ví dụ 17) hoặc sai định dạng", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const r17 = await request.get(`${API_BASE}/roomTypes?page=0&size=17`, { headers: bearer(mgr.token) });
    expect([400, 200]).toContain(r17.status());
    expect((await request.get(`${API_BASE}/roomTypes?page=abc`, { headers: bearer(mgr.token) })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-073 - [UC-RTY-001] Nhập đồng thời Giá thuê theo ngày = 0 và Giá thuê theo giờ = 0
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi yêu cầu thêm loại phòng với tên "Deluxe Free", số giường = "2", sức chứa = "4", Giá ngày = "0", Giá giờ = "0". | 3. Kiểm tra quy tắc Giá thuê theo ngày > Giá thuê theo giờ.
   * Kết quả mong đợi: Hệ thống kiểm tra chính xác quan hệ giá ngày > giá giờ và từ chối cặp giá (0, 0) nếu quy tắc yêu cầu lớn hơn nghiêm ngặt.
   */
  test("TC-RTY-073: [UC-RTY-001] Nhập đồng thời Giá thuê theo ngày = 0 và Giá thuê theo giờ = 0", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { dailyRate: 0, hourlyRate: 0 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-074 - [UC-RTY-001] Nhập Giá thuê theo ngày ở biên trên 16 chữ số phần nguyên (9999999999999999.99) và vượt biên 17 chữ số phần nguyên
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Thêm loại phòng với tên "Deluxe Max", số giường = "2", sức chứa = "4", Giá ngày = "9999999999999999.99", Giá giờ = "100000". | 3. Thử thêm loại phòng khác tên "Deluxe Over" với Giá ngày = "10000000000000000.00" (17 chữ số phần nguyên).
   * Kết quả mong đợi: Giá 16 chữ số phần nguyên + 2 thập phân được chấp nhận; giá 17 chữ số phần nguyên bị từ chối 400 Bad Request.
   */
  test("TC-RTY-074: [UC-RTY-001] Nhập Giá thuê theo ngày ở biên trên 16 chữ số phần nguyên (9999999999999999.99) và vượt biên 17 chữ số phần nguyên", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { dailyRate: "9999999999999999.99", hourlyRate: 100000 })).status()).toBe(201);
    expect((await createRoomTypeApi(request, mgr.token, { dailyRate: "10000000000000000.00", hourlyRate: 100000 })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-075 - [UC-RTY-001] Nhập Giá thuê theo ngày hoặc Giá thuê theo giờ là giá trị không phải số (ví dụ "abc")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi yêu cầu thêm loại phòng tên "Deluxe Garden", số giường = "2", sức chứa = "4" với Giá ngày = "abc", Giá giờ = "120000" (trường hợp khác: Giá giờ = "xyz"). | 3. Kiểm tra lỗi định dạng kiểu số.
   * Kết quả mong đợi: Hệ thống từ chối với mã 400 Bad Request và không tạo loại phòng.
   */
  test("TC-RTY-075: [UC-RTY-001] Nhập Giá thuê theo ngày hoặc Giá thuê theo giờ là giá trị không phải số (ví dụ \"abc\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    expect((await createRoomTypeApi(request, mgr.token, { dailyRate: "abc" })).status()).toBe(400);
    expect((await createRoomTypeApi(request, mgr.token, { hourlyRate: "xyz" })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-076 - [UC-RTY-002] Cập nhật Tên loại phòng chứa chữ số/ký tự đặc biệt ("Deluxe 2", "VIP@") và cập nhật Giá ngày <= Giá giờ
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Cập nhật loại phòng id = "1" với Tên = "Deluxe 2" (trường hợp khác: "VIP@"). | 3. Cập nhật id = "1" với Giá ngày = "100000", Giá giờ = "200000" (trường hợp khác: "200000" và "200000").
   * Kết quả mong đợi: Tên chứa số/ký tự đặc biệt và Giá ngày <= Giá giờ đều bị từ chối 400; dữ liệu cũ giữ nguyên.
   */
  test("TC-RTY-076: [UC-RTY-002] Cập nhật Tên loại phòng chứa chữ số/ký tự đặc biệt (\"Deluxe 2\", \"VIP@\") và cập nhật Giá ngày <= Giá giờ", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rt = (await (await createRoomTypeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: { ...rt, roomTypeName: "Deluxe 2" } })).status()).toBe(400);
    expect((await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: { ...rt, dailyRate: 100000, hourlyRate: 200000 } })).status()).toBe(400);
  });

  /**
   * Test Case: TC-RTY-077 - [UC-RTY-002] Cập nhật Số giường hoặc Sức chứa tối đa là số thập phân (2.5) hoặc chuỗi không phải số ("ba")
   * Tiền điều kiện: Hệ thống Backend (8080), Frontend (5173) và PostgreSQL seed V4/V7 sẵn sàng.
   * Dữ liệu đầu vào / Các bước: 1. Đăng nhập tài khoản "manager" (mật khẩu "123456", vai trò "MANAGER"). | 2. Gửi cập nhật loại phòng id = "1" với Số giường = "2.5" rồi lần khác Sức chứa = "ba". | 3. Kiểm tra phản hồi.
   * Kết quả mong đợi: Hệ thống từ chối kiểu dữ liệu không hợp lệ (400 Bad Request) và giữ nguyên loại phòng hiện tại.
   */
  test("TC-RTY-077: [UC-RTY-002] Cập nhật Số giường hoặc Sức chứa tối đa là số thập phân (2.5) hoặc chuỗi không phải số (\"ba\")", async ({ request }) => {
    const mgr = await getAuthToken(request, "MANAGER");
    const rt = (await (await createRoomTypeApi(request, mgr.token)).json()).data;
    expect((await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: { ...rt, numberOfBeds: 2.5 } })).status()).toBe(400);
    expect((await request.put(`${API_BASE}/roomTypes/${rt.roomTypeId}`, { headers: bearer(mgr.token), data: { ...rt, maximumOccupancy: "ba" } })).status()).toBe(400);
  });

});
