package com.example.hotel.UnitTest;

import com.example.hotel.mapper.CustomerMapper;
import com.example.hotel.models.dto.response.CustomerResponse;
import com.example.hotel.models.entities.customers;
import com.example.hotel.repositorys.CustomerRepository;
import com.example.hotel.services.impl.CustomerService;
import com.example.hotel.specification.CustomerSpecification;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit Test bổ sung cho tra cứu khách hàng (UC-CUS-003), nhằm tăng độ bao phủ CustomerService.
 * Nằm ngoài 120 ca của Lab2_V2.xls.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("CUS - Unit Test bổ sung: tra cứu khách hàng")
class CustomerSearchUnitTest {

    @Mock CustomerRepository customerRepository;
    @Mock CustomerMapper customerMapper;

    @InjectMocks CustomerService customerService;

    private MockedStatic<CustomerSpecification> specs;

    @BeforeEach
    void mockSpecifications() {
        specs = mockStatic(CustomerSpecification.class);
    }

    @AfterEach
    void releaseSpecifications() {
        specs.close();
    }

    @SuppressWarnings("unchecked")
    private void repositoryReturns(Page<customers> page) {
        when(customerRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(page);
    }

    @Test
    @DisplayName("CUS-BS-01: Không có bộ lọc -> phân trang, khách mới nhất trước, ánh xạ DTO")
    @SuppressWarnings("unchecked")
    void noFilters() {
        customers entity = new customers();
        CustomerResponse dto = mock(CustomerResponse.class);
        repositoryReturns(new PageImpl<>(List.of(entity)));
        when(customerMapper.toCustomerResponse(entity)).thenReturn(dto);

        Page<CustomerResponse> result = customerService.GetAllWithPagination(2, 16, null, null, null);

        assertEquals(1, result.getContent().size());
        assertSame(dto, result.getContent().get(0));
        ArgumentCaptor<Pageable> pageable = ArgumentCaptor.forClass(Pageable.class);
        verify(customerRepository).findAll(any(Specification.class), pageable.capture());
        assertEquals(2, pageable.getValue().getPageNumber());
        assertEquals(16, pageable.getValue().getPageSize());
        assertEquals(Sort.by(Sort.Direction.DESC, "customerId"), pageable.getValue().getSort());
        specs.verifyNoInteractions();
    }

    @Test
    @DisplayName("CUS-BS-02: Bộ lọc chỉ gồm khoảng trắng -> bỏ qua")
    void blankFiltersIgnored() {
        repositoryReturns(Page.empty());

        customerService.GetAllWithPagination(0, 16, "   ", "  ", " ");

        specs.verifyNoInteractions();
    }

    @Test
    @DisplayName("CUS-BS-03: Bộ lọc có giá trị -> cắt khoảng trắng rồi áp dụng")
    @SuppressWarnings("unchecked")
    void filtersTrimmedAndApplied() {
        Specification<customers> any = mock(Specification.class);
        specs.when(() -> CustomerSpecification.search(anyString())).thenReturn(any);
        specs.when(() -> CustomerSpecification.hasGender(anyString())).thenReturn(any);
        specs.when(() -> CustomerSpecification.hasNationality(anyString())).thenReturn(any);
        repositoryReturns(Page.empty());

        customerService.GetAllWithPagination(0, 16, "  An  ", "  Nữ  ", "  Việt Nam  ");

        specs.verify(() -> CustomerSpecification.search("An"));
        specs.verify(() -> CustomerSpecification.hasGender("Nữ"));
        specs.verify(() -> CustomerSpecification.hasNationality("Việt Nam"));
    }

    @Test
    @DisplayName("CUS-BS-04: Lỗi truy vấn -> thông báo tra cứu thất bại, giữ nguyên nguyên nhân")
    @SuppressWarnings("unchecked")
    void queryFailureWrapped() {
        RuntimeException cause = new RuntimeException("DB fail");
        when(customerRepository.findAll(any(Specification.class), any(Pageable.class))).thenThrow(cause);

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> customerService.GetAllWithPagination(0, 16, null, null, null));

        assertEquals("Không thể thực hiện tra cứu khách hàng. Vui lòng thử lại sau.", ex.getMessage());
        assertSame(cause, ex.getCause());
    }
}
