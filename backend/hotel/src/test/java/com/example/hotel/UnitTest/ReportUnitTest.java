package com.example.hotel.UnitTest;

import com.example.hotel.exception.BusinessValidationException;
import com.example.hotel.models.dto.response.ReportOverviewResponse;
import com.example.hotel.models.dto.response.RevenuePointResponse;
import com.example.hotel.models.dto.response.SalaryByEmployeeResponse;
import com.example.hotel.repositorys.EmployeeRepository;
import com.example.hotel.repositorys.InvoiceRepository;
import com.example.hotel.services.impl.ReportService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Bộ Unit Test phân hệ Thống kê Báo cáo Doanh thu (REV).
 * Ánh xạ 1-1 từ Lab2_V2.xls (sheet FN-REV-001) và TestDesignSpecification_V2.docx.
 * Tổng số test case: 9; UT-REV-001 đến UT-REV-007 theo Lab2, UT-REV-008 và 009 bổ sung cho TASK-30.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("REV - Unit Test Phân hệ Thống kê Báo cáo Doanh thu")
class ReportUnitTest {

    static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    // Đồng hồ cố định vào tháng 12 năm 2026
    static final LocalDate FIXED_DATE = LocalDate.of(2026, 12, 2);

    @Mock InvoiceRepository invoiceRepository;
    @Mock EmployeeRepository employeeRepository;

    @Spy Clock clock = Clock.fixed(FIXED_DATE.atStartOfDay(ZONE).toInstant(), ZONE);

    @InjectMocks ReportService reportService;

    private void stubPayroll(BigDecimal salary) {
        when(employeeRepository.salaryByEmployee()).thenReturn(List.of(
                new SalaryByEmployeeResponse(1, "Nhân viên A", "RECEPTIONIST", salary)));
    }

    @Nested
    @DisplayName("FN-REV-001: Tổng hợp báo cáo doanh thu và lợi nhuận theo kỳ (UC-REV-001, V(G)=7)")
    class ReportOverviewTests {


        /**
         * Test Case: UT-REV-001 - Năm thống kê ngoài biên dưới (1999) | Loại: Abnormal (A) | Hàm: FN-REV-001
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra tham số năm/tháng trước khi truy vấn hóa đơn)
         * Dữ liệu đầu vào: Năm thống kê (year): year = 1999 (ngoài biên dưới < 2000); Tháng thống kê (month): month = 1 (tháng 01)
         * Đường đi Basis Path: P1a (D1 = Đúng - biên dưới ngoài [2000, 2100])
         * Kết quả mong đợi: Không truy vấn dữ liệu hóa đơn (Lỗi tham số năm thống kê không hợp lệ)
         */
        @Test
        @DisplayName("UT-REV-001: Năm thống kê ngoài biên dưới (1999)")
        void utRev001_yearBelowMinRange() {
            BusinessValidationException thrown = assertThrows(BusinessValidationException.class, () -> reportService.getOverview(1999, 1));
            assertTrue(thrown.getMessage().contains("Năm phải từ 2000 đến 2100."), thrown.getMessage());
            verifyNoInteractions(invoiceRepository, employeeRepository);
        }


        /**
         * Test Case: UT-REV-002 - Năm thống kê ngoài biên trên (2101) | Loại: Abnormal (A) | Hàm: FN-REV-001
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra tham số năm/tháng trước khi truy vấn hóa đơn)
         * Dữ liệu đầu vào: Năm thống kê (year): year = 2101 (ngoài biên trên > 2100); Tháng thống kê (month): month = null (thống kê cả năm)
         * Đường đi Basis Path: P1b (D1 = Đúng - biên trên ngoài [2000, 2100])
         * Kết quả mong đợi: Không truy vấn dữ liệu hóa đơn (Lỗi tham số năm thống kê không hợp lệ)
         */
        @Test
        @DisplayName("UT-REV-002: Năm thống kê ngoài biên trên (2101)")
        void utRev002_yearAboveMaxRange() {
            BusinessValidationException thrown = assertThrows(BusinessValidationException.class, () -> reportService.getOverview(2101, null));
            assertTrue(thrown.getMessage().contains("Năm phải từ 2000 đến 2100."), thrown.getMessage());
            verifyNoInteractions(invoiceRepository, employeeRepository);
        }


