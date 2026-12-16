package com.example.hotel.UnitTest;

import com.example.hotel.Enums.BookingStatus;
import com.example.hotel.Enums.Role;
import com.example.hotel.exception.BusinessValidationException;
import com.example.hotel.exception.ConcurrentUpdateException;
import com.example.hotel.exception.DuplicateResourceException;
import com.example.hotel.exception.ResourceInUseException;
import com.example.hotel.exception.ResourceNotFoundException;
import com.example.hotel.exception.ServiceUsagePriceChangedException;
import com.example.hotel.mapper.ServicesMapper;
import com.example.hotel.models.dto.request.ServiceUsageLineRequest;
import com.example.hotel.models.dto.request.ServiceUsageRequest;
import com.example.hotel.models.dto.request.ServicesRequest;
import com.example.hotel.models.dto.response.ServiceUsageListResponse;
import com.example.hotel.models.dto.response.ServicesResponse;
import com.example.hotel.models.entities.accounts;
import com.example.hotel.models.entities.booking_details;
import com.example.hotel.models.entities.employees;
import com.example.hotel.models.entities.rooms;
import com.example.hotel.models.entities.service_categories;
import com.example.hotel.models.entities.service_usages;
import com.example.hotel.models.entities.services;
import com.example.hotel.repositorys.BookingDetailRepository;
import com.example.hotel.repositorys.EmployeeRepository;
import com.example.hotel.repositorys.RoomRepository;
import com.example.hotel.repositorys.ServiceCategoriesRepository;
import com.example.hotel.repositorys.ServiceUsageRepository;
import com.example.hotel.repositorys.ServicesRepository;
import com.example.hotel.security.CustomUserDetails;
import com.example.hotel.services.impl.ServiceUsageService;
import com.example.hotel.services.impl.ServicesService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Bộ Unit Test phân hệ Cung cấp Dịch vụ cho Khách thuê (SVC).
 * Ánh xạ 1-1 từ Lab2_V2.xls (sheets FN-SVC-001, FN-SVC-002, FN-SVC-003) và TestDesignSpecification_V2.docx.
 * Tổng số test case: 19 (UT-SVC-001 đến UT-SVC-019).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("SVC - Unit Test Phân hệ Cung cấp Dịch vụ")
class ServiceUnitTest {

    @Mock ServicesRepository servicesRepository;
    @Mock ServicesMapper servicesMapper;
    @Mock ServiceCategoriesRepository categoriesRepository;
    @Mock ServiceUsageRepository serviceUsageRepository;

    @Mock BookingDetailRepository bookingDetailRepository;
    @Mock RoomRepository roomRepository;
    @Mock EmployeeRepository employeeRepository;
    @Spy Clock clock = Clock.fixed(Instant.parse("2026-12-02T03:00:00Z"), ZoneId.of("Asia/Ho_Chi_Minh"));

    @InjectMocks ServicesService servicesService;
    @InjectMocks ServiceUsageService serviceUsageService;

    private static service_categories category(Integer id, String name) {
        service_categories c = new service_categories();
        c.setServiceCategoriesId(id);
        c.setServiceCategoriesName(name);
        return c;
    }

    private static services serviceEntity(Integer id, String name, BigDecimal price, Integer stock, boolean active) {
        services s = new services();
        s.setServiceId(id);
        s.setServiceName(name);
        s.setUnitPrice(price);
        s.setStockQuantity(stock);
        s.setUnit("Chai");
        s.setCategory(category(1, "Đồ uống"));
        s.setIsActive(active);
        return s;
    }

    // =========================================================================
    // FN-SVC-001: Thêm dịch vụ hệ thống (4 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-SVC-001: Thêm dịch vụ hệ thống (UC-SVC-001, V(G)=4)")
    class CreateServiceTests {

        private ServicesRequest validReq() {
            ServicesRequest r = new ServicesRequest();
            r.setServiceName("Nước suối");
            r.setServiceCategoryId(1);
            r.setUnitPrice(new BigDecimal("15000"));
            r.setStockQuantity(50);
            r.setUnit("Chai");
            r.setIsActive(true);
            return r;
        }


        /**
         * Test Case: UT-SVC-001 - Dữ liệu yêu cầu bị rỗng hoàn toàn (null) | Loại: Abnormal (A) | Hàm: FN-SVC-001
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra đối tượng yêu cầu khác null trước khi truy vấn)
         * Dữ liệu đầu vào: Đối tượng / Tên dịch vụ / Đơn vị: request = null; Danh mục / Đơn giá / Tồn kho / Trạng thái: (không áp dụng do request = null)
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Không truy vấn kho dữ liệu và không lưu (Lỗi thiếu thông tin dịch vụ đầu vào)
         */
        @Test
        @DisplayName("UT-SVC-001: Dữ liệu yêu cầu bị rỗng hoàn toàn (null)")
        void utSvc001_nullRequest() {
            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> servicesService.create(null));

            assertEquals("Thông tin dịch vụ không được để trống", ex.getMessage());
            verifyNoInteractions(servicesRepository, categoriesRepository);
        }


        /**
         * Test Case: UT-SVC-002 - Tên dịch vụ sau chuẩn hóa đã tồn tại | Loại: Abnormal (A) | Hàm: FN-SVC-001
         * Tiền điều kiện: Tên dịch vụ "Nước suối" đã tồn tại trong kho dữ liệu
         * Dữ liệu đầu vào: Đối tượng / Tên dịch vụ / Đơn vị: serviceName = "Nước suối", unit = "Chai"; Danh mục / Đơn giá / Tồn kho / Trạng thái: categoryId = 1, unitPrice = 15.000, stockQuantity = 50, isActive = true
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Đúng)
         * Kết quả mong đợi: Không tìm danh mục và không lưu (Lỗi trùng lặp tên dịch vụ)
         */
        @Test
        @DisplayName("UT-SVC-002: Tên dịch vụ sau chuẩn hóa đã tồn tại")
        void utSvc002_duplicateServiceName() {
            ServicesRequest req = validReq();
            when(servicesRepository.existsByServiceName("Nước suối")).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> servicesService.create(req));

