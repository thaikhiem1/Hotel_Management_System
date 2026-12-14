package com.example.hotel.unittest;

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
         * UT-ACC-001 | Đường đi P1 (D1 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Tên đăng nhập đã tồn tại trong kho dữ liệu.
         * Kết quả mong đợi: Ném DuplicateResourceException; không truy vấn nhân viên và không lưu.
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
         * UT-ACC-002 | Đường đi P2 (D1 = Sai, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Tên đăng nhập hợp lệ nhưng không tìm thấy nhân viên theo mã 99.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không kiểm tra liên kết tài khoản và không lưu.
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
         * UT-ACC-003 | Đường đi P3 (D1 = Sai, D2 = Đúng, D3 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Nhân viên tồn tại nhưng đã gắn với tài khoản khác.
         * Kết quả mong đợi: Ném DuplicateResourceException; không gọi mã hóa mật khẩu và không lưu.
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
         * UT-ACC-004 | Đường đi P4 (D1 = Sai, D2 = Đúng, D3 = Sai) | Loại: Normal (N)
         * Đầu vào: Tên đăng nhập và mật khẩu có khoảng trắng thừa hai đầu; nhân viên Lễ tân hợp lệ chưa có tài khoản.
         * Kết quả mong đợi: Cắt khoảng trắng mật khẩu trước khi băm; tạo tài khoản vai trò RECEPTIONIST đang hoạt động; lưu 1 lần.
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
         * UT-ACC-005 | Đường đi P1 (D1 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Mã tài khoản = null, 0 hoặc số âm.
         * Kết quả mong đợi: Ném IllegalArgumentException; không truy vấn và không lưu.
         */
        @Test
        @DisplayName("UT-ACC-005: Mã tài khoản rỗng, bằng 0 hoặc số âm")
        void utAcc005_invalidAccountId() {
            assertThrows(IllegalArgumentException.class, () -> accountService.updateAccount(null, new AccountUpdateRequest()));
            assertThrows(IllegalArgumentException.class, () -> accountService.updateAccount(0, new AccountUpdateRequest()));
            assertThrows(IllegalArgumentException.class, () -> accountService.updateAccount(-5, new AccountUpdateRequest()));
            verifyNoInteractions(accountRepository);
        }

        /**
         * UT-ACC-006 | Đường đi P2 (D1 = Sai, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Mã hợp lệ nhưng không tồn tại tài khoản trong hệ thống.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không lưu.
         */
        @Test
        @DisplayName("UT-ACC-006: Không tìm thấy tài khoản theo mã")
        void utAcc006_accountNotFound() {
            when(accountRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> accountService.updateAccount(99, new AccountUpdateRequest()));

            assertEquals("Không tìm thấy tài khoản với ID: 99", ex.getMessage());
            verify(accountRepository, never()).save(any());
        }

        /**
         * UT-ACC-007 | Đường đi P3 | Loại: Normal (N)
         * Đầu vào: Không truyền trường cập nhật nào.
         * Kết quả mong đợi: Trả về thông tin hiện tại; không gọi mã hóa mật khẩu; không lưu.
         */
        @Test
        @DisplayName("UT-ACC-007: Không truyền trường cập nhật nào -> không gọi save")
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
         * UT-ACC-008 | Đường đi P4 (D3 = Đúng, D4 = Sai) | Loại: Normal (N)
         * Đầu vào: Tên đăng nhập mới sau cắt khoảng trắng trùng với tên hiện tại ("  nhanvien01  ").
         * Kết quả mong đợi: Không kiểm tra trùng với tài khoản khác; không lưu.
         */
        @Test
        @DisplayName("UT-ACC-008: Tên đăng nhập mới sau chuẩn hóa trùng tên hiện tại")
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
         * UT-ACC-009 | Đường đi P5 (D3 = Đúng, D4 = Đúng, D5 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Tên đăng nhập mới đã thuộc tài khoản khác.
         * Kết quả mong đợi: Ném DuplicateResourceException; không lưu.
         */
        @Test
        @DisplayName("UT-ACC-009: Tên đăng nhập mới đã thuộc tài khoản khác")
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
         * UT-ACC-010 | Đường đi P6 (D3 = Đúng, D4 = Đúng, D5 = Sai, D11 = Đúng) | Loại: Normal (N)
         * Đầu vào: Tên đăng nhập mới hợp lệ có khoảng trắng hai đầu ("  nhanvien02  ").
         * Kết quả mong đợi: Chuẩn hóa tên mới, lưu 1 lần và trả về tên mới.
         */
        @Test
        @DisplayName("UT-ACC-010: Cập nhật tên đăng nhập mới hợp lệ có khoảng trắng hai đầu")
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
         * UT-ACC-011 | Đường đi P7 (D6 = Đúng, D11 = Đúng) | Loại: Normal (N)
         * Đầu vào: Đổi mật khẩu mới hợp lệ có khoảng trắng thừa ("  NewPass@123  ").
         * Kết quả mong đợi: Cắt khoảng trắng mật khẩu trước khi băm; lưu 1 lần.
         */
        @Test
        @DisplayName("UT-ACC-011: Đổi mật khẩu mới hợp lệ có khoảng trắng thừa")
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
         * UT-ACC-012 | Đường đi P8 (D7 = Đúng, D8 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Vai trò mới nằm ngoài danh sách cho phép (ADMIN).
         * Kết quả mong đợi: Ném IllegalArgumentException; không lưu.
         */
        @Test
        @DisplayName("UT-ACC-012: Vai trò mới không được phép gán (ADMIN)")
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
         * UT-ACC-013 | Đường đi P9 (D7 = Đúng, D8 = Sai, D9 = Sai, D11 = Sai) | Loại: Normal (N)
         * Đầu vào: Vai trò mới giống vai trò đang giữ (RECEPTIONIST).
         * Kết quả mong đợi: Không phát sinh thao tác lưu.
         */
        @Test
        @DisplayName("UT-ACC-013: Vai trò mới giống vai trò đang giữ -> không lưu")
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
         * UT-ACC-014 | Đường đi P10 (D7 = Đúng, D8 = Sai, D9 = Đúng, D11 = Đúng) | Loại: Normal (N)
         * Đầu vào: Đổi vai trò hợp lệ RECEPTIONIST -> MANAGER.
         * Kết quả mong đợi: Cập nhật vai trò mới (và đồng bộ chức vụ nhân viên), lưu 1 lần.
         */
        @Test
        @DisplayName("UT-ACC-014: Thay đổi vai trò hợp lệ (RECEPTIONIST -> MANAGER)")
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
         * UT-ACC-015 | Đường đi P11 (D10 = Đúng, D11 = Đúng) | Loại: Normal (N)
         * Đầu vào: Chuyển trạng thái hoạt động từ true sang false (khóa tài khoản).
         * Kết quả mong đợi: Lưu trạng thái mới false chính xác.
         */
        @Test
        @DisplayName("UT-ACC-015: Chuyển trạng thái hoạt động sang đã khóa")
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
         * UT-ACC-016 | Đường đi P12 (D3..D10 cùng thay đổi nhiều trường) | Loại: Normal (N)
         * Đầu vào: Đổi đồng thời tên đăng nhập, mật khẩu mới và vai trò hợp lệ.
         * Kết quả mong đợi: Áp dụng tất cả thay đổi hợp lệ trong 1 lần lưu duy nhất.
         */
        @Test
        @DisplayName("UT-ACC-016: Thay đổi đồng thời tên đăng nhập, mật khẩu và vai trò trong một lần lưu")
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
         * UT-ACC-017 | Biên D3 & D6 | Loại: Boundary (B)
         * Đầu vào: Tên đăng nhập và mật khẩu mới chỉ gồm khoảng trắng ("   ").
         * Kết quả mong đợi: Được xem như không yêu cầu thay đổi; giữ nguyên tên/mật khẩu cũ và không lưu.
         */
        @Test
        @DisplayName("UT-ACC-017: Biên D3 & D6 - Tên đăng nhập và mật khẩu mới chỉ gồm khoảng trắng")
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
         * UT-ACC-018 | Đường đi P1 | Loại: Normal (N)
         * Đầu vào: Lọc tài khoản đang hoạt động (isActive = true) kèm phân trang.
         * Kết quả mong đợi: Truyền đúng bộ lọc và phân trang vào kho dữ liệu; trả về trang kết quả.
         */
        @Test
        @DisplayName("UT-ACC-018: Lọc danh sách tài khoản đang hoạt động kèm phân trang")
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
         * UT-ACC-019 | Đường đi bổ sung | Loại: Normal (N)
         * Đầu vào: Lọc tài khoản đã khóa (false) hoặc không truyền bộ lọc trạng thái (null).
         * Kết quả mong đợi: Xây dựng tiêu chí lọc tương ứng và trả về danh sách khớp.
         */
        @Test
        @DisplayName("UT-ACC-019: Lọc tài khoản đã khóa hoặc không truyền bộ lọc trạng thái")
        @SuppressWarnings("unchecked")
        void utAcc019_filterInactiveOrNull() {
            Pageable pageable = PageRequest.of(0, 10);
            accounts locked = existingAccount(2);
            locked.setIsActive(false);

            when(accountRepository.findAll(any(Specification.class), eq(pageable)))
                    .thenReturn(new PageImpl<>(List.of(locked), pageable, 1));
            when(accountMapper.toAccountResponse(locked)).thenReturn(toResp(locked));

            Page<AccountResponse> pFalse = accountService.getAllAccounts(pageable, false);
            Page<AccountResponse> pNull = accountService.getAllAccounts(pageable, null);

            assertEquals(1, pFalse.getTotalElements());
            assertEquals(1, pNull.getTotalElements());
            verify(accountRepository, times(2)).findAll(any(Specification.class), eq(pageable));
        }

        /**
         * UT-ACC-020 | Đường đi bổ sung trang rỗng | Loại: Normal (N)
         * Tiền điều kiện: Kho dữ liệu trả về trang rỗng.
         * Kết quả mong đợi: Trả về trang rỗng an toàn, không gọi bước chuyển đổi phần tử.
         */
        @Test
        @DisplayName("UT-ACC-020: Kho dữ liệu trả về trang rỗng -> không gọi mapper")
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
