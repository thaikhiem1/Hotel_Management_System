package com.example.hotel.UnitTest;

import com.example.hotel.Enums.Role;
import com.example.hotel.mapper.EmployeeMapper;
import com.example.hotel.models.dto.request.LoginRequest;
import com.example.hotel.models.dto.response.EmployeeResponse;
import com.example.hotel.models.dto.response.LoginResponse;
import com.example.hotel.models.entities.accounts;
import com.example.hotel.models.entities.employees;
import com.example.hotel.repositorys.AccountRepository;
import com.example.hotel.security.CustomUserDetails;
import com.example.hotel.security.JwtService;
import com.example.hotel.services.impl.AuthService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Bộ Unit Test phân hệ Xác thực và Phân quyền (AUTH).
 * Ánh xạ 1-1 từ Lab2_V2.xls (sheet FN-AUTH-001) và TestDesignSpecification_V2.docx (Basis Path Testing).
 * Tổng số test case: 4 (UT-AUTH-001 đến UT-AUTH-004).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("AUTH - Unit Test Phân hệ Xác thực và Phân quyền")
class AuthUnitTest {

    @Mock AccountRepository accountRepository;
    @Mock PasswordEncoder passwordEncoder;
    @Mock JwtService jwtService;
    @Mock EmployeeMapper employeeMapper;

    @InjectMocks AuthService authService;

    private static final String INVALID_MSG = "Tên đăng nhập hoặc mật khẩu không đúng";
    private static final String DISABLED_MSG = "Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ quản trị viên";

    private static accounts activeAccount() {
        employees emp = new employees();
        emp.setEmployeeId(10);
        emp.setFullName("Nguyễn Văn A");
        emp.setPosition("RECEPTIONIST");
        emp.setIsActive(true);

        accounts acc = new accounts();
        acc.setAccountId(1);
        acc.setUsername("nhanvien01");
        acc.setPasswordHash("HASHED_PW");
        acc.setRole(Role.RECEPTIONIST);
        acc.setIsActive(true);
        acc.setEmployee(emp);
        return acc;
    }

    private static EmployeeResponse employeeResp() {
        return new EmployeeResponse(
                10, "Nguyễn Văn A", "RECEPTIONIST", new BigDecimal("8000000"),
                "0912345678", "079012345678", LocalDate.of(1998, 1, 15),
                "Nam", "TP.HCM", "a@hotel.vn", "/avatars/profileNam.jpg", true);
    }

    @Nested
    @DisplayName("FN-AUTH-001: Xác thực đăng nhập (UC-AUTH-001, V(G)=4)")
    class LoginTests {


        /**
         * Test Case: UT-AUTH-001 - Tên đăng nhập sau chuẩn hóa không có trong kho dữ liệu | Loại: Abnormal (A) | Hàm: FN-AUTH-001
         * Tiền điều kiện: Tài khoản "khongtontai" không tồn tại trong kho dữ liệu
         * Dữ liệu đầu vào: Tên đăng nhập: "khongtontai"; Mật khẩu: "Pass@123"
         * Đường đi Basis Path: P1 (D1 = Sai)
         * Kết quả mong đợi: Không trả về kết quả (dừng trước bước đối chiếu mật khẩu và sinh mã phiên) (Lỗi xác thực sai thông tin đăng nhập)
         */
        @Test
        @DisplayName("UT-AUTH-001: Tên đăng nhập sau chuẩn hóa không có trong kho dữ liệu")
        void utAuth001_usernameNotFound() {
            LoginRequest req = new LoginRequest();
            req.setUsername("khongtontai");
            req.setPassword("Pass@123");

            when(accountRepository.findByUsername("khongtontai")).thenReturn(Optional.empty());

            BadCredentialsException ex = assertThrows(
                    BadCredentialsException.class,
                    () -> authService.login(req));

            assertEquals(INVALID_MSG, ex.getMessage());
            verify(accountRepository).findByUsername("khongtontai");
            verifyNoInteractions(passwordEncoder, jwtService, employeeMapper);
        }


