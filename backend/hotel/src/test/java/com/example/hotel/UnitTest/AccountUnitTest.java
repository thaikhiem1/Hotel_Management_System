package com.example.hotel.UnitTest;

import com.example.hotel.Enums.Role;
import com.example.hotel.exception.DuplicateResourceException;
import com.example.hotel.exception.ResourceNotFoundException;
import com.example.hotel.mapper.AccountMapper;
import com.example.hotel.mapper.EmployeeMapper;
import com.example.hotel.models.dto.request.AccountCreateRequest;
import com.example.hotel.models.dto.request.AccountUpdateRequest;
import com.example.hotel.models.dto.response.AccountResponse;
import com.example.hotel.models.entities.accounts;
import com.example.hotel.models.entities.employees;
import com.example.hotel.repositorys.AccountRepository;
import com.example.hotel.repositorys.EmployeeRepository;
import com.example.hotel.services.impl.AccountService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Bộ Unit Test phân hệ Quản lý Tài khoản (ACC).
 * Ánh xạ 1-1 từ Lab2_V2.xls (sheets FN-ACC-001, FN-ACC-002, FN-ACC-003) và TestDesignSpecification_V2.docx.
 * Tổng số test case: 20 (UT-ACC-001 đến UT-ACC-020).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("ACC - Unit Test Phân hệ Quản lý Tài khoản")
class AccountUnitTest {

    @Mock AccountRepository accountRepository;
    @Mock EmployeeRepository employeeRepository;
    @Mock AccountMapper accountMapper;
    @Mock EmployeeMapper employeeMapper;
    @Mock PasswordEncoder passwordEncoder;

    @InjectMocks AccountService accountService;

    private static employees receptionistEmp(Integer id) {
        employees e = new employees();
        e.setEmployeeId(id);
        e.setFullName("Nguyễn Văn A");
        e.setPosition("RECEPTIONIST");
        e.setEmail("nva@hotel.vn");
        e.setIsActive(true);
        return e;
    }

    private static accounts existingAccount(Integer id) {
        accounts a = new accounts();
        a.setAccountId(id);
        a.setUsername("nhanvien01");
        a.setPasswordHash("OLD_HASH");
        a.setRole(Role.RECEPTIONIST);
        a.setIsActive(true);
        a.setEmployee(receptionistEmp(1));
        return a;
    }

    private static AccountResponse toResp(accounts a) {
        return new AccountResponse(
                a.getAccountId(), a.getUsername(), a.getRole(),
                a.getEmployee().getEmployeeId(), a.getEmployee().getFullName(),
                a.getEmployee().getPosition(), a.getEmployee().getEmail(), a.getIsActive());
    }

    // =========================================================================
    // FN-ACC-001: Tạo tài khoản (4 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-ACC-001: Tạo tài khoản (UC-ACC-001, V(G)=4)")
    class CreateAccountTests {


        /**
         * Test Case: UT-ACC-001 - Tên đăng nhập đã tồn tại trong kho dữ liệu | Loại: Abnormal (A) | Hàm: FN-ACC-001
         * Tiền điều kiện: Tên đăng nhập "admin" đã tồn tại trong kho dữ liệu
         * Dữ liệu đầu vào: Tên đăng nhập: "admin"; Mật khẩu: "MatKhau@123"; Mã nhân viên liên kết: employeeId = 1
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Không truy vấn nhân viên và không lưu tài khoản (Lỗi trùng lặp dữ liệu)
         */
        @Test
        @DisplayName("UT-ACC-001: Tên đăng nhập đã tồn tại trong kho dữ liệu")
        void utAcc001_duplicateUsername() {
            AccountCreateRequest req = new AccountCreateRequest("admin", "MatKhau@123", 1);
            when(accountRepository.existsByUsername("admin")).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> accountService.createAccount(req));

            assertEquals("Tên đăng nhập 'admin' đã tồn tại trong hệ thống", ex.getMessage());
            verifyNoInteractions(employeeRepository, passwordEncoder, accountMapper);
            verify(accountRepository, never()).save(any());
        }


