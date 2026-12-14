package com.example.hotel.UnitTest;

import com.example.hotel.exception.DuplicateResourceException;
import com.example.hotel.exception.ResourceNotFoundException;
import com.example.hotel.mapper.CustomerMapper;
import com.example.hotel.models.dto.request.CustomerRequest;
import com.example.hotel.models.dto.response.CustomerResponse;
import com.example.hotel.models.entities.customers;
import com.example.hotel.repositorys.CustomerRepository;
import com.example.hotel.services.impl.CustomerService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;

/**
 * Bộ Unit Test phân hệ Quản lý Khách hàng (CUS).
 * Ánh xạ 1-1 từ Lab2_V2.xls (sheets FN-CUS-001, FN-CUS-002) và TestDesignSpecification_V2.docx.
 * Tổng số test case: 15 (UT-CUS-001 đến UT-CUS-015).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("CUS - Unit Test Phân hệ Quản lý Khách hàng")
class CustomerUnitTest {

    @Mock CustomerRepository customerRepository;
    @Mock CustomerMapper customerMapper;

    @InjectMocks CustomerService customerService;

    private static CustomerRequest validReq() {
        CustomerRequest r = new CustomerRequest();
        r.setFullName("Trần Thị B");
        r.setPhone("0987654321");
        r.setCitizenId("079098765432");
        r.setNationality("Việt Nam");
        r.setGender("Nữ");
        return r;
    }

    private static customers existingCustomer() {
        customers c = new customers();
        c.setCustomerId(1);
        c.setFullName("Trần Thị B");
        c.setPhone("0987654321");
        c.setCitizenId("079098765432");
        c.setNationality("Việt Nam");
        c.setGender("Nữ");
        return c;
    }

    private static CustomerResponse toResp(customers c) {
        return new CustomerResponse(
                c.getCustomerId(), c.getFullName(), c.getPhone(),
                c.getCitizenId(), c.getNationality(), c.getGender());
    }

    // =========================================================================
    // FN-CUS-001: Tạo mới khách hàng (6 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-CUS-001: Tạo mới khách hàng (UC-CUS-001, V(G)=5 + 1 bổ sung)")
    class CreateCustomerTests {


        /**
         * Test Case: UT-CUS-001 - Họ tên bắt buộc là null hoặc chỉ chứa khoảng trắng | Loại: Abnormal (A) | Hàm: FN-CUS-001
         * Tiền điều kiện: SĐT "0987654321" và số giấy tờ "079098765432" đều chưa trùng
         * Dữ liệu đầu vào: Họ và tên: "   " (chỉ chứa khoảng trắng); Số điện thoại: "0987654321"; Số giấy tờ tùy thân / hộ chiếu: "079098765432"; Quốc tịch: "Việt Nam"; Giới tính: "Nữ"
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Bị chặn ngay với thông báo thiếu trường tương ứng; không kiểm tra trùng và không lưu (Lỗi thiếu dữ liệu bắt buộc)
         */
        @Test
        @DisplayName("UT-CUS-001: Họ tên bắt buộc là null hoặc chỉ chứa khoảng trắng")
        void utCus001_blankFullName() {
            CustomerRequest req = validReq();
            req.setFullName("   ");

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> customerService.CreateCustomer(req));

            assertEquals("Họ và tên không được để trống", ex.getMessage());
            verifyNoInteractions(customerRepository, customerMapper);
        }


        /**
         * Test Case: UT-CUS-002 - Số điện thoại đã tồn tại trong kho dữ liệu | Loại: Abnormal (A) | Hàm: FN-CUS-001
         * Tiền điều kiện: Số điện thoại "0987654321" đã tồn tại trong kho dữ liệu
         * Dữ liệu đầu vào: Họ và tên: "Trần Thị B"; Số điện thoại: "0987654321"; Số giấy tờ tùy thân / hộ chiếu: "079098765432"; Quốc tịch: "Việt Nam"; Giới tính: "Nữ"
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Đúng)
         * Kết quả mong đợi: Dừng xử lý, không kiểm tra trùng giấy tờ và không lưu (Lỗi trùng lặp dữ liệu)
         */
        @Test
        @DisplayName("UT-CUS-002: Số điện thoại đã tồn tại trong kho dữ liệu")
        void utCus002_duplicatePhone() {
            CustomerRequest req = validReq();
            when(customerRepository.existsByPhone("0987654321")).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> customerService.CreateCustomer(req));

            assertEquals("Số điện thoại đã tồn tại", ex.getMessage());
            verify(customerRepository, never()).existsByCitizenId(anyString());
            verify(customerRepository, never()).save(any());
        }


        /**
         * Test Case: UT-CUS-003 - SĐT chưa trùng nhưng số giấy tờ đã tồn tại | Loại: Abnormal (A) | Hàm: FN-CUS-001
         * Tiền điều kiện: SĐT "0987654321" chưa trùng; số giấy tờ "079098765432" đã tồn tại
         * Dữ liệu đầu vào: Họ và tên: "Trần Thị B"; Số điện thoại: "0987654321"; Số giấy tờ tùy thân / hộ chiếu: "079098765432"; Quốc tịch: "Việt Nam"; Giới tính: "Nữ"
         * Đường đi Basis Path: P3 (D1 = Sai, D2 = Sai, D3 = Đúng)
         * Kết quả mong đợi: Dừng xử lý, không lưu khách hàng (Lỗi trùng lặp dữ liệu)
         */
        @Test
        @DisplayName("UT-CUS-003: SĐT chưa trùng nhưng số giấy tờ đã tồn tại")
        void utCus003_duplicateCitizenId() {
            CustomerRequest req = validReq();
            when(customerRepository.existsByPhone("0987654321")).thenReturn(false);
            when(customerRepository.existsByCitizenId("079098765432")).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> customerService.CreateCustomer(req));

            assertEquals("Số giấy tờ tùy thân/hộ chiếu đã tồn tại", ex.getMessage());
            verify(customerRepository, never()).save(any());
        }


        /**
         * Test Case: UT-CUS-004 - Thao tác lưu xuống kho dữ liệu phát sinh lỗi | Loại: Abnormal (A) | Hàm: FN-CUS-001
         * Tiền điều kiện: SĐT "0987654321" và số giấy tờ "079098765432" đều chưa trùng; Thao tác lưu xuống kho dữ liệu ném ngoại lệ kỹ thuật
         * Dữ liệu đầu vào: Họ và tên: "Trần Thị B"; Số điện thoại: "0987654321"; Số giấy tờ tùy thân / hộ chiếu: "079098765432"; Quốc tịch: "Việt Nam"; Giới tính: "Nữ"
         * Đường đi Basis Path: P4 (D1..D3 = Sai, D4 = Đúng)
         * Kết quả mong đợi: Không gọi bước chuyển đổi kết quả trả về (Lỗi hệ thống khi lưu dữ liệu)
         */
        @Test
        @DisplayName("UT-CUS-004: Thao tác lưu xuống kho dữ liệu phát sinh lỗi")
        void utCus004_saveFailure() {
            CustomerRequest req = validReq();
            when(customerRepository.existsByPhone(anyString())).thenReturn(false);
            when(customerRepository.existsByCitizenId(anyString())).thenReturn(false);
            when(customerRepository.save(any(customers.class))).thenThrow(new RuntimeException("DB fail"));

            RuntimeException ex = assertThrows(
                    RuntimeException.class,
                    () -> customerService.CreateCustomer(req));

            assertEquals("Không thể lưu thông tin khách hàng. Vui lòng thử lại sau.", ex.getMessage());
            verifyNoInteractions(customerMapper);
        }


        /**
         * Test Case: UT-CUS-005 - Tạo mới khách hàng thành công và chuẩn hóa khoảng trắng | Loại: Normal (N) | Hàm: FN-CUS-001
         * Tiền điều kiện: SĐT "0987654321" và số giấy tờ "079098765432" đều chưa trùng
         * Dữ liệu đầu vào: Họ và tên: "  Trần Thị B  "; Số điện thoại: "  0987654321  "; Số giấy tờ tùy thân / hộ chiếu: "  079098765432  "; Quốc tịch: "  Việt Nam  "; Giới tính: "  Nữ  "
         * Đường đi Basis Path: P5 (D1..D4 = Sai)
         * Kết quả mong đợi: Cắt khoảng trắng cả 5 trường trước khi kiểm tra trùng và lưu; trả về thông tin vừa tạo ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-CUS-005: Tạo mới khách hàng thành công và chuẩn hóa khoảng trắng")
        void utCus005_createSuccessTrimmed() {
            CustomerRequest req = new CustomerRequest();
            req.setFullName("  Trần Thị B  ");
            req.setPhone("  0987654321  ");
            req.setCitizenId("  079098765432  ");
            req.setNationality("  Việt Nam  ");
            req.setGender("  Nữ  ");

            when(customerRepository.existsByPhone("0987654321")).thenReturn(false);
            when(customerRepository.existsByCitizenId("079098765432")).thenReturn(false);
            when(customerRepository.save(any(customers.class))).thenAnswer(inv -> {
                customers c = inv.getArgument(0);
                c.setCustomerId(1);
                return c;
            });
            when(customerMapper.toCustomerResponse(any(customers.class))).thenAnswer(inv -> toResp(inv.getArgument(0)));

            CustomerResponse res = customerService.CreateCustomer(req);

            ArgumentCaptor<customers> captor = ArgumentCaptor.forClass(customers.class);
            verify(customerRepository, times(1)).save(captor.capture());
            assertEquals("Trần Thị B", captor.getValue().getFullName());
            assertEquals("0987654321", captor.getValue().getPhone());
            assertEquals("079098765432", captor.getValue().getCitizenId());
            assertEquals("Việt Nam", captor.getValue().getNationality());
            assertEquals("Nữ", captor.getValue().getGender());
            assertEquals("Trần Thị B", res.getFullName());
        }


        /**
         * Test Case: UT-CUS-006 - Số điện thoại bắt buộc chỉ gồm khoảng trắng | Loại: Abnormal (A) | Hàm: FN-CUS-001
         * Tiền điều kiện: SĐT "0987654321" và số giấy tờ "079098765432" đều chưa trùng
         * Dữ liệu đầu vào: Họ và tên: "Trần Thị B"; Số điện thoại: "  " (chỉ chứa khoảng trắng); Số giấy tờ tùy thân / hộ chiếu: "079098765432"; Quốc tịch: "Việt Nam"; Giới tính: "Nữ"
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Bị chặn ngay với thông báo thiếu trường tương ứng; không kiểm tra trùng và không lưu (Lỗi thiếu dữ liệu bắt buộc)
         */
        @Test
        @DisplayName("UT-CUS-006: Số điện thoại bắt buộc chỉ gồm khoảng trắng")
        void utCus006a_blankPhoneRejected() {
            CustomerRequest missingPhone = validReq();
            missingPhone.setPhone("  ");
            assertEquals("Số điện thoại không được để trống",
                    assertThrows(IllegalArgumentException.class, () -> customerService.CreateCustomer(missingPhone)).getMessage());
            verifyNoInteractions(customerRepository, customerMapper);
        }


        /**
         * Test Case: UT-CUS-007 - Số giấy tờ tùy thân/hộ chiếu bắt buộc bị null | Loại: Abnormal (A) | Hàm: FN-CUS-001
         * Tiền điều kiện: SĐT "0987654321" và số giấy tờ "079098765432" đều chưa trùng
         * Dữ liệu đầu vào: Họ và tên: "Trần Thị B"; Số điện thoại: "0987654321"; Số giấy tờ tùy thân / hộ chiếu: null (rỗng); Quốc tịch: "Việt Nam"; Giới tính: "Nữ"
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Bị chặn ngay với thông báo thiếu trường tương ứng; không kiểm tra trùng và không lưu (Lỗi thiếu dữ liệu bắt buộc)
         */
        @Test
        @DisplayName("UT-CUS-007: Số giấy tờ tùy thân/hộ chiếu bắt buộc bị null")
        void utCus006b_nullCitizenIdRejected() {
            CustomerRequest missingCitizen = validReq();
            missingCitizen.setCitizenId(null);
            assertEquals("Số giấy tờ tùy thân/hộ chiếu không được để trống",
                    assertThrows(IllegalArgumentException.class, () -> customerService.CreateCustomer(missingCitizen)).getMessage());
            verifyNoInteractions(customerRepository, customerMapper);
        }


        /**
         * Test Case: UT-CUS-008 - Quốc tịch bắt buộc chỉ gồm khoảng trắng | Loại: Abnormal (A) | Hàm: FN-CUS-001
         * Tiền điều kiện: SĐT "0987654321" và số giấy tờ "079098765432" đều chưa trùng
         * Dữ liệu đầu vào: Họ và tên: "Trần Thị B"; Số điện thoại: "0987654321"; Số giấy tờ tùy thân / hộ chiếu: "079098765432"; Quốc tịch: "  " (chỉ chứa khoảng trắng); Giới tính: "Nữ"
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Bị chặn ngay với thông báo thiếu trường tương ứng; không kiểm tra trùng và không lưu (Lỗi thiếu dữ liệu bắt buộc)
         */
        @Test
        @DisplayName("UT-CUS-008: Quốc tịch bắt buộc chỉ gồm khoảng trắng")
        void utCus006c_blankNationalityRejected() {
            CustomerRequest missingNationality = validReq();
            missingNationality.setNationality("  ");
            assertEquals("Quốc tịch không được để trống",
                    assertThrows(IllegalArgumentException.class, () -> customerService.CreateCustomer(missingNationality)).getMessage());
            verifyNoInteractions(customerRepository, customerMapper);
        }


        /**
         * Test Case: UT-CUS-009 - Giới tính bắt buộc bị null | Loại: Abnormal (A) | Hàm: FN-CUS-001
         * Tiền điều kiện: SĐT "0987654321" và số giấy tờ "079098765432" đều chưa trùng
         * Dữ liệu đầu vào: Họ và tên: "Trần Thị B"; Số điện thoại: "0987654321"; Số giấy tờ tùy thân / hộ chiếu: "079098765432"; Quốc tịch: "Việt Nam"; Giới tính: null (rỗng)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Bị chặn ngay với thông báo thiếu trường tương ứng; không kiểm tra trùng và không lưu (Lỗi thiếu dữ liệu bắt buộc)
         */
        @Test
        @DisplayName("UT-CUS-009: Giới tính bắt buộc bị null")
        void utCus006d_nullGenderRejected() {
            CustomerRequest missingGender = validReq();
            missingGender.setGender(null);
            assertEquals("Giới tính không được để trống",
                    assertThrows(IllegalArgumentException.class, () -> customerService.CreateCustomer(missingGender)).getMessage());
            verifyNoInteractions(customerRepository, customerMapper);
        }
    }

    // =========================================================================
    // FN-CUS-002: Cập nhật thông tin khách hàng (9 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-CUS-002: Cập nhật thông tin khách hàng (UC-CUS-002, V(G)=9)")
    class UpdateCustomerTests {


        /**
         * Test Case: UT-CUS-010 - Mã khách hàng cập nhật = null | Loại: Abnormal (A) | Hàm: FN-CUS-002
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra customerId <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã khách hàng: customerId = null; Họ tên cập nhật: "Trần Thị B"; Số điện thoại cập nhật: "0987654321" (giữ nguyên hiện tại); Số giấy tờ cập nhật: "079098765432" (giữ nguyên hiện tại)
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Không truy vấn kho dữ liệu và không lưu (Lỗi mã khách hàng không hợp lệ)
         */
        @Test
        @DisplayName("UT-CUS-010: Mã khách hàng cập nhật = null")
        void utCus007a_nullCustomerId() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> customerService.UpdateCustomer(null, validReq()));
            assertTrue(thrown.getMessage().contains("Mã khách hàng không hợp lệ"), thrown.getMessage());
            verifyNoInteractions(customerRepository);
        }


        /**
         * Test Case: UT-CUS-011 - Biên mã khách hàng cập nhật = 0 | Loại: Boundary (B) | Hàm: FN-CUS-002
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra customerId <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã khách hàng: customerId = 0 (biên dưới); Họ tên cập nhật: "Trần Thị B"; Số điện thoại cập nhật: "0987654321" (giữ nguyên hiện tại); Số giấy tờ cập nhật: "079098765432" (giữ nguyên hiện tại)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Không truy vấn kho dữ liệu và không lưu (Lỗi mã khách hàng không hợp lệ)
         */
        @Test
        @DisplayName("UT-CUS-011: Biên mã khách hàng cập nhật = 0")
        void utCus007b_zeroCustomerId() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> customerService.UpdateCustomer(0, validReq()));
            assertTrue(thrown.getMessage().contains("Mã khách hàng không hợp lệ"), thrown.getMessage());
            verifyNoInteractions(customerRepository);
        }


        /**
         * Test Case: UT-CUS-012 - Mã khách hàng cập nhật số âm (-1) | Loại: Abnormal (A) | Hàm: FN-CUS-002
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra customerId <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã khách hàng: customerId = -1 (số âm); Họ tên cập nhật: "Trần Thị B"; Số điện thoại cập nhật: "0987654321" (giữ nguyên hiện tại); Số giấy tờ cập nhật: "079098765432" (giữ nguyên hiện tại)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Không truy vấn kho dữ liệu và không lưu (Lỗi mã khách hàng không hợp lệ)
         */
        @Test
        @DisplayName("UT-CUS-012: Mã khách hàng cập nhật số âm (-1)")
        void utCus007c_negativeCustomerId() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> customerService.UpdateCustomer(-1, validReq()));
            assertTrue(thrown.getMessage().contains("Mã khách hàng không hợp lệ"), thrown.getMessage());
            verifyNoInteractions(customerRepository);
        }


        /**
         * Test Case: UT-CUS-013 - Mã hợp lệ nhưng không tìm thấy khách hàng | Loại: Abnormal (A) | Hàm: FN-CUS-002
         * Tiền điều kiện: Không tìm thấy hồ sơ khách hàng với customerId = 99
         * Dữ liệu đầu vào: Mã khách hàng: customerId = 99; Họ tên cập nhật: "Trần Thị B"; Số điện thoại cập nhật: "0987654321" (giữ nguyên hiện tại); Số giấy tờ cập nhật: "079098765432" (giữ nguyên hiện tại)
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Sai)
         * Kết quả mong đợi: Không lưu dữ liệu (Lỗi không tìm thấy khách hàng)
         */
        @Test
        @DisplayName("UT-CUS-013: Mã hợp lệ nhưng không tìm thấy khách hàng")
        void utCus008_customerNotFound() {
            when(customerRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> customerService.UpdateCustomer(99, validReq()));

            assertEquals("Khách hàng không tồn tại với customerId: 99", ex.getMessage());
            verify(customerRepository, never()).save(any());
        }


        /**
         * Test Case: UT-CUS-014 - Trường bắt buộc mới chỉ gồm khoảng trắng | Loại: Abnormal (A) | Hàm: FN-CUS-002
         * Tiền điều kiện: Khách hàng id = 1 ("Trần Thị B", "0987654321", "079098765432") tồn tại
         * Dữ liệu đầu vào: Mã khách hàng: customerId = 1; Họ tên cập nhật: "   " (chỉ gồm khoảng trắng); Số điện thoại cập nhật: "0987654321" (giữ nguyên hiện tại); Số giấy tờ cập nhật: "079098765432" (giữ nguyên hiện tại)
         * Đường đi Basis Path: P3 (D2 = Đúng, D3 = Đúng)
         * Kết quả mong đợi: Không lưu dữ liệu (Lỗi trường bắt buộc không được để trống)
         */
        @Test
        @DisplayName("UT-CUS-014: Trường bắt buộc mới chỉ gồm khoảng trắng")
        void utCus009_blankRequiredField() {
            when(customerRepository.findById(1)).thenReturn(Optional.of(existingCustomer()));
            CustomerRequest req = validReq();
            req.setFullName("   ");

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> customerService.UpdateCustomer(1, req));

            assertEquals("Họ và tên không được để trống", ex.getMessage());
            verify(customerRepository, never()).save(any());
        }


        /**
         * Test Case: UT-CUS-015 - Đổi sang SĐT mới đã tồn tại ở khách hàng khác | Loại: Abnormal (A) | Hàm: FN-CUS-002
         * Tiền điều kiện: Khách hàng id = 1 ("Trần Thị B", "0987654321", "079098765432") tồn tại; SĐT mới "0900000001" đã thuộc về khách hàng khác
         * Dữ liệu đầu vào: Mã khách hàng: customerId = 1; Họ tên cập nhật: "Trần Thị B"; Số điện thoại cập nhật: "0900000001" (đổi sang SĐT trùng); Số giấy tờ cập nhật: "079098765432" (giữ nguyên hiện tại)
         * Đường đi Basis Path: P4 (D3 = Sai, D4 = Đúng, D5 = Đúng)
         * Kết quả mong đợi: Không lưu dữ liệu (Lỗi trùng lặp dữ liệu)
         */
        @Test
        @DisplayName("UT-CUS-015: Đổi sang SĐT mới đã tồn tại ở khách hàng khác")
        void utCus010_duplicateChangedPhone() {
            when(customerRepository.findById(1)).thenReturn(Optional.of(existingCustomer()));
            CustomerRequest req = validReq();
            req.setPhone("0900000001");
            when(customerRepository.existsByPhone("0900000001")).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> customerService.UpdateCustomer(1, req));

            assertEquals("Số điện thoại đã tồn tại", ex.getMessage());
            verify(customerRepository, never()).save(any());
        }


        /**
         * Test Case: UT-CUS-016 - SĐT không đổi nhưng đổi số giấy tờ sang mã đã tồn tại | Loại: Abnormal (A) | Hàm: FN-CUS-002
         * Tiền điều kiện: Khách hàng id = 1 ("Trần Thị B", "0987654321", "079098765432") tồn tại; Số giấy tờ mới "079999999999" đã thuộc về khách hàng khác
         * Dữ liệu đầu vào: Mã khách hàng: customerId = 1; Họ tên cập nhật: "Trần Thị B"; Số điện thoại cập nhật: "0987654321" (giữ nguyên hiện tại); Số giấy tờ cập nhật: "079999999999" (đổi sang số giấy tờ trùng)
         * Đường đi Basis Path: P5 (D4 = Sai, D6 = Đúng, D7 = Đúng)
         * Kết quả mong đợi: Không lưu dữ liệu (Lỗi trùng lặp dữ liệu)
         */
        @Test
        @DisplayName("UT-CUS-016: SĐT không đổi nhưng đổi số giấy tờ sang mã đã tồn tại")
        void utCus011_duplicateChangedCitizenId() {
            when(customerRepository.findById(1)).thenReturn(Optional.of(existingCustomer()));
            CustomerRequest req = validReq();
            req.setCitizenId("079999999999");
            when(customerRepository.existsByCitizenId("079999999999")).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> customerService.UpdateCustomer(1, req));

            assertEquals("Số giấy tờ tùy thân/hộ chiếu đã tồn tại", ex.getMessage());
            verify(customerRepository, never()).existsByPhone(anyString());
            verify(customerRepository, never()).save(any());
        }


        /**
         * Test Case: UT-CUS-017 - Thao tác lưu cập nhật phát sinh lỗi kỹ thuật | Loại: Abnormal (A) | Hàm: FN-CUS-002
         * Tiền điều kiện: Khách hàng id = 1 ("Trần Thị B", "0987654321", "079098765432") tồn tại; Thao tác lưu cập nhật phát sinh lỗi kỹ thuật
         * Dữ liệu đầu vào: Mã khách hàng: customerId = 1; Họ tên cập nhật: "Trần Thị B"; Số điện thoại cập nhật: "0987654321" (giữ nguyên hiện tại); Số giấy tờ cập nhật: "079098765432" (giữ nguyên hiện tại)
         * Đường đi Basis Path: P6 (D4 = Sai, D6 = Sai, D8 = Đúng)
         * Kết quả mong đợi: Không gọi chuyển đổi phản hồi (Lỗi hệ thống khi cập nhật dữ liệu)
         */
        @Test
        @DisplayName("UT-CUS-017: Thao tác lưu cập nhật phát sinh lỗi kỹ thuật")
        void utCus012_updateSaveFailure() {
            when(customerRepository.findById(1)).thenReturn(Optional.of(existingCustomer()));
            when(customerRepository.save(any(customers.class))).thenThrow(new RuntimeException("DB fail"));

            RuntimeException ex = assertThrows(
                    RuntimeException.class,
                    () -> customerService.UpdateCustomer(1, validReq()));

            assertEquals("Không thể cập nhật thông tin khách hàng. Vui lòng thử lại sau.", ex.getMessage());
            verifyNoInteractions(customerMapper);
        }


        /**
         * Test Case: UT-CUS-018 - Giữ nguyên SĐT và số giấy tờ, chỉ sửa họ tên -> bỏ qua kiểm tra trùng | Loại: Normal (N) | Hàm: FN-CUS-002
         * Tiền điều kiện: Khách hàng id = 1 ("Trần Thị B", "0987654321", "079098765432") tồn tại
         * Dữ liệu đầu vào: Mã khách hàng: customerId = 1; Họ tên cập nhật: "Trần Thị B Mới"; Số điện thoại cập nhật: "0987654321" (giữ nguyên hiện tại); Số giấy tờ cập nhật: "079098765432" (giữ nguyên hiện tại)
         * Đường đi Basis Path: P7 (D4 = Sai, D6 = Sai, D8 = Sai)
         * Kết quả mong đợi: Không gọi kiểm tra trùng SĐT và giấy tờ; lưu họ tên "Trần Thị B Mới" thành công ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-CUS-018: Giữ nguyên SĐT và số giấy tờ, chỉ sửa họ tên -> bỏ qua kiểm tra trùng")
        void utCus013_keepPhoneAndCitizenIdSkipsDuplicateChecks() {
            customers cur = existingCustomer();
            when(customerRepository.findById(1)).thenReturn(Optional.of(cur));
            when(customerRepository.save(any(customers.class))).thenAnswer(inv -> inv.getArgument(0));
            when(customerMapper.toCustomerResponse(any(customers.class))).thenAnswer(inv -> toResp(inv.getArgument(0)));

            CustomerRequest req = validReq();
            req.setFullName("Trần Thị B Mới");

            CustomerResponse res = customerService.UpdateCustomer(1, req);

            assertEquals("Trần Thị B Mới", res.getFullName());
            verify(customerRepository, never()).existsByPhone(anyString());
            verify(customerRepository, never()).existsByCitizenId(anyString());
            verify(customerRepository).save(cur);
        }


        /**
         * Test Case: UT-CUS-019 - Đổi sang SĐT mới chưa tồn tại, giữ nguyên số giấy tờ | Loại: Normal (N) | Hàm: FN-CUS-002
         * Tiền điều kiện: Khách hàng id = 1 ("Trần Thị B", "0987654321", "079098765432") tồn tại
         * Dữ liệu đầu vào: Mã khách hàng: customerId = 1; Họ tên cập nhật: "Trần Thị B"; Số điện thoại cập nhật: "0900112233" (đổi sang SĐT mới hợp lệ); Số giấy tờ cập nhật: "079098765432" (giữ nguyên hiện tại)
         * Đường đi Basis Path: P8 (D4 = Đúng, D5 = Sai, D6 = Sai, D8 = Sai)
         * Kết quả mong đợi: Chỉ kiểm tra trùng SĐT; lưu thay đổi thành công ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-CUS-019: Đổi sang SĐT mới chưa tồn tại, giữ nguyên số giấy tờ")
        void utCus014_changePhoneSuccess() {
            customers cur = existingCustomer();
            when(customerRepository.findById(1)).thenReturn(Optional.of(cur));
            when(customerRepository.existsByPhone("0900112233")).thenReturn(false);
            when(customerRepository.save(any(customers.class))).thenAnswer(inv -> inv.getArgument(0));
            when(customerMapper.toCustomerResponse(any(customers.class))).thenAnswer(inv -> toResp(inv.getArgument(0)));

            CustomerRequest req = validReq();
            req.setPhone("0900112233");

            CustomerResponse res = customerService.UpdateCustomer(1, req);

            assertEquals("0900112233", res.getPhone());
            verify(customerRepository).existsByPhone("0900112233");
            verify(customerRepository, never()).existsByCitizenId(anyString());
            verify(customerRepository).save(cur);
        }


        /**
         * Test Case: UT-CUS-020 - Giữ nguyên SĐT, đổi sang số giấy tờ mới chưa tồn tại | Loại: Normal (N) | Hàm: FN-CUS-002
         * Tiền điều kiện: Khách hàng id = 1 ("Trần Thị B", "0987654321", "079098765432") tồn tại
         * Dữ liệu đầu vào: Mã khách hàng: customerId = 1; Họ tên cập nhật: "Trần Thị B"; Số điện thoại cập nhật: "0987654321" (giữ nguyên hiện tại); Số giấy tờ cập nhật: "079111222333" (đổi sang số giấy tờ mới hợp lệ)
         * Đường đi Basis Path: P9 (D4 = Sai, D6 = Đúng, D7 = Sai, D8 = Sai)
         * Kết quả mong đợi: Chỉ kiểm tra trùng số giấy tờ; lưu thay đổi thành công ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-CUS-020: Giữ nguyên SĐT, đổi sang số giấy tờ mới chưa tồn tại")
        void utCus015_changeCitizenIdSuccess() {
            customers cur = existingCustomer();
            when(customerRepository.findById(1)).thenReturn(Optional.of(cur));
            when(customerRepository.existsByCitizenId("079111222333")).thenReturn(false);
            when(customerRepository.save(any(customers.class))).thenAnswer(inv -> inv.getArgument(0));
            when(customerMapper.toCustomerResponse(any(customers.class))).thenAnswer(inv -> toResp(inv.getArgument(0)));

            CustomerRequest req = validReq();
            req.setCitizenId("079111222333");

            CustomerResponse res = customerService.UpdateCustomer(1, req);

            assertEquals("079111222333", res.getCitizenId());
            verify(customerRepository, never()).existsByPhone(anyString());
            verify(customerRepository).existsByCitizenId("079111222333");
            verify(customerRepository).save(cur);
        }
    }

    // =========================================================================
    // FN-CUS-003: Xóa thông tin khách hàng (4 UT: UT-CUS-021 đến UT-CUS-024)
    // =========================================================================
    @Nested
    @DisplayName("FN-CUS-003: Xóa thông tin khách hàng (UC-CUS-003, V(G)=4)")
    class DeleteCustomerTests {

        /**
         * Test Case: UT-CUS-021 - Mã khách hàng xóa = null | Loại: Abnormal (A) | Hàm: FN-CUS-003
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra customerId khác null trước khi truy vấn)
         * Dữ liệu đầu vào: Mã khách hàng: customerId = null
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Không truy vấn và không gọi thao tác xóa (Lỗi thiếu mã khách hàng)
         */
        @Test
        @DisplayName("UT-CUS-021: Mã khách hàng xóa = null")
        void utCus021_nullIdOnDelete() {
            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> customerService.DeleteCustomerData(null));

            assertEquals("Mã khách hàng không được để trống", ex.getMessage());
            verifyNoInteractions(customerRepository);
        }

        /**
         * Test Case: UT-CUS-022 - Không tìm thấy hồ sơ khách hàng theo mã khi xóa | Loại: Abnormal (A) | Hàm: FN-CUS-003
         * Tiền điều kiện: Không tìm thấy hồ sơ khách hàng theo customerId = 99
         * Dữ liệu đầu vào: Mã khách hàng: customerId = 99
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Sai)
         * Kết quả mong đợi: Dừng xử lý, không gọi xóa bản ghi (Lỗi không tìm thấy khách hàng)
         */
        @Test
        @DisplayName("UT-CUS-022: Không tìm thấy hồ sơ khách hàng theo mã khi xóa")
        void utCus022_notFoundOnDelete() {
            when(customerRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> customerService.DeleteCustomerData(99));

            assertEquals("Khách hàng không tồn tại với customerId: 99", ex.getMessage());
            verify(customerRepository, never()).delete(any(customers.class));
        }

        /**
         * Test Case: UT-CUS-023 - Khách hàng phát sinh lỗi ràng buộc dữ liệu khi xóa | Loại: Abnormal (A) | Hàm: FN-CUS-003
         * Tiền điều kiện: Khách hàng id = 1 ("Trần Thị B") tồn tại và có giao dịch ràng buộc khóa ngoại
         * Dữ liệu đầu vào: Mã khách hàng: customerId = 1
         * Đường đi Basis Path: P3 (D1 = Sai, D2 = Đúng, D3 = Đúng)
         * Kết quả mong đợi: Hoàn tác giao dịch xóa, bảo toàn dữ liệu khách hàng id = 1 (Lỗi ràng buộc dữ liệu khi xóa khách hàng)
         */
        @Test
        @DisplayName("UT-CUS-023: Khách hàng phát sinh lỗi ràng buộc dữ liệu khi xóa")
        void utCus023_deleteConstraintFailure() {
            customers c = existingCustomer();
            when(customerRepository.findById(1)).thenReturn(Optional.of(c));
            doThrow(new RuntimeException("FK constraint")).when(customerRepository).delete(c);

            RuntimeException ex = assertThrows(
                    RuntimeException.class,
                    () -> customerService.DeleteCustomerData(1));

            assertEquals("Không thể xóa khách hàng. Vui lòng thử lại sau.", ex.getMessage());
        }

        /**
         * Test Case: UT-CUS-024 - Xóa khách hàng thành công | Loại: Normal (N) | Hàm: FN-CUS-003
         * Tiền điều kiện: Khách hàng id = 1 ("Trần Thị B") tồn tại và chưa phát sinh giao dịch tham chiếu
         * Dữ liệu đầu vào: Mã khách hàng: customerId = 1
         * Đường đi Basis Path: P4 (D1 = Sai, D2 = Đúng, D3 = Sai)
         * Kết quả mong đợi: Thực hiện xóa khách hàng id = 1 đúng một lần thành công ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-CUS-024: Xóa khách hàng thành công")
        void utCus024_deleteSuccess() {
            customers c = existingCustomer();
            when(customerRepository.findById(1)).thenReturn(Optional.of(c));

            customerService.DeleteCustomerData(1);

            verify(customerRepository, times(1)).delete(c);
        }
    }
}