            assertEquals("Tên dịch vụ đã tồn tại", ex.getMessage());
            verifyNoInteractions(categoriesRepository);
            verify(servicesRepository, never()).save(any());
        }


        /**
         * Test Case: UT-SVC-003 - Không tìm thấy danh mục dịch vụ theo mã | Loại: Abnormal (A) | Hàm: FN-SVC-001
         * Tiền điều kiện: Tên "Nước suối" chưa trùng nhưng danh mục categoryId = 99 không tồn tại
         * Dữ liệu đầu vào: Đối tượng / Tên dịch vụ / Đơn vị: serviceName = "Nước suối", unit = "Chai"; Danh mục / Đơn giá / Tồn kho / Trạng thái: categoryId = 99, unitPrice = 15.000, stockQuantity = 50, isActive = true
         * Đường đi Basis Path: P3 (D1 = Sai, D2 = Sai, D3 = Sai)
         * Kết quả mong đợi: Dừng xử lý, không lưu dịch vụ (Lỗi không tìm thấy danh mục dịch vụ)
         */
        @Test
        @DisplayName("UT-SVC-003: Không tìm thấy danh mục dịch vụ theo mã")
        void utSvc003_categoryNotFound() {
            ServicesRequest req = validReq();
            req.setServiceCategoryId(99);
            when(servicesRepository.existsByServiceName("Nước suối")).thenReturn(false);
            when(categoriesRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> servicesService.create(req));

            assertEquals("Không tìm thấy danh mục dịch vụ với ID: 99", ex.getMessage());
            verify(servicesRepository, never()).save(any());
        }


        /**
         * Test Case: UT-SVC-004 - Thêm dịch vụ thành công (cắt khoảng trắng, mặc định đang hoạt động) | Loại: Normal (N) | Hàm: FN-SVC-001
         * Tiền điều kiện: Tên "Nước suối" chưa trùng và danh mục categoryId = 1 ("Đồ uống") tồn tại
         * Dữ liệu đầu vào: Đối tượng / Tên dịch vụ / Đơn vị: serviceName = "  Nước suối  ", unit = "  Chai  "; Danh mục / Đơn giá / Tồn kho / Trạng thái: categoryId = 1, unitPrice = 15.000, stockQuantity = 50, isActive = null
         * Đường đi Basis Path: P4 (D1 = Sai, D2 = Sai, D3 = Đúng)
         * Kết quả mong đợi: Cắt khoảng trắng thành "Nước suối" / "Chai", gán isActive = true và lưu một lần ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-SVC-004: Thêm dịch vụ thành công (cắt khoảng trắng, mặc định đang hoạt động)")
        void utSvc004_createSuccessWithDefaults() {
            ServicesRequest req = validReq();
            req.setServiceName("  Nước suối  ");
            req.setUnit("  Chai  ");
            req.setIsActive(null);

            service_categories cat = category(1, "Đồ uống");
            services mapped = serviceEntity(null, "Nước suối", req.getUnitPrice(), 50, true);

            when(servicesRepository.existsByServiceName("Nước suối")).thenReturn(false);
            when(categoriesRepository.findById(1)).thenReturn(Optional.of(cat));
            when(servicesMapper.toEntities(req)).thenReturn(mapped);
            when(servicesRepository.save(any(services.class))).thenAnswer(inv -> {
                services s = inv.getArgument(0);
                s.setServiceId(1);
                return s;
            });
            when(servicesMapper.toServicesResponse(any(services.class))).thenAnswer(inv -> {
                services s = inv.getArgument(0);
                return new ServicesResponse(s.getServiceId(), 1, s.getServiceName(), "Đồ uống",
                        s.getUnitPrice(), s.getUnit(), s.getStockQuantity(), s.getIsActive());
            });

            ServicesResponse res = servicesService.create(req);

            ArgumentCaptor<services> captor = ArgumentCaptor.forClass(services.class);
            verify(servicesRepository, times(1)).save(captor.capture());
            assertEquals("Nước suối", captor.getValue().getServiceName());
            assertEquals("Chai", captor.getValue().getUnit());
            assertTrue(captor.getValue().getIsActive());
            assertEquals("Nước suối", res.getServiceName());
        }
    }

    // =========================================================================
    // FN-SVC-002: Xóa dịch vụ hệ thống (4 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-SVC-002: Xóa dịch vụ hệ thống (UC-SVC-003, V(G)=4)")
    class DeleteServiceTests {


        /**
         * Test Case: UT-SVC-005 - Mã dịch vụ xóa = null | Loại: Abnormal (A) | Hàm: FN-SVC-002
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra serviceId <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = null
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Không truy vấn và không xóa (Lỗi mã dịch vụ không hợp lệ)
         */
        @Test
        @DisplayName("UT-SVC-005: Mã dịch vụ xóa = null")
        void utSvc005a_nullServiceId() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> servicesService.delete(null));
            assertTrue(thrown.getMessage().contains("Mã dịch vụ phải là số nguyên dương"), thrown.getMessage());
            verifyNoInteractions(servicesRepository, serviceUsageRepository);
        }


        /**
         * Test Case: UT-SVC-006 - Biên mã dịch vụ xóa = 0 | Loại: Boundary (B) | Hàm: FN-SVC-002
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra serviceId <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = 0 (biên dưới)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Không truy vấn và không xóa (Lỗi mã dịch vụ không hợp lệ)
         */
        @Test
        @DisplayName("UT-SVC-006: Biên mã dịch vụ xóa = 0")
        void utSvc005b_zeroServiceId() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> servicesService.delete(0));
            assertTrue(thrown.getMessage().contains("Mã dịch vụ phải là số nguyên dương"), thrown.getMessage());
            verifyNoInteractions(servicesRepository, serviceUsageRepository);
        }


        /**
         * Test Case: UT-SVC-007 - Mã dịch vụ xóa số âm (-2) | Loại: Abnormal (A) | Hàm: FN-SVC-002
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra serviceId <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = -2 (số âm)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Không truy vấn và không xóa (Lỗi mã dịch vụ không hợp lệ)
         */
        @Test
        @DisplayName("UT-SVC-007: Mã dịch vụ xóa số âm (-2)")
        void utSvc005c_negativeServiceId() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> servicesService.delete(-2));
            assertTrue(thrown.getMessage().contains("Mã dịch vụ phải là số nguyên dương"), thrown.getMessage());
            verifyNoInteractions(servicesRepository, serviceUsageRepository);
        }


        /**
         * Test Case: UT-SVC-008 - Không tìm thấy dịch vụ theo mã | Loại: Abnormal (A) | Hàm: FN-SVC-002
         * Tiền điều kiện: Không tìm thấy dịch vụ với serviceId = 99
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = 99
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Sai)
         * Kết quả mong đợi: Dừng xử lý, không xóa dịch vụ (Lỗi không tìm thấy dịch vụ)
         */
        @Test
        @DisplayName("UT-SVC-008: Không tìm thấy dịch vụ theo mã")
        void utSvc006_notFound() {
            when(servicesRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> servicesService.delete(99));

            assertEquals("Không tìm thấy dịch vụ với ID: 99", ex.getMessage());
            verify(servicesRepository, never()).delete(any());
        }


        /**
         * Test Case: UT-SVC-009 - Dịch vụ đã phát sinh lịch sử sử dụng -> từ chối xóa vật lý | Loại: Abnormal (A) | Hàm: FN-SVC-002
         * Tiền điều kiện: Dịch vụ id = 1 ("Nước suối", 15.000) đã có lịch sử sử dụng
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = 1
         * Đường đi Basis Path: P3 (D1 = Sai, D2 = Đúng, D3 = Đúng)
         * Kết quả mong đợi: Dừng xử lý, không xóa dịch vụ (Lỗi dịch vụ đang có lịch sử sử dụng không thể xóa)
         */
        @Test
        @DisplayName("UT-SVC-009: Dịch vụ đã phát sinh lịch sử sử dụng -> từ chối xóa vật lý")
        void utSvc007_serviceInUse() {
            services s = serviceEntity(1, "Nước suối", new BigDecimal("15000"), 10, true);
            when(servicesRepository.findById(1)).thenReturn(Optional.of(s));
            when(serviceUsageRepository.existsByServiceServiceId(1)).thenReturn(true);

            ResourceInUseException ex = assertThrows(
                    ResourceInUseException.class,
                    () -> servicesService.delete(1));

            assertTrue(ex.getMessage().contains("đã có lịch sử sử dụng nên không thể xóa"));
            verify(servicesRepository, never()).delete(any());
        }


        /**
         * Test Case: UT-SVC-010 - Xóa dịch vụ hệ thống thành công | Loại: Normal (N) | Hàm: FN-SVC-002
         * Tiền điều kiện: Dịch vụ id = 1 ("Nước suối", 15.000) chưa có lịch sử sử dụng
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = 1
         * Đường đi Basis Path: P4 (D1 = Sai, D2 = Đúng, D3 = Sai)
         * Kết quả mong đợi: Thực hiện xóa dịch vụ id = 1 thành công một lần ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-SVC-010: Xóa dịch vụ hệ thống thành công")
        void utSvc008_deleteSuccess() {
            services s = serviceEntity(1, "Nước suối", new BigDecimal("15000"), 10, true);
            when(servicesRepository.findById(1)).thenReturn(Optional.of(s));
            when(serviceUsageRepository.existsByServiceServiceId(1)).thenReturn(false);

            servicesService.delete(1);

            verify(servicesRepository, times(1)).delete(s);
        }
    }

    // =========================================================================
    // FN-SVC-003: Ghi nhận dịch vụ khách sử dụng và trừ tồn kho (11 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-SVC-003: Ghi nhận dịch vụ khách sử dụng & trừ tồn kho (UC-SVC-005, V(G)=11)")
    class RecordServiceUsageTests {

        employees staffEmp;

        @BeforeEach
        void setUpSecurity() {
            staffEmp = new employees();
            staffEmp.setEmployeeId(10);
            staffEmp.setFullName("Lễ tân A");
            staffEmp.setPosition("RECEPTIONIST");
            staffEmp.setIsActive(true);

            accounts acc = new accounts();
            acc.setAccountId(1);
            acc.setUsername("letan01");
            acc.setPasswordHash("H");
            acc.setRole(Role.RECEPTIONIST);
            acc.setIsActive(true);
            acc.setEmployee(staffEmp);

            CustomUserDetails principal = new CustomUserDetails(acc);
            SecurityContextHolder.getContext().setAuthentication(
                    new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));

            when(employeeRepository.findById(10)).thenReturn(Optional.of(staffEmp));
        }

        @AfterEach
        void clearSec() {
            SecurityContextHolder.clearContext();
        }

        private booking_details stayDetail(BookingStatus status) {
            rooms room = new rooms();
            room.setRoomId(5);
            room.setRoomCode("P201");

            booking_details d = new booking_details();
            d.setBookingDetailId(100);
            d.setRoom(room);
            d.setBookingStatus(status);
            return d;
        }

        private ServiceUsageRequest usageReq(Integer svcId, int qty, BigDecimal expectedTotal) {
            ServiceUsageLineRequest line = new ServiceUsageLineRequest();
            line.setServiceId(svcId);
            line.setQuantity(qty);

            ServiceUsageRequest req = new ServiceUsageRequest();
            req.setLines(List.of(line));
            req.setExpectedTotalAmount(expectedTotal);
            return req;
        }


        /**
         * Test Case: UT-SVC-011 - Chi tiết thuê phòng không tồn tại | Loại: Abnormal (A) | Hàm: FN-SVC-003
         * Tiền điều kiện: Chi tiết đặt phòng bookingDetailId = 999 không tồn tại
         * Dữ liệu đầu vào: Danh sách dòng dịch vụ (lines): [{serviceId = 1, quantity = 1}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P1 (D1 = Sai)
         * Kết quả mong đợi: Không khóa dịch vụ và không lưu (Lỗi không tìm thấy lượt lưu trú)
         */
        @Test
        @DisplayName("UT-SVC-011: Chi tiết thuê phòng không tồn tại")
        void utSvc009_bookingDetailNotFound() {
            when(bookingDetailRepository.findRoomIdById(999)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> serviceUsageService.record(999, usageReq(1, 1, null)));

            assertEquals("Không thể ghi nhận dịch vụ cho lượt lưu trú này.", ex.getMessage());
            verifyNoInteractions(servicesRepository, serviceUsageRepository);
        }


        /**
         * Test Case: UT-SVC-012 - Chi tiết thuê phòng chưa CHECKED_IN (đang RESERVED) | Loại: Abnormal (A) | Hàm: FN-SVC-003
         * Tiền điều kiện: Chi tiết id = 100 (phòng "P201") đang ở trạng thái RESERVED
         * Dữ liệu đầu vào: Danh sách dòng dịch vụ (lines): [{serviceId = 1, quantity = 1}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P2 (D1 = Đúng, D2 = Sai)
         * Kết quả mong đợi: Không khóa dịch vụ và không lưu (Lỗi nghiệp vụ lượt lưu trú hoặc chi tiết dịch vụ không hợp lệ)
         */
        @Test
        @DisplayName("UT-SVC-012: Chi tiết thuê phòng chưa CHECKED_IN (đang RESERVED)")
        void utSvc010_stayNotCheckedIn() {
            booking_details d = stayDetail(BookingStatus.RESERVED);
            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(bookingDetailRepository.findWithStayInfo(100)).thenReturn(Optional.of(d));

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> serviceUsageService.record(100, usageReq(1, 1, null)));

            assertEquals("Không thể ghi nhận dịch vụ cho lượt lưu trú này.", ex.getMessage());
            verifyNoInteractions(servicesRepository, serviceUsageRepository);
        }


        /**
         * Test Case: UT-SVC-013 - Dòng chứa mã dịch vụ không tồn tại | Loại: Abnormal (A) | Hàm: FN-SVC-003
         * Tiền điều kiện: Chi tiết id = 100 (phòng "P201") đang ở trạng thái CHECKED_IN; Mã dịch vụ serviceId = 999 không tồn tại
         * Dữ liệu đầu vào: Danh sách dòng dịch vụ (lines): [{serviceId = 999, quantity = 1}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P3 (D4 = Sai, D8 = Đúng)
         * Kết quả mong đợi: Gom lỗi các dòng sai và không trừ tồn kho / không lưu (Lỗi nghiệp vụ lượt lưu trú hoặc chi tiết dịch vụ không hợp lệ)
         */
        @Test
        @DisplayName("UT-SVC-013: Dòng chứa mã dịch vụ không tồn tại")
        void utSvc011_serviceIdNotFoundInLines() {
            booking_details d = stayDetail(BookingStatus.CHECKED_IN);
            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(bookingDetailRepository.findWithStayInfo(100)).thenReturn(Optional.of(d));
            when(servicesRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of());

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> serviceUsageService.record(100, usageReq(999, 1, null)));

            assertTrue(ex.getFieldErrors().get("lines[0].serviceId").contains("không tồn tại"));
            verifyNoInteractions(serviceUsageRepository);
        }


        /**
         * Test Case: UT-SVC-014 - Dịch vụ đã ngừng cung cấp | Loại: Abnormal (A) | Hàm: FN-SVC-003
         * Tiền điều kiện: Chi tiết id = 100 (phòng "P201") đang ở trạng thái CHECKED_IN; Dịch vụ id = 1 ("Bia", giá 25.000, tồn kho 10, isActive = false)
         * Dữ liệu đầu vào: Danh sách dòng dịch vụ (lines): [{serviceId = 1, quantity = 1}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P4 (D4 = Đúng, D5 = Sai, D8 = Đúng)
         * Kết quả mong đợi: Gom lỗi các dòng sai và không trừ tồn kho / không lưu (Lỗi nghiệp vụ lượt lưu trú hoặc chi tiết dịch vụ không hợp lệ)
         */
        @Test
        @DisplayName("UT-SVC-014: Dịch vụ đã ngừng cung cấp")
        void utSvc012_serviceInactive() {
            booking_details d = stayDetail(BookingStatus.CHECKED_IN);
            services inactive = serviceEntity(1, "Bia", new BigDecimal("25000"), 10, false);

            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(bookingDetailRepository.findWithStayInfo(100)).thenReturn(Optional.of(d));
            when(servicesRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(inactive));

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> serviceUsageService.record(100, usageReq(1, 1, null)));

            assertTrue(ex.getFieldErrors().get("lines[0].serviceId").contains("đã ngừng cung cấp"));
            verifyNoInteractions(serviceUsageRepository);
        }


        /**
         * Test Case: UT-SVC-015 - Dịch vụ có đơn giá null hoặc âm | Loại: Abnormal (A) | Hàm: FN-SVC-003
         * Tiền điều kiện: Chi tiết id = 100 (phòng "P201") đang ở trạng thái CHECKED_IN; Dịch vụ id = 1 ("Spa", đơn giá âm -5.000, isActive = true)
         * Dữ liệu đầu vào: Danh sách dòng dịch vụ (lines): [{serviceId = 1, quantity = 1}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P5 (D5 = Đúng, D6 = Sai, D8 = Đúng)
         * Kết quả mong đợi: Gom lỗi các dòng sai và không trừ tồn kho / không lưu (Lỗi nghiệp vụ lượt lưu trú hoặc chi tiết dịch vụ không hợp lệ)
         */
        @Test
        @DisplayName("UT-SVC-015: Dịch vụ có đơn giá null hoặc âm")
        void utSvc013_invalidUnitPrice() {
            booking_details d = stayDetail(BookingStatus.CHECKED_IN);
            services badPrice = serviceEntity(1, "Spa", new BigDecimal("-5000"), null, true);

            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(bookingDetailRepository.findWithStayInfo(100)).thenReturn(Optional.of(d));
            when(servicesRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(badPrice));

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> serviceUsageService.record(100, usageReq(1, 1, null)));

            assertTrue(ex.getFieldErrors().get("lines[0].serviceId").contains("Không thể xác định chi phí"));
            verifyNoInteractions(serviceUsageRepository);
        }


        /**
         * Test Case: UT-SVC-016 - Số lượng yêu cầu vượt quá tồn kho khả dụng (4 > 3) | Loại: Abnormal (A) | Hàm: FN-SVC-003
         * Tiền điều kiện: Chi tiết id = 100 (phòng "P201") đang ở trạng thái CHECKED_IN; Dịch vụ id = 1 ("Nước suối", giá 15.000, tồn kho = 3, isActive = true)
         * Dữ liệu đầu vào: Danh sách dòng dịch vụ (lines): [{serviceId = 1, quantity = 4}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P6 (D6 = Đúng, D7 = Đúng, D8 = Đúng)
         * Kết quả mong đợi: Gom lỗi các dòng sai và không trừ tồn kho / không lưu (Lỗi nghiệp vụ lượt lưu trú hoặc chi tiết dịch vụ không hợp lệ)
         */
        @Test
        @DisplayName("UT-SVC-016: Số lượng yêu cầu vượt quá tồn kho khả dụng (4 > 3)")
        void utSvc014_insufficientStock() {
            booking_details d = stayDetail(BookingStatus.CHECKED_IN);
            services lowStock = serviceEntity(1, "Nước suối", new BigDecimal("15000"), 3, true);

            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(bookingDetailRepository.findWithStayInfo(100)).thenReturn(Optional.of(d));
            when(servicesRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(lowStock));

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> serviceUsageService.record(100, usageReq(1, 4, null)));

            assertTrue(ex.getFieldErrors().get("lines[0].quantity").contains("không đủ tồn kho"));
            assertEquals(3, lowStock.getStockQuantity());
            verifyNoInteractions(serviceUsageRepository);
        }


        /**
         * Test Case: UT-SVC-017 - Tổng tiền dự kiến người dùng xác nhận lệch tổng tiền máy chủ tính | Loại: Abnormal (A) | Hàm: FN-SVC-003
         * Tiền điều kiện: Chi tiết id = 100 (phòng "P201") đang ở trạng thái CHECKED_IN; Dịch vụ id = 1 ("Nước suối", đơn giá mới 20.000, tồn kho = 10, isActive = true)
         * Dữ liệu đầu vào: Danh sách dòng dịch vụ (lines): [{serviceId = 1, quantity = 2}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): 30.000 (lệch máy chủ tính 40.000)
         * Đường đi Basis Path: P7 (D8 = Sai, D9 = Đúng)
         * Kết quả mong đợi: Không lưu; trả kèm bảng tính mới (totalAmount = 40.000) (Lỗi biến động chi phí cần xác nhận lại)
         */
        @Test
        @DisplayName("UT-SVC-017: Tổng tiền dự kiến người dùng xác nhận lệch tổng tiền máy chủ tính")
        void utSvc015_priceChanged() {
            booking_details d = stayDetail(BookingStatus.CHECKED_IN);
            services s = serviceEntity(1, "Nước suối", new BigDecimal("20000"), 10, true);

            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(bookingDetailRepository.findWithStayInfo(100)).thenReturn(Optional.of(d));
            when(servicesRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(s));

            ServiceUsagePriceChangedException ex = assertThrows(
                    ServiceUsagePriceChangedException.class,
                    () -> serviceUsageService.record(100, usageReq(1, 2, new BigDecimal("30000"))));
            assertTrue(ex.getMessage().contains("Chi phí đã thay đổi. Vui lòng kiểm tra và xác nhận lại chi phí mới."), ex.getMessage());

            assertEquals(0, new BigDecimal("40000.00").compareTo(ex.getNewEstimate().getTotalAmount()));
            verifyNoInteractions(serviceUsageRepository);
        }


        /**
         * Test Case: UT-SVC-018 - Lỗi ràng buộc tồn kho âm đồng thời khi lưu (SQLState 23514 chk_service_stock) | Loại: Abnormal (A) | Hàm: FN-SVC-003
         * Tiền điều kiện: Chi tiết id = 100 (phòng "P201") đang ở trạng thái CHECKED_IN; Dịch vụ id = 1 ("Nước suối", giá 15.000, tồn kho = 10); DB ném SQLState 23514 (chk_service_stock)
         * Dữ liệu đầu vào: Danh sách dòng dịch vụ (lines): [{serviceId = 1, quantity = 2}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): 30.000 (khớp máy chủ)
         * Đường đi Basis Path: P8 (D8 = Sai, D9 = Sai, D10 = Đúng)
         * Kết quả mong đợi: Hoàn tác toàn bộ giao dịch ghi nhận và trừ tồn kho (Lỗi xung đột cập nhật tồn kho đồng thời)
         */
        @Test
        @DisplayName("UT-SVC-018: Lỗi ràng buộc tồn kho âm đồng thời khi lưu (SQLState 23514 chk_service_stock)")
        void utSvc016_concurrentStockViolation() {
            booking_details d = stayDetail(BookingStatus.CHECKED_IN);
            services s = serviceEntity(1, "Nước suối", new BigDecimal("15000"), 10, true);

            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(bookingDetailRepository.findWithStayInfo(100)).thenReturn(Optional.of(d));
            when(servicesRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(s));
            when(serviceUsageRepository.saveAllAndFlush(anyList())).thenThrow(
                    new DataIntegrityViolationException("chk", new SQLException("chk_service_stock", "23514")));

            assertThrows(
                    ConcurrentUpdateException.class,
                    () -> serviceUsageService.record(100, usageReq(1, 2, new BigDecimal("30000"))));
        }


        /**
         * Test Case: UT-SVC-019 - Ghi nhận thành công dịch vụ quản lý tồn kho -> tồn kho 10 giảm còn 7 | Loại: Normal (N) | Hàm: FN-SVC-003
         * Tiền điều kiện: Chi tiết id = 100 (phòng "P201") đang ở trạng thái CHECKED_IN; Dịch vụ id = 1 ("Nước suối", giá 15.000, tồn kho = 10, isActive = true)
         * Dữ liệu đầu vào: Danh sách dòng dịch vụ (lines): [{serviceId = 1, quantity = 3}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): 45.000 (khớp máy chủ)
         * Đường đi Basis Path: P9 (D8 = Sai, D9 = Sai, D10 = Sai, có quản lý tồn kho)
         * Kết quả mong đợi: Lưu 3 x "Nước suối" (45.000); tồn kho giảm từ 10 còn 7 ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-SVC-019: Ghi nhận thành công dịch vụ quản lý tồn kho -> tồn kho 10 giảm còn 7")
        void utSvc017_recordWithStockDeduction() {
            booking_details d = stayDetail(BookingStatus.CHECKED_IN);
            services s = serviceEntity(1, "Nước suối", new BigDecimal("15000"), 10, true);

            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(bookingDetailRepository.findWithStayInfo(100)).thenReturn(Optional.of(d));
            when(servicesRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(s));
            when(serviceUsageRepository.saveAllAndFlush(anyList())).thenAnswer(inv -> inv.getArgument(0));
            when(servicesRepository.saveAllAndFlush(anyList())).thenAnswer(inv -> inv.getArgument(0));

            ServiceUsageListResponse res = serviceUsageService.record(100, usageReq(1, 3, new BigDecimal("45000")));

            assertEquals(7, s.getStockQuantity());
            assertEquals(0, new BigDecimal("45000.00").compareTo(res.getTotalAmount()));
            verify(serviceUsageRepository, times(1)).saveAllAndFlush(anyList());
            verify(servicesRepository, times(1)).saveAllAndFlush(List.of(s));
        }


        /**
         * Test Case: UT-SVC-020 - Ghi nhận dịch vụ không quản lý tồn kho (tồn kho = không giới hạn) | Loại: Normal (N) | Hàm: FN-SVC-003
         * Tiền điều kiện: Chi tiết id = 100 (phòng "P201") đang ở trạng thái CHECKED_IN; Dịch vụ id = 2 ("Giặt ủi", giá 50.000, tồn kho = null - không giới hạn, isActive = true)
         * Dữ liệu đầu vào: Danh sách dòng dịch vụ (lines): [{serviceId = 2, quantity = 2}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): 100.000 (khớp máy chủ)
         * Đường đi Basis Path: P10 (D8 = Sai, D9 = Sai, D10 = Sai, không quản lý tồn kho)
         * Kết quả mong đợi: Lưu 2 x "Giặt ủi" (100.000); truyền danh sách rỗng cho bước cập nhật tồn kho ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-SVC-020: Ghi nhận dịch vụ không quản lý tồn kho (tồn kho = không giới hạn)")
        void utSvc018_recordWithoutStockManagement() {
            booking_details d = stayDetail(BookingStatus.CHECKED_IN);
            services unlimited = serviceEntity(2, "Giặt ủi", new BigDecimal("50000"), null, true);

            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(bookingDetailRepository.findWithStayInfo(100)).thenReturn(Optional.of(d));
            when(servicesRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(unlimited));
            when(serviceUsageRepository.saveAllAndFlush(anyList())).thenAnswer(inv -> inv.getArgument(0));
            when(servicesRepository.saveAllAndFlush(anyList())).thenReturn(List.of());

            ServiceUsageListResponse res = serviceUsageService.record(100, usageReq(2, 2, new BigDecimal("100000")));

            assertEquals(0, new BigDecimal("100000.00").compareTo(res.getTotalAmount()));
            verify(servicesRepository).saveAllAndFlush(List.of());
        }


        /**
         * Test Case: UT-SVC-021 - Hai dòng cùng mã dịch vụ (3 + 3 = 6) vượt tồn kho = 5 -> từ chối | Loại: Abnormal (A) | Hàm: FN-SVC-003
         * Tiền điều kiện: Chi tiết id = 100 (phòng "P201") đang ở trạng thái CHECKED_IN; Dịch vụ id = 1 ("Nước suối", giá 15.000, tồn kho = 5, isActive = true)
         * Dữ liệu đầu vào: Danh sách dòng dịch vụ (lines): [{serviceId = 1, quantity = 3}, {serviceId = 1, quantity = 3}] (gộp 6 > 5); Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P11 (Gộp dòng trùng mã dịch vụ -> vượt tồn kho)
         * Kết quả mong đợi: Gom lỗi các dòng sai và không trừ tồn kho / không lưu (Lỗi nghiệp vụ lượt lưu trú hoặc chi tiết dịch vụ không hợp lệ)
         */
        @Test
        @DisplayName("UT-SVC-021: Hai dòng cùng mã dịch vụ (3 + 3 = 6) vượt tồn kho = 5 -> từ chối")
        void utSvc019_duplicateLinesAggregatedExceedStock() {
            booking_details d = stayDetail(BookingStatus.CHECKED_IN);
            services s = serviceEntity(1, "Nước suối", new BigDecimal("15000"), 5, true);

            ServiceUsageLineRequest l1 = new ServiceUsageLineRequest();
            l1.setServiceId(1);
            l1.setQuantity(3);
            ServiceUsageLineRequest l2 = new ServiceUsageLineRequest();
            l2.setServiceId(1);
            l2.setQuantity(3);
            ServiceUsageRequest req = new ServiceUsageRequest();
            req.setLines(List.of(l1, l2));

            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(bookingDetailRepository.findWithStayInfo(100)).thenReturn(Optional.of(d));
            when(servicesRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(s));

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> serviceUsageService.record(100, req));

            assertTrue(ex.getFieldErrors().get("lines[0].quantity").contains("không đủ tồn kho"));
            verifyNoInteractions(serviceUsageRepository);
        }
    }

    // =========================================================================
    // FN-SVC-004: Cập nhật dịch vụ hệ thống (9 UT: UT-SVC-022 đến UT-SVC-030)
    // =========================================================================
    @Nested
    @DisplayName("FN-SVC-004: Cập nhật dịch vụ hệ thống (UC-SVC-002, V(G)=7 + 2 biên)")
    class UpdateServiceTests {

        private ServicesRequest updateReq(String name, String unit, Integer catId,
                                          BigDecimal price, Integer stock, Boolean active) {
            ServicesRequest r = new ServicesRequest();
            r.setServiceName(name);
            r.setUnit(unit);
            r.setServiceCategoryId(catId);
            r.setUnitPrice(price);
            r.setStockQuantity(stock);
            r.setIsActive(active);
            return r;
        }

        /**
         * Test Case: UT-SVC-022 - Mã dịch vụ cập nhật = null | Loại: Abnormal (A) | Hàm: FN-SVC-004
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra serviceId <= 0 trước khi truy vấn)
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = null; Dữ liệu yêu cầu cập nhật: name = "Nước khoáng", unit = "Chai", categoryId = 1, unitPrice = 18.000, stock = 20, isActive = true
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Không truy vấn kho dữ liệu và không lưu (Lỗi mã dịch vụ không hợp lệ)
         */
        @Test
        @DisplayName("UT-SVC-022: Mã dịch vụ cập nhật = null")
        void utSvc022_nullIdOnUpdate() {
            ServicesRequest req = updateReq("Nước khoáng", "Chai", 1, new BigDecimal("18000"), 20, true);
            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> servicesService.update(null, req));
            assertEquals("Mã dịch vụ phải là số nguyên dương", ex.getMessage());
            verifyNoInteractions(servicesRepository, categoriesRepository, servicesMapper);
        }

        /**
         * Test Case: UT-SVC-023 - Biên mã dịch vụ cập nhật = 0 | Loại: Boundary (B) | Hàm: FN-SVC-004
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra serviceId <= 0 trước khi truy vấn)
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = 0 (biên dưới); Dữ liệu yêu cầu cập nhật: name = "Nước khoáng", unit = "Chai", categoryId = 1, unitPrice = 18.000, stock = 20, isActive = true
         * Đường đi Basis Path: P1 (D1 = Đúng - biên dưới)
         * Kết quả mong đợi: Không truy vấn kho dữ liệu và không lưu (Lỗi mã dịch vụ không hợp lệ)
         */
        @Test
        @DisplayName("UT-SVC-023: Biên mã dịch vụ cập nhật = 0")
        void utSvc023_zeroIdOnUpdate() {
            ServicesRequest req = updateReq("Nước khoáng", "Chai", 1, new BigDecimal("18000"), 20, true);
            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> servicesService.update(0, req));
            assertEquals("Mã dịch vụ phải là số nguyên dương", ex.getMessage());
            verifyNoInteractions(servicesRepository, categoriesRepository, servicesMapper);
        }

        /**
         * Test Case: UT-SVC-024 - Mã dịch vụ cập nhật số âm (-1) | Loại: Abnormal (A) | Hàm: FN-SVC-004
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra serviceId <= 0 trước khi truy vấn)
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = -1 (số âm); Dữ liệu yêu cầu cập nhật: name = "Nước khoáng", unit = "Chai", categoryId = 1, unitPrice = 18.000, stock = 20, isActive = true
         * Đường đi Basis Path: P1 (D1 = Đúng - số âm)
         * Kết quả mong đợi: Không truy vấn kho dữ liệu và không lưu (Lỗi mã dịch vụ không hợp lệ)
         */
        @Test
        @DisplayName("UT-SVC-024: Mã dịch vụ cập nhật số âm (-1)")
        void utSvc024_negativeIdOnUpdate() {
            ServicesRequest req = updateReq("Nước khoáng", "Chai", 1, new BigDecimal("18000"), 20, true);
            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> servicesService.update(-1, req));
            assertEquals("Mã dịch vụ phải là số nguyên dương", ex.getMessage());
            verifyNoInteractions(servicesRepository, categoriesRepository, servicesMapper);
        }

        /**
         * Test Case: UT-SVC-025 - Không tìm thấy dịch vụ theo mã khi cập nhật | Loại: Abnormal (A) | Hàm: FN-SVC-004
         * Tiền điều kiện: Không tìm thấy dịch vụ với serviceId = 99
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = 99; Dữ liệu yêu cầu cập nhật: name = "Nước khoáng", unit = "Chai", categoryId = 1, unitPrice = 18.000, stock = 20, isActive = true
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Sai)
         * Kết quả mong đợi: Dừng xử lý, giữ nguyên dữ liệu cũ (Lỗi không tìm thấy dịch vụ)
         */
        @Test
        @DisplayName("UT-SVC-025: Không tìm thấy dịch vụ theo mã khi cập nhật")
        void utSvc025_serviceNotFoundOnUpdate() {
            ServicesRequest req = updateReq("Nước khoáng", "Chai", 1, new BigDecimal("18000"), 20, true);
            when(servicesRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> servicesService.update(99, req));

            assertEquals("Không tìm thấy dịch vụ với ID: 99", ex.getMessage());
            verify(servicesRepository, never()).save(any());
        }

        /**
         * Test Case: UT-SVC-026 - Dữ liệu yêu cầu cập nhật bị rỗng (null) | Loại: Abnormal (A) | Hàm: FN-SVC-004
         * Tiền điều kiện: Dịch vụ id = 1 ("Nước suối", isActive = true) tồn tại
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = 1; Dữ liệu yêu cầu cập nhật: request = null
         * Đường đi Basis Path: P3 (D2 = Đúng, D3 = Đúng)
         * Kết quả mong đợi: Dừng xử lý, giữ nguyên dữ liệu cũ (Lỗi thiếu dữ liệu yêu cầu đầu vào)
         */
        @Test
        @DisplayName("UT-SVC-026: Dữ liệu yêu cầu cập nhật bị rỗng (null)")
        void utSvc026_nullRequestOnUpdate() {
            services existing = serviceEntity(1, "Nước suối", new BigDecimal("15000"), 50, true);
            when(servicesRepository.findById(1)).thenReturn(Optional.of(existing));

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> servicesService.update(1, null));

            assertEquals("Thông tin dịch vụ không được để trống", ex.getMessage());
            verify(servicesRepository, never()).save(any());
        }

        /**
         * Test Case: UT-SVC-027 - Tên dịch vụ mới trùng với dịch vụ khác | Loại: Abnormal (A) | Hàm: FN-SVC-004
         * Tiền điều kiện: Dịch vụ id = 1 ("Nước suối", isActive = true) tồn tại; Tên "Bia" đã thuộc về một dịch vụ khác (serviceId != 1)
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = 1; Dữ liệu yêu cầu cập nhật: name = "  Bia  ", unit = "Lon", categoryId = 1, unitPrice = 25.000, stock = 10, isActive = true
         * Đường đi Basis Path: P4 (D3 = Sai, D4 = Đúng)
         * Kết quả mong đợi: Dừng xử lý, giữ nguyên dữ liệu cũ (Lỗi trùng lặp tên dịch vụ)
         */
        @Test
        @DisplayName("UT-SVC-027: Tên dịch vụ mới trùng với dịch vụ khác")
        void utSvc027_duplicateNameOnUpdate() {
            services existing = serviceEntity(1, "Nước suối", new BigDecimal("15000"), 50, true);
            ServicesRequest req = updateReq("  Bia  ", "Lon", 1, new BigDecimal("25000"), 10, true);

            when(servicesRepository.findById(1)).thenReturn(Optional.of(existing));
            when(servicesRepository.existsByServiceNameAndServiceIdNot("Bia", 1)).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> servicesService.update(1, req));

            assertEquals("Tên dịch vụ đã tồn tại", ex.getMessage());
            verifyNoInteractions(categoriesRepository);
            verify(servicesRepository, never()).save(any());
        }

        /**
         * Test Case: UT-SVC-028 - Không tìm thấy danh mục dịch vụ mới khi cập nhật | Loại: Abnormal (A) | Hàm: FN-SVC-004
         * Tiền điều kiện: Dịch vụ id = 1 ("Nước suối", isActive = true) tồn tại; Danh mục categoryId = 99 không tồn tại
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = 1; Dữ liệu yêu cầu cập nhật: name = "Nước khoáng", unit = "Chai", categoryId = 99, unitPrice = 18.000, stock = 20, isActive = true
         * Đường đi Basis Path: P5 (D4 = Sai, D5 = Sai)
         * Kết quả mong đợi: Dừng xử lý, giữ nguyên dữ liệu cũ (Lỗi không tìm thấy danh mục dịch vụ)
         */
        @Test
        @DisplayName("UT-SVC-028: Không tìm thấy danh mục dịch vụ mới khi cập nhật")
        void utSvc028_categoryNotFoundOnUpdate() {
            services existing = serviceEntity(1, "Nước suối", new BigDecimal("15000"), 50, true);
            ServicesRequest req = updateReq("Nước khoáng", "Chai", 99, new BigDecimal("18000"), 20, true);

            when(servicesRepository.findById(1)).thenReturn(Optional.of(existing));
            when(servicesRepository.existsByServiceNameAndServiceIdNot("Nước khoáng", 1)).thenReturn(false);
            when(categoriesRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> servicesService.update(1, req));

            assertEquals("Không tìm thấy danh mục dịch vụ với ID: 99", ex.getMessage());
            verify(servicesRepository, never()).save(any());
        }

        /**
         * Test Case: UT-SVC-029 - Cập nhật không truyền isActive -> cắt khoảng trắng và giữ nguyên trạng thái cũ | Loại: Normal (N) | Hàm: FN-SVC-004
         * Tiền điều kiện: Dịch vụ id = 1 ("Nước suối", isActive = true) tồn tại; Danh mục categoryId = 1 tồn tại
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = 1; Dữ liệu yêu cầu cập nhật: name = "  Nước suối  ", unit = "  Chai  ", categoryId = 1, unitPrice = 18.000, stock = 50, isActive = null
         * Đường đi Basis Path: P6 (D5 = Đúng, isActive = null)
         * Kết quả mong đợi: Cắt khoảng trắng "Nước suối" / "Chai", giữ nguyên isActive = true và lưu một lần ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-SVC-029: Cập nhật không truyền isActive -> cắt khoảng trắng và giữ nguyên trạng thái cũ")
        void utSvc029_updateKeepCurrentActiveWhenNull() {
            services existing = serviceEntity(1, "Nước suối", new BigDecimal("15000"), 50, true);
            service_categories cat1 = category(1, "Đồ uống");
            ServicesRequest req = updateReq("  Nước suối  ", "  Chai  ", 1, new BigDecimal("18000"), 40, null);

            when(servicesRepository.findById(1)).thenReturn(Optional.of(existing));
            when(servicesRepository.existsByServiceNameAndServiceIdNot("Nước suối", 1)).thenReturn(false);
            when(categoriesRepository.findById(1)).thenReturn(Optional.of(cat1));
            when(servicesRepository.save(any(services.class))).thenAnswer(inv -> inv.getArgument(0));
            when(servicesMapper.toServicesResponse(any(services.class))).thenAnswer(inv -> {
                services s = inv.getArgument(0);
                return new ServicesResponse(s.getServiceId(), s.getCategory().getServiceCategoriesId(),
                        s.getServiceName(), s.getCategory().getServiceCategoriesName(),
                        s.getUnitPrice(), s.getUnit(), s.getStockQuantity(), s.getIsActive());
            });

            ServicesResponse res = servicesService.update(1, req);

            assertEquals("Nước suối", res.getServiceName());
            assertEquals("Chai", res.getUnit());
            assertEquals(0, new BigDecimal("18000").compareTo(res.getUnitPrice()));
            assertTrue(res.getIsActive());
            verify(servicesRepository, times(1)).save(existing);
        }

        /**
         * Test Case: UT-SVC-030 - Cập nhật đầy đủ thông tin và chuyển trạng thái isActive = false thành công | Loại: Normal (N) | Hàm: FN-SVC-004
         * Tiền điều kiện: Dịch vụ id = 1 ("Nước suối", isActive = true) tồn tại; Danh mục categoryId = 2 tồn tại
         * Dữ liệu đầu vào: Mã dịch vụ: serviceId = 1; Dữ liệu yêu cầu cập nhật: name = "Nước khoáng", unit = "Chai", categoryId = 2, unitPrice = 20.000, stock = 0, isActive = false
         * Đường đi Basis Path: P7 (D5 = Đúng, isActive != null)
         * Kết quả mong đợi: Cập nhật đầy đủ "Nước khoáng", categoryId = 2, giá 20.000, tồn kho 0, isActive = false thành công ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-SVC-030: Cập nhật đầy đủ thông tin và chuyển trạng thái isActive = false thành công")
        void utSvc030_updateAllFieldsAndStatusSuccess() {
            services existing = serviceEntity(1, "Nước suối", new BigDecimal("15000"), 50, true);
            service_categories cat2 = category(2, "Nước giải khát cao cấp");
            ServicesRequest req = updateReq("Nước khoáng", "Chai", 2, new BigDecimal("20000"), 0, false);

            when(servicesRepository.findById(1)).thenReturn(Optional.of(existing));
            when(servicesRepository.existsByServiceNameAndServiceIdNot("Nước khoáng", 1)).thenReturn(false);
            when(categoriesRepository.findById(2)).thenReturn(Optional.of(cat2));
            when(servicesRepository.save(any(services.class))).thenAnswer(inv -> inv.getArgument(0));
            when(servicesMapper.toServicesResponse(any(services.class))).thenAnswer(inv -> {
                services s = inv.getArgument(0);
                return new ServicesResponse(s.getServiceId(), s.getCategory().getServiceCategoriesId(),
                        s.getServiceName(), s.getCategory().getServiceCategoriesName(),
                        s.getUnitPrice(), s.getUnit(), s.getStockQuantity(), s.getIsActive());
            });

            ServicesResponse res = servicesService.update(1, req);

            assertEquals("Nước khoáng", res.getServiceName());
            assertEquals(2, res.getServiceCateroriesId());
            assertEquals(0, new BigDecimal("20000").compareTo(res.getUnitPrice()));
            assertEquals(0, res.getStockQuality());
            assertFalse(res.getIsActive());
            verify(servicesRepository, times(1)).save(existing);
        }
    }
}