        /**
         * Test Case: UT-ACC-002 - Tên đăng nhập hợp lệ nhưng không tìm thấy nhân viên | Loại: Abnormal (A) | Hàm: FN-ACC-001
         * Tiền điều kiện: Tên "nhanvien01" chưa tồn tại; không tìm thấy nhân viên id = 99
         * Dữ liệu đầu vào: Tên đăng nhập: "nhanvien01"; Mật khẩu: "MatKhau@123"; Mã nhân viên liên kết: employeeId = 99
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Sai)
         * Kết quả mong đợi: Không kiểm tra liên kết tài khoản và không lưu (Lỗi không tìm thấy nhân viên)
         */
        @Test
        @DisplayName("UT-ACC-002: Tên đăng nhập hợp lệ nhưng không tìm thấy nhân viên")
        void utAcc002_employeeNotFound() {
            AccountCreateRequest req = new AccountCreateRequest("nhanvien01", "MatKhau@123", 99);
            when(accountRepository.existsByUsername("nhanvien01")).thenReturn(false);
            when(employeeRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> accountService.createAccount(req));

            assertEquals("Không tìm thấy nhân viên với ID: 99", ex.getMessage());
            verify(accountRepository, never()).existsByEmployee_EmployeeId(anyInt());
            verify(accountRepository, never()).save(any());
        }


        /**
         * Test Case: UT-ACC-003 - Nhân viên tồn tại nhưng đã có tài khoản | Loại: Abnormal (A) | Hàm: FN-ACC-001
         * Tiền điều kiện: Tên "nhanvien01" chưa tồn tại; nhân viên id = 1 ("Nguyễn Văn A") đã có tài khoản
         * Dữ liệu đầu vào: Tên đăng nhập: "nhanvien01"; Mật khẩu: "MatKhau@123"; Mã nhân viên liên kết: employeeId = 1
         * Đường đi Basis Path: P3 (D1 = Sai, D2 = Đúng, D3 = Đúng)
         * Kết quả mong đợi: Không gọi bước mã hóa mật khẩu và không lưu (Lỗi trùng lặp dữ liệu)
         */
        @Test
        @DisplayName("UT-ACC-003: Nhân viên tồn tại nhưng đã có tài khoản")
        void utAcc003_employeeAlreadyHasAccount() {
            AccountCreateRequest req = new AccountCreateRequest("nhanvien01", "MatKhau@123", 1);
            when(accountRepository.existsByUsername("nhanvien01")).thenReturn(false);
            when(employeeRepository.findById(1)).thenReturn(Optional.of(receptionistEmp(1)));
            when(accountRepository.existsByEmployee_EmployeeId(1)).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> accountService.createAccount(req));

