package com.example.hotel.UnitTest;

import com.example.hotel.Enums.Role;
import com.example.hotel.exception.BusinessValidationException;
import com.example.hotel.exception.DuplicateResourceException;
import com.example.hotel.exception.ResourceNotFoundException;
import com.example.hotel.mapper.EmployeeMapper;
import com.example.hotel.models.dto.request.EmployeeCreateRequest;
import com.example.hotel.models.dto.request.EmployeeUpdateRequest;
import com.example.hotel.models.dto.response.EmployeeResponse;
import com.example.hotel.models.dto.response.ProfileResponse;
import com.example.hotel.models.entities.accounts;
import com.example.hotel.models.entities.employees;
import com.example.hotel.repositorys.AccountRepository;
import com.example.hotel.repositorys.EmployeeRepository;
import com.example.hotel.security.CustomUserDetails;
import com.example.hotel.services.impl.EmployeeService;
import com.example.hotel.services.impl.ProfileService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Bộ Unit Test phân hệ Quản lý Nhân viên (EMP).
 * Ánh xạ 1-1 từ Lab2_V2.xls (sheets FN-EMP-001, FN-EMP-002, FN-EMP-003) và TestDesignSpecification_V2.docx.
 * Tổng số test case: 34 (UT-EMP-001 đến UT-EMP-034).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("EMP - Unit Test Phân hệ Quản lý Nhân viên")
class EmployeeUnitTest {

    @Mock EmployeeRepository employeeRepository;
    @Mock AccountRepository accountRepository;
    @Mock EmployeeMapper employeeMapper;

    @InjectMocks EmployeeService employeeService;

    private static EmployeeCreateRequest validCreateReq() {
        EmployeeCreateRequest r = new EmployeeCreateRequest();
        r.setFullName("Nguyễn Văn A");
        r.setPosition("RECEPTIONIST");
        r.setSalary(new BigDecimal("6000000"));
        r.setPhone("0912345678");
        r.setCitizenId("079012345678");
        r.setDateOfBirth(LocalDate.now().minusYears(25));
        r.setGender("Nam");
        r.setAddress("12 Lê Lợi, Q.1");
        r.setEmail("nva@hotel.vn");
        return r;
    }

    private static employees existingEmployee() {
        employees e = new employees();
        e.setEmployeeId(1);
        e.setFullName("Nguyễn Văn A");
        e.setPosition("RECEPTIONIST");
        e.setSalary(new BigDecimal("5000000.00"));
        e.setPhone("0912345678");
        e.setCitizenId("079012345678");
        e.setDateOfBirth(LocalDate.of(1998, 5, 20));
        e.setGender("Nam");
        e.setAddress("12 Lê Lợi");
        e.setEmail("nva@hotel.vn");
        e.setAvatar("/avatars/profileNam.jpg");
        e.setIsActive(true);
        return e;
    }

    private static EmployeeResponse sampleResp(employees e) {
        return new EmployeeResponse(
                e.getEmployeeId(), e.getFullName(), e.getPosition(), e.getSalary(),
                e.getPhone(), e.getCitizenId(), e.getDateOfBirth(), e.getGender(),
                e.getAddress(), e.getEmail(), e.getAvatar(), e.getIsActive());
    }

    // =========================================================================
    // FN-EMP-001: Thêm mới nhân viên (13 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-EMP-001: Thêm mới nhân viên (UC-EMP-001, V(G)=10 + 3 biên)")
    class CreateEmployeeTests {


        /**
         * Test Case: UT-EMP-001 - Họ tên rỗng hoặc chỉ gồm khoảng trắng | Loại: Abnormal (A) | Hàm: FN-EMP-001
         * Tiền điều kiện: SĐT "0912345678", CCCD "079012345678", Email "nva@hotel.vn" đều chưa tồn tại
         * Dữ liệu đầu vào: Họ và tên: "   " (chỉ chứa khoảng trắng); Chức vụ: "RECEPTIONIST"; Ngày sinh (mốc chuẩn 2026-12-02): 2001-12-02 (hợp lệ: 25 tuổi); Giới tính: "Nam"; Số điện thoại / CCCD / Email / Lương: SĐT="0912345678", CCCD="079012345678", Email="nva@hotel.vn", Lương=6.000.000; Địa chỉ: null (không nhập địa chỉ)
         * Đường đi Basis Path: P1 (D2 = Đúng)
         * Kết quả mong đợi: Không kiểm tra trùng và không lưu hồ sơ nhân viên (Lỗi dữ liệu đầu vào không hợp lệ)
         */
        @Test
        @DisplayName("UT-EMP-001: Họ tên rỗng hoặc chỉ gồm khoảng trắng")
        void utEmp001_blankFullName() {
            EmployeeCreateRequest req = validCreateReq();
            req.setFullName("   ");

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> employeeService.createEmployee(req));

            assertEquals("Họ và tên không được để trống", ex.getMessage());
            verifyNoInteractions(employeeRepository, employeeMapper);
        }


        /**
         * Test Case: UT-EMP-002 - Chức vụ chỉ chứa khoảng trắng | Loại: Abnormal (A) | Hàm: FN-EMP-001
         * Tiền điều kiện: SĐT "0912345678", CCCD "079012345678", Email "nva@hotel.vn" đều chưa tồn tại
         * Dữ liệu đầu vào: Họ và tên: "Nguyễn Văn A"; Chức vụ: "   " (chỉ chứa khoảng trắng); Ngày sinh (mốc chuẩn 2026-12-02): 2001-12-02 (hợp lệ: 25 tuổi); Giới tính: "Nam"; Số điện thoại / CCCD / Email / Lương: SĐT="0912345678", CCCD="079012345678", Email="nva@hotel.vn", Lương=6.000.000; Địa chỉ: null (không nhập địa chỉ)
         * Đường đi Basis Path: P2 (D2 = Sai, D3 = Đúng)
         * Kết quả mong đợi: Không kiểm tra trùng và không lưu hồ sơ nhân viên (Lỗi dữ liệu đầu vào không hợp lệ)
         */
        @Test
        @DisplayName("UT-EMP-002: Chức vụ chỉ chứa khoảng trắng")
        void utEmp002_blankPosition() {
            EmployeeCreateRequest req = validCreateReq();
            req.setPosition("   ");

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> employeeService.createEmployee(req));

