package com.example.hotel.unittest;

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
         * UT-REV-001 | Đường đi P1 (D1 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Năm = 1999 hoặc 2101 (ngoài khoảng [2000, 2100]).
         * Kết quả mong đợi: Ném BusinessValidationException; không truy vấn dữ liệu hóa đơn.
         */
        @Test
        @DisplayName("UT-REV-001: Năm thống kê ngoài biên [2000, 2100] (1999 hoặc 2101)")
        void utRev001_yearOutOfRange() {
            assertThrows(BusinessValidationException.class, () -> reportService.getOverview(1999, 1));
            assertThrows(BusinessValidationException.class, () -> reportService.getOverview(2101, null));
            verifyNoInteractions(invoiceRepository, employeeRepository);
        }

        /**
         * UT-REV-002 | Đường đi P2 (D1 = Sai, D2 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Năm = 2026, tháng = 0 hoặc 13 (ngoài [1, 12]).
         * Kết quả mong đợi: Ném BusinessValidationException; không truy vấn dữ liệu hóa đơn.
         */
        @Test
        @DisplayName("UT-REV-002: Tháng thống kê ngoài biên [1, 12] (0 hoặc 13)")
        void utRev002_monthOutOfRange() {
            assertThrows(BusinessValidationException.class, () -> reportService.getOverview(2026, 0));
            assertThrows(BusinessValidationException.class, () -> reportService.getOverview(2026, 13));
            verifyNoInteractions(invoiceRepository, employeeRepository);
        }

        /**
         * UT-REV-003 | Đường đi P3 (D2 = Sai, D3 = Đúng, D5 = Đúng, D6 = Đúng) | Loại: Boundary (B)
         * Đầu vào: Thống kê tháng 02/2024 (năm nhuận) khi chưa có hóa đơn PAID nào.
         * Kết quả mong đợi: Trả 29 điểm ngày = 0; tỷ lệ tăng trưởng và tỷ suất lợi nhuận = null (không lỗi chia cho 0);
         *   số tháng lương = 1.
         */
        @Test
        @DisplayName("UT-REV-003: Biên năm nhuận tháng 02/2024 chưa có hóa đơn -> 29 điểm = 0, tỷ lệ = null")
        void utRev003_leapFebruaryEmptyRevenueNoDivByZero() {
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
         * UT-REV-004 | Đường đi P4 (D2 = Sai, D3 = Đúng, D5 = Sai, D6 = Sai) | Loại: Normal (N)
         * Tiền điều kiện: Tháng hiện tại doanh thu = 15.000.000, kỳ trước = 10.000.000, quỹ lương = 5.000.000.
         * Kết quả mong đợi: Tăng trưởng +50,0%, chi phí lương 1 tháng = 5.000.000, lợi nhuận = 10.000.000,
         *   tỷ suất lợi nhuận = 66,7%.
         */
        @Test
        @DisplayName("UT-REV-004: Thống kê tháng có doanh thu cả 2 kỳ -> tính tăng trưởng +50,0% và tỷ suất lợi nhuận")
        void utRev004_monthlyReportWithGrowthAndProfitMargin() {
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
         * UT-REV-005 | Đường đi P5 (D2 = Sai, D3 = Sai, D4 = Đúng, D5 = Sai, D6 = Sai) | Loại: Normal (N)
         * Đầu vào: Thống kê năm quá khứ (2025 so với hiện tại 2026).
         * Kết quả mong đợi: Tính đủ 12 tháng lương nhân viên; trả đủ 12 điểm tháng trên biểu đồ.
         */
        @Test
        @DisplayName("UT-REV-005: Thống kê năm quá khứ (2025) -> 12 tháng lương và 12 điểm biểu đồ")
        void utRev005_pastYearFull12Months() {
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
         * UT-REV-006 | Đường đi P6 (D2 = Sai, D3 = Sai, D4 = Sai năm hiện tại, D5 = Đúng, D6 = Sai) | Loại: Normal (N)
         * Đầu vào: Thống kê năm hiện tại (2026) tại thời điểm tháng 12, kỳ trước doanh thu = 0.
         * Kết quả mong đợi: Số tháng lương = 12 (bằng tháng hiện tại); revenueChangePercent = null; tỷ suất hợp lệ.
         */
        @Test
        @DisplayName("UT-REV-006: Thống kê năm hiện tại (2026) kỳ trước doanh thu = 0 -> tăng trưởng = null")
        void utRev006_currentYearZeroPreviousRevenue() {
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
         * UT-REV-007 | Đường đi P7 (D2 = Sai, D3 = Sai, D4 = Sai năm tương lai, D5 = Đúng, D6 = Đúng) | Loại: Boundary (B)
         * Đầu vào: Thống kê năm tương lai (2028) trong biên [2000, 2100].
         * Kết quả mong đợi: Số tháng lương = 0; chi phí lương = 0; lợi nhuận = 0.
         */
        @Test
        @DisplayName("UT-REV-007: Biên năm tương lai (2028) trong [2000, 2100] -> số tháng lương = 0")
        void utRev007_futureYearZeroPayrollMonths() {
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
         * UT-REV-008 | Loại: Boundary (B)
         * Đầu vào: Thống kê theo tháng chưa tới (01/2027 và 03/2028, hiện tại là 12/2026).
         * Kết quả mong đợi: Số tháng lương = 0; chi phí lương = 0.
         */
        @Test
        @DisplayName("UT-REV-008: Thống kê tháng tương lai -> không tính chi phí lương")
        void utRev008_futureMonthZeroPayroll() {
            when(invoiceRepository.sumPaidBetween(any(), any())).thenReturn(BigDecimal.ZERO);
            when(invoiceRepository.countPaidBetween(any(), any())).thenReturn(0L);
            when(invoiceRepository.revenueByDay(any(), any())).thenReturn(List.of());
            stubPayroll(new BigDecimal("5000000"));

            for (ReportOverviewResponse res : List.of(
                    reportService.getOverview(2027, 1), reportService.getOverview(2028, 3))) {
                assertEquals(0, res.payrollMonths());
                assertEquals(0, BigDecimal.ZERO.compareTo(res.salaryExpense()));
                assertEquals(0, BigDecimal.ZERO.compareTo(res.estimatedProfit()));
            }
        }

        /**
         * UT-REV-009 | Loại: Boundary (B)
         * Đầu vào: Thống kê tháng 01/2026 (kỳ trước nằm ở năm 2025).
         * Kết quả mong đợi: Truy vấn theo khoảng nửa mở [đầu kỳ, đầu kỳ sau) cho kỳ này và kỳ liền trước.
         */
        @Test
        @DisplayName("UT-REV-009: Ranh giới kỳ nửa mở [đầu kỳ, đầu kỳ sau)")
        void utRev009_halfOpenPeriodBoundaries() {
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
