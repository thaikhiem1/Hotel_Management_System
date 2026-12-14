package com.example.hotel.unittest;

import com.example.hotel.Enums.BookingStatus;
import com.example.hotel.Enums.InvoiceStatus;
import com.example.hotel.Enums.PricingMethod;
import com.example.hotel.Enums.ReceiptStatus;
import com.example.hotel.Enums.Role;
import com.example.hotel.Enums.RoomStatus;
import com.example.hotel.exception.BusinessValidationException;
import com.example.hotel.exception.CheckOutAmountChangedException;
import com.example.hotel.exception.ConcurrentUpdateException;
import com.example.hotel.exception.PriceChangedException;
import com.example.hotel.exception.ResourceNotFoundException;
import com.example.hotel.exception.RoomUnavailableException;
import com.example.hotel.models.dto.request.CancelBookingDetailRequest;
import com.example.hotel.models.dto.request.CheckInRequest;
import com.example.hotel.models.dto.request.CheckOutRequest;
import com.example.hotel.models.dto.request.RentalDetailRequest;
import com.example.hotel.models.dto.request.RentalReceiptCreateRequest;
import com.example.hotel.models.dto.response.CheckInResponse;
import com.example.hotel.models.dto.response.CheckOutResponse;
import com.example.hotel.models.dto.response.RentalReceiptResponse;
import com.example.hotel.models.entities.accounts;
import com.example.hotel.models.entities.booking_details;
import com.example.hotel.models.entities.customers;
import com.example.hotel.models.entities.employees;
import com.example.hotel.models.entities.invoices;
import com.example.hotel.models.entities.rental_receipts;
import com.example.hotel.models.entities.room_types;
import com.example.hotel.models.entities.rooms;
import com.example.hotel.models.entities.service_usages;
import com.example.hotel.models.entities.services;
import com.example.hotel.repositorys.BookingDetailRepository;
import com.example.hotel.repositorys.CustomerRepository;
import com.example.hotel.repositorys.EmployeeRepository;
import com.example.hotel.repositorys.InvoiceRepository;
import com.example.hotel.repositorys.RentalReceiptRepository;
import com.example.hotel.repositorys.RoomRepository;
import com.example.hotel.repositorys.ServiceUsageRepository;
import com.example.hotel.security.CustomUserDetails;
import com.example.hotel.services.impl.RentalPricing;
import com.example.hotel.services.impl.RentalReceiptService;
import com.example.hotel.services.impl.StayService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Bộ Unit Test phân hệ Đặt phòng, Thuê phòng và Lưu trú (REN).
 * Ánh xạ 1-1 từ Lab2_V2.xls (sheets FN-REN-001 đến FN-REN-006) và TestDesignSpecification_V2.docx.
 * Tổng số test case: 50 (UT-REN-001 đến UT-REN-050).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("REN - Unit Test Phân hệ Đặt phòng, Thuê phòng và Lưu trú")
class RentalStayUnitTest {

    static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    // Đồng hồ cố định tại 2026-12-02 10:00:00 Asia/Ho_Chi_Minh
    static final LocalDateTime FIXED_NOW = LocalDateTime.of(2026, 12, 2, 10, 0, 0);

    @Mock RoomRepository roomRepository;
    @Mock CustomerRepository customerRepository;
    @Mock EmployeeRepository employeeRepository;
    @Mock RentalReceiptRepository rentalReceiptRepository;
    @Mock BookingDetailRepository bookingDetailRepository;
    @Mock ServiceUsageRepository serviceUsageRepository;
    @Mock InvoiceRepository invoiceRepository;
    @Mock EntityManager entityManager;

    @Spy Clock clock = Clock.fixed(FIXED_NOW.atZone(ZONE).toInstant(), ZONE);

    @InjectMocks RentalReceiptService rentalReceiptService;
    @InjectMocks StayService stayService;

    employees activeStaff;