            assertEquals("Chức vụ không được để trống", ex.getMessage());
            verifyNoInteractions(employeeRepository, employeeMapper);
        }


        /**
         * Test Case: UT-EMP-003 - Ngày sinh nằm trong tương lai (+1 ngày) | Loại: Abnormal (A) | Hàm: FN-EMP-001
         * Tiền điều kiện: SĐT "0912345678", CCCD "079012345678", Email "nva@hotel.vn" đều chưa tồn tại
         * Dữ liệu đầu vào: Họ và tên: "Nguyễn Văn A"; Chức vụ: "RECEPTIONIST"; Ngày sinh (mốc chuẩn 2026-12-02): 2026-12-03 (ở tương lai + 1 ngày); Giới tính: "Nam"; Số điện thoại / CCCD / Email / Lương: SĐT="0912345678", CCCD="079012345678", Email="nva@hotel.vn", Lương=6.000.000; Địa chỉ: null (không nhập địa chỉ)
         * Đường đi Basis Path: P3 (D3 = Sai, D4 = Đúng)
         * Kết quả mong đợi: Không kiểm tra trùng và không lưu hồ sơ nhân viên (Lỗi dữ liệu đầu vào không hợp lệ)
         */
        @Test
        @DisplayName("UT-EMP-003: Ngày sinh nằm trong tương lai (+1 ngày)")
        void utEmp003_dobInFuture() {
            EmployeeCreateRequest req = validCreateReq();
            req.setDateOfBirth(LocalDate.now().plusDays(1));

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> employeeService.createEmployee(req));

            assertEquals("Ngày sinh không được nằm trong tương lai", ex.getMessage());
            verifyNoInteractions(employeeRepository, employeeMapper);
        }


        /**
         * Test Case: UT-EMP-004 - Nhân viên chưa đủ 18 tuổi (17 tuổi) | Loại: Abnormal (A) | Hàm: FN-EMP-001
         * Tiền điều kiện: SĐT "0912345678", CCCD "079012345678", Email "nva@hotel.vn" đều chưa tồn tại
         * Dữ liệu đầu vào: Họ và tên: "Nguyễn Văn A"; Chức vụ: "RECEPTIONIST"; Ngày sinh (mốc chuẩn 2026-12-02): 2009-12-02 (chưa đủ 18 tuổi: 17 tuổi); Giới tính: "Nam"; Số điện thoại / CCCD / Email / Lương: SĐT="0912345678", CCCD="079012345678", Email="nva@hotel.vn", Lương=6.000.000; Địa chỉ: null (không nhập địa chỉ)
         * Đường đi Basis Path: P4 (D4 = Sai, D5 = Đúng)
         * Kết quả mong đợi: Không kiểm tra trùng và không lưu hồ sơ nhân viên (Lỗi dữ liệu đầu vào không hợp lệ)
         */
        @Test
        @DisplayName("UT-EMP-004: Nhân viên chưa đủ 18 tuổi (17 tuổi)")
        void utEmp004_under18() {
            EmployeeCreateRequest req = validCreateReq();
            req.setDateOfBirth(LocalDate.now().minusYears(17));

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> employeeService.createEmployee(req));

            assertEquals("Nhân viên phải đủ 18 tuổi", ex.getMessage());
            verifyNoInteractions(employeeRepository, employeeMapper);
        }


        /**
         * Test Case: UT-EMP-005 - Số điện thoại đã tồn tại trong hệ thống | Loại: Abnormal (A) | Hàm: FN-EMP-001
         * Tiền điều kiện: Số điện thoại "0912345678" đã tồn tại trong kho dữ liệu
         * Dữ liệu đầu vào: Họ và tên: "Nguyễn Văn A"; Chức vụ: "RECEPTIONIST"; Ngày sinh (mốc chuẩn 2026-12-02): 2001-12-02 (hợp lệ: 25 tuổi); Giới tính: "Nam"; Số điện thoại / CCCD / Email / Lương: SĐT="0912345678", CCCD="079012345678", Email="nva@hotel.vn", Lương=6.000.000; Địa chỉ: null (không nhập địa chỉ)
         * Đường đi Basis Path: P5 (D5 = Sai, D6 = Đúng)
         * Kết quả mong đợi: Dừng kiểm tra tiếp theo và không lưu hồ sơ nhân viên (Lỗi trùng lặp dữ liệu)
         */
        @Test
        @DisplayName("UT-EMP-005: Số điện thoại đã tồn tại trong hệ thống")
        void utEmp005_duplicatePhone() {
            EmployeeCreateRequest req = validCreateReq();
            when(employeeRepository.existsByPhone("0912345678")).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> employeeService.createEmployee(req));

            assertEquals("Số điện thoại đã tồn tại", ex.getMessage());
            verify(employeeRepository, never()).existsByCitizenId(anyString());
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-006 - SĐT hợp lệ nhưng số CCCD đã tồn tại | Loại: Abnormal (A) | Hàm: FN-EMP-001
         * Tiền điều kiện: SĐT "0912345678" chưa trùng; CCCD "079012345678" đã tồn tại
         * Dữ liệu đầu vào: Họ và tên: "Nguyễn Văn A"; Chức vụ: "RECEPTIONIST"; Ngày sinh (mốc chuẩn 2026-12-02): 2001-12-02 (hợp lệ: 25 tuổi); Giới tính: "Nam"; Số điện thoại / CCCD / Email / Lương: SĐT="0912345678", CCCD="079012345678", Email="nva@hotel.vn", Lương=6.000.000; Địa chỉ: null (không nhập địa chỉ)
         * Đường đi Basis Path: P6 (D6 = Sai, D7 = Đúng)
         * Kết quả mong đợi: Dừng kiểm tra tiếp theo và không lưu hồ sơ nhân viên (Lỗi trùng lặp dữ liệu)
         */
        @Test
        @DisplayName("UT-EMP-006: SĐT hợp lệ nhưng số CCCD đã tồn tại")
        void utEmp006_duplicateCitizenId() {
            EmployeeCreateRequest req = validCreateReq();
            when(employeeRepository.existsByPhone("0912345678")).thenReturn(false);
            when(employeeRepository.existsByCitizenId("079012345678")).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> employeeService.createEmployee(req));

            assertEquals("Số CCCD đã tồn tại", ex.getMessage());
            verify(employeeRepository, never()).existsByEmail(anyString());
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-007 - SĐT và CCCD hợp lệ nhưng Email đã tồn tại | Loại: Abnormal (A) | Hàm: FN-EMP-001
         * Tiền điều kiện: SĐT và CCCD chưa trùng; Email "nva@hotel.vn" đã tồn tại
         * Dữ liệu đầu vào: Họ và tên: "Nguyễn Văn A"; Chức vụ: "RECEPTIONIST"; Ngày sinh (mốc chuẩn 2026-12-02): 2001-12-02 (hợp lệ: 25 tuổi); Giới tính: "Nam"; Số điện thoại / CCCD / Email / Lương: SĐT="0912345678", CCCD="079012345678", Email="nva@hotel.vn", Lương=6.000.000; Địa chỉ: null (không nhập địa chỉ)
         * Đường đi Basis Path: P7 (D7 = Sai, D8 = Đúng)
         * Kết quả mong đợi: Dừng kiểm tra tiếp theo và không lưu hồ sơ nhân viên (Lỗi trùng lặp dữ liệu)
         */
        @Test
        @DisplayName("UT-EMP-007: SĐT và CCCD hợp lệ nhưng Email đã tồn tại")
        void utEmp007_duplicateEmail() {
            EmployeeCreateRequest req = validCreateReq();
            when(employeeRepository.existsByPhone("0912345678")).thenReturn(false);
            when(employeeRepository.existsByCitizenId("079012345678")).thenReturn(false);
            when(employeeRepository.existsByEmail("nva@hotel.vn")).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> employeeService.createEmployee(req));

            assertEquals("Email đã tồn tại", ex.getMessage());
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-008 - Thao tác lưu xuống kho dữ liệu phát sinh lỗi kỹ thuật | Loại: Abnormal (A) | Hàm: FN-EMP-001
         * Tiền điều kiện: SĐT "0912345678", CCCD "079012345678", Email "nva@hotel.vn" đều chưa tồn tại; Thao tác lưu xuống kho dữ liệu phát sinh lỗi kỹ thuật
         * Dữ liệu đầu vào: Họ và tên: "Nguyễn Văn A"; Chức vụ: "RECEPTIONIST"; Ngày sinh (mốc chuẩn 2026-12-02): 2001-12-02 (hợp lệ: 25 tuổi); Giới tính: "Nam"; Số điện thoại / CCCD / Email / Lương: SĐT="0912345678", CCCD="079012345678", Email="nva@hotel.vn", Lương=6.000.000; Địa chỉ: null (không nhập địa chỉ)
         * Đường đi Basis Path: P8 (D8 = Sai, D9 = Đúng)
         * Kết quả mong đợi: Không gọi bước chuyển đổi dữ liệu trả về (Lỗi hệ thống khi lưu dữ liệu)
         */
        @Test
        @DisplayName("UT-EMP-008: Thao tác lưu xuống kho dữ liệu phát sinh lỗi kỹ thuật")
        void utEmp008_saveFailure() {
            EmployeeCreateRequest req = validCreateReq();
            when(employeeRepository.existsByPhone(anyString())).thenReturn(false);
            when(employeeRepository.existsByCitizenId(anyString())).thenReturn(false);
            when(employeeRepository.existsByEmail(anyString())).thenReturn(false);
            when(employeeRepository.save(any(employees.class))).thenThrow(new RuntimeException("DB down"));

            RuntimeException ex = assertThrows(
                    RuntimeException.class,
                    () -> employeeService.createEmployee(req));

            assertEquals("Không thể lưu thông tin nhân viên. Vui lòng thử lại sau.", ex.getMessage());
            verifyNoInteractions(employeeMapper);
        }


        /**
         * Test Case: UT-EMP-009 - Tạo mới nhân viên thành công có địa chỉ, giới tính Nam, cắt khoảng trắng | Loại: Normal (N) | Hàm: FN-EMP-001
         * Tiền điều kiện: SĐT "0912345678", CCCD "079012345678", Email "nva@hotel.vn" đều chưa tồn tại
         * Dữ liệu đầu vào: Họ và tên: "  Nguyễn Văn A  "; Chức vụ: "  RECEPTIONIST  "; Ngày sinh (mốc chuẩn 2026-12-02): 2001-12-02 (hợp lệ: 25 tuổi); Giới tính: "Nam"; Số điện thoại / CCCD / Email / Lương: SĐT="  0912345678  ", CCCD="  079012345678  ", Email="  nva@hotel.vn  ", Lương=6.000.000; Địa chỉ: "  12 Lê Lợi  "
         * Đường đi Basis Path: P9 (D1 = Đúng, D2..D9 = Sai)
         * Kết quả mong đợi: Cắt khoảng trắng, đặt đang hoạt động, gán ảnh mặc định Nam, lưu hồ sơ (có địa chỉ "12 Lê Lợi") thành công ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-EMP-009: Tạo mới nhân viên thành công có địa chỉ, giới tính Nam, cắt khoảng trắng")
        void utEmp009_createSuccessWithAddressAndMaleAvatar() {
            EmployeeCreateRequest req = validCreateReq();
            req.setFullName("  Nguyễn Văn A  ");
            req.setPosition("  RECEPTIONIST  ");
            req.setAddress("  12 Lê Lợi  ");

            when(employeeRepository.existsByPhone("0912345678")).thenReturn(false);
            when(employeeRepository.existsByCitizenId("079012345678")).thenReturn(false);
            when(employeeRepository.existsByEmail("nva@hotel.vn")).thenReturn(false);
            when(employeeRepository.save(any(employees.class))).thenAnswer(inv -> {
                employees e = inv.getArgument(0);
                e.setEmployeeId(1);
                return e;
            });
            when(employeeMapper.toEmployeeResponse(any(employees.class))).thenAnswer(inv -> sampleResp(inv.getArgument(0)));

            EmployeeResponse res = employeeService.createEmployee(req);

            ArgumentCaptor<employees> captor = ArgumentCaptor.forClass(employees.class);
            verify(employeeRepository, times(1)).save(captor.capture());
            employees saved = captor.getValue();

            assertEquals("Nguyễn Văn A", saved.getFullName());
            assertEquals("RECEPTIONIST", saved.getPosition());
            assertEquals("12 Lê Lợi", saved.getAddress());
            assertEquals("/avatars/profileNam.jpg", saved.getAvatar());
            assertTrue(saved.getIsActive());
            assertEquals("Nguyễn Văn A", res.getFullName());
        }


        /**
         * Test Case: UT-EMP-010 - Tạo mới nhân viên không nhập địa chỉ, giới tính Nữ | Loại: Normal (N) | Hàm: FN-EMP-001
         * Tiền điều kiện: SĐT "0912345678", CCCD "079012345678", Email "nva@hotel.vn" đều chưa tồn tại
         * Dữ liệu đầu vào: Họ và tên: "Nguyễn Văn A"; Chức vụ: "RECEPTIONIST"; Ngày sinh (mốc chuẩn 2026-12-02): 2001-12-02 (hợp lệ: 25 tuổi); Giới tính: "Nữ"; Số điện thoại / CCCD / Email / Lương: SĐT="0912345678", CCCD="079012345678", Email="nva@hotel.vn", Lương=6.000.000; Địa chỉ: null (không nhập địa chỉ)
         * Đường đi Basis Path: P10 (D1 = Sai, D2..D9 = Sai)
         * Kết quả mong đợi: Đặt địa chỉ trống, gán ảnh mặc định Nữ, lưu hồ sơ thành công ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-EMP-010: Tạo mới nhân viên không nhập địa chỉ, giới tính Nữ")
        void utEmp010_createSuccessWithoutAddressAndFemaleAvatar() {
            EmployeeCreateRequest req = validCreateReq();
            req.setAddress(null);
            req.setGender("Nữ");

            when(employeeRepository.existsByPhone(anyString())).thenReturn(false);
            when(employeeRepository.existsByCitizenId(anyString())).thenReturn(false);
            when(employeeRepository.existsByEmail(anyString())).thenReturn(false);
            when(employeeRepository.save(any(employees.class))).thenAnswer(inv -> inv.getArgument(0));
            when(employeeMapper.toEmployeeResponse(any(employees.class))).thenAnswer(inv -> sampleResp(inv.getArgument(0)));

            employeeService.createEmployee(req);

            ArgumentCaptor<employees> captor = ArgumentCaptor.forClass(employees.class);
            verify(employeeRepository).save(captor.capture());
            assertNull(captor.getValue().getAddress());
            assertEquals("/avatars/profileNu.jpg", captor.getValue().getAvatar());
        }


        /**
         * Test Case: UT-EMP-011 - Biên D5 - Ngày sinh đúng tròn 18 tuổi tại ngày kiểm thử | Loại: Boundary (B) | Hàm: FN-EMP-001
         * Tiền điều kiện: SĐT "0912345678", CCCD "079012345678", Email "nva@hotel.vn" đều chưa tồn tại
         * Dữ liệu đầu vào: Họ và tên: "Nguyễn Văn A"; Chức vụ: "RECEPTIONIST"; Ngày sinh (mốc chuẩn 2026-12-02): 2008-12-02 (biên đạt: đúng tròn 18 tuổi); Giới tính: "Nam"; Số điện thoại / CCCD / Email / Lương: SĐT="0912345678", CCCD="079012345678", Email="nva@hotel.vn", Lương=6.000.000; Địa chỉ: null (không nhập địa chỉ)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Đặt đang hoạt động, gán ảnh mặc định Nam, địa chỉ trống, lưu hồ sơ ngày sinh 2008-12-02 thành công ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-EMP-011: Biên D5 - Ngày sinh đúng tròn 18 tuổi tại ngày kiểm thử")
        void utEmp011_exact18YearsOld() {
            EmployeeCreateRequest req = validCreateReq();
            req.setDateOfBirth(LocalDate.now().minusYears(18));

            when(employeeRepository.existsByPhone(anyString())).thenReturn(false);
            when(employeeRepository.existsByCitizenId(anyString())).thenReturn(false);
            when(employeeRepository.existsByEmail(anyString())).thenReturn(false);
            when(employeeRepository.save(any(employees.class))).thenAnswer(inv -> inv.getArgument(0));
            when(employeeMapper.toEmployeeResponse(any(employees.class))).thenAnswer(inv -> sampleResp(inv.getArgument(0)));

            EmployeeResponse res = employeeService.createEmployee(req);

            verify(employeeRepository).save(any(employees.class));
            assertEquals(LocalDate.now().minusYears(18), res.getDateOfBirth());
        }


        /**
         * Test Case: UT-EMP-012 - Biên D5 - Ngày sinh muộn hơn mốc 18 tuổi đúng 1 ngày | Loại: Boundary (B) | Hàm: FN-EMP-001
         * Tiền điều kiện: SĐT "0912345678", CCCD "079012345678", Email "nva@hotel.vn" đều chưa tồn tại
         * Dữ liệu đầu vào: Họ và tên: "Nguyễn Văn A"; Chức vụ: "RECEPTIONIST"; Ngày sinh (mốc chuẩn 2026-12-02): 2008-12-03 (biên dưới: còn thiếu 1 ngày mới đủ 18 tuổi); Giới tính: "Nam"; Số điện thoại / CCCD / Email / Lương: SĐT="0912345678", CCCD="079012345678", Email="nva@hotel.vn", Lương=6.000.000; Địa chỉ: null (không nhập địa chỉ)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Không kiểm tra trùng và không lưu hồ sơ nhân viên (Lỗi dữ liệu đầu vào không hợp lệ)
         */
        @Test
        @DisplayName("UT-EMP-012: Biên D5 - Ngày sinh muộn hơn mốc 18 tuổi đúng 1 ngày")
        void utEmp012_oneDayUnder18() {
            EmployeeCreateRequest req = validCreateReq();
            req.setDateOfBirth(LocalDate.now().minusYears(18).plusDays(1));

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> employeeService.createEmployee(req));

            assertEquals("Nhân viên phải đủ 18 tuổi", ex.getMessage());
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-013 - Tạo mới nhân viên với giới tính Khác nhận ảnh mặc định hợp lệ | Loại: Normal (N) | Hàm: FN-EMP-001
         * Tiền điều kiện: SĐT "0912345678", CCCD "079012345678", Email "nva@hotel.vn" đều chưa tồn tại
         * Dữ liệu đầu vào: Họ và tên: "Nguyễn Văn A"; Chức vụ: "RECEPTIONIST"; Ngày sinh (mốc chuẩn 2026-12-02): 2001-12-02 (hợp lệ: 25 tuổi); Giới tính: "Khác"; Số điện thoại / CCCD / Email / Lương: SĐT="0912345678", CCCD="079012345678", Email="nva@hotel.vn", Lương=6.000.000; Địa chỉ: null (không nhập địa chỉ)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Gán ảnh đại diện mặc định hợp lệ theo giới tính Khác và lưu hồ sơ thành công ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-EMP-013: Tạo mới nhân viên với giới tính Khác nhận ảnh mặc định hợp lệ")
        void utEmp013_otherGenderDefaultAvatar() {
            EmployeeCreateRequest req = validCreateReq();
            req.setGender("Khác");

            when(employeeRepository.existsByPhone(anyString())).thenReturn(false);
            when(employeeRepository.existsByCitizenId(anyString())).thenReturn(false);
            when(employeeRepository.existsByEmail(anyString())).thenReturn(false);
            when(employeeRepository.save(any(employees.class))).thenAnswer(inv -> inv.getArgument(0));
            when(employeeMapper.toEmployeeResponse(any(employees.class))).thenAnswer(inv -> sampleResp(inv.getArgument(0)));

            EmployeeResponse res = employeeService.createEmployee(req);

            assertEquals("/avatars/profileNam.jpg", res.getAvatar());
            verify(employeeRepository).save(any(employees.class));
        }
    }

    // =========================================================================
    // FN-EMP-002: Cập nhật thông tin nhân viên và đồng bộ tài khoản (13 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-EMP-002: Cập nhật thông tin nhân viên (UC-EMP-002, V(G)=13)")
    class UpdateEmployeeTests {


        /**
         * Test Case: UT-EMP-014 - Tra cứu nhân viên theo mã không tồn tại | Loại: Abnormal (A) | Hàm: FN-EMP-002
         * Tiền điều kiện: Không tìm thấy hồ sơ nhân viên với employeeId = 99
         * Dữ liệu đầu vào: Mã nhân viên: employeeId = 99; Họ tên & Địa chỉ mới: fullName = "Nguyễn Văn A", address = "12 Lê Lợi"; Ngày sinh cập nhật (mốc 2026-12-02): 1998-05-20 (giữ nguyên hợp lệ); Số điện thoại / CCCD / Email mới: phone = "0912345678", citizenId = "079012345678", email = "nva@hotel.vn" (giữ nguyên); Chức vụ / Trạng thái / Lương: position = "RECEPTIONIST", salary = 5.000.000, isActive = true
         * Đường đi Basis Path: P1 (D1 = Sai)
         * Kết quả mong đợi: Không thực hiện lưu hồ sơ nhân viên (Lỗi không tìm thấy nhân viên)
         */
        @Test
        @DisplayName("UT-EMP-014: Tra cứu nhân viên theo mã không tồn tại")
        void utEmp014_employeeNotFound() {
            when(employeeRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> employeeService.updateEmployee(99, new EmployeeUpdateRequest()));

            assertEquals("Không tìm thấy nhân viên với ID: 99", ex.getMessage());
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-015 - Gửi họ tên mới chỉ chứa khoảng trắng | Loại: Abnormal (A) | Hàm: FN-EMP-002
         * Tiền điều kiện: Hồ sơ id = 1 tồn tại ("Nguyễn Văn A", RECEPTIONIST, lương 5.000.000.00, đang hoạt động)
         * Dữ liệu đầu vào: Mã nhân viên: employeeId = 1; Họ tên & Địa chỉ mới: fullName = "   ", address = "12 Lê Lợi"; Ngày sinh cập nhật (mốc 2026-12-02): 1998-05-20 (giữ nguyên hợp lệ); Số điện thoại / CCCD / Email mới: phone = "0912345678", citizenId = "079012345678", email = "nva@hotel.vn" (giữ nguyên); Chức vụ / Trạng thái / Lương: position = "RECEPTIONIST", salary = 5.000.000, isActive = true
         * Đường đi Basis Path: P2 (D1 = Đúng, D2 = Đúng)
         * Kết quả mong đợi: Không thực hiện lưu hồ sơ nhân viên (Lỗi dữ liệu đầu vào không hợp lệ)
         */
        @Test
        @DisplayName("UT-EMP-015: Gửi họ tên mới chỉ chứa khoảng trắng")
        void utEmp015_blankFullNameOnUpdate() {
            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));
            EmployeeUpdateRequest req = new EmployeeUpdateRequest();
            req.setFullName("   ");

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> employeeService.updateEmployee(1, req));

            assertEquals("Họ và tên không được để trống", ex.getMessage());
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-016 - Cập nhật ngày sinh chưa đủ 18 tuổi hoặc ở tương lai | Loại: Abnormal (A) | Hàm: FN-EMP-002
         * Tiền điều kiện: Hồ sơ id = 1 tồn tại ("Nguyễn Văn A", RECEPTIONIST, lương 5.000.000.00, đang hoạt động)
         * Dữ liệu đầu vào: Mã nhân viên: employeeId = 1; Họ tên & Địa chỉ mới: fullName = "Nguyễn Văn A", address = "12 Lê Lợi"; Ngày sinh cập nhật (mốc 2026-12-02): 2009-12-02 (chưa đủ 18 tuổi); Số điện thoại / CCCD / Email mới: phone = "0912345678", citizenId = "079012345678", email = "nva@hotel.vn" (giữ nguyên); Chức vụ / Trạng thái / Lương: position = "RECEPTIONIST", salary = 5.000.000, isActive = true
         * Đường đi Basis Path: P3 (D2 = Sai, D3 = Đúng, D4 = Đúng)
         * Kết quả mong đợi: Không thực hiện lưu hồ sơ nhân viên (Lỗi dữ liệu đầu vào không hợp lệ)
         */
        @Test
        @DisplayName("UT-EMP-016: Cập nhật ngày sinh chưa đủ 18 tuổi hoặc ở tương lai")
        void utEmp016_invalidDobOnUpdate() {
            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));
            EmployeeUpdateRequest req = new EmployeeUpdateRequest();
            req.setDateOfBirth(LocalDate.now().minusYears(17));

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> employeeService.updateEmployee(1, req));

            assertEquals("Nhân viên phải đủ 18 tuổi", ex.getMessage());
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-017 - Đổi sang SĐT đã thuộc nhân viên khác | Loại: Abnormal (A) | Hàm: FN-EMP-002
         * Tiền điều kiện: Hồ sơ id = 1 tồn tại ("Nguyễn Văn A", RECEPTIONIST, lương 5.000.000.00, đang hoạt động); SĐT "0999888777" đã thuộc về nhân viên khác (id != 1)
         * Dữ liệu đầu vào: Mã nhân viên: employeeId = 1; Họ tên & Địa chỉ mới: fullName = "Nguyễn Văn A", address = "12 Lê Lợi"; Ngày sinh cập nhật (mốc 2026-12-02): 1998-05-20 (giữ nguyên hợp lệ); Số điện thoại / CCCD / Email mới: phone = "0999888777", citizenId = "079012345678", email = "nva@hotel.vn"; Chức vụ / Trạng thái / Lương: position = "RECEPTIONIST", salary = 5.000.000, isActive = true
         * Đường đi Basis Path: P4 (D4 = Sai, D5 = Đúng)
         * Kết quả mong đợi: Không thực hiện lưu hồ sơ nhân viên (Lỗi trùng lặp dữ liệu)
         */
        @Test
        @DisplayName("UT-EMP-017: Đổi sang SĐT đã thuộc nhân viên khác")
        void utEmp017_duplicatePhoneOnUpdate() {
            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));
            EmployeeUpdateRequest req = new EmployeeUpdateRequest();
            req.setPhone("0999888777");
            when(employeeRepository.existsByPhoneAndEmployeeIdNot("0999888777", 1)).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> employeeService.updateEmployee(1, req));

            assertEquals("Số điện thoại đã tồn tại", ex.getMessage());
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-018 - Đổi sang CCCD đã thuộc nhân viên khác | Loại: Abnormal (A) | Hàm: FN-EMP-002
         * Tiền điều kiện: Hồ sơ id = 1 tồn tại ("Nguyễn Văn A", RECEPTIONIST, lương 5.000.000.00, đang hoạt động); Số CCCD "079999999999" đã thuộc về nhân viên khác (id != 1)
         * Dữ liệu đầu vào: Mã nhân viên: employeeId = 1; Họ tên & Địa chỉ mới: fullName = "Nguyễn Văn A", address = "12 Lê Lợi"; Ngày sinh cập nhật (mốc 2026-12-02): 1998-05-20 (giữ nguyên hợp lệ); Số điện thoại / CCCD / Email mới: phone = "0912345678", citizenId = "079999999999", email = "nva@hotel.vn"; Chức vụ / Trạng thái / Lương: position = "RECEPTIONIST", salary = 5.000.000, isActive = true
         * Đường đi Basis Path: P5 (D5 = Sai, D6 = Đúng)
         * Kết quả mong đợi: Không thực hiện lưu hồ sơ nhân viên (Lỗi trùng lặp dữ liệu)
         */
        @Test
        @DisplayName("UT-EMP-018: Đổi sang CCCD đã thuộc nhân viên khác")
        void utEmp018_duplicateCitizenIdOnUpdate() {
            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));
            EmployeeUpdateRequest req = new EmployeeUpdateRequest();
            req.setCitizenId("079999999999");
            when(employeeRepository.existsByCitizenIdAndEmployeeIdNot("079999999999", 1)).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> employeeService.updateEmployee(1, req));

            assertEquals("Số CCCD đã tồn tại", ex.getMessage());
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-019 - Đổi sang Email đã thuộc nhân viên khác | Loại: Abnormal (A) | Hàm: FN-EMP-002
         * Tiền điều kiện: Hồ sơ id = 1 tồn tại ("Nguyễn Văn A", RECEPTIONIST, lương 5.000.000.00, đang hoạt động); Email "other@hotel.vn" đã thuộc về nhân viên khác (id != 1)
         * Dữ liệu đầu vào: Mã nhân viên: employeeId = 1; Họ tên & Địa chỉ mới: fullName = "Nguyễn Văn A", address = "12 Lê Lợi"; Ngày sinh cập nhật (mốc 2026-12-02): 1998-05-20 (giữ nguyên hợp lệ); Số điện thoại / CCCD / Email mới: phone = "0912345678", citizenId = "079012345678", email = "other@hotel.vn"; Chức vụ / Trạng thái / Lương: position = "RECEPTIONIST", salary = 5.000.000, isActive = true
         * Đường đi Basis Path: P6 (D6 = Sai, D7 = Đúng)
         * Kết quả mong đợi: Không thực hiện lưu hồ sơ nhân viên (Lỗi trùng lặp dữ liệu)
         */
        @Test
        @DisplayName("UT-EMP-019: Đổi sang Email đã thuộc nhân viên khác")
        void utEmp019_duplicateEmailOnUpdate() {
            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));
            EmployeeUpdateRequest req = new EmployeeUpdateRequest();
            req.setEmail("other@hotel.vn");
            when(employeeRepository.existsByEmailAndEmployeeIdNot("other@hotel.vn", 1)).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> employeeService.updateEmployee(1, req));

            assertEquals("Email đã tồn tại", ex.getMessage());
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-020 - Cấm gán hoặc đổi chức vụ quản trị viên (ADMIN) | Loại: Abnormal (A) | Hàm: FN-EMP-002
         * Tiền điều kiện: Hồ sơ id = 1 tồn tại ("Nguyễn Văn A", RECEPTIONIST, lương 5.000.000.00, đang hoạt động)
         * Dữ liệu đầu vào: Mã nhân viên: employeeId = 1; Họ tên & Địa chỉ mới: fullName = "Nguyễn Văn A", address = "12 Lê Lợi"; Ngày sinh cập nhật (mốc 2026-12-02): 1998-05-20 (giữ nguyên hợp lệ); Số điện thoại / CCCD / Email mới: phone = "0912345678", citizenId = "079012345678", email = "nva@hotel.vn" (giữ nguyên); Chức vụ / Trạng thái / Lương: position = "ADMIN", salary = 5.000.000, isActive = true
         * Đường đi Basis Path: P7 (D7 = Sai, D8 = Đúng)
         * Kết quả mong đợi: Không thực hiện lưu hồ sơ nhân viên (Lỗi dữ liệu đầu vào không hợp lệ)
         */
        @Test
        @DisplayName("UT-EMP-020: Cấm gán hoặc đổi chức vụ quản trị viên (ADMIN)")
        void utEmp020_forbidAdminPositionChange() {
            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));
            EmployeeUpdateRequest req = new EmployeeUpdateRequest();
            req.setPosition("ADMIN");

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> employeeService.updateEmployee(1, req));

            assertEquals("Không thể gán hoặc thay đổi chức vụ quản trị viên", ex.getMessage());
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-021 - Không thay đổi trường nào (so sánh lương độc lập scale) -> bỏ qua lưu DB | Loại: Normal (N) | Hàm: FN-EMP-002
         * Tiền điều kiện: Hồ sơ id = 1 tồn tại ("Nguyễn Văn A", RECEPTIONIST, lương 5.000.000.00, đang hoạt động)
         * Dữ liệu đầu vào: Mã nhân viên: employeeId = 1; Họ tên & Địa chỉ mới: fullName = "  Nguyễn Văn A  ", address = "  12 Lê Lợi  "; Ngày sinh cập nhật (mốc 2026-12-02): 1998-05-20 (giữ nguyên hợp lệ); Số điện thoại / CCCD / Email mới: phone = "0912345678", citizenId = "079012345678", email = "nva@hotel.vn" (giữ nguyên); Chức vụ / Trạng thái / Lương: position = "RECEPTIONIST", salary = 5.000.000, isActive = true
         * Đường đi Basis Path: P8 (D8 = Sai, D9 = Sai, D10 = Sai, D12 = Đúng)
         * Kết quả mong đợi: Không truy vấn tài khoản liên kết và không gọi lưu dữ liệu ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-EMP-021: Không thay đổi trường nào (so sánh lương độc lập scale) -> bỏ qua lưu DB")
        void utEmp021_noChangesSkipsSave() {
            employees cur = existingEmployee();
            when(employeeRepository.findById(1)).thenReturn(Optional.of(cur));
            when(employeeMapper.toEmployeeResponse(cur)).thenReturn(sampleResp(cur));

            EmployeeUpdateRequest req = new EmployeeUpdateRequest();
            req.setFullName("  Nguyễn Văn A  ");
            req.setSalary(new BigDecimal("5000000")); // compareTo == 0 với 5000000.00

            employeeService.updateEmployee(1, req);

            verify(employeeRepository, never()).save(any());
            verifyNoInteractions(accountRepository);
        }


        /**
         * Test Case: UT-EMP-022 - Chỉ cập nhật họ tên, địa chỉ, lương -> không đụng tài khoản | Loại: Normal (N) | Hàm: FN-EMP-002
         * Tiền điều kiện: Hồ sơ id = 1 tồn tại ("Nguyễn Văn A", RECEPTIONIST, lương 5.000.000.00, đang hoạt động)
         * Dữ liệu đầu vào: Mã nhân viên: employeeId = 1; Họ tên & Địa chỉ mới: fullName = "Nguyễn Văn B", address = "99 Nguyễn Huệ"; Ngày sinh cập nhật (mốc 2026-12-02): 1998-05-20 (giữ nguyên hợp lệ); Số điện thoại / CCCD / Email mới: phone = "0912345678", citizenId = "079012345678", email = "nva@hotel.vn" (giữ nguyên); Chức vụ / Trạng thái / Lương: position = "RECEPTIONIST", salary = 7.000.000, isActive = true
         * Đường đi Basis Path: P9 (D8 = Sai, D9 = Đúng, D10 = Sai, D12 = Sai)
         * Kết quả mong đợi: Chỉ lưu hồ sơ nhân viên, không cập nhật tài khoản liên kết ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-EMP-022: Chỉ cập nhật họ tên, địa chỉ, lương -> không đụng tài khoản")
        void utEmp022_updateProfileFieldsOnly() {
            employees cur = existingEmployee();
            when(employeeRepository.findById(1)).thenReturn(Optional.of(cur));
            when(employeeRepository.save(any(employees.class))).thenAnswer(inv -> inv.getArgument(0));
            when(employeeMapper.toEmployeeResponse(any(employees.class))).thenAnswer(inv -> sampleResp(inv.getArgument(0)));

            EmployeeUpdateRequest req = new EmployeeUpdateRequest();
            req.setFullName("Nguyễn Văn B");
            req.setAddress("99 Nguyễn Huệ");
            req.setSalary(new BigDecimal("7000000"));

            EmployeeResponse res = employeeService.updateEmployee(1, req);

            assertEquals("Nguyễn Văn B", res.getFullName());
            assertEquals("99 Nguyễn Huệ", res.getAddress());
            assertEquals(new BigDecimal("7000000"), res.getSalary());
            verify(employeeRepository).save(cur);
            verifyNoInteractions(accountRepository);
        }


        /**
         * Test Case: UT-EMP-023 - Khóa hoạt động của nhân viên chưa được cấp tài khoản liên kết | Loại: Normal (N) | Hàm: FN-EMP-002
         * Tiền điều kiện: Hồ sơ id = 1 tồn tại ("Nguyễn Văn A", RECEPTIONIST, lương 5.000.000.00, đang hoạt động); Nhân viên id = 1 chưa được cấp tài khoản liên kết
         * Dữ liệu đầu vào: Mã nhân viên: employeeId = 1; Họ tên & Địa chỉ mới: fullName = "Nguyễn Văn A", address = "12 Lê Lợi"; Ngày sinh cập nhật (mốc 2026-12-02): 1998-05-20 (giữ nguyên hợp lệ); Số điện thoại / CCCD / Email mới: phone = "0912345678", citizenId = "079012345678", email = "nva@hotel.vn" (giữ nguyên); Chức vụ / Trạng thái / Lương: position = "RECEPTIONIST", salary = 5.000.000, isActive = false
         * Đường đi Basis Path: P10 (D8 = Sai, D9 = Đúng, D10 = Đúng, D11 = Sai, D12 = Sai)
         * Kết quả mong đợi: Chỉ lưu hồ sơ nhân viên, không cập nhật tài khoản liên kết ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-EMP-023: Khóa hoạt động của nhân viên chưa được cấp tài khoản liên kết")
        void utEmp023_deactivateWithoutLinkedAccount() {
            employees cur = existingEmployee();
            when(employeeRepository.findById(1)).thenReturn(Optional.of(cur));
            when(accountRepository.findByEmployee_EmployeeId(1)).thenReturn(Optional.empty());
            when(employeeRepository.save(any(employees.class))).thenAnswer(inv -> inv.getArgument(0));
            when(employeeMapper.toEmployeeResponse(any(employees.class))).thenAnswer(inv -> sampleResp(inv.getArgument(0)));

            EmployeeUpdateRequest req = new EmployeeUpdateRequest();
            req.setIsActive(false);

            EmployeeResponse res = employeeService.updateEmployee(1, req);

            assertFalse(res.getIsActive());
            verify(employeeRepository).save(cur);
            verify(accountRepository).findByEmployee_EmployeeId(1);
            verify(accountRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-024 - Đổi chức vụ khi tài khoản liên kết mang vai trò ADMIN -> bị từ chối | Loại: Abnormal (A) | Hàm: FN-EMP-002
         * Tiền điều kiện: Hồ sơ id = 1 tồn tại ("Nguyễn Văn A", RECEPTIONIST, lương 5.000.000.00, đang hoạt động); Nhân viên id = 1 gắn tài khoản liên kết giữ vai trò ADMIN
         * Dữ liệu đầu vào: Mã nhân viên: employeeId = 1; Họ tên & Địa chỉ mới: fullName = "Nguyễn Văn A", address = "12 Lê Lợi"; Ngày sinh cập nhật (mốc 2026-12-02): 1998-05-20 (giữ nguyên hợp lệ); Số điện thoại / CCCD / Email mới: phone = "0912345678", citizenId = "079012345678", email = "nva@hotel.vn" (giữ nguyên); Chức vụ / Trạng thái / Lương: position = "MANAGER" (cho tài khoản liên kết đang là ADMIN), salary = 5.000.000, isActive = true
         * Đường đi Basis Path: P11 (D8 = Sai, D9 = Đúng, D10 = Đúng, tài khoản liên kết ADMIN)
         * Kết quả mong đợi: Không thực hiện lưu hồ sơ nhân viên (Lỗi dữ liệu đầu vào không hợp lệ)
         */
        @Test
        @DisplayName("UT-EMP-024: Đổi chức vụ khi tài khoản liên kết mang vai trò ADMIN -> bị từ chối")
        void utEmp024_linkedAccountIsAdmin() {
            employees cur = existingEmployee();
            accounts adminAcc = new accounts();
            adminAcc.setAccountId(9);
            adminAcc.setRole(Role.ADMIN);
            adminAcc.setIsActive(true);

            when(employeeRepository.findById(1)).thenReturn(Optional.of(cur));
            when(accountRepository.findByEmployee_EmployeeId(1)).thenReturn(Optional.of(adminAcc));

            EmployeeUpdateRequest req = new EmployeeUpdateRequest();
            req.setPosition("MANAGER");

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> employeeService.updateEmployee(1, req));

            assertEquals("Không thể gán hoặc thay đổi chức vụ quản trị viên", ex.getMessage());
            verify(employeeRepository, never()).save(any());
            verify(accountRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-025 - Đổi chức vụ và khóa hoạt động -> đồng bộ cả hồ sơ và tài khoản liên kết | Loại: Normal (N) | Hàm: FN-EMP-002
         * Tiền điều kiện: Hồ sơ id = 1 tồn tại ("Nguyễn Văn A", RECEPTIONIST, lương 5.000.000.00, đang hoạt động); Nhân viên id = 1 gắn tài khoản liên kết giữ vai trò RECEPTIONIST (đang hoạt động)
         * Dữ liệu đầu vào: Mã nhân viên: employeeId = 1; Họ tên & Địa chỉ mới: fullName = "Nguyễn Văn A", address = "12 Lê Lợi"; Ngày sinh cập nhật (mốc 2026-12-02): 1998-05-20 (giữ nguyên hợp lệ); Số điện thoại / CCCD / Email mới: phone = "0912345678", citizenId = "079012345678", email = "nva@hotel.vn" (giữ nguyên); Chức vụ / Trạng thái / Lương: position = "MANAGER", salary = 5.000.000, isActive = false
         * Đường đi Basis Path: P12 (D8 = Sai, D9 = Đúng, D10 = Đúng, D11 = Đúng, D12 = Sai)
         * Kết quả mong đợi: Cập nhật cả hồ sơ nhân viên lẫn vai trò MANAGER và trạng thái khóa sang tài khoản liên kết ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-EMP-025: Đổi chức vụ và khóa hoạt động -> đồng bộ cả hồ sơ và tài khoản liên kết")
        void utEmp025_syncPositionAndActiveToLinkedAccount() {
            employees cur = existingEmployee();
            accounts acc = new accounts();
            acc.setAccountId(7);
            acc.setRole(Role.RECEPTIONIST);
            acc.setIsActive(true);

            when(employeeRepository.findById(1)).thenReturn(Optional.of(cur));
            when(accountRepository.findByEmployee_EmployeeId(1)).thenReturn(Optional.of(acc));
            when(employeeRepository.save(any(employees.class))).thenAnswer(inv -> inv.getArgument(0));
            when(employeeMapper.toEmployeeResponse(any(employees.class))).thenAnswer(inv -> sampleResp(inv.getArgument(0)));

            EmployeeUpdateRequest req = new EmployeeUpdateRequest();
            req.setPosition("MANAGER");
            req.setIsActive(false);

            EmployeeResponse res = employeeService.updateEmployee(1, req);

            assertEquals("MANAGER", res.getPosition());
            assertFalse(res.getIsActive());
            assertEquals(Role.MANAGER, acc.getRole());
            assertFalse(acc.getIsActive());
            verify(employeeRepository).save(cur);
            verify(accountRepository).save(acc);
        }


        /**
         * Test Case: UT-EMP-026 - Không gửi ngày sinh mới, cập nhật mức lương mới thành công | Loại: Normal (N) | Hàm: FN-EMP-002
         * Tiền điều kiện: Hồ sơ id = 1 tồn tại ("Nguyễn Văn A", RECEPTIONIST, lương 5.000.000.00, đang hoạt động)
         * Dữ liệu đầu vào: Mã nhân viên: employeeId = 1; Họ tên & Địa chỉ mới: fullName = "Nguyễn Văn A", address = "12 Lê Lợi"; Ngày sinh cập nhật (mốc 2026-12-02): null (không gửi ngày sinh mới); Số điện thoại / CCCD / Email mới: phone = "0912345678", citizenId = "079012345678", email = "nva@hotel.vn" (giữ nguyên); Chức vụ / Trạng thái / Lương: position = "RECEPTIONIST", salary = 9.500.000, isActive = true
         * Đường đi Basis Path: P13 (D3 = Sai, D9 = Đúng, D10 = Sai, D12 = Sai)
         * Kết quả mong đợi: Chỉ lưu hồ sơ nhân viên, không cập nhật tài khoản liên kết ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-EMP-026: Không gửi ngày sinh mới, cập nhật mức lương mới thành công")
        void utEmp026_updateSalaryWithoutDob() {
            employees cur = existingEmployee();
            when(employeeRepository.findById(1)).thenReturn(Optional.of(cur));
            when(employeeRepository.save(any(employees.class))).thenAnswer(inv -> inv.getArgument(0));
            when(employeeMapper.toEmployeeResponse(any(employees.class))).thenAnswer(inv -> sampleResp(inv.getArgument(0)));

            EmployeeUpdateRequest req = new EmployeeUpdateRequest();
            req.setDateOfBirth(null);
            req.setSalary(new BigDecimal("9500000"));

            EmployeeResponse res = employeeService.updateEmployee(1, req);

            assertEquals(new BigDecimal("9500000"), res.getSalary());
            verify(employeeRepository).save(cur);
            verifyNoInteractions(accountRepository);
        }
    }

    // =========================================================================
    // FN-EMP-003: Cập nhật ảnh đại diện cá nhân (9 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-EMP-003: Cập nhật ảnh đại diện cá nhân (UC-EMP-006, V(G)=8)")
    class UpdateAvatarTests {

        @TempDir Path tempDir;

        ProfileService profileService;

        @BeforeEach
        void setUpProfile() {
            profileService = new ProfileService(employeeRepository);
            ReflectionTestUtils.setField(profileService, "avatarDir", tempDir.toString());

            employees authEmp = existingEmployee();
            accounts acc = new accounts();
            acc.setAccountId(1);
            acc.setUsername("nva");
            acc.setPasswordHash("H");
            acc.setRole(Role.RECEPTIONIST);
            acc.setIsActive(true);
            acc.setEmployee(authEmp);

            CustomUserDetails principal = new CustomUserDetails(acc);
            SecurityContextHolder.getContext().setAuthentication(
                    new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));
        }

        @AfterEach
        void clearSec() {
            SecurityContextHolder.clearContext();
        }

        private byte[] createValidImageBytes(String format) throws IOException {
            BufferedImage img = new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB);
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            ImageIO.write(img, format, baos);
            return baos.toByteArray();
        }

        private byte[] createMinimalWebpBytes() {
            // Chữ ký tối thiểu WEBP: "RIFF" + 4 byte kích thước + "WEBP"
            return new byte[]{'R', 'I', 'F', 'F', 0x04, 0, 0, 0, 'W', 'E', 'B', 'P'};
        }


        /**
         * Test Case: UT-EMP-027 - Tài khoản đang đăng nhập không có hồ sơ nhân viên | Loại: Abnormal (A) | Hàm: FN-EMP-003
         * Tiền điều kiện: Tài khoản đăng nhập employeeId = 1 không có hồ sơ nhân viên trong kho dữ liệu
         * Dữ liệu đầu vào: Tệp ảnh tải lên: "a.jpg" (ảnh JPG hợp lệ 2x2 px)
         * Đường đi Basis Path: P1 (D1 = Sai)
         * Kết quả mong đợi: Không đọc/ghi tệp ảnh và không cập nhật kho dữ liệu (Lỗi không tìm thấy hồ sơ nhân viên)
         */
        @Test
        @DisplayName("UT-EMP-027: Tài khoản đang đăng nhập không có hồ sơ nhân viên")
        void utEmp027_profileNotFound() throws IOException {
            when(employeeRepository.findById(1)).thenReturn(Optional.empty());
            MockMultipartFile file = new MockMultipartFile("file", "a.jpg", "image/jpeg", createValidImageBytes("jpg"));

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> profileService.updateMyAvatar(file));

            assertEquals("Không tìm thấy hồ sơ nhân viên của tài khoản đang đăng nhập", ex.getMessage());
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-028 - Biên dưới dung lượng tệp ảnh 0 byte | Loại: Boundary (B) | Hàm: FN-EMP-003
         * Tiền điều kiện: Hồ sơ id = 1 đang dùng ảnh mặc định "/avatars/profileNam.jpg"
         * Dữ liệu đầu vào: Tệp ảnh tải lên: "a.jpg" (0 byte, MIME image/jpeg)
         * Đường đi Basis Path: P2a (D1 = Đúng, D2 = Đúng - biên dưới 0 byte)
         * Kết quả mong đợi: Không đọc/ghi tệp ảnh và không cập nhật kho dữ liệu (Lỗi tệp ảnh không hợp lệ (kích thước hoặc định dạng))
         */
        @Test
        @DisplayName("UT-EMP-028: Biên dưới dung lượng tệp ảnh 0 byte")
        void utEmp028_emptyFile() {
            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));

            MockMultipartFile emptyFile = new MockMultipartFile("file", "a.jpg", "image/jpeg", new byte[0]);
            assertThrows(BusinessValidationException.class, () -> profileService.updateMyAvatar(emptyFile));

            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-029 - Biên trên dung lượng tệp ảnh 5 MB + 1 byte (5.242.881 byte) | Loại: Boundary (B) | Hàm: FN-EMP-003
         * Tiền điều kiện: Hồ sơ id = 1 đang dùng ảnh mặc định "/avatars/profileNam.jpg"
         * Dữ liệu đầu vào: Tệp ảnh tải lên: "big.jpg" (5.242.881 byte = 5 MB + 1 byte, MIME image/jpeg)
         * Đường đi Basis Path: P2b (D1 = Đúng, D2 = Đúng - biên trên 5 MB + 1 byte)
         * Kết quả mong đợi: Không đọc/ghi tệp ảnh và không cập nhật kho dữ liệu (Lỗi tệp ảnh không hợp lệ (kích thước hoặc định dạng))
         */
        @Test
        @DisplayName("UT-EMP-029: Biên trên dung lượng tệp ảnh 5 MB + 1 byte (5.242.881 byte)")
        void utEmp029_oversizeFile() {
            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));

            byte[] over5Mb = new byte[(5 * 1024 * 1024) + 1];
            MockMultipartFile oversizeFile = new MockMultipartFile("file", "big.jpg", "image/jpeg", over5Mb);
            assertThrows(BusinessValidationException.class, () -> profileService.updateMyAvatar(oversizeFile));

            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-030 - Tệp văn bản giả mạo định dạng ảnh | Loại: Abnormal (A) | Hàm: FN-EMP-003
         * Tiền điều kiện: Hồ sơ id = 1 đang dùng ảnh mặc định "/avatars/profileNam.jpg"
         * Dữ liệu đầu vào: Tệp ảnh tải lên: "fake.jpg" (chứa chuỗi văn bản "not an image")
         * Đường đi Basis Path: P3 (D2 = Sai, D3 = Sai)
         * Kết quả mong đợi: Không đọc/ghi tệp ảnh và không cập nhật kho dữ liệu (Lỗi tệp ảnh không hợp lệ (kích thước hoặc định dạng))
         */
        @Test
        @DisplayName("UT-EMP-030: Tệp văn bản giả mạo định dạng ảnh")
        void utEmp030_fakeImageContent() {
            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));
            MockMultipartFile fake = new MockMultipartFile(
                    "file", "fake.jpg", "image/jpeg", "not an image".getBytes(StandardCharsets.UTF_8));

            assertThrows(BusinessValidationException.class, () -> profileService.updateMyAvatar(fake));
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-031 - Nội dung ảnh PNG thật nhưng tên tệp đặt đuôi .jpg | Loại: Abnormal (A) | Hàm: FN-EMP-003
         * Tiền điều kiện: Hồ sơ id = 1 đang dùng ảnh mặc định "/avatars/profileNam.jpg"
         * Dữ liệu đầu vào: Tệp ảnh tải lên: "avatar.jpg" (MIME image/jpeg nhưng byte đầu là PNG 89 50 4E 47)
         * Đường đi Basis Path: P4 (D3 = Đúng, D4 = Sai)
         * Kết quả mong đợi: Không đọc/ghi tệp ảnh và không cập nhật kho dữ liệu (Lỗi tệp ảnh không hợp lệ (kích thước hoặc định dạng))
         */
        @Test
        @DisplayName("UT-EMP-031: Nội dung ảnh PNG thật nhưng tên tệp đặt đuôi .jpg")
        void utEmp031_extensionMismatch() throws IOException {
            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));
            MockMultipartFile mismatched = new MockMultipartFile(
                    "file", "avatar.jpg", "image/jpeg", createValidImageBytes("png"));

            assertThrows(BusinessValidationException.class, () -> profileService.updateMyAvatar(mismatched));
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-032 - Lỗi nhập/xuất tệp khi ghi ảnh ra thư mục lưu trữ | Loại: Abnormal (A) | Hàm: FN-EMP-003
         * Tiền điều kiện: Hồ sơ id = 1 đang dùng ảnh mặc định "/avatars/profileNam.jpg"; Đường dẫn lưu ảnh trỏ tới file thường "blocked_dir" (lỗi I/O)
         * Dữ liệu đầu vào: Tệp ảnh tải lên: "avatar.jpg" (ảnh JPG hợp lệ 2x2 px)
         * Đường đi Basis Path: P5 (D4 = Đúng, D5 = Đúng)
         * Kết quả mong đợi: Dừng xử lý, không cập nhật đường dẫn ảnh trong hồ sơ (Lỗi nhập/xuất khi ghi tệp lên máy chủ)
         */
        @Test
        @DisplayName("UT-EMP-032: Lỗi nhập/xuất tệp khi ghi ảnh ra thư mục lưu trữ")
        void utEmp032_ioFailureOnWrite() throws IOException {
            Path blockingFile = Files.createFile(tempDir.resolve("blocked_dir"));
            ReflectionTestUtils.setField(profileService, "avatarDir", blockingFile.toString());

            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));
            MockMultipartFile validJpg = new MockMultipartFile(
                    "file", "avatar.jpg", "image/jpeg", createValidImageBytes("jpg"));

            IllegalStateException ex = assertThrows(
                    IllegalStateException.class,
                    () -> profileService.updateMyAvatar(validJpg));

            assertEquals("Cập nhật ảnh đại diện thất bại. Vui lòng thử lại.", ex.getMessage());
            verify(employeeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-EMP-033 - Lỗi lưu đường dẫn vào DB -> xóa tệp mới vừa ghi để hoàn tác | Loại: Abnormal (A) | Hàm: FN-EMP-003
         * Tiền điều kiện: Hồ sơ id = 1 đang dùng ảnh "/uploads/avatars/old-keep.jpg"; lưu DB phát sinh lỗi
         * Dữ liệu đầu vào: Tệp ảnh tải lên: "avatar.jpg" (ảnh JPG hợp lệ 2x2 px)
         * Đường đi Basis Path: P6 (D5 = Sai, D6 = Đúng)
         * Kết quả mong đợi: Xóa ngay tệp ảnh mới vừa ghi để hoàn tác; giữ nguyên "/uploads/avatars/old-keep.jpg" (Lỗi kỹ thuật khi lưu đường dẫn vào kho dữ liệu)
         */
        @Test
        @DisplayName("UT-EMP-033: Lỗi lưu đường dẫn vào DB -> xóa tệp mới vừa ghi để hoàn tác")
        void utEmp033_rollbackUploadedFileWhenDbSaveFails() throws IOException {
            employees cur = existingEmployee();
            cur.setAvatar("/uploads/avatars/old-keep.jpg");
            when(employeeRepository.findById(1)).thenReturn(Optional.of(cur));
            when(employeeRepository.save(any(employees.class))).thenThrow(new RuntimeException("DB fail"));

            MockMultipartFile validJpg = new MockMultipartFile(
                    "file", "avatar.jpg", "image/jpeg", createValidImageBytes("jpg"));

            assertThrows(RuntimeException.class, () -> profileService.updateMyAvatar(validJpg));

            try (var files = Files.list(tempDir)) {
                assertEquals(0L, files.count(), "Tệp mới ghi phải bị xóa ngay khi lưu DB thất bại");
            }
        }


        /**
         * Test Case: UT-EMP-034 - Cập nhật ảnh JPEG hợp lệ thay thế ảnh tự tải lên trước đó -> xóa ảnh cũ | Loại: Normal (N) | Hàm: FN-EMP-003
         * Tiền điều kiện: Hồ sơ id = 1 đang dùng ảnh tải lên trước đó "/uploads/avatars/old.jpg"
         * Dữ liệu đầu vào: Tệp ảnh tải lên: "portrait.jpeg" (ảnh JPG hợp lệ 2x2 px)
         * Đường đi Basis Path: P7 (D6 = Sai, D7 = Đúng)
         * Kết quả mong đợi: Lưu đường dẫn ảnh mới thành công và xóa tệp "old.jpg" khỏi ổ đĩa ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-EMP-034: Cập nhật ảnh JPEG hợp lệ thay thế ảnh tự tải lên trước đó -> xóa ảnh cũ")
        void utEmp034_replaceUploadedAvatarDeletesOldFile() throws IOException {
            Path oldFile = Files.createFile(tempDir.resolve("old.jpg"));
            employees cur = existingEmployee();
            cur.setAvatar("/uploads/avatars/old.jpg");

            when(employeeRepository.findById(1)).thenReturn(Optional.of(cur));
            when(employeeRepository.save(any(employees.class))).thenAnswer(inv -> inv.getArgument(0));

            MockMultipartFile validJpeg = new MockMultipartFile(
                    "file", "portrait.jpeg", "image/jpeg", createValidImageBytes("jpg"));

            ProfileResponse res = profileService.updateMyAvatar(validJpeg);

            assertTrue(res.getAvatar().startsWith("/uploads/avatars/") && res.getAvatar().endsWith(".jpg"));
            assertFalse(Files.exists(oldFile), "Ảnh cũ do người dùng tải lên phải bị xóa");
            verify(employeeRepository).save(cur);
        }


        /**
         * Test Case: UT-EMP-035 - Cập nhật ảnh WEBP hợp lệ thay thế ảnh mặc định ban đầu | Loại: Normal (N) | Hàm: FN-EMP-003
         * Tiền điều kiện: Hồ sơ id = 1 đang dùng ảnh mặc định "/avatars/profileNam.jpg"
         * Dữ liệu đầu vào: Tệp ảnh tải lên: "avatar.webp" (ảnh WEBP hợp lệ RIFF...WEBP)
         * Đường đi Basis Path: P8 (D6 = Sai, D7 = Sai)
         * Kết quả mong đợi: Lưu đường dẫn ảnh mới (".webp") thành công và giữ nguyên ảnh mặc định hệ thống ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-EMP-035: Cập nhật ảnh WEBP hợp lệ thay thế ảnh mặc định ban đầu")
        void utEmp035_replaceDefaultAvatarWithWebp() throws IOException {
            employees cur = existingEmployee();
            cur.setAvatar("/avatars/profileNam.jpg");

            when(employeeRepository.findById(1)).thenReturn(Optional.of(cur));
            when(employeeRepository.save(any(employees.class))).thenAnswer(inv -> inv.getArgument(0));

            MockMultipartFile webp = new MockMultipartFile(
                    "file", "avatar.webp", "image/webp", createMinimalWebpBytes());

            ProfileResponse res = profileService.updateMyAvatar(webp);

            assertTrue(res.getAvatar().startsWith("/uploads/avatars/") && res.getAvatar().endsWith(".webp"));
            try (var files = Files.list(tempDir)) {
                assertEquals(1L, files.count());
            }
            verify(employeeRepository).save(cur);
        }
    }
}
