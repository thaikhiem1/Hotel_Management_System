package com.example.hotel.unittest;

import com.example.hotel.mapper.ServiceCategoriesMapper;
import com.example.hotel.models.dto.request.ServiceCategoriesRequest;
import com.example.hotel.models.dto.response.ServiceCategoriesResponse;
import com.example.hotel.models.entities.service_categories;
import com.example.hotel.repositorys.ServiceCategoriesRepository;
import com.example.hotel.repositorys.ServicesRepository;
import com.example.hotel.services.impl.ServiceCategoriesService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Bộ Unit Test phân hệ Quản lý Danh mục Dịch vụ (CAT).
 * Ánh xạ 1-1 từ Lab2_V2.xls (sheets FN-CAT-001, FN-CAT-002, FN-CAT-003) và TestDesignSpecification_V2.docx.
 * Tổng số test case: 12 (UT-CAT-001 đến UT-CAT-012).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("CAT - Unit Test Phân hệ Quản lý Danh mục Dịch vụ")
class ServiceCategoryUnitTest {

    @Mock ServiceCategoriesRepository serviceCategoriesRepository;
    @Mock ServiceCategoriesMapper serviceCategoriesMapper;
    @Mock ServicesRepository servicesRepository;

    @InjectMocks ServiceCategoriesService categoryService;

    private static service_categories category(Integer id, String name) {
        service_categories c = new service_categories();
        c.setServiceCategoriesId(id);
        c.setServiceCategoriesName(name);
        return c;
    }

    // =========================================================================
    // FN-CAT-001: Thêm danh mục dịch vụ (3 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-CAT-001: Thêm danh mục dịch vụ (UC-CAT-001, V(G)=3)")
    class CreateCategoryTests {

        /**
         * UT-CAT-001 | Đường đi P1 (D1 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Danh mục đã tồn tại (kiểm tra trùng tên).
         * Kết quả mong đợi: Ném RuntimeException("Tên loại dịch vụ này đã tồn tại"); không lưu.
         */
        @Test
        @DisplayName("UT-CAT-001: Tên danh mục mới tiếng Việt viết hoa trùng tên đã lưu")
        void utCat001_duplicateCategoryName() {
            ServiceCategoriesRequest req = new ServiceCategoriesRequest();
            req.setServiceCategoryName("GIẶT ỦI");
            when(serviceCategoriesRepository.existsByServiceCategoriesName("GIẶT ỦI")).thenReturn(true);

            RuntimeException ex = assertThrows(RuntimeException.class, () -> categoryService.create(req));

            assertEquals("Tên loại dịch vụ này đã tồn tại", ex.getMessage());
            verify(serviceCategoriesRepository, never()).save(any());
        }

        /**
         * UT-CAT-002 | Đường đi P2 (D1 = Sai, D2 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Tên chưa trùng nhưng thao tác lưu xuống kho dữ liệu ném ngoại lệ.
         * Kết quả mong đợi: Truyền ngoại lệ lên để giao dịch hoàn tác; không gọi mapper trả về.
         */
        @Test
        @DisplayName("UT-CAT-002: Tên chưa trùng nhưng kho dữ liệu ném lỗi khi lưu")
        void utCat002_saveFailurePropagates() {
            ServiceCategoriesRequest req = new ServiceCategoriesRequest();
            req.setServiceCategoryName("Dịch vụ Spa");
            service_categories mapped = category(null, "Dịch vụ Spa");

            when(serviceCategoriesRepository.existsByServiceCategoriesName("Dịch vụ Spa")).thenReturn(false);
            when(serviceCategoriesMapper.toEntity(req)).thenReturn(mapped);
            when(serviceCategoriesRepository.save(mapped)).thenThrow(new RuntimeException("DB error"));

            assertThrows(RuntimeException.class, () -> categoryService.create(req));
            verify(serviceCategoriesMapper, never()).toCategoriesResponse(any());
        }

