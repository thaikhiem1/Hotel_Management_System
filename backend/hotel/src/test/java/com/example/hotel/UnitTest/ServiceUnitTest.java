package com.example.hotel.unittest;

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
         * UT-SVC-001 | Đường đi P1 (D1 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Đối tượng yêu cầu bị rỗng (null).
         * Kết quả mong đợi: Ném IllegalArgumentException; không truy vấn.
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
         * UT-SVC-002 | Đường đi P2 (D1 = Sai, D2 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Tên dịch vụ sau chuẩn hóa đã tồn tại.
         * Kết quả mong đợi: Ném DuplicateResourceException; không tìm danh mục và không lưu.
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
         * UT-SVC-003 | Đường đi P3 (D1 = Sai, D2 = Sai, D3 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Tên chưa trùng nhưng mã danh mục không tồn tại.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không lưu.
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
         * UT-SVC-004 | Đường đi P4 (D1 = Sai, D2 = Sai, D3 = Đúng) | Loại: Normal (N)
         * Đầu vào: Dữ liệu hợp lệ (tên và đơn vị tính có khoảng trắng hai đầu), không truyền isActive (null).
         * Kết quả mong đợi: Cắt khoảng trắng tên & đơn vị tính; mặc định isActive = true; lưu 1 lần.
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
         * UT-SVC-005 | Đường đi P1 (D1 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Mã dịch vụ null, 0 hoặc số âm.
         * Kết quả mong đợi: Ném IllegalArgumentException; không truy vấn.
         */
        @Test
        @DisplayName("UT-SVC-005: Mã dịch vụ rỗng, bằng 0 hoặc số âm")
        void utSvc005_invalidServiceId() {
            assertThrows(IllegalArgumentException.class, () -> servicesService.delete(null));
            assertThrows(IllegalArgumentException.class, () -> servicesService.delete(0));
            assertThrows(IllegalArgumentException.class, () -> servicesService.delete(-2));
            verifyNoInteractions(servicesRepository, serviceUsageRepository);
        }

        /**
         * UT-SVC-006 | Đường đi P2 (D1 = Sai, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Không có dịch vụ theo mã 99.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không xóa.
         */
        @Test
        @DisplayName("UT-SVC-006: Không tìm thấy dịch vụ theo mã")
        void utSvc006_notFound() {
            when(servicesRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> servicesService.delete(99));

            assertEquals("Không tìm thấy dịch vụ với ID: 99", ex.getMessage());
            verify(servicesRepository, never()).delete(any());
        }

        /**
         * UT-SVC-007 | Đường đi P3 (D1 = Sai, D2 = Đúng, D3 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Dịch vụ đã từng phát sinh sử dụng trong lượt lưu trú.
         * Kết quả mong đợi: Ném ResourceInUseException; không xóa.
         */
        @Test
        @DisplayName("UT-SVC-007: Dịch vụ đã phát sinh lịch sử sử dụng -> từ chối xóa vật lý")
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
         * UT-SVC-008 | Đường đi P4 (D1 = Sai, D2 = Đúng, D3 = Sai) | Loại: Normal (N)
         * Tiền điều kiện: Dịch vụ tồn tại và chưa phát sinh lịch sử sử dụng.
         * Kết quả mong đợi: Xóa dịch vụ thành công đúng 1 lần.
         */
        @Test
        @DisplayName("UT-SVC-008: Xóa dịch vụ hệ thống thành công")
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
         * UT-SVC-009 | Đường đi P1 (D1 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Chi tiết thuê phòng không tồn tại.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không khóa dịch vụ.
         */
        @Test
        @DisplayName("UT-SVC-009: Chi tiết thuê phòng không tồn tại")
        void utSvc009_bookingDetailNotFound() {
            when(bookingDetailRepository.findRoomIdById(999)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> serviceUsageService.record(999, usageReq(1, 1, null)));

            assertEquals("Không thể ghi nhận dịch vụ cho lượt lưu trú này.", ex.getMessage());
            verifyNoInteractions(servicesRepository, serviceUsageRepository);
        }

        /**
         * UT-SVC-010 | Đường đi P2 (D1 = Đúng, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Chi tiết thuê phòng đang ở trạng thái RESERVED (hoặc CHECKED_OUT).
         * Kết quả mong đợi: Ném BusinessValidationException; không lưu.
         */
        @Test
        @DisplayName("UT-SVC-010: Chi tiết thuê phòng chưa CHECKED_IN (đang RESERVED)")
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
         * UT-SVC-011 | Đường đi P3 (D4 = Sai, D8 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Dòng chứa mã dịch vụ không tồn tại trong kho dữ liệu.
         * Kết quả mong đợi: Ném BusinessValidationException tổng hợp; không trừ tồn kho và không lưu.
         */
        @Test
        @DisplayName("UT-SVC-011: Dòng chứa mã dịch vụ không tồn tại")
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
         * UT-SVC-012 | Đường đi P4 (D4 = Đúng, D5 = Sai, D8 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Dịch vụ tồn tại nhưng đã ngừng cung cấp (isActive = false).
         * Kết quả mong đợi: Gom lỗi ngừng cung cấp; không lưu.
         */
        @Test
        @DisplayName("UT-SVC-012: Dịch vụ đã ngừng cung cấp")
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
         * UT-SVC-013 | Đường đi P5 (D5 = Đúng, D6 = Sai, D8 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Dịch vụ có đơn giá null hoặc âm.
         * Kết quả mong đợi: Gom lỗi không xác định chi phí; không lưu.
         */
        @Test
        @DisplayName("UT-SVC-013: Dịch vụ có đơn giá null hoặc âm")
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
         * UT-SVC-014 | Đường đi P6 (D6 = Đúng, D7 = Đúng, D8 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Dịch vụ tồn kho còn 3 nhưng yêu cầu 4.
         * Kết quả mong đợi: Báo lỗi không đủ tồn kho; không lưu và giữ nguyên tồn kho = 3.
         */
        @Test
        @DisplayName("UT-SVC-014: Số lượng yêu cầu vượt quá tồn kho khả dụng (4 > 3)")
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
         * UT-SVC-015 | Đường đi P7 (D8 = Sai, D9 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Tổng tiền dự kiến gửi kèm lệch so với tổng tiền máy chủ tính.
         * Kết quả mong đợi: Ném ServiceUsagePriceChangedException kèm bảng tính mới; không lưu.
         */
        @Test
        @DisplayName("UT-SVC-015: Tổng tiền dự kiến người dùng xác nhận lệch tổng tiền máy chủ tính")
        void utSvc015_priceChanged() {
            booking_details d = stayDetail(BookingStatus.CHECKED_IN);
            services s = serviceEntity(1, "Nước suối", new BigDecimal("20000"), 10, true);

            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(bookingDetailRepository.findWithStayInfo(100)).thenReturn(Optional.of(d));
            when(servicesRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(s));

            ServiceUsagePriceChangedException ex = assertThrows(
                    ServiceUsagePriceChangedException.class,
                    () -> serviceUsageService.record(100, usageReq(1, 2, new BigDecimal("30000"))));

            assertEquals(0, new BigDecimal("40000.00").compareTo(ex.getNewEstimate().getTotalAmount()));
            verifyNoInteractions(serviceUsageRepository);
        }

        /**
         * UT-SVC-016 | Đường đi P8 (D8 = Sai, D9 = Sai, D10 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Kiểm tra đạt nhưng khi ghi DB phát sinh vi phạm ràng buộc chk_service_stock (SQLState 23514).
         * Kết quả mong đợi: Chuyển sang ConcurrentUpdateException thông báo xung đột tồn kho đồng thời.
         */
        @Test
        @DisplayName("UT-SVC-016: Lỗi ràng buộc tồn kho âm đồng thời khi lưu (SQLState 23514 chk_service_stock)")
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
         * UT-SVC-017 | Đường đi P9 (D8 = Sai, D9 = Sai, D10 = Sai, có quản lý tồn kho) | Loại: Normal (N)
         * Tiền điều kiện: Dịch vụ có tồn kho = 10; ghi nhận 3 đơn vị thành công.
         * Kết quả mong đợi: Lưu bản ghi sử dụng chính xác đơn giá/thành tiền; tồn kho giảm còn 7.
         */
        @Test
        @DisplayName("UT-SVC-017: Ghi nhận thành công dịch vụ quản lý tồn kho -> tồn kho 10 giảm còn 7")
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
         * UT-SVC-018 | Đường đi P10 (D8 = Sai, D9 = Sai, D10 = Sai, không quản lý tồn kho) | Loại: Normal (N)
         * Tiền điều kiện: Dịch vụ không quản lý tồn kho (stockQuantity = null); ghi nhận 2 đơn vị.
         * Kết quả mong đợi: Lưu bản ghi sử dụng; saveAllAndFlush cập nhật tồn kho truyền danh sách rỗng.
         */
        @Test
        @DisplayName("UT-SVC-018: Ghi nhận dịch vụ không quản lý tồn kho (tồn kho = không giới hạn)")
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
         * UT-SVC-019 | Đường đi P11 (Gộp dòng trùng mã dịch vụ -> vượt tồn kho) | Loại: Abnormal (A)
         * Đầu vào: Hai dòng cùng mã dịch vụ 1 (số lượng 3 và 3 = tổng 6) trong khi tồn kho = 5.
         * Kết quả mong đợi: Gộp tổng số lượng = 6 > 5 -> phát hiện vượt tồn kho và từ chối; không lưu.
         */
        @Test
        @DisplayName("UT-SVC-019: Hai dòng cùng mã dịch vụ (3 + 3 = 6) vượt tồn kho = 5 -> từ chối")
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
}
