package com.example.hotel.unittest;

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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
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
         * UT-CUS-001 | Đường đi P1 (D1 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Họ và tên là null hoặc chỉ chứa khoảng trắng.
         * Kết quả mong đợi: Ném IllegalArgumentException("Họ và tên không được để trống"); không kiểm tra trùng và không lưu.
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
         * UT-CUS-002 | Đường đi P2 (D1 = Sai, D2 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Số điện thoại đã tồn tại trong kho dữ liệu.
         * Kết quả mong đợi: Ném DuplicateResourceException("Số điện thoại", ...); không kiểm tra giấy tờ và không lưu.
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
         * UT-CUS-003 | Đường đi P3 (D1 = Sai, D2 = Sai, D3 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: SĐT chưa trùng nhưng số giấy tờ tùy thân/hộ chiếu đã tồn tại.
         * Kết quả mong đợi: Ném DuplicateResourceException("Số giấy tờ tùy thân/hộ chiếu", ...); không lưu.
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
         * UT-CUS-004 | Đường đi P4 (D1..D3 = Sai, D4 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Dữ liệu hợp lệ nhưng thao tác lưu ném ngoại lệ kỹ thuật.
         * Kết quả mong đợi: Ném RuntimeException("Không thể lưu thông tin khách hàng..."); không gọi mapper.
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
         * UT-CUS-005 | Đường đi P5 (D1..D4 = Sai) | Loại: Normal (N)
         * Đầu vào: Tất cả 5 trường hợp lệ có khoảng trắng thừa hai đầu.
         * Kết quả mong đợi: Cắt khoảng trắng tất cả trường trước khi kiểm tra trùng và lưu; trả về khách hàng vừa tạo.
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
         * UT-CUS-006 | Bổ sung D1 | Loại: Abnormal (A)
         * Đầu vào: Lần lượt từng trường bắt buộc (SĐT, số giấy tờ, quốc tịch, giới tính) bị rỗng hoặc null.
         * Kết quả mong đợi: Mỗi trường rỗng đều bị chặn ngay với thông báo tên trường tương ứng.
         */
        @Test
        @DisplayName("UT-CUS-006: Kiểm tra lần lượt từng trường bắt buộc (SĐT, giấy tờ, quốc tịch, giới tính) rỗng")
        void utCus006_eachRequiredFieldRejected() {
            CustomerRequest missingPhone = validReq();
            missingPhone.setPhone("  ");
            assertEquals("Số điện thoại không được để trống",
                    assertThrows(IllegalArgumentException.class, () -> customerService.CreateCustomer(missingPhone)).getMessage());

            CustomerRequest missingCitizen = validReq();
            missingCitizen.setCitizenId(null);
            assertEquals("Số giấy tờ tùy thân/hộ chiếu không được để trống",
                    assertThrows(IllegalArgumentException.class, () -> customerService.CreateCustomer(missingCitizen)).getMessage());

            CustomerRequest missingNationality = validReq();
            missingNationality.setNationality("  ");
            assertEquals("Quốc tịch không được để trống",
                    assertThrows(IllegalArgumentException.class, () -> customerService.CreateCustomer(missingNationality)).getMessage());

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
         * UT-CUS-007 | Đường đi P1 (D1 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Mã khách hàng là null, 0 hoặc số âm.
         * Kết quả mong đợi: Ném IllegalArgumentException; không truy vấn kho dữ liệu.
         */
        @Test
        @DisplayName("UT-CUS-007: Mã khách hàng là null, 0 hoặc số âm")
        void utCus007_invalidCustomerId() {
            assertThrows(IllegalArgumentException.class, () -> customerService.UpdateCustomer(null, validReq()));
            assertThrows(IllegalArgumentException.class, () -> customerService.UpdateCustomer(0, validReq()));
            assertThrows(IllegalArgumentException.class, () -> customerService.UpdateCustomer(-1, validReq()));
            verifyNoInteractions(customerRepository);
        }

        /**
         * UT-CUS-008 | Đường đi P2 (D1 = Sai, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Mã hợp lệ nhưng không có hồ sơ trong hệ thống.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không lưu.
         */
        @Test
        @DisplayName("UT-CUS-008: Mã hợp lệ nhưng không tìm thấy khách hàng")
        void utCus008_customerNotFound() {
            when(customerRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> customerService.UpdateCustomer(99, validReq()));

            assertEquals("Khách hàng không tồn tại với customerId: 99", ex.getMessage());
            verify(customerRepository, never()).save(any());
        }

        /**
         * UT-CUS-009 | Đường đi P3 (D2 = Đúng, D3 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Một trường bắt buộc mới chỉ gồm khoảng trắng.
         * Kết quả mong đợi: Ném IllegalArgumentException; không lưu.
         */
        @Test
        @DisplayName("UT-CUS-009: Trường bắt buộc mới chỉ gồm khoảng trắng")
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
         * UT-CUS-010 | Đường đi P4 (D3 = Sai, D4 = Đúng, D5 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Đổi sang SĐT khác đã tồn tại trong hệ thống.
         * Kết quả mong đợi: Ném DuplicateResourceException; không lưu.
         */
        @Test
        @DisplayName("UT-CUS-010: Đổi sang SĐT mới đã tồn tại ở khách hàng khác")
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
         * UT-CUS-011 | Đường đi P5 (D4 = Sai, D6 = Đúng, D7 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Giữ nguyên SĐT nhưng đổi số giấy tờ sang mã đã tồn tại.
         * Kết quả mong đợi: Ném DuplicateResourceException; không lưu.
         */
        @Test
        @DisplayName("UT-CUS-011: SĐT không đổi nhưng đổi số giấy tờ sang mã đã tồn tại")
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
         * UT-CUS-012 | Đường đi P6 (D4 = Sai, D6 = Sai, D8 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Dữ liệu hợp lệ nhưng thao tác lưu cập nhật phát sinh lỗi kỹ thuật.
         * Kết quả mong đợi: Ném RuntimeException("Không thể cập nhật thông tin khách hàng..."); không gọi mapper.
         */
        @Test
        @DisplayName("UT-CUS-012: Thao tác lưu cập nhật phát sinh lỗi kỹ thuật")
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
         * UT-CUS-013 | Đường đi P7 (D4 = Sai, D6 = Sai, D8 = Sai) | Loại: Normal (N)
         * Đầu vào: Giữ nguyên SĐT và số giấy tờ hiện tại, chỉ sửa họ tên / quốc tịch.
         * Kết quả mong đợi: Không gọi kiểm tra trùng SĐT và giấy tờ; lưu thành công.
         */
        @Test
        @DisplayName("UT-CUS-013: Giữ nguyên SĐT và số giấy tờ, chỉ sửa họ tên -> bỏ qua kiểm tra trùng")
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
         * UT-CUS-014 | Đường đi P8 (D4 = Đúng, D5 = Sai, D6 = Sai, D8 = Sai) | Loại: Normal (N)
         * Đầu vào: Đổi sang SĐT mới chưa tồn tại, giữ nguyên số giấy tờ.
         * Kết quả mong đợi: Chỉ kiểm tra trùng SĐT; lưu thay đổi thành công.
         */
        @Test
        @DisplayName("UT-CUS-014: Đổi sang SĐT mới chưa tồn tại, giữ nguyên số giấy tờ")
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
         * UT-CUS-015 | Đường đi P9 (D4 = Sai, D6 = Đúng, D7 = Sai, D8 = Sai) | Loại: Normal (N)
         * Đầu vào: Giữ nguyên SĐT, đổi sang số giấy tờ mới chưa tồn tại.
         * Kết quả mong đợi: Chỉ kiểm tra trùng số giấy tờ; lưu thay đổi thành công.
         */
        @Test
        @DisplayName("UT-CUS-015: Giữ nguyên SĐT, đổi sang số giấy tờ mới chưa tồn tại")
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
}