        /**
         * UT-CAT-003 | Đường đi P3 (D1 = Sai, D2 = Sai) | Loại: Normal (N)
         * Đầu vào: Tên hợp lệ có khoảng trắng hai đầu ("  Dịch Vụ Spa  ").
         * Kết quả mong đợi: Lưu 1 lần và trả về thông tin danh mục đã tạo.
         */
        @Test
        @DisplayName("UT-CAT-003: Thêm danh mục dịch vụ mới thành công")
        void utCat003_createSuccess() {
            ServiceCategoriesRequest req = new ServiceCategoriesRequest();
            req.setServiceCategoryName("  Dịch Vụ Spa  ");
            service_categories mapped = category(null, "Dịch Vụ Spa");
            service_categories saved = category(1, "Dịch Vụ Spa");

            when(serviceCategoriesRepository.existsByServiceCategoriesName("  Dịch Vụ Spa  ")).thenReturn(false);
            when(serviceCategoriesMapper.toEntity(req)).thenReturn(mapped);
            when(serviceCategoriesRepository.save(mapped)).thenReturn(saved);
            when(serviceCategoriesMapper.toCategoriesResponse(saved))
                    .thenReturn(new ServiceCategoriesResponse(1, "Dịch Vụ Spa"));

            ServiceCategoriesResponse res = categoryService.create(req);

            assertEquals(1, res.getServiceCategoryId());
            assertEquals("Dịch Vụ Spa", res.getServiceCategoryName());
            verify(serviceCategoriesRepository, times(1)).save(mapped);
        }
    }

    // =========================================================================
    // FN-CAT-002: Cập nhật danh mục dịch vụ (5 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-CAT-002: Cập nhật danh mục dịch vụ (UC-CAT-002, V(G)=5)")
    class UpdateCategoryTests {

        /**
         * UT-CAT-004 | Đường đi P1 (D1 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Không tìm thấy danh mục theo mã 99.
         * Kết quả mong đợi: Ném IllegalArgumentException("Loại dịch vụ này không tồn tại"); không lưu.
         */
        @Test
        @DisplayName("UT-CAT-004: Không tìm thấy danh mục theo mã")
        void utCat004_categoryNotFound() {
            ServiceCategoriesRequest req = new ServiceCategoriesRequest();
            req.setServiceCategoryName("Mới");
            when(serviceCategoriesRepository.findById(99)).thenReturn(Optional.empty());

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> categoryService.update(99, req));

            assertEquals("Loại dịch vụ này không tồn tại", ex.getMessage());
            verify(serviceCategoriesRepository, never()).save(any());
        }

        /**
         * UT-CAT-005 | Đường đi P2 (D1 = Đúng, D2 = Đúng) | Loại: Normal (N)
         * Đầu vào: Tên mới giống tên hiện tại ("giặt ủi").
         * Kết quả mong đợi: Bỏ qua bước kiểm tra trùng với danh mục khác; trả về thông tin hiện tại.
         */
        @Test
        @DisplayName("UT-CAT-005: Tên mới giống tên hiện tại -> bỏ qua kiểm tra trùng")
        void utCat005_unchangedNameSkipsDuplicateCheck() {
            service_categories existing = category(1, "giặt ủi");
            ServiceCategoriesRequest req = new ServiceCategoriesRequest();
            req.setServiceCategoryName("giặt ủi");

            when(serviceCategoriesRepository.findById(1)).thenReturn(Optional.of(existing));
            when(serviceCategoriesRepository.save(existing)).thenReturn(existing);
            when(serviceCategoriesMapper.toCategoriesResponse(existing))
                    .thenReturn(new ServiceCategoriesResponse(1, "giặt ủi"));

            ServiceCategoriesResponse res = categoryService.update(1, req);

            assertEquals("giặt ủi", res.getServiceCategoryName());
            verify(serviceCategoriesRepository, never()).existsByServiceCategoriesName(anyString());
        }

