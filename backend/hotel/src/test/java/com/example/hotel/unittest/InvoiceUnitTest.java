package com.example.hotel.unittest;

import com.example.hotel.Enums.InvoiceStatus;
import com.example.hotel.Enums.PaymentMethod;
import com.example.hotel.Enums.PricingMethod;
import com.example.hotel.Enums.Role;
import com.example.hotel.exception.ConcurrentUpdateException;
import com.example.hotel.exception.ResourceNotFoundException;
import com.example.hotel.models.dto.request.PayInvoiceRequest;
import com.example.hotel.models.dto.response.InvoiceDetailResponse;
import com.example.hotel.models.entities.accounts;
import com.example.hotel.models.entities.booking_details;
import com.example.hotel.models.entities.customers;
import com.example.hotel.models.entities.employees;
import com.example.hotel.models.entities.invoices;
import com.example.hotel.models.entities.rental_receipts;
import com.example.hotel.models.entities.room_types;
import com.example.hotel.models.entities.rooms;
import com.example.hotel.repositorys.EmployeeRepository;
import com.example.hotel.repositorys.InvoiceRepository;
import com.example.hotel.repositorys.ServiceUsageRepository;
import com.example.hotel.security.CustomUserDetails;
import com.example.hotel.services.impl.InvoiceService;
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
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Bộ Unit Test phân hệ Quản lý và Thanh toán Hóa đơn (INV).
 * Ánh xạ 1-1 từ Lab2_V2.xls (sheet FN-INV-001) và TestDesignSpecification_V2.docx.
 * Tổng số test case: 4 (UT-INV-001 đến UT-INV-004).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("INV - Unit Test Phân hệ Quản lý và Thanh toán Hóa đơn")
class InvoiceUnitTest {

    static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    static final LocalDateTime FIXED_NOW = LocalDateTime.of(2026, 12, 2, 11, 30, 0);

    @Mock InvoiceRepository invoiceRepository;
    @Mock ServiceUsageRepository serviceUsageRepository;
    @Mock EmployeeRepository employeeRepository;

    @Spy Clock clock = Clock.fixed(FIXED_NOW.atZone(ZONE).toInstant(), ZONE);

    @InjectMocks InvoiceService invoiceService;

    employees cashier;

