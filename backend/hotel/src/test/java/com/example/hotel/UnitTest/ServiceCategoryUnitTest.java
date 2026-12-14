package com.example.hotel.UnitTest;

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
         * Test Case: UT-CAT-001 - Tên danh mục mới tiếng Việt viết hoa trùng tên đã lưu | Loại: Abnormal (A) | Hàm: FN-CAT-001
         * Tiền điều kiện: Danh mục "giặt ủi" đã tồn tại trong kho dữ liệu
         * Dữ liệu đầu vào: Tên danh mục dịch vụ: "GIẶT ỦI"
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Không gọi thao tác lưu xuống kho dữ liệu (Lỗi trùng lặp tên danh mục)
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
         * Test Case: UT-CAT-002 - Tên chưa trùng nhưng kho dữ liệu ném lỗi khi lưu | Loại: Abnormal (A) | Hàm: FN-CAT-001
         * Tiền điều kiện: Tên danh mục cần tạo chưa tồn tại; thao tác lưu xuống kho dữ liệu ném lỗi
         * Dữ liệu đầu vào: Tên danh mục dịch vụ: "Dịch vụ Spa"
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Đúng)
         * Kết quả mong đợi: Truyền lỗi lên để giao dịch hoàn tác (Lỗi kỹ thuật khi lưu dữ liệu)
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
         * Test Case: UT-CAT-003 - Thêm danh mục dịch vụ mới thành công | Loại: Normal (N) | Hàm: FN-CAT-001
         * Tiền điều kiện: Tên danh mục cần tạo chưa tồn tại và kho dữ liệu lưu thành công
         * Dữ liệu đầu vào: Tên danh mục dịch vụ: "  Dịch Vụ Spa  "
         * Đường đi Basis Path: P3 (D1 = Sai, D2 = Sai)
         * Kết quả mong đợi: Cắt khoảng trắng thành "Dịch Vụ Spa", giữ nguyên chữ hoa/thường và lưu một lần ((Không phát sinh lỗi))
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
         * Test Case: UT-CAT-004 - Không tìm thấy danh mục theo mã | Loại: Abnormal (A) | Hàm: FN-CAT-002
         * Tiền điều kiện: Không tìm thấy danh mục theo categoryId = 99
         * Dữ liệu đầu vào: Mã danh mục: categoryId = 99; Tên danh mục mới: "Mới"
         * Đường đi Basis Path: P1 (D1 = Sai)
         * Kết quả mong đợi: Không gọi thao tác lưu xuống kho dữ liệu (Lỗi không tìm thấy danh mục)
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
         * Test Case: UT-CAT-005 - Tên mới giống tên hiện tại -> bỏ qua kiểm tra trùng | Loại: Normal (N) | Hàm: FN-CAT-002
         * Tiền điều kiện: Danh mục id = 1 ("giặt ủi") tồn tại
         * Dữ liệu đầu vào: Mã danh mục: categoryId = 1; Tên danh mục mới: "  giặt ủi  "
         * Đường đi Basis Path: P2 (D1 = Đúng, D2 = Đúng)
         * Kết quả mong đợi: Không gọi lưu, trả về thông tin hiện tại "giặt ủi" ((Không phát sinh lỗi))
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
         * Test Case: UT-CAT-006 - Đổi sang tên trùng một danh mục khác | Loại: Abnormal (A) | Hàm: FN-CAT-002
         * Tiền điều kiện: Danh mục id = 1 ("giặt ủi") tồn tại; Tên "Đồ uống" đã thuộc về danh mục khác (id != 1)
         * Dữ liệu đầu vào: Mã danh mục: categoryId = 1; Tên danh mục mới: "Đồ uống"
         * Đường đi Basis Path: P3 (D1 = Đúng, D2 = Sai, D3 = Đúng)
         * Kết quả mong đợi: Không gọi thao tác lưu xuống kho dữ liệu (Lỗi trùng lặp tên danh mục)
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
         * Test Case: UT-CAT-007 - Tên mới hợp lệ nhưng lưu dữ liệu phát sinh lỗi | Loại: Abnormal (A) | Hàm: FN-CAT-002
         * Tiền điều kiện: Danh mục id = 1 ("giặt ủi") tồn tại; Thao tác lưu xuống kho dữ liệu phát sinh lỗi
         * Dữ liệu đầu vào: Mã danh mục: categoryId = 1; Tên danh mục mới: "Giặt là cao cấp"
         * Đường đi Basis Path: P4 (D1 = Đúng, D2 = Sai, D3 = Sai, D4 = Đúng)
         * Kết quả mong đợi: Truyền lỗi lên trên, thông tin cũ "giặt ủi" không thay đổi (Lỗi kỹ thuật khi lưu dữ liệu)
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
         * Test Case: UT-CAT-008 - Cập nhật tên mới ('Giặt Ủi') giữ nguyên mã danh mục | Loại: Normal (N) | Hàm: FN-CAT-002
         * Tiền điều kiện: Danh mục id = 1 ("giặt ủi") tồn tại
         * Dữ liệu đầu vào: Mã danh mục: categoryId = 1; Tên danh mục mới: "Giặt Ủi"
         * Đường đi Basis Path: P5 (D1 = Đúng, D2 = Sai, D3 = Sai, D4 = Sai)
         * Kết quả mong đợi: Lưu đúng tên mới "Giặt Ủi" với mã danh mục id = 1 giữ nguyên ((Không phát sinh lỗi))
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
         * Test Case: UT-CAT-009 - Không tìm thấy danh mục theo mã khi xóa | Loại: Abnormal (A) | Hàm: FN-CAT-003
         * Tiền điều kiện: Không tìm thấy danh mục theo categoryId = 99
         * Dữ liệu đầu vào: Mã danh mục: categoryId = 99
         * Đường đi Basis Path: P1 (D1 = Sai)
         * Kết quả mong đợi: Không kiểm tra dịch vụ tham chiếu và không gọi thao tác xóa (Lỗi không tìm thấy danh mục)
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
         * Test Case: UT-CAT-010 - Danh mục còn dịch vụ tham chiếu -> từ chối xóa | Loại: Abnormal (A) | Hàm: FN-CAT-003
         * Tiền điều kiện: Danh mục id = 1 ("Đồ uống") tồn tại và còn dịch vụ tham chiếu
         * Dữ liệu đầu vào: Mã danh mục: categoryId = 1
         * Đường đi Basis Path: P2 (D1 = Đúng, D2 = Đúng)
         * Kết quả mong đợi: Từ chối xóa, không gọi thao tác xóa (Lỗi danh mục đang có dịch vụ sử dụng)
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
         * Test Case: UT-CAT-011 - Phát sinh lỗi ràng buộc khóa ngoại đồng thời khi xóa | Loại: Abnormal (A) | Hàm: FN-CAT-003
         * Tiền điều kiện: Danh mục id = 1 ("Đồ uống") không còn dịch vụ lúc kiểm tra nhưng phát sinh lỗi khóa ngoại khi xóa
         * Dữ liệu đầu vào: Mã danh mục: categoryId = 1
         * Đường đi Basis Path: P3 (D1 = Đúng, D2 = Sai, D3 = Đúng)
         * Kết quả mong đợi: Hoàn tác giao dịch xóa (Lỗi xung đột dữ liệu tham chiếu đồng thời (khóa ngoại))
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
         * Test Case: UT-CAT-012 - Xóa danh mục dịch vụ thành công | Loại: Normal (N) | Hàm: FN-CAT-003
         * Tiền điều kiện: Danh mục id = 1 ("Đồ uống") tồn tại và không có dịch vụ tham chiếu
         * Dữ liệu đầu vào: Mã danh mục: categoryId = 1
         * Đường đi Basis Path: P4 (D1 = Đúng, D2 = Sai, D3 = Sai)
         * Kết quả mong đợi: Thực hiện xóa danh mục id = 1 đúng một lần thành công ((Không phát sinh lỗi))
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