        /**
         * UT-CAT-006 | Đường đi P3 (D1 = Đúng, D2 = Sai, D3 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Đổi sang tên trùng một danh mục khác.
         * Kết quả mong đợi: Ném IllegalArgumentException("Tên dịch vụ này đã tồn tại"); không lưu.
         */
        @Test
        @DisplayName("UT-CAT-006: Đổi sang tên trùng một danh mục khác")
        void utCat006_duplicateOtherCategoryName() {
            service_categories existing = category(1, "giặt ủi");
            ServiceCategoriesRequest req = new ServiceCategoriesRequest();
            req.setServiceCategoryName("Đồ uống");

            when(serviceCategoriesRepository.findById(1)).thenReturn(Optional.of(existing));
            when(serviceCategoriesRepository.existsByServiceCategoriesName("Đồ uống")).thenReturn(true);

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> categoryService.update(1, req));

            assertEquals("Tên dịch vụ này đã tồn tại", ex.getMessage());
            verify(serviceCategoriesRepository, never()).save(any());
        }

        /**
         * UT-CAT-007 | Đường đi P4 (D1 = Đúng, D2 = Sai, D3 = Sai, D4 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Tên hợp lệ nhưng lưu dữ liệu phát sinh lỗi.
         * Kết quả mong đợi: Truyền lỗi lên trên; thông tin phản hồi không được tạo.
         */
        @Test
        @DisplayName("UT-CAT-007: Tên mới hợp lệ nhưng lưu dữ liệu phát sinh lỗi")
        void utCat007_saveFailureOnUpdate() {
            service_categories existing = category(1, "giặt ủi");
            ServiceCategoriesRequest req = new ServiceCategoriesRequest();
            req.setServiceCategoryName("Giặt là cao cấp");

            when(serviceCategoriesRepository.findById(1)).thenReturn(Optional.of(existing));
            when(serviceCategoriesRepository.existsByServiceCategoriesName("Giặt là cao cấp")).thenReturn(false);
            when(serviceCategoriesRepository.save(existing)).thenThrow(new RuntimeException("DB fail"));

            assertThrows(RuntimeException.class, () -> categoryService.update(1, req));
            verifyNoInteractions(serviceCategoriesMapper);
        }

        /**
         * UT-CAT-008 | Đường đi P5 (D1 = Đúng, D2 = Sai, D3 = Sai, D4 = Sai) | Loại: Normal (N)
         * Đầu vào: Đổi chữ hoa/thường ("giặt ủi" -> "Giặt Ủi") hoặc tên mới hợp lệ.
         * Kết quả mong đợi: Lưu đúng tên mới với mã danh mục giữ nguyên (ID=1).
         */
        @Test
        @DisplayName("UT-CAT-008: Cập nhật tên mới ('Giặt Ủi') giữ nguyên mã danh mục")
        void utCat008_updateSuccessPreservesId() {
            service_categories existing = category(1, "giặt ủi");
            ServiceCategoriesRequest req = new ServiceCategoriesRequest();
            req.setServiceCategoryName("Giặt Ủi");

            when(serviceCategoriesRepository.findById(1)).thenReturn(Optional.of(existing));
            when(serviceCategoriesRepository.existsByServiceCategoriesName("Giặt Ủi")).thenReturn(false);
            when(serviceCategoriesRepository.save(any(service_categories.class))).thenAnswer(inv -> inv.getArgument(0));
            when(serviceCategoriesMapper.toCategoriesResponse(any(service_categories.class)))
                    .thenAnswer(inv -> {
                        service_categories c = inv.getArgument(0);
                        return new ServiceCategoriesResponse(c.getServiceCategoriesId(), c.getServiceCategoriesName());
                    });

            ServiceCategoriesResponse res = categoryService.update(1, req);

            assertEquals(1, res.getServiceCategoryId());
            assertEquals("Giặt Ủi", res.getServiceCategoryName());
            verify(serviceCategoriesRepository, times(1)).save(existing);
        }
    }

    // =========================================================================
    // FN-CAT-003: Xóa danh mục dịch vụ (4 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-CAT-003: Xóa danh mục dịch vụ (UC-CAT-003, V(G)=4)")
    class DeleteCategoryTests {

        /**
         * UT-CAT-009 | Đường đi P1 (D1 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Không tìm thấy danh mục theo mã 99.
         * Kết quả mong đợi: Ném IllegalArgumentException; không kiểm tra dịch vụ tham chiếu và không xóa.
         */
        @Test
        @DisplayName("UT-CAT-009: Không tìm thấy danh mục theo mã khi xóa")
        void utCat009_notFoundOnDelete() {
            when(serviceCategoriesRepository.findById(99)).thenReturn(Optional.empty());

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> categoryService.Delete(99));

            assertEquals("Loại dịch vụ này không tồn tại", ex.getMessage());
            verifyNoInteractions(servicesRepository);
            verify(serviceCategoriesRepository, never()).delete(any());
        }

        /**
         * UT-CAT-010 | Đường đi P2 (D1 = Đúng, D2 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Tồn tại dịch vụ đang gắn danh mục này.
         * Kết quả mong đợi: Ném IllegalArgumentException; không gọi thao tác xóa.
         */
        @Test
        @DisplayName("UT-CAT-010: Danh mục còn dịch vụ tham chiếu -> từ chối xóa")
        void utCat010_hasReferencingServices() {
            service_categories existing = category(1, "Đồ uống");
            when(serviceCategoriesRepository.findById(1)).thenReturn(Optional.of(existing));
            when(servicesRepository.existsByCategoryServiceCategoriesId(1)).thenReturn(true);

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> categoryService.Delete(1));

            assertEquals("Loại dich vụ này đã phát sinh dữ liệu không thể xóa", ex.getMessage());
            verify(serviceCategoriesRepository, never()).delete(any());
        }

        /**
         * UT-CAT-011 | Đường đi P3 (D1 = Đúng, D2 = Sai, D3 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Không thấy tham chiếu lúc kiểm tra nhưng phát sinh ràng buộc khóa ngoại đồng thời khi xóa.
         * Kết quả mong đợi: Ném lỗi vi phạm toàn vẹn dữ liệu để hoàn tác giao dịch.
         */
        @Test
        @DisplayName("UT-CAT-011: Phát sinh lỗi ràng buộc khóa ngoại đồng thời khi xóa")
        void utCat011_foreignKeyViolationOnDelete() {
            service_categories existing = category(1, "Đồ uống");
            when(serviceCategoriesRepository.findById(1)).thenReturn(Optional.of(existing));
            when(servicesRepository.existsByCategoryServiceCategoriesId(1)).thenReturn(false);
            doThrow(new DataIntegrityViolationException("FK violation"))
                    .when(serviceCategoriesRepository).delete(existing);

            assertThrows(DataIntegrityViolationException.class, () -> categoryService.Delete(1));
        }

        /**
         * UT-CAT-012 | Đường đi P4 (D1 = Đúng, D2 = Sai, D3 = Sai) | Loại: Normal (N)
         * Tiền điều kiện: Danh mục tồn tại và chưa có dịch vụ tham chiếu.
         * Kết quả mong đợi: Gọi xóa đúng 1 lần thành công.
         */
        @Test
        @DisplayName("UT-CAT-012: Xóa danh mục dịch vụ thành công")
        void utCat012_deleteSuccess() {
            service_categories existing = category(1, "Đồ uống");
            when(serviceCategoriesRepository.findById(1)).thenReturn(Optional.of(existing));
            when(servicesRepository.existsByCategoryServiceCategoriesId(1)).thenReturn(false);

            categoryService.Delete(1);

            verify(serviceCategoriesRepository, times(1)).delete(existing);
        }
    }
}