    @BeforeEach
    void setUpBase() {
        ReflectionTestUtils.setField(rentalReceiptService, "entityManager", entityManager);
        ReflectionTestUtils.setField(stayService, "entityManager", entityManager);

        activeStaff = new employees();
        activeStaff.setEmployeeId(10);
        activeStaff.setFullName("Lễ tân Hùng");
        activeStaff.setPosition("RECEPTIONIST");
        activeStaff.setIsActive(true);

        accounts acc = new accounts();
        acc.setAccountId(10);
        acc.setUsername("letan01");
        acc.setPasswordHash("H");
        acc.setRole(Role.RECEPTIONIST);
        acc.setIsActive(true);
        acc.setEmployee(activeStaff);

        CustomUserDetails principal = new CustomUserDetails(acc);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));

        lenient().when(employeeRepository.findById(10)).thenReturn(Optional.of(activeStaff));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private static room_types standardType(BigDecimal daily, BigDecimal hourly, int maxGuests) {
        room_types rt = new room_types();
        rt.setRoomTypeId(1);
        rt.setRoomTypeName("Standard");
        rt.setDailyRate(daily);
        rt.setHourlyRate(hourly);
        rt.setMaximumOccupancy(maxGuests);
        return rt;
    }

    private static rooms roomEntity(Integer id, String code, RoomStatus status, room_types rt) {
        rooms r = new rooms();
        r.setRoomId(id);
        r.setRoomCode(code);
        r.setRoomStatus(status);
        r.setRoomTypes(rt);
        return r;
    }

    private static customers customerEntity(Integer id) {
        customers c = new customers();
        c.setCustomerId(id);
        c.setFullName("Nguyễn Văn Khách");
        c.setPhone("0911223344");
        c.setCitizenId("079011223344");
        c.setNationality("Việt Nam");
        c.setGender("Nam");
        return c;
    }

    private booking_details bookingDetail(Integer id, rental_receipts receipt, rooms room,
                                          BookingStatus status, LocalDateTime inAt, LocalDateTime outAt) {
        booking_details d = new booking_details();
        d.setBookingDetailId(id);
        d.setRentalReceipt(receipt);
        d.setRoom(room);
        d.setNumberOfGuests(2);
        d.setActualNumberOfGuests(2);
        d.setCheckInAt(inAt);
        d.setCheckOutAt(outAt);
        d.setBookingStatus(status);
        d.setPricingMethod(PricingMethod.NGAY);
        d.setUnitPrice(room.getRoomTypes().getDailyRate());
        d.setEstimatedUnits(1);
        d.setEstimatedAmount(room.getRoomTypes().getDailyRate());
        return d;
    }

    private rental_receipts receipt(Integer id, ReceiptStatus status) {
        rental_receipts r = new rental_receipts();
        r.setRentalReceiptId(id);
        r.setReceiptCode("PT-" + id);
        r.setCustomer(customerEntity(1));
        r.setEmployee(activeStaff);
        r.setReceiptStatus(status);
        r.setEstimatedTotalAmount(new BigDecimal("500000"));
        return r;
    }

    // =========================================================================
    // FN-REN-001: Tính đơn vị thời lượng thuê phòng (4 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-REN-001: Tính đơn vị thời lượng thuê phòng (UC-REN-010, V(G)=4)")
    class BilledUnitsTests {

        /**
         * UT-REN-001 | Đường đi P1 (D1 = Sai) | Loại: Abnormal (A)
         * Đầu vào: Giờ nhận phòng bằng hoặc lớn hơn giờ trả phòng.
         * Kết quả mong đợi: Ném IllegalArgumentException("Thời gian nhận phòng phải trước thời gian trả phòng").
         */
        @Test
        @DisplayName("UT-REN-001: Giờ nhận bằng hoặc lớn hơn giờ trả -> báo lỗi")
        void utRen001_checkInNotBeforeCheckOut() {
            LocalDateTime t = LocalDateTime.of(2026, 12, 2, 14, 0);
            assertEquals("Thời gian nhận phòng phải trước thời gian trả phòng",
                    assertThrows(IllegalArgumentException.class,
                            () -> RentalPricing.billedUnits(PricingMethod.GIO, t, t)).getMessage());
            assertThrows(IllegalArgumentException.class,
                    () -> RentalPricing.billedUnits(PricingMethod.NGAY, t.plusHours(1), t));
        }

        /**
         * UT-REN-002 | Đường đi P2 (D1 = Đúng, D2 = Đúng, D3 = Sai) | Loại: Boundary (B)
         * Đầu vào: Thuê theo giờ với 30 phút, đúng 60 phút, 61 phút và 3 giờ 30 phút.
         * Kết quả mong đợi: Làm tròn lên theo từng giờ, trả về lần lượt: 1, 1, 2 và 4 đơn vị giờ.
         */
        @Test
        @DisplayName("UT-REN-002: Biên giờ - Làm tròn lên theo giờ (30p->1, 60p->1, 61p->2, 3h30p->4)")
        void utRen002_hourlyCeilingRounding() {
            LocalDateTime start = LocalDateTime.of(2026, 12, 2, 10, 0);
            assertEquals(1, RentalPricing.billedUnits(PricingMethod.GIO, start, start.plusMinutes(30)));
            assertEquals(1, RentalPricing.billedUnits(PricingMethod.GIO, start, start.plusMinutes(60)));
            assertEquals(2, RentalPricing.billedUnits(PricingMethod.GIO, start, start.plusMinutes(61)));
            assertEquals(4, RentalPricing.billedUnits(PricingMethod.GIO, start, start.plusHours(3).plusMinutes(30)));
        }

        /**
         * UT-REN-003 | Đường đi P3 (D1 = Đúng, D2 = Sai, D3 = Đúng) | Loại: Boundary (B)
         * Đầu vào: Thuê theo ngày từ 09:00 đến 17:00 cùng ngày.
         * Kết quả mong đợi: Hiệu số ngày lịch = 0 -> áp ngưỡng tối thiểu trả về 1 đêm.
         */
        @Test
        @DisplayName("UT-REN-003: Biên ngày - Thuê theo ngày trong cùng ngày -> tối thiểu 1 đêm")
        void utRen003_dailySameDayMinimumOne() {
            LocalDateTime in = LocalDateTime.of(2026, 12, 2, 9, 0);
            LocalDateTime out = LocalDateTime.of(2026, 12, 2, 17, 0);
            assertEquals(1, RentalPricing.billedUnits(PricingMethod.NGAY, in, out));
        }

        /**
         * UT-REN-004 | Đường đi P4 (D1 = Đúng, D2 = Sai, D3 = Sai) | Loại: Normal (N)
         * Đầu vào: Thuê theo ngày từ 23:00 ngày 20 -> 01:00 ngày 21 và 14:00 ngày 20 -> 12:00 ngày 22.
         * Kết quả mong đợi: Trả về lần lượt 1 đêm và 2 đêm chính xác theo ngày lịch.
         */
        @Test
        @DisplayName("UT-REN-004: Thuê theo ngày qua đêm tính đúng theo ngày lịch (1 đêm và 2 đêm)")
        void utRen004_dailyAcrossCalendarDays() {
            assertEquals(1, RentalPricing.billedUnits(PricingMethod.NGAY,
                    LocalDateTime.of(2026, 12, 20, 23, 0),
                    LocalDateTime.of(2026, 12, 21, 1, 0)));
            assertEquals(2, RentalPricing.billedUnits(PricingMethod.NGAY,
                    LocalDateTime.of(2026, 12, 20, 14, 0),
                    LocalDateTime.of(2026, 12, 22, 12, 0)));
        }
    }

    // =========================================================================
    // FN-REN-002: Tạo phiếu thuê phòng và kiểm tra lịch trùng (14 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-REN-002: Tạo phiếu thuê phòng và kiểm tra lịch trùng (UC-REN-001, V(G)=14)")
    class CreateRentalReceiptTests {

        private RentalDetailRequest detailReq(Integer roomId, int guests, LocalDateTime in, LocalDateTime out, PricingMethod pm) {
            RentalDetailRequest d = new RentalDetailRequest();
            d.setRoomId(roomId);
            d.setNumberOfGuests(guests);
            d.setCheckIn(in);
            d.setCheckOut(out);
            d.setPricingMethod(pm);
            return d;
        }

        private RentalReceiptCreateRequest createReq(Integer customerId, List<RentalDetailRequest> details, BigDecimal expected) {
            RentalReceiptCreateRequest req = new RentalReceiptCreateRequest();
            req.setCustomerId(customerId);
            req.setDetails(details);
            req.setExpectedTotalAmount(expected);
            return req;
        }

        /**
         * UT-REN-005 | Đường đi P1 (D1 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Phiên không có người dùng hoặc nhân viên đã bị khóa.
         * Kết quả mong đợi: Ném AccessDeniedException; không truy vấn khách hàng và không lưu.
         */
        @Test
        @DisplayName("UT-REN-005: Phiên thiếu người dùng hoặc nhân viên bị khóa -> AccessDeniedException")
        void utRen005_unauthenticatedOrInactiveEmployee() {
            SecurityContextHolder.clearContext();
            RentalReceiptCreateRequest req = createReq(1, List.of(), null);

            assertThrows(AccessDeniedException.class, () -> rentalReceiptService.create(req));
            verifyNoInteractions(customerRepository, rentalReceiptRepository);
        }

        /**
         * UT-REN-006 | Đường đi P2 (D1 = Đúng, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Nhân viên hợp lệ nhưng không tìm thấy khách hàng đại diện.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không khóa phòng.
         */
        @Test
        @DisplayName("UT-REN-006: Khách hàng đại diện không tồn tại")
        void utRen006_customerNotFound() {
            when(customerRepository.findById(99)).thenReturn(Optional.empty());
            RentalReceiptCreateRequest req = createReq(99, List.of(), null);

            assertThrows(ResourceNotFoundException.class, () -> rentalReceiptService.create(req));
            verifyNoInteractions(roomRepository, rentalReceiptRepository);
        }

        /**
         * UT-REN-007 | Đường đi P3 (D4 = Sai, D10 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Chi tiết mang mã phòng không có trong kho dữ liệu.
         * Kết quả mong đợi: Ném BusinessValidationException gom lỗi phòng không tồn tại; không lưu.
         */
        @Test
        @DisplayName("UT-REN-007: Chi tiết mang mã phòng không tồn tại")
        void utRen007_roomNotFoundInDetail() {
            when(customerRepository.findById(1)).thenReturn(Optional.of(customerEntity(1)));
            when(roomRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of());

            RentalReceiptCreateRequest req = createReq(1, List.of(
                    detailReq(999, 1, FIXED_NOW.plusHours(1), FIXED_NOW.plusDays(1), PricingMethod.NGAY)), null);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> rentalReceiptService.create(req));

            assertEquals("Phòng không tồn tại", ex.getFieldErrors().get("details[0].roomId"));
            verifyNoInteractions(rentalReceiptRepository);
        }

        /**
         * UT-REN-008 | Đường đi P4 (D4 = Đúng, D5 = Sai, D10 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Hai dòng đặt cùng một mã phòng 1 trong cùng phiếu thuê.
         * Kết quả mong đợi: Gom lỗi phòng đã có trong danh sách; không kiểm tra chồng lấn và không lưu.
         */
        @Test
        @DisplayName("UT-REN-008: Chọn trùng cùng một phòng hai lần trong phiếu thuê")
        void utRen008_duplicateRoomInReceipt() {
            rooms r1 = roomEntity(1, "P101", RoomStatus.AVAILABLE, standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2));
            when(customerRepository.findById(1)).thenReturn(Optional.of(customerEntity(1)));
            when(roomRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(r1));

            RentalDetailRequest d1 = detailReq(1, 1, FIXED_NOW.plusHours(1), FIXED_NOW.plusHours(3), PricingMethod.GIO);
            RentalDetailRequest d2 = detailReq(1, 1, FIXED_NOW.plusHours(4), FIXED_NOW.plusHours(6), PricingMethod.GIO);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> rentalReceiptService.create(createReq(1, List.of(d1, d2), null)));

            assertTrue(ex.getFieldErrors().get("details[1].roomId").contains("đã có trong danh sách"));
            verifyNoInteractions(bookingDetailRepository, rentalReceiptRepository);
        }

        /**
         * UT-REN-009 | Đường đi P5 (D6 = Đúng, D10 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Phòng đang ở trạng thái Đang bảo trì (hoặc Đang dọn dẹp).
         * Kết quả mong đợi: Gom lỗi phòng đang bảo trì/dọn dẹp; từ chối tạo phiếu.
         */
        @Test
        @DisplayName("UT-REN-009: Phòng đang ở trạng thái bảo trì -> từ chối đặt")
        void utRen009_roomUnderMaintenance() {
            rooms r1 = roomEntity(1, "P101", RoomStatus.UNDER_MAINTENANCE, standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2));
            when(customerRepository.findById(1)).thenReturn(Optional.of(customerEntity(1)));
            when(roomRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(r1));

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> rentalReceiptService.create(createReq(1, List.of(
                            detailReq(1, 1, FIXED_NOW.plusHours(1), FIXED_NOW.plusDays(1), PricingMethod.NGAY)), null)));

            assertTrue(ex.getFieldErrors().get("details[0].roomId").contains("đang bảo trì"));
            verifyNoInteractions(rentalReceiptRepository);
        }

        /**
         * UT-REN-010 | Đường đi P6 (D7 = Sai, D10 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Thời gian nhận bằng hoặc sau thời gian trả.
         * Kết quả mong đợi: Gom lỗi thời gian nhận phải trước thời gian trả; không lưu.
         */
        @Test
        @DisplayName("UT-REN-010: Thời gian nhận bằng hoặc sau thời gian trả")
        void utRen010_invalidTimeRange() {
            rooms r1 = roomEntity(1, "P101", RoomStatus.AVAILABLE, standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2));
            when(customerRepository.findById(1)).thenReturn(Optional.of(customerEntity(1)));
            when(roomRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(r1));

            LocalDateTime t = FIXED_NOW.plusHours(2);
            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> rentalReceiptService.create(createReq(1, List.of(
                            detailReq(1, 1, t, t, PricingMethod.GIO)), null)));

            assertEquals("Thời gian nhận phòng phải trước thời gian trả phòng", ex.getFieldErrors().get("details[0].checkOut"));
            verifyNoInteractions(rentalReceiptRepository);
        }

        /**
         * UT-REN-011 | Đường đi P7 (D8 = Đúng, D10 = Đúng) | Loại: Boundary (B)
         * Đầu vào: Biên sức chứa tối đa + 1 (nhập 3 khách cho phòng tối đa 2 khách).
         * Kết quả mong đợi: Gom lỗi vượt sức chứa tối đa của phòng; không lưu.
         */
        @Test
        @DisplayName("UT-REN-011: Biên sức chứa - Số khách = sức chứa tối đa + 1")
        void utRen011_exceedsMaxOccupancy() {
            rooms r1 = roomEntity(1, "P101", RoomStatus.AVAILABLE, standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2));
            when(customerRepository.findById(1)).thenReturn(Optional.of(customerEntity(1)));
            when(roomRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(r1));

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> rentalReceiptService.create(createReq(1, List.of(
                            detailReq(1, 3, FIXED_NOW.plusHours(1), FIXED_NOW.plusDays(1), PricingMethod.NGAY)), null)));

            assertTrue(ex.getFieldErrors().get("details[0].numberOfGuests").contains("tối đa 2 khách"));
            verifyNoInteractions(rentalReceiptRepository);
        }

        /**
         * UT-REN-012 | Đường đi P8 (D9 = Đúng, D10 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Chọn thuê theo giờ nhưng giá giờ của loại phòng = 0.
         * Kết quả mong đợi: Gom lỗi không xác định được đơn giá hợp lệ; không lưu.
         */
        @Test
        @DisplayName("UT-REN-012: Đơn giá phòng theo phương thức chọn bằng 0 hoặc chưa cấu hình")
        void utRen012_zeroUnitPrice() {
            rooms r1 = roomEntity(1, "P101", RoomStatus.AVAILABLE, standardType(new BigDecimal("500000"), BigDecimal.ZERO, 2));
            when(customerRepository.findById(1)).thenReturn(Optional.of(customerEntity(1)));
            when(roomRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(r1));

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> rentalReceiptService.create(createReq(1, List.of(
                            detailReq(1, 1, FIXED_NOW.plusHours(1), FIXED_NOW.plusHours(3), PricingMethod.GIO)), null)));

            assertTrue(ex.getFieldErrors().get("details[0].pricingMethod").contains("Không xác định được đơn giá"));
            verifyNoInteractions(rentalReceiptRepository);
        }

        /**
         * UT-REN-013 | Đường đi P9 (D10 = Sai, D11 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Kiểm tra chi tiết đạt nhưng phòng bị chồng lấn lịch với lượt RESERVED/CHECKED_IN hiện có.
         * Kết quả mong đợi: Ném RoomUnavailableException kèm ID phòng không khả dụng; không lưu.
         */
        @Test
        @DisplayName("UT-REN-013: Phòng bị chồng lấn lịch đặt/lưu trú -> RoomUnavailableException")
        void utRen013_scheduleOverlap() {
            rooms r1 = roomEntity(1, "P101", RoomStatus.AVAILABLE, standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2));
            LocalDateTime in = FIXED_NOW.plusHours(1);
            LocalDateTime out = FIXED_NOW.plusDays(1);
            when(customerRepository.findById(1)).thenReturn(Optional.of(customerEntity(1)));
            when(roomRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(r1));
            when(bookingDetailRepository.existsOverlap(anyInt(), anyCollection(), any(), any())).thenReturn(true);

            RoomUnavailableException ex = assertThrows(
                    RoomUnavailableException.class,
                    () -> rentalReceiptService.create(createReq(1, List.of(
                            detailReq(1, 1, in, out, PricingMethod.NGAY)), null)));

            assertTrue(ex.getMessage().contains("P101"));
            assertEquals(List.of(1), ex.getRoomIds());
            verifyNoInteractions(rentalReceiptRepository);
        }

        /**
         * UT-REN-014 | Đường đi P10 (D11 = Sai, D12 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Máy chủ tính tổng = 500.000 nhưng người dùng xác nhận expectedTotalAmount = 400.000.
         * Kết quả mong đợi: Ném PriceChangedException kèm bảng tính mới; không lưu.
         */
        @Test
        @DisplayName("UT-REN-014: Tổng tiền máy chủ tính khác tổng tiền dự kiến gửi kèm")
        void utRen014_priceChanged() {
            rooms r1 = roomEntity(1, "P101", RoomStatus.AVAILABLE, standardType(new BigDecimal("600000"), new BigDecimal("150000"), 2));
            LocalDateTime in = FIXED_NOW.plusHours(1);
            LocalDateTime out = FIXED_NOW.plusDays(1);
            when(customerRepository.findById(1)).thenReturn(Optional.of(customerEntity(1)));
            when(roomRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(r1));
            when(bookingDetailRepository.existsOverlap(anyInt(), anyCollection(), any(), any())).thenReturn(false);

            PriceChangedException ex = assertThrows(
                    PriceChangedException.class,
                    () -> rentalReceiptService.create(createReq(1, List.of(
                            detailReq(1, 1, in, out, PricingMethod.NGAY)), new BigDecimal("500000"))));

            assertEquals(0, new BigDecimal("600000.00").compareTo(ex.getNewEstimate().getTotalAmount()));
            verifyNoInteractions(rentalReceiptRepository);
        }

        /**
         * UT-REN-015 | Đường đi P11 (D12 = Sai, D13 = Đúng SQLState 23P01) | Loại: Abnormal (A)
         * Tiền điều kiện: Kho dữ liệu ném ngoại lệ loại trừ (23P01) do đặt đồng thời khi lưu.
         * Kết quả mong đợi: Dịch thành RoomUnavailableException.
         */
        @Test
        @DisplayName("UT-REN-015: Kho dữ liệu báo chồng lấn đồng thời khi lưu (SQLState 23P01)")
        void utRen015_concurrentOverlap23P01() {
            rooms r1 = roomEntity(1, "P101", RoomStatus.AVAILABLE, standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2));
            when(customerRepository.findById(1)).thenReturn(Optional.of(customerEntity(1)));
            when(roomRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(r1));
            when(bookingDetailRepository.existsOverlap(anyInt(), anyCollection(), any(), any())).thenReturn(false);
            when(rentalReceiptRepository.saveAndFlush(any(rental_receipts.class))).thenThrow(
                    new DataIntegrityViolationException("overlap", new SQLException("excl", "23P01")));

            assertThrows(RoomUnavailableException.class,
                    () -> rentalReceiptService.create(createReq(1, List.of(
                            detailReq(1, 1, FIXED_NOW.plusHours(1), FIXED_NOW.plusDays(1), PricingMethod.NGAY)), null)));
        }

        /**
         * UT-REN-016 | Đường đi P12 (D12 = Sai, D13 = Đúng SQLState 23514) | Loại: Abnormal (A)
         * Tiền điều kiện: Kho dữ liệu ném ngoại lệ CHECK constraint (23514) với thông điệp tiếng Việt.
         * Kết quả mong đợi: Dịch thành BusinessValidationException chứa thông điệp tiếng Việt hợp lệ.
         */
        @Test
        @DisplayName("UT-REN-016: Kho dữ liệu báo vi phạm ràng buộc kiểm tra (SQLState 23514)")
        void utRen016_dbCheckConstraint23514() {
            rooms r1 = roomEntity(1, "P101", RoomStatus.AVAILABLE, standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2));
            when(customerRepository.findById(1)).thenReturn(Optional.of(customerEntity(1)));
            when(roomRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(r1));
            when(bookingDetailRepository.existsOverlap(anyInt(), anyCollection(), any(), any())).thenReturn(false);
            when(rentalReceiptRepository.saveAndFlush(any(rental_receipts.class))).thenThrow(
                    new DataIntegrityViolationException("chk", new SQLException("ERROR: Vi phạm quy tắc ngày", "23514")));

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> rentalReceiptService.create(createReq(1, List.of(
                            detailReq(1, 1, FIXED_NOW.plusHours(1), FIXED_NOW.plusDays(1), PricingMethod.NGAY)), null)));

            assertEquals("Vi phạm quy tắc ngày", ex.getMessage());
        }

        /**
         * UT-REN-017 | Đường đi P13 (D12 = Sai, không gửi expectedTotalAmount) | Loại: Normal (N)
         * Đầu vào: 1 phòng hợp lệ, bỏ qua expectedTotalAmount (null).
         * Kết quả mong đợi: Tạo phiếu DA_XAC_NHAN, chi tiết RESERVED, gắn đúng nhân viên và làm mới kết quả.
         */
        @Test
        @DisplayName("UT-REN-017: Tạo phiếu thuê 1 phòng hợp lệ (bỏ qua tổng tiền dự kiến)")
        void utRen017_createSingleRoomWithoutExpectedTotal() {
            rooms r1 = roomEntity(1, "P101", RoomStatus.AVAILABLE, standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2));
            when(customerRepository.findById(1)).thenReturn(Optional.of(customerEntity(1)));
            when(roomRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(r1));
            when(bookingDetailRepository.existsOverlap(anyInt(), anyCollection(), any(), any())).thenReturn(false);
            when(rentalReceiptRepository.saveAndFlush(any(rental_receipts.class))).thenAnswer(inv -> {
                rental_receipts rec = inv.getArgument(0);
                rec.setRentalReceiptId(10);
                rec.setReceiptCode("PT-010");
                rec.setEstimatedTotalAmount(new BigDecimal("500000.00"));
                return rec;
            });

            RentalReceiptResponse res = rentalReceiptService.create(createReq(1, List.of(
                    detailReq(1, 2, FIXED_NOW.plusHours(1), FIXED_NOW.plusDays(1), PricingMethod.NGAY)), null));

            assertEquals(ReceiptStatus.DA_XAC_NHAN, res.getReceiptStatus());
            assertEquals(1, res.getDetails().size());
            assertEquals(BookingStatus.RESERVED, res.getDetails().get(0).getBookingStatus());
            assertEquals(10, res.getEmployeeId());
            verify(entityManager).refresh(any(rental_receipts.class));
        }

        /**
         * UT-REN-018 | Đường đi P14 (nhiều phòng, tổng tiền khớp) | Loại: Normal (N)
         * Đầu vào: 2 phòng hợp lệ (1 phòng thuê NGAY = 500.000, 1 phòng thuê GIO 2 giờ = 300.000), tổng dự kiến 800.000.
         * Kết quả mong đợi: Lưu nguyên tử cả 2 chi tiết; trả về tổng tiền khớp = 800.000.
         */
        @Test
        @DisplayName("UT-REN-018: Tạo phiếu gồm 2 phòng (1 thuê ngày, 1 thuê giờ) với tổng tiền khớp máy chủ")
        void utRen018_createMultipleRoomsWithMatchingTotal() {
            rooms r1 = roomEntity(1, "P101", RoomStatus.AVAILABLE, standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2));
            rooms r2 = roomEntity(2, "P102", RoomStatus.AVAILABLE, standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2));
            when(customerRepository.findById(1)).thenReturn(Optional.of(customerEntity(1)));
            when(roomRepository.findAllByIdForUpdate(anyCollection())).thenReturn(List.of(r1, r2));
            when(bookingDetailRepository.existsOverlap(anyInt(), anyCollection(), any(), any())).thenReturn(false);
            when(rentalReceiptRepository.saveAndFlush(any(rental_receipts.class))).thenAnswer(inv -> {
                rental_receipts rec = inv.getArgument(0);
                rec.setRentalReceiptId(11);
                rec.setEstimatedTotalAmount(new BigDecimal("800000.00"));
                return rec;
            });

            RentalReceiptCreateRequest req = createReq(1, List.of(
                    detailReq(1, 1, FIXED_NOW.plusHours(1), FIXED_NOW.plusDays(1), PricingMethod.NGAY),
                    detailReq(2, 1, FIXED_NOW.plusHours(1), FIXED_NOW.plusHours(3), PricingMethod.GIO)),
                    new BigDecimal("800000"));

            RentalReceiptResponse res = rentalReceiptService.create(req);

            assertEquals(2, res.getDetails().size());
            assertEquals(0, new BigDecimal("800000.00").compareTo(res.getEstimatedTotalAmount()));
            verify(rentalReceiptRepository).saveAndFlush(any(rental_receipts.class));
        }
    }

    // =========================================================================
    // FN-REN-003: Hủy một chi tiết đặt phòng và cập nhật trạng thái phiếu (8 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-REN-003: Hủy một chi tiết đặt phòng (UC-REN-002, V(G)=8)")
    class CancelDetailTests {

        private CancelBookingDetailRequest reasonReq(String reason) {
            CancelBookingDetailRequest r = new CancelBookingDetailRequest();
            r.setReason(reason);
            return r;
        }

        /**
         * UT-REN-019 | Đường đi P1 (D1 = Sai) | Loại: Abnormal (A)
         * Đầu vào: Chi tiết thuộc phiếu số 2 nhưng gọi hủy dưới mã phiếu số 1.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không khóa và không lưu.
         */
        @Test
        @DisplayName("UT-REN-019: Chi tiết đặt phòng không thuộc mã phiếu thuê yêu cầu")
        void utRen019_detailBelongsToDifferentReceipt() {
            when(bookingDetailRepository.findReceiptIdById(100)).thenReturn(Optional.of(2));

            assertThrows(ResourceNotFoundException.class,
                    () -> rentalReceiptService.cancelDetail(1, 100, reasonReq("Khách đổi lịch")));
            verifyNoInteractions(roomRepository, rentalReceiptRepository);
        }

        /**
         * UT-REN-020 | Đường đi P2 (D1 = Đúng, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Không tìm thấy phiếu thuê khi thực hiện khóa bản ghi.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không lưu.
         */
        @Test
        @DisplayName("UT-REN-020: Không tìm thấy phiếu thuê khi khóa bản ghi")
        void utRen020_receiptNotFoundOnLock() {
            when(bookingDetailRepository.findReceiptIdById(100)).thenReturn(Optional.of(1));
            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () -> rentalReceiptService.cancelDetail(1, 100, reasonReq("Khách hủy")));
            verify(bookingDetailRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-REN-021 | Đường đi P3 (D2 = Đúng, D3 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Chi tiết đang ở CHECKED_IN (không ở RESERVED).
         * Kết quả mong đợi: Ném BusinessValidationException; giữ nguyên trạng thái.
         */
        @Test
        @DisplayName("UT-REN-021: Chi tiết không ở trạng thái RESERVED -> từ chối hủy")
        void utRen021_detailNotReserved() {
            rental_receipts rec = receipt(1, ReceiptStatus.DANG_LUU_TRU);
            rooms r1 = roomEntity(5, "P201", RoomStatus.AVAILABLE, standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2));
            booking_details d = bookingDetail(100, rec, r1, BookingStatus.CHECKED_IN, FIXED_NOW, FIXED_NOW.plusDays(1));
            rec.getBookingDetails().add(d);

            when(bookingDetailRepository.findReceiptIdById(100)).thenReturn(Optional.of(1));
            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.of(rec));

            assertThrows(BusinessValidationException.class,
                    () -> rentalReceiptService.cancelDetail(1, 100, reasonReq("Khách hủy")));
            verify(bookingDetailRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-REN-022 | Đường đi P4 (D3 = Đúng, D4 = Đúng) | Loại: Normal (N)
         * Tiền điều kiện: Phiếu có 1 chi tiết RESERVED + 1 chi tiết CHECKED_IN; hủy chi tiết RESERVED.
         * Kết quả mong đợi: Chi tiết -> CANCELLED (cắt khoảng trắng lý do); phiếu giữ DANG_LUU_TRU.
         */
        @Test
        @DisplayName("UT-REN-022: Hủy 1 chi tiết RESERVED khi phiếu còn chi tiết CHECKED_IN -> phiếu giữ DANG_LUU_TRU")
        void utRen022_cancelDetailKeepsInStayStatus() {
            rental_receipts rec = receipt(1, ReceiptStatus.DANG_LUU_TRU);
            room_types rt = standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2);
            booking_details target = bookingDetail(100, rec, roomEntity(5, "P201", RoomStatus.AVAILABLE, rt),
                    BookingStatus.RESERVED, FIXED_NOW.plusDays(1), FIXED_NOW.plusDays(2));
            booking_details staying = bookingDetail(101, rec, roomEntity(6, "P202", RoomStatus.AVAILABLE, rt),
                    BookingStatus.CHECKED_IN, FIXED_NOW, FIXED_NOW.plusDays(1));
            rec.getBookingDetails().addAll(List.of(target, staying));

            when(bookingDetailRepository.findReceiptIdById(100)).thenReturn(Optional.of(1));
            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.of(rec));

            RentalReceiptResponse res = rentalReceiptService.cancelDetail(1, 100, reasonReq("  Khách bận việc  "));

            assertEquals(BookingStatus.CANCELLED, target.getBookingStatus());
            assertEquals("Khách bận việc", target.getCancelReason());
            assertEquals(ReceiptStatus.DANG_LUU_TRU, res.getReceiptStatus());
        }

        /**
         * UT-REN-023 | Đường đi P5 (D4 = Sai, D5 = Đúng) | Loại: Normal (N)
         * Tiền điều kiện: Phiếu có 2 chi tiết RESERVED; hủy 1 chi tiết.
         * Kết quả mong đợi: Phiếu giữ nguyên trạng thái DA_XAC_NHAN.
         */
        @Test
        @DisplayName("UT-REN-023: Hủy 1 trong 2 chi tiết RESERVED -> phiếu giữ DA_XAC_NHAN")
        void utRen023_cancelOneOfTwoReservedKeepsConfirmed() {
            rental_receipts rec = receipt(1, ReceiptStatus.DA_XAC_NHAN);
            room_types rt = standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2);
            booking_details target = bookingDetail(100, rec, roomEntity(5, "P201", RoomStatus.AVAILABLE, rt),
                    BookingStatus.RESERVED, FIXED_NOW.plusDays(1), FIXED_NOW.plusDays(2));
            booking_details otherRes = bookingDetail(101, rec, roomEntity(6, "P202", RoomStatus.AVAILABLE, rt),
                    BookingStatus.RESERVED, FIXED_NOW.plusDays(1), FIXED_NOW.plusDays(2));
            rec.getBookingDetails().addAll(List.of(target, otherRes));

            when(bookingDetailRepository.findReceiptIdById(100)).thenReturn(Optional.of(1));
            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.of(rec));

            RentalReceiptResponse res = rentalReceiptService.cancelDetail(1, 100, reasonReq("Đổi kế hoạch"));

            assertEquals(BookingStatus.CANCELLED, target.getBookingStatus());
            assertEquals(ReceiptStatus.DA_XAC_NHAN, res.getReceiptStatus());
        }

        /**
         * UT-REN-024 | Đường đi P6 (D4 = Sai, D5 = Sai, D6 = Đúng) | Loại: Normal (N)
         * Tiền điều kiện: Phiếu có 1 chi tiết CHECKED_OUT + 1 chi tiết RESERVED; hủy chi tiết RESERVED.
         * Kết quả mong đợi: Phiếu tự động chuyển sang DA_TRA_PHONG.
         */
        @Test
        @DisplayName("UT-REN-024: Hủy chi tiết RESERVED khi chi tiết còn lại đã CHECKED_OUT -> phiếu DA_TRA_PHONG")
        void utRen024_cancelReservedWithCheckedOutBecomesCheckedOutReceipt() {
            rental_receipts rec = receipt(1, ReceiptStatus.DA_XAC_NHAN);
            room_types rt = standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2);
            booking_details target = bookingDetail(100, rec, roomEntity(5, "P201", RoomStatus.AVAILABLE, rt),
                    BookingStatus.RESERVED, FIXED_NOW.plusDays(1), FIXED_NOW.plusDays(2));
            booking_details done = bookingDetail(101, rec, roomEntity(6, "P202", RoomStatus.AVAILABLE, rt),
                    BookingStatus.CHECKED_OUT, FIXED_NOW.minusDays(1), FIXED_NOW);
            rec.getBookingDetails().addAll(List.of(target, done));

            when(bookingDetailRepository.findReceiptIdById(100)).thenReturn(Optional.of(1));
            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.of(rec));

            RentalReceiptResponse res = rentalReceiptService.cancelDetail(1, 100, reasonReq("Không dùng thêm"));

            assertEquals(ReceiptStatus.DA_TRA_PHONG, res.getReceiptStatus());
        }

        /**
         * UT-REN-025 | Đường đi P7 (D4..D6 = Sai) | Loại: Normal (N)
         * Tiền điều kiện: Hủy chi tiết RESERVED cuối cùng của phiếu (các chi tiết khác đã CANCELLED).
         * Kết quả mong đợi: Phiếu chuyển sang DA_HUY và ghi nhận thời điểm, người và lý do hủy phiếu.
         */
        @Test
        @DisplayName("UT-REN-025: Hủy chi tiết RESERVED cuối cùng -> phiếu chuyển sang DA_HUY")
        void utRen025_cancelLastReservedCancelsReceipt() {
            rental_receipts rec = receipt(1, ReceiptStatus.DA_XAC_NHAN);
            room_types rt = standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2);
            booking_details target = bookingDetail(100, rec, roomEntity(5, "P201", RoomStatus.AVAILABLE, rt),
                    BookingStatus.RESERVED, FIXED_NOW.plusDays(1), FIXED_NOW.plusDays(2));
            rec.getBookingDetails().add(target);

            when(bookingDetailRepository.findReceiptIdById(100)).thenReturn(Optional.of(1));
            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.of(rec));

            RentalReceiptResponse res = rentalReceiptService.cancelDetail(1, 100, reasonReq("Hủy toàn bộ"));

            assertEquals(ReceiptStatus.DA_HUY, res.getReceiptStatus());
            assertNotNull(res.getCancelledAt());
            assertEquals("Hủy toàn bộ", res.getCancelReason());
        }

        /**
         * UT-REN-026 | Đường đi P8 (D3 = Đúng, D7 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Quá trình lưu xuống kho dữ liệu ném ngoại lệ ràng buộc DB (23514).
         * Kết quả mong đợi: Dịch thành BusinessValidationException phù hợp và hoàn tác.
         */
        @Test
        @DisplayName("UT-REN-026: Lỗi ràng buộc DB khi lưu cập nhật hủy chi tiết (SQLState 23514)")
        void utRen026_dbConstraintOnCancelDetail() {
            rental_receipts rec = receipt(1, ReceiptStatus.DA_XAC_NHAN);
            room_types rt = standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2);
            booking_details target = bookingDetail(100, rec, roomEntity(5, "P201", RoomStatus.AVAILABLE, rt),
                    BookingStatus.RESERVED, FIXED_NOW.plusDays(1), FIXED_NOW.plusDays(2));
            rec.getBookingDetails().add(target);

            when(bookingDetailRepository.findReceiptIdById(100)).thenReturn(Optional.of(1));
            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.of(rec));
            when(bookingDetailRepository.saveAndFlush(any())).thenThrow(
                    new DataIntegrityViolationException("chk", new SQLException("ERROR: Lý do không hợp lệ", "23514")));

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> rentalReceiptService.cancelDetail(1, 100, reasonReq("Lý do")));

            assertEquals("Lý do không hợp lệ", ex.getMessage());
        }
    }

    // =========================================================================
    // FN-REN-004: Hủy toàn bộ phiếu thuê (6 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-REN-004: Hủy toàn bộ phiếu thuê (UC-REN-003, V(G)=6)")
    class CancelReceiptTests {

        private CancelBookingDetailRequest reasonReq(String reason) {
            CancelBookingDetailRequest r = new CancelBookingDetailRequest();
            r.setReason(reason);
            return r;
        }

        /**
         * UT-REN-027 | Đường đi P1 (D1 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Mã phiếu thuê không tồn tại.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không khóa và không lưu.
         */
        @Test
        @DisplayName("UT-REN-027: Mã phiếu thuê không tồn tại")
        void utRen027_receiptNotFound() {
            when(bookingDetailRepository.findRoomIdsByReceiptId(99)).thenReturn(List.of());

            assertThrows(ResourceNotFoundException.class,
                    () -> rentalReceiptService.cancelReceipt(99, reasonReq("Hủy")));
            verifyNoInteractions(roomRepository, rentalReceiptRepository);
        }

        /**
         * UT-REN-028 | Đường đi P2 (D1 = Đúng, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Phiếu có 1 chi tiết RESERVED và 1 chi tiết CHECKED_IN.
         * Kết quả mong đợi: Ném BusinessValidationException; không thay đổi trạng thái nào.
         */
        @Test
        @DisplayName("UT-REN-028: Phiếu đã có phòng CHECKED_IN -> từ chối hủy toàn bộ")
        void utRen028_hasCheckedInDetailRejected() {
            rental_receipts rec = receipt(1, ReceiptStatus.DANG_LUU_TRU);
            room_types rt = standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2);
            booking_details d1 = bookingDetail(100, rec, roomEntity(5, "P201", RoomStatus.AVAILABLE, rt),
                    BookingStatus.RESERVED, FIXED_NOW, FIXED_NOW.plusDays(1));
            booking_details d2 = bookingDetail(101, rec, roomEntity(6, "P202", RoomStatus.AVAILABLE, rt),
                    BookingStatus.CHECKED_IN, FIXED_NOW, FIXED_NOW.plusDays(1));
            rec.getBookingDetails().addAll(List.of(d1, d2));

            when(bookingDetailRepository.findRoomIdsByReceiptId(1)).thenReturn(List.of(5, 6));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.of(rec));

            assertThrows(BusinessValidationException.class,
                    () -> rentalReceiptService.cancelReceipt(1, reasonReq("Hủy")));
            verify(bookingDetailRepository, never()).saveAllAndFlush(anyList());
        }

        /**
         * UT-REN-029 | Đường đi P3 (D2 = Đúng, mọi chi tiết RESERVED) | Loại: Normal (N)
         * Tiền điều kiện: Phiếu DA_XAC_NHAN có 2 chi tiết đều ở RESERVED.
         * Kết quả mong đợi: Chuyển cả 2 chi tiết sang CANCELLED, phiếu sang DA_HUY trong cùng giao dịch.
         */
        @Test
        @DisplayName("UT-REN-029: Hủy toàn bộ phiếu DA_XAC_NHAN gồm 2 chi tiết RESERVED")
        void utRen029_cancelAllReservedDetailsSuccess() {
            rental_receipts rec = receipt(1, ReceiptStatus.DA_XAC_NHAN);
            room_types rt = standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2);
            booking_details d1 = bookingDetail(100, rec, roomEntity(5, "P201", RoomStatus.AVAILABLE, rt),
                    BookingStatus.RESERVED, FIXED_NOW, FIXED_NOW.plusDays(1));
            booking_details d2 = bookingDetail(101, rec, roomEntity(6, "P202", RoomStatus.AVAILABLE, rt),
                    BookingStatus.RESERVED, FIXED_NOW, FIXED_NOW.plusDays(1));
            rec.getBookingDetails().addAll(List.of(d1, d2));

            when(bookingDetailRepository.findRoomIdsByReceiptId(1)).thenReturn(List.of(5, 6));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.of(rec));

            RentalReceiptResponse res = rentalReceiptService.cancelReceipt(1, reasonReq("  Đoàn hủy lịch  "));

            assertEquals(ReceiptStatus.DA_HUY, res.getReceiptStatus());
            assertEquals("Đoàn hủy lịch", res.getCancelReason());
            assertEquals(BookingStatus.CANCELLED, d1.getBookingStatus());
            assertEquals(BookingStatus.CANCELLED, d2.getBookingStatus());
            verify(bookingDetailRepository).saveAllAndFlush(rec.getBookingDetails());
            verify(rentalReceiptRepository).saveAndFlush(rec);
        }

        /**
         * UT-REN-030 | Đường đi P4 (có chi tiết đã CANCELLED trước đó) | Loại: Normal (N)
         * Tiền điều kiện: Phiếu DA_XAC_NHAN có 1 chi tiết đã CANCELLED trước đó và 1 chi tiết RESERVED.
         * Kết quả mong đợi: Chi tiết đã hủy trước giữ nguyên thời điểm & lý do cũ; chi tiết còn lại chuyển CANCELLED.
         */
        @Test
        @DisplayName("UT-REN-030: Chi tiết đã hủy trước giữ nguyên lịch sử hủy cũ; chi tiết RESERVED chuyển CANCELLED")
        void utRen030_preservesPreviouslyCancelledDetailHistory() {
            rental_receipts rec = receipt(1, ReceiptStatus.DA_XAC_NHAN);
            room_types rt = standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2);
            LocalDateTime oldCancelledAt = FIXED_NOW.minusDays(1);
            booking_details oldCancelled = bookingDetail(100, rec, roomEntity(5, "P201", RoomStatus.AVAILABLE, rt),
                    BookingStatus.CANCELLED, FIXED_NOW, FIXED_NOW.plusDays(1));
            oldCancelled.setCancelledAt(oldCancelledAt);
            oldCancelled.setCancelReason("Lý do cũ");

            booking_details reserved = bookingDetail(101, rec, roomEntity(6, "P202", RoomStatus.AVAILABLE, rt),
                    BookingStatus.RESERVED, FIXED_NOW, FIXED_NOW.plusDays(1));
            rec.getBookingDetails().addAll(List.of(oldCancelled, reserved));

            when(bookingDetailRepository.findRoomIdsByReceiptId(1)).thenReturn(List.of(5, 6));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.of(rec));

            rentalReceiptService.cancelReceipt(1, reasonReq("Lý do mới"));

            assertEquals(oldCancelledAt, oldCancelled.getCancelledAt());
            assertEquals("Lý do cũ", oldCancelled.getCancelReason());
            assertEquals(BookingStatus.CANCELLED, reserved.getBookingStatus());
            assertEquals("Lý do mới", reserved.getCancelReason());
        }

        /**
         * UT-REN-031 | Đường đi P5 (D5 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Kho dữ liệu phát sinh lỗi vi phạm ràng buộc khi lưu.
         * Kết quả mong đợi: Dịch lỗi nghiệp vụ để hoàn tác toàn bộ giao dịch hủy.
         */
        @Test
        @DisplayName("UT-REN-031: Lỗi ràng buộc DB khi lưu hủy toàn bộ phiếu (SQLState 23514)")
        void utRen031_dbConstraintOnCancelReceipt() {
            rental_receipts rec = receipt(1, ReceiptStatus.DA_XAC_NHAN);
            room_types rt = standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2);
            rec.getBookingDetails().add(bookingDetail(100, rec, roomEntity(5, "P201", RoomStatus.AVAILABLE, rt),
                    BookingStatus.RESERVED, FIXED_NOW, FIXED_NOW.plusDays(1)));

            when(bookingDetailRepository.findRoomIdsByReceiptId(1)).thenReturn(List.of(5));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.of(rec));
            when(bookingDetailRepository.saveAllAndFlush(anyList())).thenThrow(
                    new DataIntegrityViolationException("chk", new SQLException("ERROR: Vi phạm hủy", "23514")));

            assertThrows(BusinessValidationException.class,
                    () -> rentalReceiptService.cancelReceipt(1, reasonReq("Hủy")));
        }

        /**
         * UT-REN-032 | Đường đi P6 (Biên D2: phiếu đã DA_HUY hoặc DA_TRA_PHONG) | Loại: Boundary (B)
         * Tiền điều kiện: Phiếu đã ở trạng thái DA_HUY (không còn DA_XAC_NHAN).
         * Kết quả mong đợi: Ném BusinessValidationException; không lưu.
         */
        @Test
        @DisplayName("UT-REN-032: Biên D2 - Phiếu đã ở trạng thái DA_HUY hoặc DA_TRA_PHONG")
        void utRen032_receiptAlreadyCancelledOrCheckedOut() {
            rental_receipts rec = receipt(1, ReceiptStatus.DA_HUY);
            when(bookingDetailRepository.findRoomIdsByReceiptId(1)).thenReturn(List.of(5));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.of(rec));

            assertThrows(BusinessValidationException.class,
                    () -> rentalReceiptService.cancelReceipt(1, reasonReq("Hủy lại")));
            verify(rentalReceiptRepository, never()).saveAndFlush(any());
        }
    }

    // =========================================================================
    // FN-REN-005: Xác nhận nhận phòng (Check-in) (9 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-REN-005: Xác nhận nhận phòng Check-in (UC-REN-004, V(G)=9)")
    class CheckInTests {

        private CheckInRequest checkInReq(int actualGuests) {
            CheckInRequest r = new CheckInRequest();
            r.setActualGuests(actualGuests);
            return r;
        }

        private booking_details stubLockAndDetail(BookingStatus status, RoomStatus roomStatus,
                                                  LocalDateTime checkInAt, int maxGuests) {
            room_types rt = standardType(new BigDecimal("500000"), new BigDecimal("150000"), maxGuests);
            rooms r = roomEntity(5, "P201", roomStatus, rt);
            rental_receipts rec = receipt(1, ReceiptStatus.DA_XAC_NHAN);
            booking_details d = bookingDetail(100, rec, r, status, checkInAt, checkInAt.plusDays(1));
            rec.getBookingDetails().add(d);

            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(bookingDetailRepository.findReceiptIdById(100)).thenReturn(Optional.of(1));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.of(rec));
            when(bookingDetailRepository.findWithStayInfo(100)).thenReturn(Optional.of(d));
            return d;
        }

        /**
         * UT-REN-033 | Đường đi P1 (D1 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Chi tiết đặt phòng không tồn tại.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không khóa phòng và không lưu.
         */
        @Test
        @DisplayName("UT-REN-033: Chi tiết đặt phòng không tồn tại")
        void utRen033_detailNotFound() {
            when(bookingDetailRepository.findRoomIdById(999)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () -> stayService.checkIn(999, checkInReq(2)));
            verifyNoInteractions(roomRepository, rentalReceiptRepository);
        }

        /**
         * UT-REN-034 | Đường đi P2 (D1 = Đúng, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Chi tiết đã CHECKED_IN (không còn ở RESERVED).
         * Kết quả mong đợi: Ném BusinessValidationException; không lưu.
         */
        @Test
        @DisplayName("UT-REN-034: Chi tiết không ở trạng thái RESERVED")
        void utRen034_notReserved() {
            stubLockAndDetail(BookingStatus.CHECKED_IN, RoomStatus.AVAILABLE, FIXED_NOW, 2);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> stayService.checkIn(100, checkInReq(2)));

            assertEquals("Chi tiết đặt phòng không hợp lệ hoặc đã được xử lý.", ex.getMessage());
            verify(bookingDetailRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-REN-035 | Đường đi P3 (D2 = Đúng, D3 = Đúng) | Loại: Boundary (B)
         * Tiền điều kiện: Biên thời gian - thời điểm hiện tại sớm hơn giờ nhận dự kiến đúng 1 giây.
         * Kết quả mong đợi: Ném BusinessValidationException("Chưa đến thời gian nhận phòng."); không lưu.
         */
        @Test
        @DisplayName("UT-REN-035: Biên thời gian - Hiện tại sớm hơn giờ nhận dự kiến 1 giây")
        void utRen035_oneSecondTooEarly() {
            stubLockAndDetail(BookingStatus.RESERVED, RoomStatus.AVAILABLE, FIXED_NOW.plusSeconds(1), 2);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> stayService.checkIn(100, checkInReq(2)));

            assertEquals("Chưa đến thời gian nhận phòng.", ex.getMessage());
            verify(bookingDetailRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-REN-036 | Đường đi P4 (D3 = Sai, D4 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Phòng đang ở trạng thái Đang bảo trì (UNDER_MAINTENANCE).
         * Kết quả mong đợi: Ném BusinessValidationException không thể tiếp nhận khách.
         */
        @Test
        @DisplayName("UT-REN-036: Phòng đang ở trạng thái bảo trì")
        void utRen036_roomUnderMaintenance() {
            stubLockAndDetail(BookingStatus.RESERVED, RoomStatus.UNDER_MAINTENANCE, FIXED_NOW, 2);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> stayService.checkIn(100, checkInReq(2)));

            assertTrue(ex.getMessage().contains("đang bảo trì nên không thể tiếp nhận khách"));
            verify(bookingDetailRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-REN-037 | Đường đi P5 (D4 = Sai, D5 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Phòng đang ở trạng thái Đang dọn dẹp (CLEANING).
         * Kết quả mong đợi: Ném BusinessValidationException không thể tiếp nhận khách.
         */
        @Test
        @DisplayName("UT-REN-037: Phòng đang ở trạng thái dọn dẹp")
        void utRen037_roomCleaning() {
            stubLockAndDetail(BookingStatus.RESERVED, RoomStatus.CLEANING, FIXED_NOW, 2);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> stayService.checkIn(100, checkInReq(2)));

            assertTrue(ex.getMessage().contains("đang dọn dẹp nên không thể tiếp nhận khách"));
            verify(bookingDetailRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-REN-038 | Đường đi P6 (D5 = Sai, D6 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Phòng đang có một lượt lưu trú khác ở trạng thái CHECKED_IN.
         * Kết quả mong đợi: Ném BusinessValidationException; không lưu.
         */
        @Test
        @DisplayName("UT-REN-038: Phòng đang có lượt lưu trú khác chưa trả")
        void utRen038_roomHasOtherActiveStay() {
            stubLockAndDetail(BookingStatus.RESERVED, RoomStatus.AVAILABLE, FIXED_NOW, 2);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(5, BookingStatus.CHECKED_IN)).thenReturn(true);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> stayService.checkIn(100, checkInReq(2)));

            assertEquals("Phòng P201 đang có lượt lưu trú khác.", ex.getMessage());
            verify(bookingDetailRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-REN-039 | Đường đi P7 (D6 = Sai, D7 = Đúng) | Loại: Boundary (B)
         * Đầu vào: Biên số khách thực tế = sức chứa tối đa + 1 (3 > 2).
         * Kết quả mong đợi: Ném BusinessValidationException vượt sức chứa tối đa; không lưu.
         */
        @Test
        @DisplayName("UT-REN-039: Biên sức chứa - Số khách thực tế = sức chứa tối đa + 1")
        void utRen039_actualGuestsExceedMax() {
            stubLockAndDetail(BookingStatus.RESERVED, RoomStatus.AVAILABLE, FIXED_NOW, 2);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(5, BookingStatus.CHECKED_IN)).thenReturn(false);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> stayService.checkIn(100, checkInReq(3)));

            assertEquals("Phòng P201 chỉ cho phép tối đa 2 khách.", ex.getMessage());
            verify(bookingDetailRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-REN-040 | Đường đi P8 (D7 = Sai, D8 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: DB báo vi phạm chỉ mục duy nhất (SQLState 23505) do nhận phòng đồng thời.
         * Kết quả mong đợi: Hoàn tác giao dịch và ném ConcurrentUpdateException.
         */
        @Test
        @DisplayName("UT-REN-040: Vi phạm chỉ mục duy nhất đồng thời khi lưu nhận phòng (SQLState 23505)")
        void utRen040_concurrentCheckIn23505() {
            stubLockAndDetail(BookingStatus.RESERVED, RoomStatus.AVAILABLE, FIXED_NOW, 2);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(5, BookingStatus.CHECKED_IN)).thenReturn(false);
            when(bookingDetailRepository.saveAndFlush(any())).thenThrow(
                    new DataIntegrityViolationException("dup", new SQLException("uq_room_active_stay", "23505")));

            assertThrows(ConcurrentUpdateException.class,
                    () -> stayService.checkIn(100, checkInReq(2)));
        }

        /**
         * UT-REN-041 | Đường đi P9 (D2 = Đúng, D3..D8 = Sai) | Loại: Normal (N)
         * Tiền điều kiện: Chi tiết RESERVED, đúng giờ hẹn (checkInAt == now), phòng AVAILABLE, số khách <= sức chứa.
         * Kết quả mong đợi: Ghi nhận actualCheckInAt từ đồng hồ hệ thống; chi tiết -> CHECKED_IN; phiếu -> DANG_LUU_TRU.
         */
        @Test
        @DisplayName("UT-REN-041: Nhận phòng thành công đúng giờ hẹn với số khách hợp lệ")
        void utRen041_checkInSuccess() {
            stubLockAndDetail(BookingStatus.RESERVED, RoomStatus.AVAILABLE, FIXED_NOW, 2);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(5, BookingStatus.CHECKED_IN)).thenReturn(false);

            CheckInResponse res = stayService.checkIn(100, checkInReq(2));

            assertEquals(BookingStatus.CHECKED_IN, res.getBookingStatus());
            assertEquals(ReceiptStatus.DANG_LUU_TRU, res.getReceiptStatus());
            assertEquals(FIXED_NOW, res.getActualCheckIn());
            assertEquals(2, res.getActualGuests());
            verify(bookingDetailRepository, times(1)).saveAndFlush(any());
            verify(rentalReceiptRepository, times(1)).saveAndFlush(any());
        }
    }

    // =========================================================================
    // FN-REN-006: Xác nhận trả phòng và lập hóa đơn Check-out (9 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-REN-006: Xác nhận trả phòng và lập hóa đơn (UC-REN-007, V(G)=9)")
    class CheckOutTests {

        private CheckOutRequest checkOutReq(BigDecimal expectedTotal) {
            CheckOutRequest r = new CheckOutRequest();
            r.setExpectedTotalAmount(expectedTotal);
            return r;
        }

        private booking_details stubCheckOutDetail(BookingStatus status, LocalDateTime actualCheckIn) {
            room_types rt = standardType(new BigDecimal("500000"), new BigDecimal("150000"), 2);
            rooms r = roomEntity(5, "P201", RoomStatus.AVAILABLE, rt);
            rental_receipts rec = receipt(1, ReceiptStatus.DANG_LUU_TRU);
            booking_details d = bookingDetail(100, rec, r, status,
                    actualCheckIn, actualCheckIn.plusDays(1));
            d.setActualCheckInAt(actualCheckIn);
            rec.getBookingDetails().add(d);

            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(bookingDetailRepository.findReceiptIdById(100)).thenReturn(Optional.of(1));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.of(rec));
            when(bookingDetailRepository.findWithStayInfo(100)).thenReturn(Optional.of(d));
            return d;
        }

        /**
         * UT-REN-042 | Đường đi P1 (D1 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Chi tiết lưu trú không tồn tại.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không tạo hóa đơn.
         */
        @Test
        @DisplayName("UT-REN-042: Chi tiết lưu trú không tồn tại")
        void utRen042_detailNotFound() {
            when(bookingDetailRepository.findRoomIdById(999)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> stayService.checkOut(999, checkOutReq(null)));

            assertEquals("Lượt lưu trú không hợp lệ hoặc đã được trả phòng.", ex.getMessage());
            verifyNoInteractions(invoiceRepository);
        }

        /**
         * UT-REN-043 | Đường đi P2 (D1 = Đúng, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Chi tiết đang CHECKED_IN nhưng đã tồn tại hóa đơn gắn kèm (chặn trả phòng 2 lần).
         * Kết quả mong đợi: Ném BusinessValidationException; không tạo hóa đơn trùng.
         */
        @Test
        @DisplayName("UT-REN-043: Chi tiết đã có hóa đơn gắn kèm (chặn trả 2 lần)")
        void utRen043_alreadyHasInvoice() {
            stubCheckOutDetail(BookingStatus.CHECKED_IN, FIXED_NOW.minusDays(1));
            when(invoiceRepository.existsByBookingDetailBookingDetailId(100)).thenReturn(true);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> stayService.checkOut(100, checkOutReq(null)));

            assertEquals("Lượt lưu trú không hợp lệ hoặc đã được trả phòng.", ex.getMessage());
            verify(invoiceRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-REN-044 | Đường đi P3 (D2 = Đúng, D3 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Thời điểm hiện tại của máy chủ sớm hơn hoặc bằng giờ nhận phòng thực tế.
         * Kết quả mong đợi: Ném BusinessValidationException("Thời gian trả phòng không hợp lệ."); không lưu.
         */
        @Test
        @DisplayName("UT-REN-044: Thời điểm trả phòng thực tế <= giờ nhận thực tế")
        void utRen044_checkOutNotAfterActualCheckIn() {
            stubCheckOutDetail(BookingStatus.CHECKED_IN, FIXED_NOW);
            when(invoiceRepository.existsByBookingDetailBookingDetailId(100)).thenReturn(false);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> stayService.checkOut(100, checkOutReq(null)));

            assertEquals("Thời gian trả phòng không hợp lệ.", ex.getMessage());
            verify(invoiceRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-REN-045 | Đường đi P4 (D3 = Đúng, D4 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Vừa phát sinh thêm dịch vụ (30.000) nên tổng tiền dự kiến gửi lên (500.000) lệch máy chủ (530.000).
         * Kết quả mong đợi: Ném CheckOutAmountChangedException kèm bảng kê mới; không cập nhật trạng thái và không tạo hóa đơn.
         */
        @Test
        @DisplayName("UT-REN-045: Tổng tiền dự kiến lệch với máy chủ -> CheckOutAmountChangedException")
        void utRen045_amountChangedException() {
            booking_details d = stubCheckOutDetail(BookingStatus.CHECKED_IN, FIXED_NOW.minusDays(1));
            when(invoiceRepository.existsByBookingDetailBookingDetailId(100)).thenReturn(false);

            services svc = new services();
            svc.setServiceId(1);
            svc.setServiceName("Nước suối");
            svc.setUnit("Chai");
            service_usages usage = new service_usages();
            usage.setServiceUsageId(1);
            usage.setBookingDetail(d);
            usage.setService(svc);
            usage.setQuantity(2);
            usage.setUnitPrice(new BigDecimal("15000"));
            usage.setAmount(new BigDecimal("30000"));
            usage.setUsedAt(FIXED_NOW.minusHours(2));
            usage.setRecordedBy(activeStaff);
            when(serviceUsageRepository.findDetailedByBookingDetailId(100)).thenReturn(List.of(usage));

            CheckOutAmountChangedException ex = assertThrows(
                    CheckOutAmountChangedException.class,
                    () -> stayService.checkOut(100, checkOutReq(new BigDecimal("500000"))));

            assertEquals(0, new BigDecimal("530000").compareTo(ex.getNewEstimate().getTotalAmount()));
            verify(invoiceRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-REN-046 | Đường đi P5 (D4 = Sai, D5 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Phiên người dùng không gắn nhân viên đang hoạt động.
         * Kết quả mong đợi: Ném AccessDeniedException; không lưu.
         */
        @Test
        @DisplayName("UT-REN-046: Phiên người dùng không gắn nhân viên đang hoạt động")
        void utRen046_inactiveOrMissingStaff() {
            stubCheckOutDetail(BookingStatus.CHECKED_IN, FIXED_NOW.minusDays(1));
            when(invoiceRepository.existsByBookingDetailBookingDetailId(100)).thenReturn(false);
            when(serviceUsageRepository.findDetailedByBookingDetailId(100)).thenReturn(List.of());
            when(employeeRepository.findById(10)).thenReturn(Optional.empty());

            assertThrows(AccessDeniedException.class,
                    () -> stayService.checkOut(100, checkOutReq(new BigDecimal("500000"))));
            verify(invoiceRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-REN-047 | Đường đi P6 (D5 = Đúng, D6 = Đúng) | Loại: Normal (N)
         * Tiền điều kiện: Phiếu gồm 2 phòng đang ở; trả 1 phòng có 2 dòng dịch vụ đã dùng (20.000 + 30.000 = 50.000).
         * Kết quả mong đợi: Phòng trả -> CLEANING; hóa đơn UNPAID = 550.000; phiếu vẫn giữ DANG_LUU_TRU.
         */
        @Test
        @DisplayName("UT-REN-047: Trả 1 phòng có dịch vụ khi phiếu còn phòng khác CHECKED_IN -> phiếu giữ DANG_LUU_TRU")
        void utRen047_checkOutWithServicesReceiptStaysInStay() {
            booking_details d = stubCheckOutDetail(BookingStatus.CHECKED_IN, FIXED_NOW.minusDays(1));
            when(invoiceRepository.existsByBookingDetailBookingDetailId(100)).thenReturn(false);

            services svc = new services();
            svc.setServiceId(1);
            svc.setServiceName("Nước suối");
            svc.setUnit("Chai");
            service_usages u1 = new service_usages();
            u1.setServiceUsageId(1); u1.setService(svc); u1.setQuantity(1);
            u1.setUnitPrice(new BigDecimal("20000")); u1.setAmount(new BigDecimal("20000"));
            u1.setUsedAt(FIXED_NOW.minusHours(3)); u1.setRecordedBy(activeStaff);
            service_usages u2 = new service_usages();
            u2.setServiceUsageId(2); u2.setService(svc); u2.setQuantity(1);
            u2.setUnitPrice(new BigDecimal("30000")); u2.setAmount(new BigDecimal("30000"));
            u2.setUsedAt(FIXED_NOW.minusHours(2)); u2.setRecordedBy(activeStaff);

            when(serviceUsageRepository.findDetailedByBookingDetailId(100)).thenReturn(List.of(u1, u2));
            when(bookingDetailRepository.findStatusesByReceiptId(1))
                    .thenReturn(List.of(BookingStatus.CHECKED_OUT, BookingStatus.CHECKED_IN));

            CheckOutResponse res = stayService.checkOut(100, checkOutReq(new BigDecimal("550000")));

            assertEquals(RoomStatus.CLEANING, res.getRoomStatus());
            assertEquals(InvoiceStatus.UNPAID, res.getInvoiceStatus());
            assertEquals(0, new BigDecimal("550000").compareTo(res.getTotalAmount()));
            assertEquals(ReceiptStatus.DANG_LUU_TRU, res.getReceiptStatus());
            verify(invoiceRepository).saveAndFlush(any(invoices.class));
        }

        /**
         * UT-REN-048 | Đường đi P7 (D6 = Sai, D7 = Đúng) | Loại: Normal (N)
         * Tiền điều kiện: Phiếu có 1 phòng CHECKED_IN và 1 phòng RESERVED; trả phòng CHECKED_IN.
         * Kết quả mong đợi: Chi tiết trả -> CHECKED_OUT; phòng -> CLEANING; phiếu chuyển về DA_XAC_NHAN.
         */
        @Test
        @DisplayName("UT-REN-048: Trả phòng đang ở khi phiếu còn phòng RESERVED -> phiếu về DA_XAC_NHAN")
        void utRen048_checkOutWithRemainingReservedRevertsReceiptToConfirmed() {
            stubCheckOutDetail(BookingStatus.CHECKED_IN, FIXED_NOW.minusDays(1));
            when(invoiceRepository.existsByBookingDetailBookingDetailId(100)).thenReturn(false);
            when(serviceUsageRepository.findDetailedByBookingDetailId(100)).thenReturn(List.of());
            when(bookingDetailRepository.findStatusesByReceiptId(1))
                    .thenReturn(List.of(BookingStatus.CHECKED_OUT, BookingStatus.RESERVED));

            CheckOutResponse res = stayService.checkOut(100, checkOutReq(new BigDecimal("500000")));

            assertEquals(BookingStatus.CHECKED_OUT, res.getBookingStatus());
            assertEquals(RoomStatus.CLEANING, res.getRoomStatus());
            assertEquals(ReceiptStatus.DA_XAC_NHAN, res.getReceiptStatus());
        }

        /**
         * UT-REN-049 | Đường đi P8 (D6 = Sai, D7 = Sai) | Loại: Normal (N)
         * Tiền điều kiện: Phòng cuối cùng của phiếu, không phát sinh dịch vụ.
         * Kết quả mong đợi: Tiền dịch vụ = 0; tổng tiền = tiền phòng (500.000); hóa đơn UNPAID; phiếu -> DA_TRA_PHONG.
         */
        @Test
        @DisplayName("UT-REN-049: Trả phòng cuối cùng không dịch vụ -> phiếu DA_TRA_PHONG")
        void utRen049_checkOutFinalRoomNoServices() {
            stubCheckOutDetail(BookingStatus.CHECKED_IN, FIXED_NOW.minusDays(1));
            when(invoiceRepository.existsByBookingDetailBookingDetailId(100)).thenReturn(false);
            when(serviceUsageRepository.findDetailedByBookingDetailId(100)).thenReturn(List.of());
            when(bookingDetailRepository.findStatusesByReceiptId(1))
                    .thenReturn(List.of(BookingStatus.CHECKED_OUT));

            CheckOutResponse res = stayService.checkOut(100, checkOutReq(null));

            assertEquals(0, BigDecimal.ZERO.compareTo(res.getServiceAmount()));
            assertEquals(0, new BigDecimal("500000").compareTo(res.getTotalAmount()));
            assertEquals(InvoiceStatus.UNPAID, res.getInvoiceStatus());
            assertEquals(ReceiptStatus.DA_TRA_PHONG, res.getReceiptStatus());
        }

        /**
         * UT-REN-050 | Đường đi P9 (D5 = Đúng, D8 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Kho dữ liệu báo vi phạm chỉ mục duy nhất hóa đơn khi lưu đồng thời (SQLState 23505).
         * Kết quả mong đợi: Dịch lỗi sang ConcurrentUpdateException để hoàn tác toàn bộ giao dịch.
         */
        @Test
        @DisplayName("UT-REN-050: Vi phạm chỉ mục duy nhất hóa đơn đồng thời (SQLState 23505)")
        void utRen050_concurrentInvoice23505() {
            stubCheckOutDetail(BookingStatus.CHECKED_IN, FIXED_NOW.minusDays(1));
            when(invoiceRepository.existsByBookingDetailBookingDetailId(100)).thenReturn(false);
            when(serviceUsageRepository.findDetailedByBookingDetailId(100)).thenReturn(List.of());
            when(bookingDetailRepository.findStatusesByReceiptId(1)).thenReturn(List.of(BookingStatus.CHECKED_OUT));
            when(invoiceRepository.saveAndFlush(any(invoices.class))).thenThrow(
                    new DataIntegrityViolationException("dup", new SQLException("uq_invoice_booking_detail", "23505")));

            assertThrows(ConcurrentUpdateException.class,
                    () -> stayService.checkOut(100, checkOutReq(null)));
        }
    }
}