        /**
         * Test Case: UT-REV-003 - Tháng thống kê ngoài biên dưới (0) | Loại: Abnormal (A) | Hàm: FN-REV-001
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra tham số năm/tháng trước khi truy vấn hóa đơn)
         * Dữ liệu đầu vào: Năm thống kê (year): year = 2026 (năm hiện tại); Tháng thống kê (month): month = 0 (ngoài biên dưới < 1)
         * Đường đi Basis Path: P2a (D1 = Sai, D2 = Đúng - biên dưới ngoài [1, 12])
         * Kết quả mong đợi: Không truy vấn dữ liệu hóa đơn (Lỗi tham số tháng thống kê không hợp lệ)
         */
        @Test
        @DisplayName("UT-REV-003: Tháng thống kê ngoài biên dưới (0)")
        void utRev003_monthBelowMinRange() {
            BusinessValidationException thrown = assertThrows(BusinessValidationException.class, () -> reportService.getOverview(2026, 0));
            assertTrue(thrown.getMessage().contains("Tháng phải từ 1 đến 12."), thrown.getMessage());
            verifyNoInteractions(invoiceRepository, employeeRepository);
        }


        /**
         * Test Case: UT-REV-004 - Tháng thống kê ngoài biên trên (13) | Loại: Abnormal (A) | Hàm: FN-REV-001
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra tham số năm/tháng trước khi truy vấn hóa đơn)
         * Dữ liệu đầu vào: Năm thống kê (year): year = 2026 (năm hiện tại); Tháng thống kê (month): month = 13 (ngoài biên trên > 12)
         * Đường đi Basis Path: P2b (D1 = Sai, D2 = Đúng - biên trên ngoài [1, 12])
         * Kết quả mong đợi: Không truy vấn dữ liệu hóa đơn (Lỗi tham số tháng thống kê không hợp lệ)
         */
        @Test
        @DisplayName("UT-REV-004: Tháng thống kê ngoài biên trên (13)")
        void utRev004_monthAboveMaxRange() {
            BusinessValidationException thrown = assertThrows(BusinessValidationException.class, () -> reportService.getOverview(2026, 13));
            assertTrue(thrown.getMessage().contains("Tháng phải từ 1 đến 12."), thrown.getMessage());
            verifyNoInteractions(invoiceRepository, employeeRepository);
        }


