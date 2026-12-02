package com.example.hotel.unittest;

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
         * UT-EMP-001 | Đường đi P1 (D2 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Họ và tên chỉ chứa khoảng trắng ("   "), các trường khác hợp lệ.
         * Kết quả mong đợi: Ném IllegalArgumentException("Họ và tên không được để trống"); không kiểm tra trùng, không lưu.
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
         * UT-EMP-002 | Đường đi P2 (D2 = Sai, D3 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Họ tên hợp lệ nhưng chức vụ chỉ chứa khoảng trắng.
         * Kết quả mong đợi: Ném IllegalArgumentException("Chức vụ không được để trống"); không lưu.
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
         * UT-EMP-003 | Đường đi P3 (D3 = Sai, D4 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Ngày sinh = ngày hiện tại + 1 ngày (ở tương lai).
         * Kết quả mong đợi: Ném IllegalArgumentException("Ngày sinh không được nằm trong tương lai"); không kiểm tra trùng.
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
         * UT-EMP-004 | Đường đi P4 (D4 = Sai, D5 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Ngày sinh cách hôm nay 17 năm (chưa đủ 18 tuổi).
         * Kết quả mong đợi: Ném IllegalArgumentException("Nhân viên phải đủ 18 tuổi"); không lưu.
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
         * UT-EMP-005 | Đường đi P5 (D5 = Sai, D6 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Số điện thoại đã tồn tại trong kho dữ liệu.
         * Kết quả mong đợi: Ném DuplicateResourceException("Số điện thoại", phone); dừng trước kiểm tra CCCD và không lưu.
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
         * UT-EMP-006 | Đường đi P6 (D6 = Sai, D7 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: SĐT chưa trùng nhưng số CCCD đã tồn tại trong kho dữ liệu.
         * Kết quả mong đợi: Ném DuplicateResourceException("Số CCCD", citizenId); dừng trước kiểm tra Email và không lưu.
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
         * UT-EMP-007 | Đường đi P7 (D7 = Sai, D8 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: SĐT và CCCD chưa trùng nhưng Email đã tồn tại trong kho dữ liệu.
         * Kết quả mong đợi: Ném DuplicateResourceException("Email", email); không lưu.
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
         * UT-EMP-008 | Đường đi P8 (D8 = Sai, D9 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Toàn bộ kiểm tra hợp lệ nhưng thao tác lưu kho dữ liệu ném ngoại lệ kỹ thuật.
         * Kết quả mong đợi: Bọc RuntimeException("Không thể lưu thông tin nhân viên. Vui lòng thử lại sau."); không gọi mapper.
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
         * UT-EMP-009 | Đường đi P9 (D1 = Đúng, D2..D9 = Sai) | Loại: Normal (N)
         * Đầu vào: Dữ liệu hợp lệ có địa chỉ, giới tính Nam, các trường chứa khoảng trắng hai đầu.
         * Kết quả mong đợi: Cắt khoảng trắng, gán trạng thái đang hoạt động, ảnh mặc định Nam, lưu 1 lần.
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
         * UT-EMP-010 | Đường đi P10 (D1 = Sai, D2..D9 = Sai) | Loại: Normal (N)
         * Đầu vào: Dữ liệu hợp lệ, không nhập địa chỉ (null), giới tính Nữ.
         * Kết quả mong đợi: Địa chỉ giữ nguyên null, gán ảnh mặc định Nữ, lưu thành công.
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
         * UT-EMP-011 | Biên D5 | Loại: Boundary (B)
         * Đầu vào: Ngày sinh đúng tròn 18 tuổi tại ngày kiểm thử (today.minusYears(18)).
         * Kết quả mong đợi: Được chấp nhận; tạo nhân viên thành công.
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
         * UT-EMP-012 | Biên D5 | Loại: Boundary (B)
         * Đầu vào: Ngày sinh muộn hơn mốc đủ 18 tuổi đúng 1 ngày (today.minusYears(18).plusDays(1)).
         * Kết quả mong đợi: Bị từ chối với thông báo "Nhân viên phải đủ 18 tuổi".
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
         * UT-EMP-013 | Bổ sung giới tính Khác | Loại: Normal (N)
         * Đầu vào: Dữ liệu hợp lệ với giới tính = "Khác".
         * Kết quả mong đợi: Gán ảnh đại diện mặc định hợp lệ theo quy ước hệ thống (/avatars/profileNam.jpg) và lưu thành công.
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
         * UT-EMP-014 | Đường đi P1 (D1 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Không tìm thấy hồ sơ nhân viên theo mã 99.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không lưu.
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
         * UT-EMP-015 | Đường đi P2 (D1 = Đúng, D2 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Gửi họ tên mới chỉ chứa khoảng trắng ("   ").
         * Kết quả mong đợi: Ném IllegalArgumentException("Họ và tên không được để trống"); không lưu.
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
         * UT-EMP-016 | Đường đi P3 (D2 = Sai, D3 = Đúng, D4 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Ngày sinh mới ở tương lai hoặc chưa đủ 18 tuổi.
         * Kết quả mong đợi: Ném IllegalArgumentException về ràng buộc ngày sinh; không lưu.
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
         * UT-EMP-017 | Đường đi P4 (D4 = Sai, D5 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Đổi sang SĐT đã thuộc về nhân viên khác.
         * Kết quả mong đợi: Ném DuplicateResourceException("Số điện thoại", ...); không lưu.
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
         * UT-EMP-018 | Đường đi P5 (D5 = Sai, D6 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Đổi sang số CCCD đã thuộc nhân viên khác.
         * Kết quả mong đợi: Ném DuplicateResourceException("Số CCCD", ...); không lưu.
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
         * UT-EMP-019 | Đường đi P6 (D6 = Sai, D7 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Đổi sang Email đã thuộc nhân viên khác.
         * Kết quả mong đợi: Ném DuplicateResourceException("Email", ...); không lưu.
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
         * UT-EMP-020 | Đường đi P7 (D7 = Sai, D8 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Nhân viên đang là RECEPTIONIST gửi yêu cầu đổi chức vụ thành ADMIN.
         * Kết quả mong đợi: Từ chối gán/thay đổi chức vụ quản trị viên.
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
         * UT-EMP-021 | Đường đi P8 (D8 = Sai, D9 = Sai, D10 = Sai, D12 = Đúng) | Loại: Normal (N)
         * Đầu vào: Yêu cầu rỗng hoặc toàn bộ giá trị giống hệt hiện tại (kể cả lương khác scale 5000000 vs 5000000.00).
         * Kết quả mong đợi: Không truy vấn tài khoản liên kết, không gọi lưu dữ liệu.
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
         * UT-EMP-022 | Đường đi P9 (D8 = Sai, D9 = Đúng, D10 = Sai, D12 = Sai) | Loại: Normal (N)
         * Đầu vào: Chỉ cập nhật họ tên, địa chỉ, lương (không đổi chức vụ/trạng thái).
         * Kết quả mong đợi: Chỉ lưu hồ sơ nhân viên, không truy vấn hay cập nhật tài khoản liên kết.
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
         * UT-EMP-023 | Đường đi P10 (D8 = Sai, D9 = Đúng, D10 = Đúng, D11 = Sai, D12 = Sai) | Loại: Normal (N)
         * Tiền điều kiện: Nhân viên chưa có tài khoản liên kết.
         * Đầu vào: Khóa hoạt động nhân viên (isActive = false).
         * Kết quả mong đợi: Lưu trạng thái tạm ngưng cho nhân viên; không phát sinh lỗi vì không có tài khoản.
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
         * UT-EMP-024 | Đường đi P11 (D8 = Sai, D9 = Đúng, D10 = Đúng, tài khoản liên kết ADMIN) | Loại: Abnormal (A)
         * Tiền điều kiện: Nhân viên hiện chức vụ RECEPTIONIST nhưng tài khoản liên kết đang mang vai trò ADMIN.
         * Đầu vào: Đổi chức vụ sang MANAGER.
         * Kết quả mong đợi: Từ chối cập nhật và không lưu hồ sơ nhân viên hay tài khoản.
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
         * UT-EMP-025 | Đường đi P12 (D8 = Sai, D9 = Đúng, D10 = Đúng, D11 = Đúng, D12 = Sai) | Loại: Normal (N)
         * Tiền điều kiện: Nhân viên đã có tài khoản liên kết vai trò RECEPTIONIST đang hoạt động.
         * Đầu vào: Đổi chức vụ -> MANAGER và khóa hoạt động (isActive = false).
         * Kết quả mong đợi: Lưu cả hồ sơ nhân viên và đồng bộ role = MANAGER, isActive = false trên tài khoản liên kết.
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
         * UT-EMP-026 | Đường đi P13 (D3 = Sai, D9 = Đúng, D10 = Sai, D12 = Sai) | Loại: Normal (N)
         * Đầu vào: Không gửi ngày sinh mới, chỉ cập nhật lương mới khác giá trị hiện tại.
         * Kết quả mong đợi: Bỏ qua kiểm tra ngày sinh, cập nhật lương mới thành công.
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
    // FN-EMP-003: Cập nhật ảnh đại diện cá nhân (8 UT)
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
         * UT-EMP-027 | Đường đi P1 (D1 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Tài khoản đăng nhập không tìm thấy hồ sơ nhân viên trong kho dữ liệu.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không ghi tệp và không lưu DB.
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
         * UT-EMP-028 | Đường đi P2 (D1 = Đúng, D2 = Đúng) | Loại: Boundary (B)
         * Đầu vào: Biên dung lượng 5 MB + 1 byte (hoặc tệp rỗng 0 byte).
         * Kết quả mong đợi: Ném BusinessValidationException về tệp ảnh không hợp lệ; không ghi tệp.
         */
        @Test
        @DisplayName("UT-EMP-028: Biên dung lượng tệp ảnh 5 MB + 1 byte (và tệp 0 byte)")
        void utEmp028_oversizeAndEmptyFile() {
            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));

            MockMultipartFile emptyFile = new MockMultipartFile("file", "a.jpg", "image/jpeg", new byte[0]);
            assertThrows(BusinessValidationException.class, () -> profileService.updateMyAvatar(emptyFile));

            byte[] over5Mb = new byte[(5 * 1024 * 1024) + 1];
            MockMultipartFile oversizeFile = new MockMultipartFile("file", "big.jpg", "image/jpeg", over5Mb);
            assertThrows(BusinessValidationException.class, () -> profileService.updateMyAvatar(oversizeFile));

            verify(employeeRepository, never()).save(any());
        }

        /**
         * UT-EMP-029 | Đường đi P3 (D2 = Sai, D3 = Sai) | Loại: Abnormal (A)
         * Đầu vào: Tệp chứa chuỗi văn bản giả mạo đầu tệp ảnh.
         * Kết quả mong đợi: Phát hiện giải mã thất bại, ném BusinessValidationException; không ghi tệp.
         */
        @Test
        @DisplayName("UT-EMP-029: Tệp văn bản giả mạo định dạng ảnh")
        void utEmp029_fakeImageContent() {
            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));
            MockMultipartFile fake = new MockMultipartFile(
                    "file", "fake.jpg", "image/jpeg", "not an image".getBytes(StandardCharsets.UTF_8));

            assertThrows(BusinessValidationException.class, () -> profileService.updateMyAvatar(fake));
            verify(employeeRepository, never()).save(any());
        }

        /**
         * UT-EMP-030 | Đường đi P4 (D3 = Đúng, D4 = Sai) | Loại: Abnormal (A)
         * Đầu vào: Nội dung thật là PNG nhưng tên tệp có đuôi .jpg.
         * Kết quả mong đợi: Từ chối do phần mở rộng tên tệp không khớp định dạng nội dung thật.
         */
        @Test
        @DisplayName("UT-EMP-030: Nội dung ảnh PNG thật nhưng tên tệp đặt đuôi .jpg")
        void utEmp030_extensionMismatch() throws IOException {
            when(employeeRepository.findById(1)).thenReturn(Optional.of(existingEmployee()));
            MockMultipartFile mismatched = new MockMultipartFile(
                    "file", "avatar.jpg", "image/jpeg", createValidImageBytes("png"));

            assertThrows(BusinessValidationException.class, () -> profileService.updateMyAvatar(mismatched));
            verify(employeeRepository, never()).save(any());
        }

        /**
         * UT-EMP-031 | Đường đi P5 (D4 = Đúng, D5 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Đường dẫn thư mục lưu ảnh không thể ghi (trỏ vào file thường thay vì thư mục).
         * Kết quả mong đợi: Ném IllegalStateException("Cập nhật ảnh đại diện thất bại. Vui lòng thử lại."); không lưu DB.
         */
        @Test
        @DisplayName("UT-EMP-031: Lỗi nhập/xuất tệp khi ghi ảnh ra thư mục lưu trữ")
        void utEmp031_ioFailureOnWrite() throws IOException {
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
         * UT-EMP-032 | Đường đi P6 (D5 = Sai, D6 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Ghi tệp thành công nhưng lưu đường dẫn ảnh vào DB ném ngoại lệ.
         * Kết quả mong đợi: Tệp ảnh mới vừa ghi bị xóa ngay lập tức để hoàn tác; truyền lỗi lên.
         */
        @Test
        @DisplayName("UT-EMP-032: Lỗi lưu đường dẫn vào DB -> xóa tệp mới vừa ghi để hoàn tác")
        void utEmp032_rollbackUploadedFileWhenDbSaveFails() throws IOException {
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
         * UT-EMP-033 | Đường đi P7 (D6 = Sai, D7 = Đúng) | Loại: Normal (N)
         * Tiền điều kiện: Hồ sơ đang sử dụng ảnh tự tải lên trước đó (/uploads/avatars/old.jpg).
         * Đầu vào: Ảnh JPEG hợp lệ (.jpeg khớp nội dung JPG).
         * Kết quả mong đợi: Lưu đường dẫn ảnh mới; tệp ảnh tải lên cũ bị xóa khỏi ổ đĩa.
         */
        @Test
        @DisplayName("UT-EMP-033: Cập nhật ảnh JPEG hợp lệ thay thế ảnh tự tải lên trước đó -> xóa ảnh cũ")
        void utEmp033_replaceUploadedAvatarDeletesOldFile() throws IOException {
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
         * UT-EMP-034 | Đường đi P8 (D6 = Sai, D7 = Sai) | Loại: Normal (N)
         * Tiền điều kiện: Hồ sơ đang sử dụng ảnh mặc định của hệ thống (/avatars/profileNam.jpg).
         * Đầu vào: Ảnh WEBP hợp lệ.
         * Kết quả mong đợi: Đường dẫn mới được lưu; ảnh mặc định hệ thống được giữ nguyên.
         */
        @Test
        @DisplayName("UT-EMP-034: Cập nhật ảnh WEBP hợp lệ thay thế ảnh mặc định ban đầu")
        void utEmp034_replaceDefaultAvatarWithWebp() throws IOException {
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
