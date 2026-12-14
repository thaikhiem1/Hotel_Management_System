package com.example.hotel.UnitTest;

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
         * Test Case: UT-REN-001 - Giờ nhận bằng giờ trả (14:00 -> 14:00) -> báo lỗi | Loại: Abnormal (A) | Hàm: FN-REN-001
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Phương thức tính giá (pricingMethod): GIO (Theo giờ); Thời gian Nhận phòng -> Trả phòng cụ thể: 2026-12-02 14:00:00 -> 2026-12-02 14:00:00 (nhận = trả)
         * Đường đi Basis Path: P1 (D1 = Sai)
         * Kết quả mong đợi: Không trả về kết quả số đơn vị (Lỗi tham số thời gian không hợp lệ)
         */
        @Test
        @DisplayName("UT-REN-001: Giờ nhận bằng giờ trả (14:00 -> 14:00) -> báo lỗi")
        void utRen001a_checkInEqualsCheckOut() {
            LocalDateTime t = LocalDateTime.of(2026, 12, 2, 14, 0);
            assertEquals("Thời gian nhận phòng phải trước thời gian trả phòng",
                    assertThrows(IllegalArgumentException.class,
                            () -> RentalPricing.billedUnits(PricingMethod.GIO, t, t)).getMessage());
        }


        /**
         * Test Case: UT-REN-002 - Giờ nhận lớn hơn giờ trả (15:00 -> 14:00) -> báo lỗi | Loại: Abnormal (A) | Hàm: FN-REN-001
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Phương thức tính giá (pricingMethod): NGAY (Theo ngày); Thời gian Nhận phòng -> Trả phòng cụ thể: 2026-12-02 15:00:00 -> 2026-12-02 14:00:00 (nhận > trả)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Không trả về kết quả số đơn vị (Lỗi tham số thời gian không hợp lệ)
         */
        @Test
        @DisplayName("UT-REN-002: Giờ nhận lớn hơn giờ trả (15:00 -> 14:00) -> báo lỗi")
        void utRen001b_checkInAfterCheckOut() {
            LocalDateTime t = LocalDateTime.of(2026, 12, 2, 14, 0);
            assertThrows(IllegalArgumentException.class,
                    () -> RentalPricing.billedUnits(PricingMethod.NGAY, t.plusHours(1), t));
        }


        /**
         * Test Case: UT-REN-003 - Thuê theo giờ 30 phút (10:00 -> 10:30) -> làm tròn 1 giờ | Loại: Boundary (B) | Hàm: FN-REN-001
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Phương thức tính giá (pricingMethod): GIO (Theo giờ); Thời gian Nhận phòng -> Trả phòng cụ thể: 2026-12-02 10:00:00 -> 2026-12-02 10:30:00 (30 phút)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Trả về 1 đơn vị giờ ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-003: Thuê theo giờ 30 phút (10:00 -> 10:30) -> làm tròn 1 giờ")
        void utRen002a_hourly30Minutes() {
            LocalDateTime start = LocalDateTime.of(2026, 12, 2, 10, 0);
            assertEquals(1, RentalPricing.billedUnits(PricingMethod.GIO, start, start.plusMinutes(30)));
        }


        /**
         * Test Case: UT-REN-004 - Biên thuê theo giờ đúng 60 phút (10:00 -> 11:00) -> 1 giờ | Loại: Boundary (B) | Hàm: FN-REN-001
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Phương thức tính giá (pricingMethod): GIO (Theo giờ); Thời gian Nhận phòng -> Trả phòng cụ thể: 2026-12-02 10:00:00 -> 2026-12-02 11:00:00 (biên đúng 60 phút)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Trả về 1 đơn vị giờ ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-004: Biên thuê theo giờ đúng 60 phút (10:00 -> 11:00) -> 1 giờ")
        void utRen002b_hourly60Minutes() {
            LocalDateTime start = LocalDateTime.of(2026, 12, 2, 10, 0);
            assertEquals(1, RentalPricing.billedUnits(PricingMethod.GIO, start, start.plusMinutes(60)));
        }


        /**
         * Test Case: UT-REN-005 - Biên thuê theo giờ 61 phút (10:00 -> 11:01) -> làm tròn 2 giờ | Loại: Boundary (B) | Hàm: FN-REN-001
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Phương thức tính giá (pricingMethod): GIO (Theo giờ); Thời gian Nhận phòng -> Trả phòng cụ thể: 2026-12-02 10:00:00 -> 2026-12-02 11:01:00 (biên 61 phút)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Làm tròn lên từng giờ, trả về 2 đơn vị giờ ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-005: Biên thuê theo giờ 61 phút (10:00 -> 11:01) -> làm tròn 2 giờ")
        void utRen002c_hourly61Minutes() {
            LocalDateTime start = LocalDateTime.of(2026, 12, 2, 10, 0);
            assertEquals(2, RentalPricing.billedUnits(PricingMethod.GIO, start, start.plusMinutes(61)));
        }


        /**
         * Test Case: UT-REN-006 - Thuê theo giờ 3 giờ 30 phút (10:00 -> 13:30) -> làm tròn 4 giờ | Loại: Normal (N) | Hàm: FN-REN-001
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Phương thức tính giá (pricingMethod): GIO (Theo giờ); Thời gian Nhận phòng -> Trả phòng cụ thể: 2026-12-02 10:00:00 -> 2026-12-02 13:30:00 (3 giờ 30 phút)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Làm tròn lên từng giờ, trả về 4 đơn vị giờ ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-006: Thuê theo giờ 3 giờ 30 phút (10:00 -> 13:30) -> làm tròn 4 giờ")
        void utRen002d_hourly3Hours30Minutes() {
            LocalDateTime start = LocalDateTime.of(2026, 12, 2, 10, 0);
            assertEquals(4, RentalPricing.billedUnits(PricingMethod.GIO, start, start.plusHours(3).plusMinutes(30)));
        }


        /**
         * Test Case: UT-REN-007 - Biên ngày - Thuê theo ngày trong cùng ngày (09:00 -> 17:00) -> tối thiểu 1 đêm | Loại: Boundary (B) | Hàm: FN-REN-001
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Phương thức tính giá (pricingMethod): NGAY (Theo ngày); Thời gian Nhận phòng -> Trả phòng cụ thể: 2026-12-02 09:00:00 -> 2026-12-02 17:00:00 (cùng ngày)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Hiệu số ngày lịch = 0 -> áp mức tối thiểu trả về 1 đêm ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-007: Biên ngày - Thuê theo ngày trong cùng ngày (09:00 -> 17:00) -> tối thiểu 1 đêm")
        void utRen003_dailySameDayMinimumOne() {
            LocalDateTime in = LocalDateTime.of(2026, 12, 2, 9, 0);
            LocalDateTime out = LocalDateTime.of(2026, 12, 2, 17, 0);
            assertEquals(1, RentalPricing.billedUnits(PricingMethod.NGAY, in, out));
        }


        /**
         * Test Case: UT-REN-008 - Thuê theo ngày qua đêm (20/12 23:00 -> 21/12 01:00) -> 1 đêm | Loại: Normal (N) | Hàm: FN-REN-001
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Phương thức tính giá (pricingMethod): NGAY (Theo ngày); Thời gian Nhận phòng -> Trả phòng cụ thể: 2026-12-20 23:00:00 -> 2026-12-21 01:00:00 (qua 1 đêm)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Tính đúng số ngày lịch, trả về 1 đêm ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-008: Thuê theo ngày qua đêm (20/12 23:00 -> 21/12 01:00) -> 1 đêm")
        void utRen004a_dailyOneOvernight() {
            assertEquals(1, RentalPricing.billedUnits(PricingMethod.NGAY,
                    LocalDateTime.of(2026, 12, 20, 23, 0),
                    LocalDateTime.of(2026, 12, 21, 1, 0)));
        }


        /**
         * Test Case: UT-REN-009 - Thuê theo ngày 2 ngày lịch (20/12 14:00 -> 22/12 12:00) -> 2 đêm | Loại: Normal (N) | Hàm: FN-REN-001
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Phương thức tính giá (pricingMethod): NGAY (Theo ngày); Thời gian Nhận phòng -> Trả phòng cụ thể: 2026-12-20 14:00:00 -> 2026-12-22 12:00:00 (qua 2 đêm)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Tính đúng số ngày lịch, trả về 2 đêm ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-009: Thuê theo ngày 2 ngày lịch (20/12 14:00 -> 22/12 12:00) -> 2 đêm")
        void utRen004b_dailyTwoNights() {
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
         * Test Case: UT-REN-010 - Phiên thiếu người dùng hoặc nhân viên bị khóa -> AccessDeniedException | Loại: Abnormal (A) | Hàm: FN-REN-002
         * Tiền điều kiện: Phiên người dùng chưa đăng nhập (SecurityContext rỗng)
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [] (danh sách rỗng, customerId = 1); Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P1 (D1 = Sai)
         * Kết quả mong đợi: Dừng xử lý, không truy vấn khách hàng / không khóa phòng / không lưu (Lỗi từ chối quyền nhân viên lập phiếu)
         */
        @Test
        @DisplayName("UT-REN-010: Phiên thiếu người dùng hoặc nhân viên bị khóa -> AccessDeniedException")
        void utRen005_unauthenticatedOrInactiveEmployee() {
            SecurityContextHolder.clearContext();
            RentalReceiptCreateRequest req = createReq(1, List.of(), null);

            assertThrows(AccessDeniedException.class, () -> rentalReceiptService.create(req));
            verifyNoInteractions(customerRepository, rentalReceiptRepository);
        }


        /**
         * Test Case: UT-REN-011 - Khách hàng đại diện không tồn tại | Loại: Abnormal (A) | Hàm: FN-REN-002
         * Tiền điều kiện: Nhân viên id = 10 hoạt động; không tìm thấy khách hàng customerId = 99
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [] (danh sách rỗng, customerId = 99); Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P2 (D1 = Đúng, D2 = Sai)
         * Kết quả mong đợi: Dừng xử lý, không truy vấn khách hàng / không khóa phòng / không lưu (Lỗi không tìm thấy khách hàng)
         */
        @Test
        @DisplayName("UT-REN-011: Khách hàng đại diện không tồn tại")
        void utRen006_customerNotFound() {
            when(customerRepository.findById(99)).thenReturn(Optional.empty());
            RentalReceiptCreateRequest req = createReq(99, List.of(), null);

            assertThrows(ResourceNotFoundException.class, () -> rentalReceiptService.create(req));
            verifyNoInteractions(roomRepository, rentalReceiptRepository);
        }


        /**
         * Test Case: UT-REN-012 - Chi tiết mang mã phòng không tồn tại | Loại: Abnormal (A) | Hàm: FN-REN-002
         * Tiền điều kiện: Nhân viên id = 10 & khách hàng id = 1 hợp lệ; Phòng roomId = 999 không tồn tại trong kho dữ liệu
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [{roomId=999, guests=1, 2026-12-02 11:00 -> 2026-12-03 10:00, NGAY}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P3 (D4 = Sai, D10 = Đúng)
         * Kết quả mong đợi: Gom lỗi nghiệp vụ chi tiết phòng và không lưu phiếu (Lỗi nghiệp vụ chi tiết phiếu thuê không hợp lệ)
         */
        @Test
        @DisplayName("UT-REN-012: Chi tiết mang mã phòng không tồn tại")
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
         * Test Case: UT-REN-013 - Chọn trùng cùng một phòng hai lần trong phiếu thuê | Loại: Abnormal (A) | Hàm: FN-REN-002
         * Tiền điều kiện: Nhân viên id = 10 & khách hàng id = 1 hợp lệ
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [{roomId=1, guests=1, 11:00->13:00, GIO}, {roomId=1, guests=1, 14:00->16:00, GIO}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P4 (D4 = Đúng, D5 = Sai, D10 = Đúng)
         * Kết quả mong đợi: Gom lỗi nghiệp vụ chi tiết phòng và không lưu phiếu (Lỗi nghiệp vụ chi tiết phiếu thuê không hợp lệ)
         */
        @Test
        @DisplayName("UT-REN-013: Chọn trùng cùng một phòng hai lần trong phiếu thuê")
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
         * Test Case: UT-REN-014 - Phòng đang ở trạng thái bảo trì -> từ chối đặt | Loại: Abnormal (A) | Hàm: FN-REN-002
         * Tiền điều kiện: Nhân viên id = 10 & khách hàng id = 1 hợp lệ; Phòng id = 1 ("P101") đang ở trạng thái UNDER_MAINTENANCE
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [{roomId=1 (MAINTENANCE), guests=1, 11:00 -> 2026-12-03 10:00, NGAY}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P5 (D6 = Đúng, D10 = Đúng)
         * Kết quả mong đợi: Gom lỗi nghiệp vụ chi tiết phòng và không lưu phiếu (Lỗi nghiệp vụ chi tiết phiếu thuê không hợp lệ)
         */
        @Test
        @DisplayName("UT-REN-014: Phòng đang ở trạng thái bảo trì -> từ chối đặt")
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
         * Test Case: UT-REN-015 - Thời gian nhận bằng hoặc sau thời gian trả | Loại: Abnormal (A) | Hàm: FN-REN-002
         * Tiền điều kiện: Nhân viên id = 10 & khách hàng id = 1 hợp lệ
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [{roomId=1, guests=1, 2026-12-02 12:00 -> 2026-12-02 12:00, GIO}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P6 (D7 = Sai, D10 = Đúng)
         * Kết quả mong đợi: Gom lỗi nghiệp vụ chi tiết phòng và không lưu phiếu (Lỗi nghiệp vụ chi tiết phiếu thuê không hợp lệ)
         */
        @Test
        @DisplayName("UT-REN-015: Thời gian nhận bằng hoặc sau thời gian trả")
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
         * Test Case: UT-REN-016 - Biên sức chứa - Số khách = sức chứa tối đa + 1 | Loại: Boundary (B) | Hàm: FN-REN-002
         * Tiền điều kiện: Nhân viên id = 10 & khách hàng id = 1 hợp lệ
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [{roomId=1, guests=3 (biên > max 2), 11:00 -> 2026-12-03 10:00, NGAY}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P7 (D8 = Đúng, D10 = Đúng)
         * Kết quả mong đợi: Gom lỗi nghiệp vụ chi tiết phòng và không lưu phiếu (Lỗi nghiệp vụ chi tiết phiếu thuê không hợp lệ)
         */
        @Test
        @DisplayName("UT-REN-016: Biên sức chứa - Số khách = sức chứa tối đa + 1")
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
         * Test Case: UT-REN-017 - Đơn giá phòng theo phương thức chọn bằng 0 hoặc chưa cấu hình | Loại: Abnormal (A) | Hàm: FN-REN-002
         * Tiền điều kiện: Nhân viên id = 10 & khách hàng id = 1 hợp lệ; Phòng id = 1 ("P101") có giá 500.000/ngày, 0/giờ (chưa cấu hình giá giờ)
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [{roomId=1 (hourlyRate=0), guests=1, 11:00 -> 13:00, GIO}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P8 (D9 = Đúng, D10 = Đúng)
         * Kết quả mong đợi: Gom lỗi nghiệp vụ chi tiết phòng và không lưu phiếu (Lỗi nghiệp vụ chi tiết phiếu thuê không hợp lệ)
         */
        @Test
        @DisplayName("UT-REN-017: Đơn giá phòng theo phương thức chọn bằng 0 hoặc chưa cấu hình")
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
         * Test Case: UT-REN-018 - Phòng bị chồng lấn lịch đặt/lưu trú -> RoomUnavailableException | Loại: Abnormal (A) | Hàm: FN-REN-002
         * Tiền điều kiện: Nhân viên id = 10 & khách hàng id = 1 hợp lệ; Phòng id = 1 ("P101") đang có lịch đặt/lưu trú chồng lấn [2026-12-02 11:00, 2026-12-03 10:00)
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [{roomId=1, guests=1, 2026-12-02 11:00 -> 2026-12-03 10:00, NGAY}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P9 (D10 = Sai, D11 = Đúng)
         * Kết quả mong đợi: Không lưu phiếu thuê do phòng trùng lịch hoặc biến động giá (Lỗi phòng không còn khả dụng / trùng lịch đặt)
         */
        @Test
        @DisplayName("UT-REN-018: Phòng bị chồng lấn lịch đặt/lưu trú -> RoomUnavailableException")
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
         * Test Case: UT-REN-019 - Tổng tiền máy chủ tính khác tổng tiền dự kiến gửi kèm | Loại: Abnormal (A) | Hàm: FN-REN-002
         * Tiền điều kiện: Nhân viên id = 10 & khách hàng id = 1 hợp lệ; Phòng id = 1 ("P101") có đơn giá ngày = 600.000/ngày (cao hơn giá cũ 500.000)
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [{roomId=1, guests=1, 2026-12-02 11:00 -> 2026-12-03 10:00, NGAY}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): 500.000 (lệch giá máy chủ tính 600.000)
         * Đường đi Basis Path: P10 (D11 = Sai, D12 = Đúng)
         * Kết quả mong đợi: Không lưu phiếu thuê do phòng trùng lịch hoặc biến động giá (Lỗi biến động chi phí cần xác nhận lại)
         */
        @Test
        @DisplayName("UT-REN-019: Tổng tiền máy chủ tính khác tổng tiền dự kiến gửi kèm")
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
         * Test Case: UT-REN-020 - Kho dữ liệu báo chồng lấn đồng thời khi lưu (SQLState 23P01) | Loại: Abnormal (A) | Hàm: FN-REN-002
         * Tiền điều kiện: Nhân viên id = 10 & khách hàng id = 1 hợp lệ; Kho dữ liệu ném SQLState 23P01 (vi phạm loại trừ chồng lấn đồng thời) khi lưu
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [{roomId=1, guests=1, 2026-12-02 11:00 -> 2026-12-03 10:00, NGAY}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P11 (D12 = Sai, D13 = Đúng SQLState 23P01)
         * Kết quả mong đợi: Hoàn tác giao dịch toàn bộ phiếu thuê (Lỗi phòng không còn khả dụng / trùng lịch đặt)
         */
        @Test
        @DisplayName("UT-REN-020: Kho dữ liệu báo chồng lấn đồng thời khi lưu (SQLState 23P01)")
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
         * Test Case: UT-REN-021 - Kho dữ liệu báo vi phạm ràng buộc kiểm tra (SQLState 23514) | Loại: Abnormal (A) | Hàm: FN-REN-002
         * Tiền điều kiện: Nhân viên id = 10 & khách hàng id = 1 hợp lệ; Kho dữ liệu ném SQLState 23514 ("Vi phạm quy tắc ngày") khi lưu
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [{roomId=1, guests=1, 2026-12-02 11:00 -> 2026-12-03 10:00, NGAY}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P12 (D12 = Sai, D13 = Đúng SQLState 23514)
         * Kết quả mong đợi: Hoàn tác giao dịch toàn bộ phiếu thuê (Lỗi vi phạm ràng buộc dữ liệu ở kho lưu trữ)
         */
        @Test
        @DisplayName("UT-REN-021: Kho dữ liệu báo vi phạm ràng buộc kiểm tra (SQLState 23514)")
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
         * Test Case: UT-REN-022 - Tạo phiếu thuê 1 phòng hợp lệ (bỏ qua tổng tiền dự kiến) | Loại: Normal (N) | Hàm: FN-REN-002
         * Tiền điều kiện: Nhân viên id = 10 & khách hàng id = 1 hợp lệ
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [{roomId=1, guests=2, 2026-12-02 11:00 -> 2026-12-03 10:00, NGAY}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P13 (D12 = Sai, không gửi expectedTotalAmount)
         * Kết quả mong đợi: Tạo phiếu DA_XAC_NHAN, chi tiết RESERVED, tổng dự kiến 500.000 và đọc lại mã phiếu ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-022: Tạo phiếu thuê 1 phòng hợp lệ (bỏ qua tổng tiền dự kiến)")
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
         * Test Case: UT-REN-023 - Tạo phiếu gồm 2 phòng (1 thuê ngày, 1 thuê giờ) với tổng tiền khớp máy chủ | Loại: Normal (N) | Hàm: FN-REN-002
         * Tiền điều kiện: Nhân viên id = 10 & khách hàng id = 1 hợp lệ
         * Dữ liệu đầu vào: Chi tiết phòng trong phiếu thuê (mốc 2026-12-02 10:00:00): [{roomId=1, guests=1, 11:00->2026-12-03 10:00, NGAY}, {roomId=2, guests=1, 11:00->13:00, GIO}]; Tổng tiền dự kiến xác nhận (expectedTotalAmount): 800.000 (khớp 500.000 + 300.000)
         * Đường đi Basis Path: P14 (nhiều phòng, tổng tiền khớp)
         * Kết quả mong đợi: Lưu nguyên tử 2 chi tiết (NGAY 500.000 + GIO 300.000); trả về tổng tiền = 800.000 ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-023: Tạo phiếu gồm 2 phòng (1 thuê ngày, 1 thuê giờ) với tổng tiền khớp máy chủ")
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
         * Test Case: UT-REN-024 - Chi tiết đặt phòng không thuộc mã phiếu thuê yêu cầu | Loại: Abnormal (A) | Hàm: FN-REN-003
         * Tiền điều kiện: Chi tiết id = 100 thuộc phiếu số 2 nhưng gọi hủy dưới mã phiếu số 1
         * Dữ liệu đầu vào: Lý do hủy chi tiết: "Khách đổi lịch"
         * Đường đi Basis Path: P1 (D1 = Sai)
         * Kết quả mong đợi: Không khóa bản ghi và không lưu (Lỗi không tìm thấy phiếu thuê hoặc chi tiết)
         */
        @Test
        @DisplayName("UT-REN-024: Chi tiết đặt phòng không thuộc mã phiếu thuê yêu cầu")
        void utRen019_detailBelongsToDifferentReceipt() {
            when(bookingDetailRepository.findReceiptIdById(100)).thenReturn(Optional.of(2));

            assertThrows(ResourceNotFoundException.class,
                    () -> rentalReceiptService.cancelDetail(1, 100, reasonReq("Khách đổi lịch")));
            verifyNoInteractions(roomRepository, rentalReceiptRepository);
        }


        /**
         * Test Case: UT-REN-025 - Không tìm thấy phiếu thuê khi khóa bản ghi | Loại: Abnormal (A) | Hàm: FN-REN-003
         * Tiền điều kiện: Chi tiết id = 100 thuộc phiếu số 1 nhưng không tìm thấy phiếu khi khóa bản ghi
         * Dữ liệu đầu vào: Lý do hủy chi tiết: "Khách hủy"
         * Đường đi Basis Path: P2 (D1 = Đúng, D2 = Sai)
         * Kết quả mong đợi: Dừng xử lý, giữ nguyên trạng thái chi tiết và phiếu (Lỗi không tìm thấy phiếu thuê hoặc chi tiết)
         */
        @Test
        @DisplayName("UT-REN-025: Không tìm thấy phiếu thuê khi khóa bản ghi")
        void utRen020_receiptNotFoundOnLock() {
            when(bookingDetailRepository.findReceiptIdById(100)).thenReturn(Optional.of(1));
            when(bookingDetailRepository.findRoomIdById(100)).thenReturn(Optional.of(5));
            when(rentalReceiptRepository.findByIdForUpdate(1)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () -> rentalReceiptService.cancelDetail(1, 100, reasonReq("Khách hủy")));
            verify(bookingDetailRepository, never()).saveAndFlush(any());
        }


        /**
         * Test Case: UT-REN-026 - Chi tiết không ở trạng thái RESERVED -> từ chối hủy | Loại: Abnormal (A) | Hàm: FN-REN-003
         * Tiền điều kiện: Phiếu DANG_LUU_TRU có chi tiết id = 100 ("P201") đang ở CHECKED_IN
         * Dữ liệu đầu vào: Lý do hủy chi tiết: "Khách hủy"
         * Đường đi Basis Path: P3 (D2 = Đúng, D3 = Sai)
         * Kết quả mong đợi: Dừng xử lý, giữ nguyên trạng thái chi tiết và phiếu (Lỗi chi tiết không hợp lệ hoặc đã được xử lý)
         */
        @Test
        @DisplayName("UT-REN-026: Chi tiết không ở trạng thái RESERVED -> từ chối hủy")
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
         * Test Case: UT-REN-027 - Hủy 1 chi tiết RESERVED khi phiếu còn chi tiết CHECKED_IN -> phiếu giữ DANG_LUU_TRU | Loại: Normal (N) | Hàm: FN-REN-003
         * Tiền điều kiện: Phiếu DANG_LUU_TRU có id = 100 (RESERVED) và id = 101 (CHECKED_IN)
         * Dữ liệu đầu vào: Lý do hủy chi tiết: "  Khách bận việc  "
         * Đường đi Basis Path: P4 (D3 = Đúng, D4 = Đúng)
         * Kết quả mong đợi: Chi tiết id = 100 -> CANCELLED (lý do cắt thành "Khách bận việc"); phiếu giữ DANG_LUU_TRU ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-027: Hủy 1 chi tiết RESERVED khi phiếu còn chi tiết CHECKED_IN -> phiếu giữ DANG_LUU_TRU")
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
         * Test Case: UT-REN-028 - Hủy 1 trong 2 chi tiết RESERVED -> phiếu giữ DA_XAC_NHAN | Loại: Normal (N) | Hàm: FN-REN-003
         * Tiền điều kiện: Phiếu DA_XAC_NHAN có id = 100 (RESERVED) và id = 101 (RESERVED)
         * Dữ liệu đầu vào: Lý do hủy chi tiết: "Đổi kế hoạch"
         * Đường đi Basis Path: P5 (D4 = Sai, D5 = Đúng)
         * Kết quả mong đợi: Chi tiết id = 100 -> CANCELLED; phiếu giữ nguyên DA_XAC_NHAN ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-028: Hủy 1 trong 2 chi tiết RESERVED -> phiếu giữ DA_XAC_NHAN")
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
         * Test Case: UT-REN-029 - Hủy chi tiết RESERVED khi chi tiết còn lại đã CHECKED_OUT -> phiếu DA_TRA_PHONG | Loại: Normal (N) | Hàm: FN-REN-003
         * Tiền điều kiện: Phiếu DA_XAC_NHAN có id = 100 (RESERVED) và id = 101 (CHECKED_OUT)
         * Dữ liệu đầu vào: Lý do hủy chi tiết: "Không dùng thêm"
         * Đường đi Basis Path: P6 (D4 = Sai, D5 = Sai, D6 = Đúng)
         * Kết quả mong đợi: Chi tiết id = 100 -> CANCELLED; phiếu tự động chuyển sang DA_TRA_PHONG ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-029: Hủy chi tiết RESERVED khi chi tiết còn lại đã CHECKED_OUT -> phiếu DA_TRA_PHONG")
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
         * Test Case: UT-REN-030 - Hủy chi tiết RESERVED cuối cùng -> phiếu chuyển sang DA_HUY | Loại: Normal (N) | Hàm: FN-REN-003
         * Tiền điều kiện: Phiếu DA_XAC_NHAN chỉ còn chi tiết cuối cùng id = 100 (RESERVED)
         * Dữ liệu đầu vào: Lý do hủy chi tiết: "Hủy toàn bộ"
         * Đường đi Basis Path: P7 (D4..D6 = Sai)
         * Kết quả mong đợi: Chi tiết id = 100 -> CANCELLED; phiếu chuyển sang DA_HUY kèm lý do "Hủy toàn bộ" ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-030: Hủy chi tiết RESERVED cuối cùng -> phiếu chuyển sang DA_HUY")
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
         * Test Case: UT-REN-031 - Lỗi ràng buộc DB khi lưu cập nhật hủy chi tiết (SQLState 23514) | Loại: Abnormal (A) | Hàm: FN-REN-003
         * Tiền điều kiện: Phiếu DA_XAC_NHAN có id = 100 (RESERVED); lưu DB ném SQLState 23514 ("Lý do không hợp lệ")
         * Dữ liệu đầu vào: Lý do hủy chi tiết: "Lý do"
         * Đường đi Basis Path: P8 (D3 = Đúng, D7 = Đúng)
         * Kết quả mong đợi: Hoàn tác giao dịch hủy chi tiết (Lỗi vi phạm ràng buộc dữ liệu khi lưu)
         */
        @Test
        @DisplayName("UT-REN-031: Lỗi ràng buộc DB khi lưu cập nhật hủy chi tiết (SQLState 23514)")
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
         * Test Case: UT-REN-032 - Mã phiếu thuê không tồn tại | Loại: Abnormal (A) | Hàm: FN-REN-004
         * Tiền điều kiện: Mã phiếu thuê receiptId = 99 không tồn tại trong hệ thống
         * Dữ liệu đầu vào: Lý do hủy toàn bộ phiếu: "Hủy"
         * Đường đi Basis Path: P1 (D1 = Sai)
         * Kết quả mong đợi: Không khóa phòng và không lưu (Lỗi không tìm thấy phiếu thuê)
         */
        @Test
        @DisplayName("UT-REN-032: Mã phiếu thuê không tồn tại")
        void utRen027_receiptNotFound() {
            when(bookingDetailRepository.findRoomIdsByReceiptId(99)).thenReturn(List.of());

            assertThrows(ResourceNotFoundException.class,
                    () -> rentalReceiptService.cancelReceipt(99, reasonReq("Hủy")));
            verifyNoInteractions(roomRepository, rentalReceiptRepository);
        }


        /**
         * Test Case: UT-REN-033 - Phiếu đã có phòng CHECKED_IN -> từ chối hủy toàn bộ | Loại: Abnormal (A) | Hàm: FN-REN-004
         * Tiền điều kiện: Phiếu id = 1 (DANG_LUU_TRU) có id = 100 (RESERVED) và id = 101 (CHECKED_IN)
         * Dữ liệu đầu vào: Lý do hủy toàn bộ phiếu: "Hủy"
         * Đường đi Basis Path: P2 (D1 = Đúng, D2 = Sai)
         * Kết quả mong đợi: Không thay đổi trạng thái phiếu hoặc bất kỳ chi tiết nào (Lỗi phiếu thuê không đủ điều kiện hủy toàn bộ)
         */
        @Test
        @DisplayName("UT-REN-033: Phiếu đã có phòng CHECKED_IN -> từ chối hủy toàn bộ")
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
         * Test Case: UT-REN-034 - Hủy toàn bộ phiếu DA_XAC_NHAN gồm 2 chi tiết RESERVED | Loại: Normal (N) | Hàm: FN-REN-004
         * Tiền điều kiện: Phiếu id = 1 (DA_XAC_NHAN) gồm 2 chi tiết id = 100, id = 101 đều đang RESERVED
         * Dữ liệu đầu vào: Lý do hủy toàn bộ phiếu: "  Đoàn hủy lịch  "
         * Đường đi Basis Path: P3 (D2 = Đúng, mọi chi tiết RESERVED)
         * Kết quả mong đợi: Chuyển cả id = 100, id = 101 sang CANCELLED, phiếu sang DA_HUY (lý do "Đoàn hủy lịch") ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-034: Hủy toàn bộ phiếu DA_XAC_NHAN gồm 2 chi tiết RESERVED")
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
         * Test Case: UT-REN-035 - Chi tiết đã hủy trước giữ nguyên lịch sử hủy cũ; chi tiết RESERVED chuyển CANCELLED | Loại: Normal (N) | Hàm: FN-REN-004
         * Tiền điều kiện: Phiếu id = 1 (DA_XAC_NHAN) gồm id = 100 đã CANCELLED từ 2026-12-01 10:00 và id = 101 (RESERVED)
         * Dữ liệu đầu vào: Lý do hủy toàn bộ phiếu: "Hủy"
         * Đường đi Basis Path: P4 (có chi tiết đã CANCELLED trước đó)
         * Kết quả mong đợi: Giữ nguyên thời điểm/lý do hủy cũ (2026-12-01 10:00) của id = 100; chỉ hủy id = 101 còn lại ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-035: Chi tiết đã hủy trước giữ nguyên lịch sử hủy cũ; chi tiết RESERVED chuyển CANCELLED")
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
         * Test Case: UT-REN-036 - Lỗi ràng buộc DB khi lưu hủy toàn bộ phiếu (SQLState 23514) | Loại: Abnormal (A) | Hàm: FN-REN-004
         * Tiền điều kiện: Phiếu id = 1 (DA_XAC_NHAN) có id = 100 (RESERVED); DB ném SQLState 23514 ("Vi phạm hủy")
         * Dữ liệu đầu vào: Lý do hủy toàn bộ phiếu: "Hủy"
         * Đường đi Basis Path: P5 (D5 = Đúng)
         * Kết quả mong đợi: Hoàn tác toàn bộ giao dịch hủy phiếu (Lỗi vi phạm ràng buộc dữ liệu khi lưu)
         */
        @Test
        @DisplayName("UT-REN-036: Lỗi ràng buộc DB khi lưu hủy toàn bộ phiếu (SQLState 23514)")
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
         * Test Case: UT-REN-037 - Biên D2 - Phiếu đã ở trạng thái DA_HUY hoặc DA_TRA_PHONG | Loại: Boundary (B) | Hàm: FN-REN-004
         * Tiền điều kiện: Biên trạng thái phiếu: Phiếu id = 1 đã ở trạng thái DA_HUY trước đó
         * Dữ liệu đầu vào: Lý do hủy toàn bộ phiếu: "Hủy lại"
         * Đường đi Basis Path: P6 (Biên D2: phiếu đã DA_HUY hoặc DA_TRA_PHONG)
         * Kết quả mong đợi: Không thay đổi trạng thái phiếu hoặc bất kỳ chi tiết nào (Lỗi phiếu thuê không đủ điều kiện hủy toàn bộ)
         */
        @Test
        @DisplayName("UT-REN-037: Biên D2 - Phiếu đã ở trạng thái DA_HUY hoặc DA_TRA_PHONG")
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
         * Test Case: UT-REN-038 - Chi tiết đặt phòng không tồn tại | Loại: Abnormal (A) | Hàm: FN-REN-005
         * Tiền điều kiện: Chi tiết bookingDetailId = 999 không tồn tại
         * Dữ liệu đầu vào: Số khách thực tế nhận phòng (actualGuests): 2 (hợp lệ <= sức chứa tối đa 2)
         * Đường đi Basis Path: P1 (D1 = Sai)
         * Kết quả mong đợi: Không khóa phòng và không lưu (Lỗi không tìm thấy chi tiết đặt phòng)
         */
        @Test
        @DisplayName("UT-REN-038: Chi tiết đặt phòng không tồn tại")
        void utRen033_detailNotFound() {
            when(bookingDetailRepository.findRoomIdById(999)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () -> stayService.checkIn(999, checkInReq(2)));
            verifyNoInteractions(roomRepository, rentalReceiptRepository);
        }


        /**
         * Test Case: UT-REN-039 - Chi tiết không ở trạng thái RESERVED | Loại: Abnormal (A) | Hàm: FN-REN-005
         * Tiền điều kiện: Chi tiết id = 100 ("P201") đang ở trạng thái CHECKED_IN
         * Dữ liệu đầu vào: Số khách thực tế nhận phòng (actualGuests): 2 (hợp lệ <= sức chứa tối đa 2)
         * Đường đi Basis Path: P2 (D1 = Đúng, D2 = Sai)
         * Kết quả mong đợi: Dừng xử lý, không lưu thay đổi trạng thái (Lỗi điều kiện nhận phòng không hợp lệ (trạng thái/giờ/phòng/sức chứa))
         */
        @Test
        @DisplayName("UT-REN-039: Chi tiết không ở trạng thái RESERVED")
        void utRen034_notReserved() {
            stubLockAndDetail(BookingStatus.CHECKED_IN, RoomStatus.AVAILABLE, FIXED_NOW, 2);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> stayService.checkIn(100, checkInReq(2)));

            assertEquals("Chi tiết đặt phòng không hợp lệ hoặc đã được xử lý.", ex.getMessage());
            verify(bookingDetailRepository, never()).saveAndFlush(any());
        }


        /**
         * Test Case: UT-REN-040 - Biên thời gian - Hiện tại sớm hơn giờ nhận dự kiến 1 giây | Loại: Boundary (B) | Hàm: FN-REN-005
         * Tiền điều kiện: Chi tiết id = 100 (RESERVED), checkInAt = 2026-12-02 10:00:01 (sớm hơn hiện tại đúng 1 giây)
         * Dữ liệu đầu vào: Số khách thực tế nhận phòng (actualGuests): 2 (hợp lệ <= sức chứa tối đa 2)
         * Đường đi Basis Path: P3 (D2 = Đúng, D3 = Đúng)
         * Kết quả mong đợi: Dừng xử lý, không lưu thay đổi trạng thái (Lỗi điều kiện nhận phòng không hợp lệ (trạng thái/giờ/phòng/sức chứa))
         */
        @Test
        @DisplayName("UT-REN-040: Biên thời gian - Hiện tại sớm hơn giờ nhận dự kiến 1 giây")
        void utRen035_oneSecondTooEarly() {
            stubLockAndDetail(BookingStatus.RESERVED, RoomStatus.AVAILABLE, FIXED_NOW.plusSeconds(1), 2);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> stayService.checkIn(100, checkInReq(2)));

            assertEquals("Chưa đến thời gian nhận phòng.", ex.getMessage());
            verify(bookingDetailRepository, never()).saveAndFlush(any());
        }


        /**
         * Test Case: UT-REN-041 - Phòng đang ở trạng thái bảo trì | Loại: Abnormal (A) | Hàm: FN-REN-005
         * Tiền điều kiện: Chi tiết id = 100 (RESERVED, checkInAt = 10:00:00), phòng "P201" đang UNDER_MAINTENANCE
         * Dữ liệu đầu vào: Số khách thực tế nhận phòng (actualGuests): 2 (hợp lệ <= sức chứa tối đa 2)
         * Đường đi Basis Path: P4 (D3 = Sai, D4 = Đúng)
         * Kết quả mong đợi: Dừng xử lý, không lưu thay đổi trạng thái (Lỗi điều kiện nhận phòng không hợp lệ (trạng thái/giờ/phòng/sức chứa))
         */
        @Test
        @DisplayName("UT-REN-041: Phòng đang ở trạng thái bảo trì")
        void utRen036_roomUnderMaintenance() {
            stubLockAndDetail(BookingStatus.RESERVED, RoomStatus.UNDER_MAINTENANCE, FIXED_NOW, 2);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> stayService.checkIn(100, checkInReq(2)));

            assertTrue(ex.getMessage().contains("đang bảo trì nên không thể tiếp nhận khách"));
            verify(bookingDetailRepository, never()).saveAndFlush(any());
        }


        /**
         * Test Case: UT-REN-042 - Phòng đang ở trạng thái dọn dẹp | Loại: Abnormal (A) | Hàm: FN-REN-005
         * Tiền điều kiện: Chi tiết id = 100 (RESERVED, checkInAt = 10:00:00), phòng "P201" đang CLEANING
         * Dữ liệu đầu vào: Số khách thực tế nhận phòng (actualGuests): 2 (hợp lệ <= sức chứa tối đa 2)
         * Đường đi Basis Path: P5 (D4 = Sai, D5 = Đúng)
         * Kết quả mong đợi: Dừng xử lý, không lưu thay đổi trạng thái (Lỗi điều kiện nhận phòng không hợp lệ (trạng thái/giờ/phòng/sức chứa))
         */
        @Test
        @DisplayName("UT-REN-042: Phòng đang ở trạng thái dọn dẹp")
        void utRen037_roomCleaning() {
            stubLockAndDetail(BookingStatus.RESERVED, RoomStatus.CLEANING, FIXED_NOW, 2);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> stayService.checkIn(100, checkInReq(2)));

            assertTrue(ex.getMessage().contains("đang dọn dẹp nên không thể tiếp nhận khách"));
            verify(bookingDetailRepository, never()).saveAndFlush(any());
        }


        /**
         * Test Case: UT-REN-043 - Phòng đang có lượt lưu trú khác chưa trả | Loại: Abnormal (A) | Hàm: FN-REN-005
         * Tiền điều kiện: Chi tiết id = 100 (RESERVED, checkInAt = 10:00:00), "P201" AVAILABLE nhưng đang có lượt CHECKED_IN khác
         * Dữ liệu đầu vào: Số khách thực tế nhận phòng (actualGuests): 2 (hợp lệ <= sức chứa tối đa 2)
         * Đường đi Basis Path: P6 (D5 = Sai, D6 = Đúng)
         * Kết quả mong đợi: Dừng xử lý, không lưu thay đổi trạng thái (Lỗi điều kiện nhận phòng không hợp lệ (trạng thái/giờ/phòng/sức chứa))
         */
        @Test
        @DisplayName("UT-REN-043: Phòng đang có lượt lưu trú khác chưa trả")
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
         * Test Case: UT-REN-044 - Biên sức chứa - Số khách thực tế = sức chứa tối đa + 1 | Loại: Boundary (B) | Hàm: FN-REN-005
         * Tiền điều kiện: Chi tiết id = 100 (RESERVED, checkInAt = 10:00:00), phòng "P201" AVAILABLE, không có lượt ở khác
         * Dữ liệu đầu vào: Số khách thực tế nhận phòng (actualGuests): 3 (biên vượt sức chứa tối đa = 2)
         * Đường đi Basis Path: P7 (D6 = Sai, D7 = Đúng)
         * Kết quả mong đợi: Dừng xử lý, không lưu thay đổi trạng thái (Lỗi điều kiện nhận phòng không hợp lệ (trạng thái/giờ/phòng/sức chứa))
         */
        @Test
        @DisplayName("UT-REN-044: Biên sức chứa - Số khách thực tế = sức chứa tối đa + 1")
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
         * Test Case: UT-REN-045 - Vi phạm chỉ mục duy nhất đồng thời khi lưu nhận phòng (SQLState 23505) | Loại: Abnormal (A) | Hàm: FN-REN-005
         * Tiền điều kiện: Chi tiết id = 100 (RESERVED, checkInAt = 10:00:00), "P201" AVAILABLE; DB ném SQLState 23505 (uq_room_active_stay)
         * Dữ liệu đầu vào: Số khách thực tế nhận phòng (actualGuests): 2 (hợp lệ <= sức chứa tối đa 2)
         * Đường đi Basis Path: P8 (D7 = Sai, D8 = Đúng)
         * Kết quả mong đợi: Hoàn tác giao dịch nhận phòng (Lỗi xung đột cập nhật đồng thời từ kho dữ liệu)
         */
        @Test
        @DisplayName("UT-REN-045: Vi phạm chỉ mục duy nhất đồng thời khi lưu nhận phòng (SQLState 23505)")
        void utRen040_concurrentCheckIn23505() {
            stubLockAndDetail(BookingStatus.RESERVED, RoomStatus.AVAILABLE, FIXED_NOW, 2);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(5, BookingStatus.CHECKED_IN)).thenReturn(false);
            when(bookingDetailRepository.saveAndFlush(any())).thenThrow(
                    new DataIntegrityViolationException("dup", new SQLException("uq_room_active_stay", "23505")));

            assertThrows(ConcurrentUpdateException.class,
                    () -> stayService.checkIn(100, checkInReq(2)));
        }


        /**
         * Test Case: UT-REN-046 - Nhận phòng thành công đúng giờ hẹn với số khách hợp lệ | Loại: Normal (N) | Hàm: FN-REN-005
         * Tiền điều kiện: Chi tiết id = 100 (RESERVED, checkInAt = 10:00:00), phòng "P201" AVAILABLE, không có lượt ở khác
         * Dữ liệu đầu vào: Số khách thực tế nhận phòng (actualGuests): 2 (hợp lệ <= sức chứa tối đa 2)
         * Đường đi Basis Path: P9 (D2 = Đúng, D3..D8 = Sai)
         * Kết quả mong đợi: Ghi actualCheckIn = 2026-12-02 10:00:00; chi tiết -> CHECKED_IN; phiếu -> DANG_LUU_TRU; lưu một lần ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-046: Nhận phòng thành công đúng giờ hẹn với số khách hợp lệ")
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
         * Test Case: UT-REN-047 - Chi tiết lưu trú không tồn tại | Loại: Abnormal (A) | Hàm: FN-REN-006
         * Tiền điều kiện: Chi tiết lưu trú bookingDetailId = 999 không tồn tại
         * Dữ liệu đầu vào: Tổng tiền dự kiến lễ tân xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P1 (D1 = Sai)
         * Kết quả mong đợi: Không tạo hóa đơn và không lưu (Lỗi không tìm thấy hoặc không đủ điều kiện trả phòng)
         */
        @Test
        @DisplayName("UT-REN-047: Chi tiết lưu trú không tồn tại")
        void utRen042_detailNotFound() {
            when(bookingDetailRepository.findRoomIdById(999)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> stayService.checkOut(999, checkOutReq(null)));

            assertEquals("Lượt lưu trú không hợp lệ hoặc đã được trả phòng.", ex.getMessage());
            verifyNoInteractions(invoiceRepository);
        }


        /**
         * Test Case: UT-REN-048 - Chi tiết đã có hóa đơn gắn kèm (chặn trả 2 lần) | Loại: Abnormal (A) | Hàm: FN-REN-006
         * Tiền điều kiện: Chi tiết id = 100 (actualCheckIn = 2026-12-01 10:00) đã có hóa đơn gắn kèm
         * Dữ liệu đầu vào: Tổng tiền dự kiến lễ tân xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P2 (D1 = Đúng, D2 = Sai)
         * Kết quả mong đợi: Không tạo hóa đơn và không lưu (Lỗi không tìm thấy hoặc không đủ điều kiện trả phòng)
         */
        @Test
        @DisplayName("UT-REN-048: Chi tiết đã có hóa đơn gắn kèm (chặn trả 2 lần)")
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
         * Test Case: UT-REN-049 - Thời điểm trả phòng thực tế <= giờ nhận thực tế | Loại: Abnormal (A) | Hàm: FN-REN-006
         * Tiền điều kiện: Chi tiết id = 100 (CHECKED_IN) có actualCheckIn = 2026-12-02 10:00:00 (bằng giờ trả máy chủ)
         * Dữ liệu đầu vào: Tổng tiền dự kiến lễ tân xác nhận (expectedTotalAmount): null (không gửi)
         * Đường đi Basis Path: P3 (D2 = Đúng, D3 = Sai)
         * Kết quả mong đợi: Không tạo hóa đơn và không lưu (Lỗi thời gian trả phòng không hợp lệ)
         */
        @Test
        @DisplayName("UT-REN-049: Thời điểm trả phòng thực tế <= giờ nhận thực tế")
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
         * Test Case: UT-REN-050 - Tổng tiền dự kiến lệch với máy chủ -> CheckOutAmountChangedException | Loại: Abnormal (A) | Hàm: FN-REN-006
         * Tiền điều kiện: Chi tiết id = 100 (actualCheckIn = 2026-12-01 10:00); phát sinh 2 x Nước suối = 30.000 (tổng 530.000)
         * Dữ liệu đầu vào: Tổng tiền dự kiến lễ tân xác nhận (expectedTotalAmount): 500.000 (lệch với máy chủ 530.000)
         * Đường đi Basis Path: P4 (D3 = Đúng, D4 = Đúng)
         * Kết quả mong đợi: Không tạo hóa đơn và không lưu (Lỗi biến động chi phí cần xác nhận lại)
         */
        @Test
        @DisplayName("UT-REN-050: Tổng tiền dự kiến lệch với máy chủ -> CheckOutAmountChangedException")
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
         * Test Case: UT-REN-051 - Phiên người dùng không gắn nhân viên đang hoạt động | Loại: Abnormal (A) | Hàm: FN-REN-006
         * Tiền điều kiện: Chi tiết id = 100 (actualCheckIn = 2026-12-01 10:00); phiên thiếu nhân viên id = 10 hoạt động
         * Dữ liệu đầu vào: Tổng tiền dự kiến lễ tân xác nhận (expectedTotalAmount): 500.000 (khớp máy chủ)
         * Đường đi Basis Path: P5 (D4 = Sai, D5 = Sai)
         * Kết quả mong đợi: Không tạo hóa đơn và không lưu (Lỗi từ chối quyền nhân viên thực hiện)
         */
        @Test
        @DisplayName("UT-REN-051: Phiên người dùng không gắn nhân viên đang hoạt động")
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
         * Test Case: UT-REN-052 - Trả 1 phòng có dịch vụ khi phiếu còn phòng khác CHECKED_IN -> phiếu giữ DANG_LUU_TRU | Loại: Normal (N) | Hàm: FN-REN-006
         * Tiền điều kiện: Phiếu có 2 phòng CHECKED_IN; id = 100 có 2 dòng DV (20.000 + 30.000 = 50.000, tổng 550.000)
         * Dữ liệu đầu vào: Tổng tiền dự kiến lễ tân xác nhận (expectedTotalAmount): 550.000 (khớp 500.000 + 50.000 dịch vụ)
         * Đường đi Basis Path: P6 (D5 = Đúng, D6 = Đúng)
         * Kết quả mong đợi: Phòng -> CLEANING; lập hóa đơn UNPAID (550.000); phiếu giữ DANG_LUU_TRU ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-052: Trả 1 phòng có dịch vụ khi phiếu còn phòng khác CHECKED_IN -> phiếu giữ DANG_LUU_TRU")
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
         * Test Case: UT-REN-053 - Trả phòng đang ở khi phiếu còn phòng RESERVED -> phiếu về DA_XAC_NHAN | Loại: Normal (N) | Hàm: FN-REN-006
         * Tiền điều kiện: Phiếu có id = 100 (CHECKED_IN) và id = 101 (RESERVED), không dịch vụ (tổng 500.000)
         * Dữ liệu đầu vào: Tổng tiền dự kiến lễ tân xác nhận (expectedTotalAmount): 500.000 (khớp máy chủ)
         * Đường đi Basis Path: P7 (D6 = Sai, D7 = Đúng)
         * Kết quả mong đợi: Chi tiết -> CHECKED_OUT; phòng -> CLEANING; phiếu chuyển về DA_XAC_NHAN ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-053: Trả phòng đang ở khi phiếu còn phòng RESERVED -> phiếu về DA_XAC_NHAN")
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
         * Test Case: UT-REN-054 - Trả phòng cuối cùng không dịch vụ -> phiếu DA_TRA_PHONG | Loại: Normal (N) | Hàm: FN-REN-006
         * Tiền điều kiện: Phòng cuối cùng id = 100 (CHECKED_IN), các phòng khác CHECKED_OUT, không dịch vụ (tổng 500.000)
         * Dữ liệu đầu vào: Tổng tiền dự kiến lễ tân xác nhận (expectedTotalAmount): 500.000 (khớp máy chủ)
         * Đường đi Basis Path: P8 (D6 = Sai, D7 = Sai)
         * Kết quả mong đợi: Tiền dịch vụ = 0; lập hóa đơn UNPAID (500.000); phiếu chuyển sang DA_TRA_PHONG ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REN-054: Trả phòng cuối cùng không dịch vụ -> phiếu DA_TRA_PHONG")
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
         * Test Case: UT-REN-055 - Vi phạm chỉ mục duy nhất hóa đơn đồng thời (SQLState 23505) | Loại: Abnormal (A) | Hàm: FN-REN-006
         * Tiền điều kiện: Phòng cuối cùng id = 100 (500.000); DB ném SQLState 23505 (uq_invoice_booking_detail)
         * Dữ liệu đầu vào: Tổng tiền dự kiến lễ tân xác nhận (expectedTotalAmount): 500.000 (khớp máy chủ)
         * Đường đi Basis Path: P9 (D5 = Đúng, D8 = Đúng)
         * Kết quả mong đợi: Hoàn tác toàn bộ thay đổi trạng thái phòng, chi tiết và hóa đơn (Lỗi xung đột lập hóa đơn đồng thời)
         */
        @Test
        @DisplayName("UT-REN-055: Vi phạm chỉ mục duy nhất hóa đơn đồng thời (SQLState 23505)")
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