        /**
         * Test Case: UT-REV-005 - Biên năm nhuận tháng 02/2024 chưa có hóa đơn -> 29 điểm = 0, tỷ lệ = null | Loại: Boundary (B) | Hàm: FN-REV-001
         * Tiền điều kiện: Chưa có hóa đơn PAID ở kỳ hiện tại và kỳ trước (doanh thu = 0, 0 hóa đơn)
         * Dữ liệu đầu vào: Năm thống kê (year): year = 2024 (năm nhuận); Tháng thống kê (month): month = 2 (tháng 02 năm nhuận)
         * Đường đi Basis Path: P3 (D2 = Sai, D3 = Đúng, D5 = Đúng, D6 = Đúng)
         * Kết quả mong đợi: Trả 29 điểm ngày = 0; tăng trưởng & tỷ suất = null; số tháng lương = 1 ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REV-005: Biên năm nhuận tháng 02/2024 chưa có hóa đơn -> 29 điểm = 0, tỷ lệ = null")
        void utRev005_leapFebruaryEmptyRevenueNoDivByZero() {
            when(invoiceRepository.sumPaidBetween(any(), any())).thenReturn(BigDecimal.ZERO);
            when(invoiceRepository.countPaidBetween(any(), any())).thenReturn(0L);
            when(invoiceRepository.revenueByDay(any(), any())).thenReturn(List.of());
            stubPayroll(new BigDecimal("5000000"));

            ReportOverviewResponse res = reportService.getOverview(2024, 2);

            assertEquals("MONTH", res.periodType());
            assertEquals(29, res.revenuePoints().size());
            assertTrue(res.revenuePoints().stream().allMatch(p -> BigDecimal.ZERO.compareTo(p.revenue()) == 0));
            assertNull(res.revenueChangePercent());
            assertNull(res.profitMargin());
            assertEquals(1, res.payrollMonths());
        }


        /**
         * Test Case: UT-REV-006 - Thống kê tháng 12/2026 có doanh thu cả 2 kỳ -> tăng trưởng +50,0% và tỷ suất 66,7% | Loại: Normal (N) | Hàm: FN-REV-001
         * Tiền điều kiện: Doanh thu tháng 12/2026 = 15.000.000 (5 HĐ) và tháng 11/2026 = 10.000.000 (4 HĐ)
         * Dữ liệu đầu vào: Năm thống kê (year): year = 2026 (năm hiện tại); Tháng thống kê (month): month = 12 (tháng 12)
         * Đường đi Basis Path: P4 (D2 = Sai, D3 = Đúng, D5 = Sai, D6 = Sai)
         * Kết quả mong đợi: Tính tăng trưởng +50,0%, lương 1 tháng = 5.000.000, lợi nhuận = 10.000.000, tỷ suất = 66,7% ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REV-006: Thống kê tháng 12/2026 có doanh thu cả 2 kỳ -> tăng trưởng +50,0% và tỷ suất 66,7%")
        void utRev006_monthlyReportWithGrowthAndProfitMargin() {
            when(invoiceRepository.sumPaidBetween(any(), any()))
                    .thenReturn(new BigDecimal("15000000"))
                    .thenReturn(new BigDecimal("10000000"));
            when(invoiceRepository.countPaidBetween(any(), any())).thenReturn(5L, 4L);
            when(invoiceRepository.revenueByDay(any(), any())).thenReturn(
                    List.of(new RevenuePointResponse(2, 5L, new BigDecimal("15000000"))));
            stubPayroll(new BigDecimal("5000000"));

            ReportOverviewResponse res = reportService.getOverview(2026, 12);

            assertEquals(0, new BigDecimal("50.0").compareTo(res.revenueChangePercent()));
            assertEquals(1, res.payrollMonths());
            assertEquals(0, new BigDecimal("5000000").compareTo(res.salaryExpense()));
            assertEquals(0, new BigDecimal("10000000").compareTo(res.estimatedProfit()));
            assertEquals(0, new BigDecimal("66.7").compareTo(res.profitMargin()));
            assertEquals(31, res.revenuePoints().size());
        }


        /**
         * Test Case: UT-REV-007 - Thống kê năm quá khứ (2025) -> 12 tháng lương và 12 điểm biểu đồ | Loại: Normal (N) | Hàm: FN-REV-001
         * Tiền điều kiện: Doanh thu năm 2025 = 120.000.000 (30 HĐ) và năm 2024 = 100.000.000 (25 HĐ)
         * Dữ liệu đầu vào: Năm thống kê (year): year = 2025 (năm quá khứ); Tháng thống kê (month): month = null (thống kê cả năm)
         * Đường đi Basis Path: P5 (D2 = Sai, D3 = Sai, D4 = Đúng, D5 = Sai, D6 = Sai)
         * Kết quả mong đợi: Tính 12 tháng lương (60.000.000), tăng trưởng +20,0%, trả đủ 12 điểm tháng ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REV-007: Thống kê năm quá khứ (2025) -> 12 tháng lương và 12 điểm biểu đồ")
        void utRev007_pastYearFull12Months() {
            when(invoiceRepository.sumPaidBetween(any(), any()))
                    .thenReturn(new BigDecimal("120000000"))
                    .thenReturn(new BigDecimal("100000000"));
            when(invoiceRepository.countPaidBetween(any(), any())).thenReturn(30L, 25L);
            when(invoiceRepository.revenueByMonth(any(), any())).thenReturn(List.of());
            stubPayroll(new BigDecimal("5000000"));

            ReportOverviewResponse res = reportService.getOverview(2025, null);

            assertEquals("YEAR", res.periodType());
            assertEquals(12, res.payrollMonths());
            assertEquals(0, new BigDecimal("60000000").compareTo(res.salaryExpense()));
            assertEquals(12, res.revenuePoints().size());
        }


        /**
         * Test Case: UT-REV-008 - Thống kê năm hiện tại (2026) kỳ trước doanh thu = 0 -> tăng trưởng = null | Loại: Normal (N) | Hàm: FN-REV-001
         * Tiền điều kiện: Doanh thu năm 2026 = 100.000.000 (20 HĐ) và năm 2025 = 0 (0 HĐ)
         * Dữ liệu đầu vào: Năm thống kê (year): year = 2026 (năm hiện tại); Tháng thống kê (month): month = null (thống kê cả năm)
         * Đường đi Basis Path: P6 (D2 = Sai, D3 = Sai, D4 = Sai năm hiện tại, D5 = Đúng, D6 = Sai)
         * Kết quả mong đợi: Tính 12 tháng lương, tăng trưởng = null (tránh chia 0), lợi nhuận = 40.000.000, tỷ suất = 40,0% ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REV-008: Thống kê năm hiện tại (2026) kỳ trước doanh thu = 0 -> tăng trưởng = null")
        void utRev008_currentYearZeroPreviousRevenue() {
            when(invoiceRepository.sumPaidBetween(any(), any()))
                    .thenReturn(new BigDecimal("100000000"))
                    .thenReturn(BigDecimal.ZERO);
            when(invoiceRepository.countPaidBetween(any(), any())).thenReturn(20L, 0L);
            when(invoiceRepository.revenueByMonth(any(), any())).thenReturn(List.of());
            stubPayroll(new BigDecimal("5000000"));

            ReportOverviewResponse res = reportService.getOverview(2026, null);

            assertEquals(12, res.payrollMonths());
            assertNull(res.revenueChangePercent());
            assertEquals(0, new BigDecimal("40000000").compareTo(res.estimatedProfit()));
            assertEquals(0, new BigDecimal("40.0").compareTo(res.profitMargin()));
        }


        /**
         * Test Case: UT-REV-009 - Biên năm tương lai (2028) trong [2000, 2100] -> số tháng lương = 0 | Loại: Boundary (B) | Hàm: FN-REV-001
         * Tiền điều kiện: Chưa có hóa đơn PAID ở kỳ hiện tại và kỳ trước (doanh thu = 0, 0 hóa đơn)
         * Dữ liệu đầu vào: Năm thống kê (year): year = 2028 (năm tương lai); Tháng thống kê (month): month = null (thống kê cả năm)
         * Đường đi Basis Path: P7 (D2 = Sai, D3 = Sai, D4 = Sai năm tương lai, D5 = Đúng, D6 = Đúng)
         * Kết quả mong đợi: Số tháng lương = 0; chi phí lương = 0; lợi nhuận = 0; tỷ suất = null ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REV-009: Biên năm tương lai (2028) trong [2000, 2100] -> số tháng lương = 0")
        void utRev009_futureYearZeroPayrollMonths() {
            when(invoiceRepository.sumPaidBetween(any(), any())).thenReturn(BigDecimal.ZERO);
            when(invoiceRepository.countPaidBetween(any(), any())).thenReturn(0L);
            when(invoiceRepository.revenueByMonth(any(), any())).thenReturn(List.of());
            stubPayroll(new BigDecimal("5000000"));

            ReportOverviewResponse res = reportService.getOverview(2028, null);

            assertEquals(0, res.payrollMonths());
            assertEquals(0, BigDecimal.ZERO.compareTo(res.salaryExpense()));
            assertEquals(0, BigDecimal.ZERO.compareTo(res.estimatedProfit()));
            assertNull(res.profitMargin());
        }


        /**
         * Test Case: UT-REV-010 - Thống kê tháng tương lai 01/2027 -> không tính chi phí lương | Loại: Boundary (B) | Hàm: FN-REV-001
         * Tiền điều kiện: Chưa có hóa đơn PAID ở kỳ hiện tại và kỳ trước (doanh thu = 0, 0 hóa đơn)
         * Dữ liệu đầu vào: Năm thống kê (year): year = 2027 (năm tương lai); Tháng thống kê (month): month = 1 (tháng 01)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Số tháng lương = 0; chi phí lương = 0; lợi nhuận = 0; tỷ suất = null ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REV-010: Thống kê tháng tương lai 01/2027 -> không tính chi phí lương")
        void utRev010_futureMonth2027ZeroPayroll() {
            when(invoiceRepository.sumPaidBetween(any(), any())).thenReturn(BigDecimal.ZERO);
            when(invoiceRepository.countPaidBetween(any(), any())).thenReturn(0L);
            when(invoiceRepository.revenueByDay(any(), any())).thenReturn(List.of());
            stubPayroll(new BigDecimal("5000000"));

            ReportOverviewResponse res = reportService.getOverview(2027, 1);

            assertEquals(0, res.payrollMonths());
            assertEquals(0, BigDecimal.ZERO.compareTo(res.salaryExpense()));
            assertEquals(0, BigDecimal.ZERO.compareTo(res.estimatedProfit()));
        }


        /**
         * Test Case: UT-REV-011 - Thống kê tháng tương lai 03/2028 -> không tính chi phí lương | Loại: Boundary (B) | Hàm: FN-REV-001
         * Tiền điều kiện: Chưa có hóa đơn PAID ở kỳ hiện tại và kỳ trước (doanh thu = 0, 0 hóa đơn)
         * Dữ liệu đầu vào: Năm thống kê (year): year = 2028 (năm tương lai); Tháng thống kê (month): month = 3 (tháng 03)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Số tháng lương = 0; chi phí lương = 0; lợi nhuận = 0; tỷ suất = null ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REV-011: Thống kê tháng tương lai 03/2028 -> không tính chi phí lương")
        void utRev011_futureMonth2028ZeroPayroll() {
            when(invoiceRepository.sumPaidBetween(any(), any())).thenReturn(BigDecimal.ZERO);
            when(invoiceRepository.countPaidBetween(any(), any())).thenReturn(0L);
            when(invoiceRepository.revenueByDay(any(), any())).thenReturn(List.of());
            stubPayroll(new BigDecimal("5000000"));

            ReportOverviewResponse res = reportService.getOverview(2028, 3);

            assertEquals(0, res.payrollMonths());
            assertEquals(0, BigDecimal.ZERO.compareTo(res.salaryExpense()));
            assertEquals(0, BigDecimal.ZERO.compareTo(res.estimatedProfit()));
        }


        /**
         * Test Case: UT-REV-012 - Ranh giới kỳ nửa mở tháng 01/2026 [2026-01-01 00:00, 2026-02-01 00:00) | Loại: Boundary (B) | Hàm: FN-REV-001
         * Tiền điều kiện: Chưa có hóa đơn PAID ở kỳ hiện tại và kỳ trước (doanh thu = 0, 0 hóa đơn)
         * Dữ liệu đầu vào: Năm thống kê (year): year = 2026 (năm hiện tại); Tháng thống kê (month): month = 1 (tháng 01)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Truy vấn đúng khoảng nửa mở [2026-01-01 00:00, 2026-02-01 00:00) và [2025-12-01 00:00, 2026-01-01 00:00) ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-REV-012: Ranh giới kỳ nửa mở tháng 01/2026 [2026-01-01 00:00, 2026-02-01 00:00)")
        void utRev012_halfOpenPeriodBoundaries() {
            when(invoiceRepository.sumPaidBetween(any(), any())).thenReturn(BigDecimal.ZERO);
            when(invoiceRepository.revenueByDay(any(), any())).thenReturn(List.of());
            stubPayroll(new BigDecimal("5000000"));
            LocalDateTime previousFrom = LocalDateTime.of(2025, 12, 1, 0, 0);
            LocalDateTime from = LocalDateTime.of(2026, 1, 1, 0, 0);
            LocalDateTime to = LocalDateTime.of(2026, 2, 1, 0, 0);

            reportService.getOverview(2026, 1);

            verify(invoiceRepository).sumPaidBetween(from, to);
            verify(invoiceRepository).sumPaidBetween(previousFrom, from);
            verify(invoiceRepository).revenueByDay(from, to);
        }
    }
}