    @BeforeEach
    void setUp() {
        cashier = new employees();
        cashier.setEmployeeId(20);
        cashier.setFullName("Thu ngân Hoa");
        cashier.setPosition("RECEPTIONIST");
        cashier.setIsActive(true);

        accounts acc = new accounts();
        acc.setAccountId(20);
        acc.setUsername("thungan01");
        acc.setPasswordHash("H");
        acc.setRole(Role.RECEPTIONIST);
        acc.setIsActive(true);
        acc.setEmployee(cashier);

        CustomUserDetails principal = new CustomUserDetails(acc);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));

        lenient().when(employeeRepository.findById(20)).thenReturn(Optional.of(cashier));
    }

    @AfterEach
    void clearSec() {
        SecurityContextHolder.clearContext();
    }

    private invoices buildInvoice(Integer id, InvoiceStatus status) {
        room_types rt = new room_types();
        rt.setRoomTypeName("Deluxe");

        rooms room = new rooms();
        room.setRoomId(5);
        room.setRoomCode("P301");
        room.setRoomTypes(rt);

        customers customer = new customers();
        customer.setFullName("Lê Văn C");
        customer.setPhone("0901234567");
        customer.setCitizenId("079012345678");
        customer.setNationality("Việt Nam");

        rental_receipts receipt = new rental_receipts();
        receipt.setRentalReceiptId(10);
        receipt.setReceiptCode("PT-010");
        receipt.setCustomer(customer);

        booking_details detail = new booking_details();
        detail.setBookingDetailId(100);
        detail.setRoom(room);
        detail.setActualNumberOfGuests(2);
        detail.setActualCheckInAt(FIXED_NOW.minusDays(1));
        detail.setActualCheckOutAt(FIXED_NOW.minusMinutes(30));

        invoices inv = new invoices();
        inv.setInvoiceId(id);
        inv.setInvoiceCode("HD-001");
        inv.setInvoiceStatus(status);
        inv.setIssuedAt(FIXED_NOW.minusMinutes(30));
        inv.setEmployee(cashier);
        inv.setRentalReceipt(receipt);
        inv.setBookingDetail(detail);
        inv.setPricingMethod(PricingMethod.NGAY);
        inv.setUnitPrice(new BigDecimal("800000"));
        inv.setBilledUnits(1);
        inv.setRoomAmount(new BigDecimal("800000"));
        inv.setServiceAmount(BigDecimal.ZERO);
        inv.setTotalAmount(new BigDecimal("800000"));
        return inv;
    }

    private PayInvoiceRequest payReq(PaymentMethod method) {
        PayInvoiceRequest r = new PayInvoiceRequest();
        r.setPaymentMethod(method);
        return r;
    }

    @Nested
    @DisplayName("FN-INV-001: Xác nhận thanh toán hóa đơn (UC-INV-003, V(G)=4)")
    class PayInvoiceTests {

        /**
         * UT-INV-001 | Đường đi P1 (D1 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Hóa đơn không tồn tại khi thực hiện khóa bản ghi.
         * Kết quả mong đợi: Ném ResourceNotFoundException("Không tìm thấy hóa đơn."); không lưu.
         */
        @Test
        @DisplayName("UT-INV-001: Hóa đơn không tồn tại khi thực hiện khóa bản ghi")
        void utInv001_invoiceNotFound() {
            when(invoiceRepository.findByIdForUpdate(999)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> invoiceService.pay(999, payReq(PaymentMethod.CASH)));

            assertEquals("Không tìm thấy hóa đơn.", ex.getMessage());
            verify(invoiceRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-INV-002 | Đường đi P2 (D1 = Đúng, D2 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Hóa đơn đã ở trạng thái PAID trước đó.
         * Kết quả mong đợi: Ném ConcurrentUpdateException("Hóa đơn đã được thanh toán trước đó.");
         *   không đổi thời điểm thanh toán cũ và không lưu.
         */
        @Test
        @DisplayName("UT-INV-002: Hóa đơn đã có trạng thái PAID -> từ chối thanh toán lại")
        void utInv002_alreadyPaid() {
            LocalDateTime oldPaidAt = FIXED_NOW.minusHours(2);
            invoices paidInv = buildInvoice(1, InvoiceStatus.PAID);
            paidInv.setPaidAt(oldPaidAt);
            when(invoiceRepository.findByIdForUpdate(1)).thenReturn(Optional.of(paidInv));

            ConcurrentUpdateException ex = assertThrows(
                    ConcurrentUpdateException.class,
                    () -> invoiceService.pay(1, payReq(PaymentMethod.TRANSFER)));

            assertEquals("Hóa đơn đã được thanh toán trước đó.", ex.getMessage());
            assertEquals(oldPaidAt, paidInv.getPaidAt());
            verify(invoiceRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-INV-003 | Đường đi P3 (D1 = Đúng, D2 = Sai, D3 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Hóa đơn UNPAID nhưng không xác định được nhân viên thu tiền đang hoạt động.
         * Kết quả mong đợi: Ném AccessDeniedException; giữ nguyên trạng thái UNPAID.
         */
        @Test
        @DisplayName("UT-INV-003: Hóa đơn UNPAID nhưng không xác định được nhân viên thu tiền")
        void utInv003_noActiveCashierInSession() {
            invoices unpaid = buildInvoice(1, InvoiceStatus.UNPAID);
            when(invoiceRepository.findByIdForUpdate(1)).thenReturn(Optional.of(unpaid));
            when(employeeRepository.findById(20)).thenReturn(Optional.empty());

            assertThrows(AccessDeniedException.class,
                    () -> invoiceService.pay(1, payReq(PaymentMethod.CASH)));

            verify(invoiceRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-INV-004 | Đường đi P4 (D1 = Đúng, D2 = Sai, D3 = Đúng) | Loại: Normal (N)
         * Tiền điều kiện: Hóa đơn UNPAID, nhân viên thu tiền hợp lệ và phương thức thanh toán hợp lệ.
         * Kết quả mong đợi: Chuyển trạng thái PAID, gán nhân viên thu & thời điểm thanh toán từ Clock;
         *   lưu 1 lần và giữ nguyên tổng tiền.
         */
        @Test
        @DisplayName("UT-INV-004: Xác nhận thanh toán hóa đơn UNPAID thành công")
        void utInv004_paySuccess() {
            invoices unpaid = buildInvoice(1, InvoiceStatus.UNPAID);
            when(invoiceRepository.findByIdForUpdate(1)).thenReturn(Optional.of(unpaid));
            when(invoiceRepository.saveAndFlush(any(invoices.class))).thenAnswer(inv -> inv.getArgument(0));
            when(invoiceRepository.findDetailedById(1)).thenReturn(Optional.of(unpaid));
            when(serviceUsageRepository.findDetailedByBookingDetailId(100)).thenReturn(List.of());

            InvoiceDetailResponse res = invoiceService.pay(1, payReq(PaymentMethod.TRANSFER));

            assertEquals(InvoiceStatus.PAID, res.getInvoiceStatus());
            assertEquals(PaymentMethod.TRANSFER, res.getPaymentMethod());
            assertEquals("Thu ngân Hoa", res.getPaidBy());
            assertEquals(FIXED_NOW, res.getPaidAt());
            assertEquals(0, new BigDecimal("800000").compareTo(res.getTotalAmount()));
            verify(invoiceRepository, times(1)).saveAndFlush(unpaid);
        }
    }
}