            assertEquals("Nhân viên 'Nguyễn Văn A' đã có tài khoản trong hệ thống", ex.getMessage());
            verifyNoInteractions(passwordEncoder, accountMapper);
            verify(accountRepository, never()).save(any());
        }


        /**
         * Test Case: UT-ACC-004 - Tạo tài khoản thành công với tên và mật khẩu có khoảng trắng hai đầu | Loại: Normal (N) | Hàm: FN-ACC-001
         * Tiền điều kiện: Tên "nhanvien01" chưa tồn tại; nhân viên id = 1 ("Nguyễn Văn A", RECEPTIONIST) chưa có tài khoản
         * Dữ liệu đầu vào: Tên đăng nhập: "  nhanvien01  "; Mật khẩu: "  MatKhau@123  "; Mã nhân viên liên kết: employeeId = 1
         * Đường đi Basis Path: P4 (D1 = Sai, D2 = Đúng, D3 = Sai)
         * Kết quả mong đợi: Cắt khoảng trắng tên/mật khẩu, băm thành "HASHED_PW", tạo tài khoản vai trò RECEPTIONIST đang hoạt động và lưu một lần ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-004: Tạo tài khoản thành công với tên và mật khẩu có khoảng trắng hai đầu")
        void utAcc004_createSuccessWithTrimmedInputs() {
            employees emp = receptionistEmp(1);
            AccountCreateRequest req = new AccountCreateRequest("  nhanvien01  ", "  MatKhau@123  ", 1);

            when(accountRepository.existsByUsername("nhanvien01")).thenReturn(false);
            when(employeeRepository.findById(1)).thenReturn(Optional.of(emp));
            when(accountRepository.existsByEmployee_EmployeeId(1)).thenReturn(false);
            when(passwordEncoder.encode("MatKhau@123")).thenReturn("HASHED_PW");
            when(accountRepository.save(any(accounts.class))).thenAnswer(inv -> inv.getArgument(0));
            when(accountMapper.toAccountResponse(any(accounts.class))).thenAnswer(inv -> toResp(inv.getArgument(0)));

            AccountResponse res = accountService.createAccount(req);

            ArgumentCaptor<accounts> captor = ArgumentCaptor.forClass(accounts.class);
            verify(accountRepository, times(1)).save(captor.capture());
            accounts saved = captor.getValue();

            assertEquals("nhanvien01", saved.getUsername());
            assertEquals("HASHED_PW", saved.getPasswordHash());
            assertEquals(Role.RECEPTIONIST, saved.getRole());
            assertTrue(saved.getIsActive());
            assertEquals("nhanvien01", res.getUsername());
        }
    }

    // =========================================================================
    // FN-ACC-002: Cập nhật tài khoản và vai trò (13 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-ACC-002: Cập nhật tài khoản và vai trò (UC-ACC-002/003, V(G)=12 + 1 biên)")
    class UpdateAccountTests {


        /**
         * Test Case: UT-ACC-005 - Mã tài khoản = null | Loại: Abnormal (A) | Hàm: FN-ACC-002
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra accountId <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã tài khoản: accountId = null; Tên đăng nhập mới: null (không truyền); Mật khẩu mới: null (không truyền); Vai trò mới: null (không truyền); Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Dừng xử lý, không truy vấn kho dữ liệu và không lưu (Lỗi tham số không hợp lệ)
         */
        @Test
        @DisplayName("UT-ACC-005: Mã tài khoản = null")
        void utAcc005_nullAccountId() {
            assertThrows(IllegalArgumentException.class, () -> accountService.updateAccount(null, new AccountUpdateRequest()));
            verifyNoInteractions(accountRepository);
        }


        /**
         * Test Case: UT-ACC-006 - Biên mã tài khoản = 0 | Loại: Boundary (B) | Hàm: FN-ACC-002
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra accountId <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã tài khoản: accountId = 0 (biên dưới); Tên đăng nhập mới: null (không truyền); Mật khẩu mới: null (không truyền); Vai trò mới: null (không truyền); Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Dừng xử lý, không truy vấn kho dữ liệu và không lưu (Lỗi tham số không hợp lệ)
         */
        @Test
        @DisplayName("UT-ACC-006: Biên mã tài khoản = 0")
        void utAcc005b_zeroAccountId() {
            assertThrows(IllegalArgumentException.class, () -> accountService.updateAccount(0, new AccountUpdateRequest()));
            verifyNoInteractions(accountRepository);
        }


        /**
         * Test Case: UT-ACC-007 - Mã tài khoản số âm (-5) | Loại: Abnormal (A) | Hàm: FN-ACC-002
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra accountId <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã tài khoản: accountId = -5 (số âm); Tên đăng nhập mới: null (không truyền); Mật khẩu mới: null (không truyền); Vai trò mới: null (không truyền); Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Dừng xử lý, không truy vấn kho dữ liệu và không lưu (Lỗi tham số không hợp lệ)
         */
        @Test
        @DisplayName("UT-ACC-007: Mã tài khoản số âm (-5)")
        void utAcc005c_negativeAccountId() {
            assertThrows(IllegalArgumentException.class, () -> accountService.updateAccount(-5, new AccountUpdateRequest()));
            verifyNoInteractions(accountRepository);
        }


        /**
         * Test Case: UT-ACC-008 - Không tìm thấy tài khoản theo mã | Loại: Abnormal (A) | Hàm: FN-ACC-002
         * Tiền điều kiện: Không tìm thấy tài khoản theo accountId = 99
         * Dữ liệu đầu vào: Mã tài khoản: accountId = 99; Tên đăng nhập mới: null (không truyền); Mật khẩu mới: null (không truyền); Vai trò mới: null (không truyền); Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Sai)
         * Kết quả mong đợi: Dừng xử lý sau khi truy vấn không thấy, không lưu (Lỗi không tìm thấy tài khoản)
         */
        @Test
        @DisplayName("UT-ACC-008: Không tìm thấy tài khoản theo mã")
        void utAcc006_accountNotFound() {
            when(accountRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> accountService.updateAccount(99, new AccountUpdateRequest()));

            assertEquals("Không tìm thấy tài khoản với ID: 99", ex.getMessage());
            verify(accountRepository, never()).save(any());
        }


        /**
         * Test Case: UT-ACC-009 - Không truyền trường cập nhật nào -> không gọi save | Loại: Normal (N) | Hàm: FN-ACC-002
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", RECEPTIONIST, active = true) tồn tại
         * Dữ liệu đầu vào: Mã tài khoản: accountId = 1; Tên đăng nhập mới: null (không truyền); Mật khẩu mới: null (không truyền); Vai trò mới: null (không truyền); Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: P3
         * Kết quả mong đợi: Không phát sinh thao tác lưu, trả về thông tin hiện tại ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-009: Không truyền trường cập nhật nào -> không gọi save")
        void utAcc007_noFieldsProvided() {
            accounts cur = existingAccount(1);
            when(accountRepository.findById(1)).thenReturn(Optional.of(cur));
            when(accountMapper.toAccountResponse(cur)).thenReturn(toResp(cur));

            AccountResponse res = accountService.updateAccount(1, new AccountUpdateRequest());

            assertEquals("nhanvien01", res.getUsername());
            verify(accountRepository, never()).save(any());
            verifyNoInteractions(passwordEncoder);
        }


        /**
         * Test Case: UT-ACC-010 - Tên đăng nhập mới sau chuẩn hóa trùng tên hiện tại | Loại: Normal (N) | Hàm: FN-ACC-002
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", RECEPTIONIST, active = true) tồn tại
         * Dữ liệu đầu vào: Mã tài khoản: accountId = 1; Tên đăng nhập mới: "  nhanvien01  " (trùng tên hiện tại sau trim); Mật khẩu mới: null (không truyền); Vai trò mới: null (không truyền); Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: P4 (D3 = Đúng, D4 = Sai)
         * Kết quả mong đợi: Không phát sinh thao tác lưu, trả về thông tin hiện tại ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-010: Tên đăng nhập mới sau chuẩn hóa trùng tên hiện tại")
        void utAcc008_sameUsernameAfterTrim() {
            accounts cur = existingAccount(1);
            when(accountRepository.findById(1)).thenReturn(Optional.of(cur));
            when(accountMapper.toAccountResponse(cur)).thenReturn(toResp(cur));

            AccountUpdateRequest req = new AccountUpdateRequest();
            req.setUsername("  nhanvien01  ");

            accountService.updateAccount(1, req);

            verify(accountRepository, never()).existsByUsernameAndAccountIdNot(anyString(), anyInt());
            verify(accountRepository, never()).save(any());
        }


        /**
         * Test Case: UT-ACC-011 - Tên đăng nhập mới đã thuộc tài khoản khác | Loại: Abnormal (A) | Hàm: FN-ACC-002
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", RECEPTIONIST, active = true) tồn tại; Tên "taken_user" đã thuộc về tài khoản khác (accountId != 1)
         * Dữ liệu đầu vào: Mã tài khoản: accountId = 1; Tên đăng nhập mới: "taken_user"; Mật khẩu mới: null (không truyền); Vai trò mới: null (không truyền); Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: P5 (D3 = Đúng, D4 = Đúng, D5 = Đúng)
         * Kết quả mong đợi: Không lưu thay đổi vào kho dữ liệu (Lỗi trùng lặp tên đăng nhập)
         */
        @Test
        @DisplayName("UT-ACC-011: Tên đăng nhập mới đã thuộc tài khoản khác")
        void utAcc009_duplicateNewUsername() {
            accounts cur = existingAccount(1);
            when(accountRepository.findById(1)).thenReturn(Optional.of(cur));
            when(accountRepository.existsByUsernameAndAccountIdNot("taken_user", 1)).thenReturn(true);

            AccountUpdateRequest req = new AccountUpdateRequest();
            req.setUsername("taken_user");

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> accountService.updateAccount(1, req));

            assertEquals("Tên đăng nhập 'taken_user' đã tồn tại trong hệ thống", ex.getMessage());
            verify(accountRepository, never()).save(any());
        }


        /**
         * Test Case: UT-ACC-012 - Cập nhật tên đăng nhập mới hợp lệ có khoảng trắng hai đầu | Loại: Normal (N) | Hàm: FN-ACC-002
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", RECEPTIONIST, active = true) tồn tại
         * Dữ liệu đầu vào: Mã tài khoản: accountId = 1; Tên đăng nhập mới: "  nhanvien02  "; Mật khẩu mới: null (không truyền); Vai trò mới: null (không truyền); Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: P6 (D3 = Đúng, D4 = Đúng, D5 = Sai, D11 = Đúng)
         * Kết quả mong đợi: Chuẩn hóa "nhanvien02" và lưu một lần ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-012: Cập nhật tên đăng nhập mới hợp lệ có khoảng trắng hai đầu")
        void utAcc010_updateUsernameSuccess() {
            accounts cur = existingAccount(1);
            when(accountRepository.findById(1)).thenReturn(Optional.of(cur));
            when(accountRepository.existsByUsernameAndAccountIdNot("nhanvien02", 1)).thenReturn(false);
            when(accountRepository.save(any(accounts.class))).thenAnswer(inv -> inv.getArgument(0));
            when(accountMapper.toAccountResponse(any(accounts.class))).thenAnswer(inv -> toResp(inv.getArgument(0)));

            AccountUpdateRequest req = new AccountUpdateRequest();
            req.setUsername("  nhanvien02  ");

            AccountResponse res = accountService.updateAccount(1, req);

            assertEquals("nhanvien02", res.getUsername());
            verify(accountRepository, times(1)).save(cur);
        }


        /**
         * Test Case: UT-ACC-013 - Đổi mật khẩu mới hợp lệ có khoảng trắng thừa | Loại: Normal (N) | Hàm: FN-ACC-002
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", RECEPTIONIST, active = true) tồn tại
         * Dữ liệu đầu vào: Mã tài khoản: accountId = 1; Tên đăng nhập mới: null (không truyền); Mật khẩu mới: "  NewPass@123  "; Vai trò mới: null (không truyền); Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: P7 (D6 = Đúng, D11 = Đúng)
         * Kết quả mong đợi: Cắt khoảng trắng mật khẩu "NewPass@123" trước khi băm "NEW_HASH" và lưu một lần ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-013: Đổi mật khẩu mới hợp lệ có khoảng trắng thừa")
        void utAcc011_updatePasswordSuccess() {
            accounts cur = existingAccount(1);
            when(accountRepository.findById(1)).thenReturn(Optional.of(cur));
            when(passwordEncoder.encode("NewPass@123")).thenReturn("NEW_HASH");
            when(accountRepository.save(any(accounts.class))).thenAnswer(inv -> inv.getArgument(0));
            when(accountMapper.toAccountResponse(any(accounts.class))).thenAnswer(inv -> toResp(inv.getArgument(0)));

            AccountUpdateRequest req = new AccountUpdateRequest();
            req.setNewPassword("  NewPass@123  ");

            accountService.updateAccount(1, req);

            assertEquals("NEW_HASH", cur.getPasswordHash());
            verify(passwordEncoder).encode("NewPass@123");
            verify(accountRepository, times(1)).save(cur);
        }


        /**
         * Test Case: UT-ACC-014 - Vai trò mới không được phép gán (ADMIN) | Loại: Abnormal (A) | Hàm: FN-ACC-002
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", RECEPTIONIST, active = true) tồn tại
         * Dữ liệu đầu vào: Mã tài khoản: accountId = 1; Tên đăng nhập mới: null (không truyền); Mật khẩu mới: null (không truyền); Vai trò mới: ADMIN; Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: P8 (D7 = Đúng, D8 = Đúng)
         * Kết quả mong đợi: Không lưu thay đổi vào kho dữ liệu (Lỗi tham số không hợp lệ)
         */
        @Test
        @DisplayName("UT-ACC-014: Vai trò mới không được phép gán (ADMIN)")
        void utAcc012_forbiddenRole() {
            accounts cur = existingAccount(1);
            when(accountRepository.findById(1)).thenReturn(Optional.of(cur));

            AccountUpdateRequest req = new AccountUpdateRequest();
            req.setRole(Role.ADMIN);

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> accountService.updateAccount(1, req));

            assertEquals("Role không được phép gán: ADMIN", ex.getMessage());
            verify(accountRepository, never()).save(any());
        }


        /**
         * Test Case: UT-ACC-015 - Vai trò mới giống vai trò đang giữ -> không lưu | Loại: Normal (N) | Hàm: FN-ACC-002
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", RECEPTIONIST, active = true) tồn tại
         * Dữ liệu đầu vào: Mã tài khoản: accountId = 1; Tên đăng nhập mới: null (không truyền); Mật khẩu mới: null (không truyền); Vai trò mới: RECEPTIONIST (giống hiện tại); Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: P9 (D7 = Đúng, D8 = Sai, D9 = Sai, D11 = Sai)
         * Kết quả mong đợi: Không phát sinh thao tác lưu, trả về thông tin hiện tại ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-015: Vai trò mới giống vai trò đang giữ -> không lưu")
        void utAcc013_sameRoleSkipsSave() {
            accounts cur = existingAccount(1);
            when(accountRepository.findById(1)).thenReturn(Optional.of(cur));
            when(accountMapper.toAccountResponse(cur)).thenReturn(toResp(cur));

            AccountUpdateRequest req = new AccountUpdateRequest();
            req.setRole(Role.RECEPTIONIST);

            accountService.updateAccount(1, req);

            verify(accountRepository, never()).save(any());
        }


        /**
         * Test Case: UT-ACC-016 - Thay đổi vai trò hợp lệ (RECEPTIONIST -> MANAGER) | Loại: Normal (N) | Hàm: FN-ACC-002
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", RECEPTIONIST, active = true) tồn tại
         * Dữ liệu đầu vào: Mã tài khoản: accountId = 1; Tên đăng nhập mới: null (không truyền); Mật khẩu mới: null (không truyền); Vai trò mới: MANAGER; Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: P10 (D7 = Đúng, D8 = Sai, D9 = Đúng, D11 = Đúng)
         * Kết quả mong đợi: Cập nhật vai trò MANAGER (đồng bộ chức vụ nhân viên) và lưu một lần ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-016: Thay đổi vai trò hợp lệ (RECEPTIONIST -> MANAGER)")
        void utAcc014_updateRoleSuccess() {
            accounts cur = existingAccount(1);
            when(accountRepository.findById(1)).thenReturn(Optional.of(cur));
            when(accountRepository.save(any(accounts.class))).thenAnswer(inv -> inv.getArgument(0));
            when(accountMapper.toAccountResponse(any(accounts.class))).thenAnswer(inv -> toResp(inv.getArgument(0)));

            AccountUpdateRequest req = new AccountUpdateRequest();
            req.setRole(Role.MANAGER);

            AccountResponse res = accountService.updateAccount(1, req);

            assertEquals(Role.MANAGER, res.getRole());
            assertEquals("MANAGER", cur.getEmployee().getPosition());
            verify(accountRepository, times(1)).save(cur);
        }


        /**
         * Test Case: UT-ACC-017 - Chuyển trạng thái hoạt động sang đã khóa | Loại: Normal (N) | Hàm: FN-ACC-002
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", RECEPTIONIST, active = true) tồn tại
         * Dữ liệu đầu vào: Mã tài khoản: accountId = 1; Tên đăng nhập mới: null (không truyền); Mật khẩu mới: null (không truyền); Vai trò mới: null (không truyền); Trạng thái hoạt động: false (khóa tài khoản)
         * Đường đi Basis Path: P11 (D10 = Đúng, D11 = Đúng)
         * Kết quả mong đợi: Lưu trạng thái isActive = false chính xác ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-017: Chuyển trạng thái hoạt động sang đã khóa")
        void utAcc015_lockAccountSuccess() {
            accounts cur = existingAccount(1);
            when(accountRepository.findById(1)).thenReturn(Optional.of(cur));
            when(accountRepository.save(any(accounts.class))).thenAnswer(inv -> inv.getArgument(0));
            when(accountMapper.toAccountResponse(any(accounts.class))).thenAnswer(inv -> toResp(inv.getArgument(0)));

            AccountUpdateRequest req = new AccountUpdateRequest();
            req.setIsActive(false);

            AccountResponse res = accountService.updateAccount(1, req);

            assertFalse(res.getIsActive());
            verify(accountRepository, times(1)).save(cur);
        }


        /**
         * Test Case: UT-ACC-018 - Thay đổi đồng thời tên đăng nhập, mật khẩu và vai trò trong một lần lưu | Loại: Normal (N) | Hàm: FN-ACC-002
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", RECEPTIONIST, active = true) tồn tại
         * Dữ liệu đầu vào: Mã tài khoản: accountId = 1; Tên đăng nhập mới: "  manager01  "; Mật khẩu mới: "  Mgr@2026  "; Vai trò mới: MANAGER; Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: P12 (D3..D10 cùng thay đổi nhiều trường)
         * Kết quả mong đợi: Cập nhật đồng thời "manager01", băm "Mgr@2026" thành "HASH_MGR" và vai trò MANAGER trong một lần lưu ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-018: Thay đổi đồng thời tên đăng nhập, mật khẩu và vai trò trong một lần lưu")
        void utAcc016_updateMultipleFieldsOnce() {
            accounts cur = existingAccount(1);
            when(accountRepository.findById(1)).thenReturn(Optional.of(cur));
            when(accountRepository.existsByUsernameAndAccountIdNot("manager01", 1)).thenReturn(false);
            when(passwordEncoder.encode("Mgr@2026")).thenReturn("HASH_MGR");
            when(accountRepository.save(any(accounts.class))).thenAnswer(inv -> inv.getArgument(0));
            when(accountMapper.toAccountResponse(any(accounts.class))).thenAnswer(inv -> toResp(inv.getArgument(0)));

            AccountUpdateRequest req = new AccountUpdateRequest();
            req.setUsername("  manager01  ");
            req.setNewPassword("  Mgr@2026  ");
            req.setRole(Role.MANAGER);

            AccountResponse res = accountService.updateAccount(1, req);

            assertEquals("manager01", res.getUsername());
            assertEquals("HASH_MGR", cur.getPasswordHash());
            assertEquals(Role.MANAGER, res.getRole());
            verify(accountRepository, times(1)).save(cur);
        }


        /**
         * Test Case: UT-ACC-019 - Biên D3 & D6 - Tên đăng nhập và mật khẩu mới chỉ gồm khoảng trắng | Loại: Boundary (B) | Hàm: FN-ACC-002
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", RECEPTIONIST, active = true) tồn tại
         * Dữ liệu đầu vào: Mã tài khoản: accountId = 1; Tên đăng nhập mới: "   " (chỉ gồm khoảng trắng); Mật khẩu mới: "   " (chỉ gồm khoảng trắng); Vai trò mới: null (không truyền); Trạng thái hoạt động: null (không truyền / giữ nguyên)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Không phát sinh thao tác lưu, trả về thông tin hiện tại ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-019: Biên D3 & D6 - Tên đăng nhập và mật khẩu mới chỉ gồm khoảng trắng")
        void utAcc017_whitespaceOnlyUsernameAndPasswordIgnored() {
            accounts cur = existingAccount(1);
            when(accountRepository.findById(1)).thenReturn(Optional.of(cur));
            when(accountMapper.toAccountResponse(cur)).thenReturn(toResp(cur));

            AccountUpdateRequest req = new AccountUpdateRequest();
            req.setUsername("   ");
            req.setNewPassword("   ");

            AccountResponse res = accountService.updateAccount(1, req);

            assertEquals("nhanvien01", res.getUsername());
            assertEquals("OLD_HASH", cur.getPasswordHash());
            verifyNoInteractions(passwordEncoder);
            verify(accountRepository, never()).save(any());
        }
    }

    // =========================================================================
    // FN-ACC-003: Truy vấn danh sách tài khoản (3 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-ACC-003: Truy vấn danh sách tài khoản (UC-ACC-004, V(G)=1 + 2 bổ sung)")
    class GetAllAccountsTests {


        /**
         * Test Case: UT-ACC-020 - Lọc danh sách tài khoản đang hoạt động kèm phân trang | Loại: Normal (N) | Hàm: FN-ACC-003
         * Tiền điều kiện: Kho dữ liệu trả về 1 tài khoản đang hoạt động (id = 1, "nhanvien01")
         * Dữ liệu đầu vào: Bộ lọc trạng thái hoạt động (isActive): true; Tham số phân trang: page = 0, size = 10
         * Đường đi Basis Path: P1
         * Kết quả mong đợi: Truyền bộ lọc active = true và phân trang (0, 10); trả về 1 bản ghi "nhanvien01" không chứa mật khẩu ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-020: Lọc danh sách tài khoản đang hoạt động kèm phân trang")
        @SuppressWarnings("unchecked")
        void utAcc018_filterActiveAccounts() {
            Pageable pageable = PageRequest.of(0, 10);
            accounts acc = existingAccount(1);
            when(accountRepository.findAll(any(Specification.class), eq(pageable)))
                    .thenReturn(new PageImpl<>(List.of(acc), pageable, 1));
            when(accountMapper.toAccountResponse(acc)).thenReturn(toResp(acc));

            Page<AccountResponse> page = accountService.getAllAccounts(pageable, true);

            assertEquals(1, page.getTotalElements());
            assertEquals("nhanvien01", page.getContent().get(0).getUsername());
            verify(accountRepository).findAll(any(Specification.class), eq(pageable));
        }


        /**
         * Test Case: UT-ACC-021 - Lọc tài khoản đã khóa (active = false) | Loại: Normal (N) | Hàm: FN-ACC-003
         * Tiền điều kiện: Kho dữ liệu trả về 1 tài khoản đã khóa (id = 2, active = false)
         * Dữ liệu đầu vào: Bộ lọc trạng thái hoạt động (isActive): false; Tham số phân trang: page = 0, size = 10
         * Đường đi Basis Path: bổ sung
         * Kết quả mong đợi: Truyền bộ lọc active = false; trả về 1 bản ghi tài khoản đã khóa ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-021: Lọc tài khoản đã khóa (active = false)")
        @SuppressWarnings("unchecked")
        void utAcc019a_filterInactiveAccounts() {
            Pageable pageable = PageRequest.of(0, 10);
            accounts locked = existingAccount(2);
            locked.setIsActive(false);

            when(accountRepository.findAll(any(Specification.class), eq(pageable)))
                    .thenReturn(new PageImpl<>(List.of(locked), pageable, 1));
            when(accountMapper.toAccountResponse(locked)).thenReturn(toResp(locked));

            Page<AccountResponse> pFalse = accountService.getAllAccounts(pageable, false);

            assertEquals(1, pFalse.getTotalElements());
            verify(accountRepository, times(1)).findAll(any(Specification.class), eq(pageable));
        }


        /**
         * Test Case: UT-ACC-022 - Truy vấn danh sách tài khoản không truyền bộ lọc (active = null) | Loại: Normal (N) | Hàm: FN-ACC-003
         * Tiền điều kiện: Kho dữ liệu trả về 1 tài khoản đã khóa (id = 2, active = false)
         * Dữ liệu đầu vào: Bộ lọc trạng thái hoạt động (isActive): null (không lọc trạng thái); Tham số phân trang: page = 0, size = 10
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Truyền bộ lọc active = null; trả về danh sách toàn bộ tài khoản khớp trang ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-022: Truy vấn danh sách tài khoản không truyền bộ lọc (active = null)")
        @SuppressWarnings("unchecked")
        void utAcc019b_filterAllWhenActiveNull() {
            Pageable pageable = PageRequest.of(0, 10);
            accounts locked = existingAccount(2);
            locked.setIsActive(false);

            when(accountRepository.findAll(any(Specification.class), eq(pageable)))
                    .thenReturn(new PageImpl<>(List.of(locked), pageable, 1));
            when(accountMapper.toAccountResponse(locked)).thenReturn(toResp(locked));

            Page<AccountResponse> pNull = accountService.getAllAccounts(pageable, null);

            assertEquals(1, pNull.getTotalElements());
            verify(accountRepository, times(1)).findAll(any(Specification.class), eq(pageable));
        }


        /**
         * Test Case: UT-ACC-023 - Kho dữ liệu trả về trang rỗng -> không gọi mapper | Loại: Normal (N) | Hàm: FN-ACC-003
         * Tiền điều kiện: Kho dữ liệu trả về trang kết quả rỗng (0 phần tử)
         * Dữ liệu đầu vào: Bộ lọc trạng thái hoạt động (isActive): true; Tham số phân trang: page = 0, size = 10
         * Đường đi Basis Path: bổ sung trang rỗng
         * Kết quả mong đợi: Trả về trang rỗng (0 phần tử) và không gọi bước chuyển đổi phần tử ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ACC-023: Kho dữ liệu trả về trang rỗng -> không gọi mapper")
        @SuppressWarnings("unchecked")
        void utAcc020_emptyPage() {
            Pageable pageable = PageRequest.of(0, 10);
            when(accountRepository.findAll(any(Specification.class), eq(pageable)))
                    .thenReturn(Page.empty(pageable));

            Page<AccountResponse> page = accountService.getAllAccounts(pageable, true);

            assertTrue(page.isEmpty());
            verifyNoInteractions(accountMapper);
        }
    }
}