        /**
         * Test Case: UT-AUTH-002 - Tìm thấy tài khoản nhưng mật khẩu không khớp giá trị băm | Loại: Abnormal (A) | Hàm: FN-AUTH-001
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", băm của "Pass@123", vai trò RECEPTIONIST, đang hoạt động)
         * Dữ liệu đầu vào: Tên đăng nhập: "nhanvien01"; Mật khẩu: "SaiMatKhau"
         * Đường đi Basis Path: P2 (D1 = Đúng, D2 = Sai)
         * Kết quả mong đợi: Không trả về kết quả (dừng trước bước kiểm tra trạng thái khóa và sinh mã phiên) (Lỗi xác thực sai thông tin đăng nhập)
         */
        @Test
        @DisplayName("UT-AUTH-002: Tìm thấy tài khoản nhưng mật khẩu không khớp giá trị băm")
        void utAuth002_wrongPassword() {
            accounts acc = activeAccount();
            LoginRequest req = new LoginRequest();
            req.setUsername("nhanvien01");
            req.setPassword("SaiMatKhau");

            when(accountRepository.findByUsername("nhanvien01")).thenReturn(Optional.of(acc));
            when(passwordEncoder.matches("SaiMatKhau", "HASHED_PW")).thenReturn(false);

            BadCredentialsException ex = assertThrows(
                    BadCredentialsException.class,
                    () -> authService.login(req));

            assertEquals(INVALID_MSG, ex.getMessage());
            verify(passwordEncoder).matches("SaiMatKhau", "HASHED_PW");
            verifyNoInteractions(jwtService, employeeMapper);
        }


        /**
         * Test Case: UT-AUTH-003 - Tên đăng nhập và mật khẩu đúng nhưng tài khoản bị vô hiệu hóa | Loại: Abnormal (A) | Hàm: FN-AUTH-001
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", băm của "Pass@123", đang bị vô hiệu hóa)
         * Dữ liệu đầu vào: Tên đăng nhập: "nhanvien01"; Mật khẩu: "Pass@123"
         * Đường đi Basis Path: P3 (D1 = Đúng, D2 = Đúng, D3 = Sai)
         * Kết quả mong đợi: Không trả về kết quả (dừng trước bước sinh mã phiên) (Lỗi tài khoản bị vô hiệu hóa)
         */
        @Test
        @DisplayName("UT-AUTH-003: Tên đăng nhập và mật khẩu đúng nhưng tài khoản bị vô hiệu hóa")
        void utAuth003_disabledAccount() {
            accounts acc = activeAccount();
            acc.setIsActive(false);

            LoginRequest req = new LoginRequest();
            req.setUsername("nhanvien01");
            req.setPassword("Pass@123");

            when(accountRepository.findByUsername("nhanvien01")).thenReturn(Optional.of(acc));
            when(passwordEncoder.matches("Pass@123", "HASHED_PW")).thenReturn(true);

            DisabledException ex = assertThrows(
                    DisabledException.class,
                    () -> authService.login(req));

            assertEquals(DISABLED_MSG, ex.getMessage());
            verify(jwtService, never()).generateToken(any());
            verifyNoInteractions(employeeMapper);
        }


        /**
         * Test Case: UT-AUTH-004 - Tên đăng nhập có khoảng trắng hai đầu và mật khẩu đúng, tài khoản hoạt động | Loại: Normal (N) | Hàm: FN-AUTH-001
         * Tiền điều kiện: Tài khoản id = 1 ("nhanvien01", băm của "Pass@123", vai trò RECEPTIONIST, đang hoạt động)
         * Dữ liệu đầu vào: Tên đăng nhập: "  nhanvien01  "; Mật khẩu: "Pass@123"
         * Đường đi Basis Path: P4 (D1 = Đúng, D2 = Đúng, D3 = Đúng)
         * Kết quả mong đợi: Chuẩn hóa tên "nhanvien01", cấp mã phiên "jwt-token-xyz" (3.600.000 ms) và trả thông tin nhân viên id = 10 ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-AUTH-004: Tên đăng nhập có khoảng trắng hai đầu và mật khẩu đúng, tài khoản hoạt động")
        void utAuth004_loginSuccessWithTrimmedUsername() {
            accounts acc = activeAccount();
            EmployeeResponse empResp = employeeResp();

            LoginRequest req = new LoginRequest();
            req.setUsername("  nhanvien01  ");
            req.setPassword("Pass@123");

            when(accountRepository.findByUsername("nhanvien01")).thenReturn(Optional.of(acc));
            when(passwordEncoder.matches("Pass@123", "HASHED_PW")).thenReturn(true);
            when(jwtService.generateToken(any(CustomUserDetails.class))).thenReturn("jwt-token-xyz");
            when(jwtService.getExpirationMs()).thenReturn(3_600_000L);
            when(employeeMapper.toEmployeeResponse(acc.getEmployee())).thenReturn(empResp);

            LoginResponse res = authService.login(req);

            assertNotNull(res);
            assertEquals("jwt-token-xyz", res.getAccessToken());
            assertEquals("Bearer", res.getTokenType());
            assertEquals(3600L, res.getExpiresIn());
            assertEquals("nhanvien01", res.getUser().getUsername());
            assertEquals(Role.RECEPTIONIST, res.getUser().getRole());

            verify(accountRepository).findByUsername("nhanvien01");
            verify(jwtService).generateToken(any(CustomUserDetails.class));
        }
    }
}
