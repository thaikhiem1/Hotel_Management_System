package com.example.hotel.unittest;

import com.example.hotel.exception.DuplicateResourceException;
import com.example.hotel.exception.ResourceNotFoundException;
import com.example.hotel.mapper.RoomTypeMapper;
import com.example.hotel.models.dto.request.RoomTypeRequest;
import com.example.hotel.models.dto.response.RoomTypeResponse;
import com.example.hotel.models.entities.room_types;
import com.example.hotel.repositorys.RoomRepository;
import com.example.hotel.repositorys.RoomTypeRepository;
import com.example.hotel.services.impl.RoomTypesService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Bộ Unit Test phân hệ Quản lý Loại phòng (RTY).
 * Ánh xạ 1-1 từ Lab2_V2.xls (sheets FN-RTY-001, FN-RTY-002, FN-RTY-003) và TestDesignSpecification_V2.docx.
 * Tổng số test case: 13 (UT-RTY-001 đến UT-RTY-013).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("RTY - Unit Test Phân hệ Quản lý Loại phòng")
class RoomTypeUnitTest {

    @Mock RoomTypeRepository roomTypeRepository;
    @Mock RoomRepository roomRepository;
    @Mock RoomTypeMapper roomTypeMapper;

    @InjectMocks RoomTypesService roomTypesService;

    private static RoomTypeRequest validReq() {
        RoomTypeRequest r = new RoomTypeRequest();
        r.setRoomTypeName("Deluxe");
        r.setNumberOfBeds(2);
        r.setMaximumOccupancy(3);
        r.setDailyRate(new BigDecimal("800000"));
        r.setHourlyRate(new BigDecimal("200000"));
        return r;
    }

    private static room_types entity(Integer id, String name) {
        room_types rt = new room_types();
        rt.setRoomTypeId(id);
        rt.setRoomTypeName(name);
        rt.setNumberOfBeds(1);
        rt.setMaximumOccupancy(2);
        rt.setDailyRate(new BigDecimal("500000"));
        rt.setHourlyRate(new BigDecimal("150000"));
        return rt;
    }

    private static RoomTypeResponse toResp(room_types rt) {
        return new RoomTypeResponse(
                rt.getRoomTypeId(), rt.getRoomTypeName(),
                rt.getNumberOfBeds(), rt.getMaximumOccupancy(),
                rt.getDailyRate(), rt.getHourlyRate());
    }

    // =========================================================================
    // FN-RTY-001: Thêm loại phòng (4 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-RTY-001: Thêm loại phòng (UC-RTY-001, V(G)=3 + 1 biên)")
    class CreateRoomTypeTests {

        /**
         * UT-RTY-001 | Đường đi P1 (D1 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Giá thuê theo ngày (150.000) < Giá thuê theo giờ (200.000).
         * Kết quả mong đợi: Ném IllegalArgumentException; không kiểm tra trùng tên và không lưu.
         */
        @Test
        @DisplayName("UT-RTY-001: Giá thuê theo ngày nhỏ hơn giá thuê theo giờ")
        void utRty001_dailyRateLessThanHourlyRate() {
            RoomTypeRequest req = validReq();
            req.setDailyRate(new BigDecimal("150000"));
            req.setHourlyRate(new BigDecimal("200000"));

            assertThrows(IllegalArgumentException.class, () -> roomTypesService.createRoomType(req));
            verifyNoInteractions(roomTypeRepository, roomTypeMapper);
        }

        /**
         * UT-RTY-002 | Đường đi P2 (D1 = Sai, D2 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Tên loại phòng đã tồn tại trong hệ thống (không phân biệt hoa/thường).
         * Kết quả mong đợi: Ném DuplicateResourceException; không lưu.
         */
        @Test
        @DisplayName("UT-RTY-002: Giá hợp lệ nhưng tên loại phòng đã tồn tại")
        void utRty002_duplicateRoomTypeName() {
            RoomTypeRequest req = validReq();
            when(roomTypeRepository.existsByRoomTypeNameIgnoreCase("Deluxe")).thenReturn(true);

            assertThrows(DuplicateResourceException.class, () -> roomTypesService.createRoomType(req));
            verify(roomTypeRepository, never()).save(any());
        }

        /**
         * UT-RTY-003 | Đường đi P3 (D1 = Sai, D2 = Sai) | Loại: Normal (N)
         * Đầu vào: Giá hợp lệ, tên có khoảng trắng hai đầu và chữ hoa ("  DELUXE VIP  ") chưa tồn tại.
         * Kết quả mong đợi: Cắt khoảng trắng trước khi lưu 1 lần; trả về loại phòng mới.
         */
        @Test
        @DisplayName("UT-RTY-003: Thêm loại phòng thành công với tên có khoảng trắng hai đầu")
        void utRty003_createSuccessWithTrimmedName() {
            RoomTypeRequest req = validReq();
            req.setRoomTypeName("  DELUXE VIP  ");

            when(roomTypeRepository.existsByRoomTypeNameIgnoreCase("DELUXE VIP")).thenReturn(false);
            when(roomTypeMapper.toEntities(req)).thenReturn(entity(null, "  DELUXE VIP  "));
            when(roomTypeRepository.save(any(room_types.class))).thenAnswer(inv -> {
                room_types r = inv.getArgument(0);
                r.setRoomTypeId(1);
                return r;
            });
            when(roomTypeMapper.toRoomTypeResponse(any(room_types.class))).thenAnswer(inv -> toResp(inv.getArgument(0)));

            RoomTypeResponse res = roomTypesService.createRoomType(req);

            ArgumentCaptor<room_types> captor = ArgumentCaptor.forClass(room_types.class);
            verify(roomTypeRepository, times(1)).save(captor.capture());
            assertEquals("DELUXE VIP", captor.getValue().getRoomTypeName());
            assertEquals("DELUXE VIP", res.getRoomTypeName());
        }

        /**
         * UT-RTY-004 | Biên D1 | Loại: Boundary (B)
         * Đầu vào: Giá thuê theo ngày bằng đúng giá thuê theo giờ (300.000 == 300.000).
         * Kết quả mong đợi: Được chấp nhận (không rơi vào nhánh lỗi giá ngày < giá giờ) và tạo thành công.
         */
        @Test
        @DisplayName("UT-RTY-004: Biên D1 - Giá thuê theo ngày bằng đúng giá thuê theo giờ")
        void utRty004_dailyRateEqualsHourlyRate() {
            RoomTypeRequest req = validReq();
            req.setDailyRate(new BigDecimal("300000"));
            req.setHourlyRate(new BigDecimal("300000"));

            when(roomTypeRepository.existsByRoomTypeNameIgnoreCase("Deluxe")).thenReturn(false);
            when(roomTypeMapper.toEntities(req)).thenReturn(entity(null, "Deluxe"));
            when(roomTypeRepository.save(any(room_types.class))).thenAnswer(inv -> inv.getArgument(0));
            when(roomTypeMapper.toRoomTypeResponse(any(room_types.class))).thenAnswer(inv -> toResp(inv.getArgument(0)));

            RoomTypeResponse res = roomTypesService.createRoomType(req);

            verify(roomTypeRepository, times(1)).save(any(room_types.class));
            assertEquals("Deluxe", res.getRoomTypeName());
        }
    }

    // =========================================================================
    // FN-RTY-002: Cập nhật loại phòng (5 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-RTY-002: Cập nhật loại phòng (UC-RTY-002, V(G)=5)")
    class UpdateRoomTypeTests {

        /**
         * UT-RTY-005 | Đường đi P1 (D1 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Mã loại phòng null, 0 hoặc số âm.
         * Kết quả mong đợi: Ném IllegalArgumentException; không truy vấn và không lưu.
         */
        @Test
        @DisplayName("UT-RTY-005: Mã loại phòng null, 0 hoặc số âm")
        void utRty005_invalidId() {
            assertThrows(IllegalArgumentException.class, () -> roomTypesService.updateRoomType(null, validReq()));
            assertThrows(IllegalArgumentException.class, () -> roomTypesService.updateRoomType(0, validReq()));
            assertThrows(IllegalArgumentException.class, () -> roomTypesService.updateRoomType(-3, validReq()));
            verifyNoInteractions(roomTypeRepository);
        }

        /**
         * UT-RTY-006 | Đường đi P2 (D1 = Sai, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Mã hợp lệ nhưng kho dữ liệu không có bản ghi loại phòng.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không lưu.
         */
        @Test
        @DisplayName("UT-RTY-006: Không tìm thấy loại phòng theo mã")
        void utRty006_notFound() {
            when(roomTypeRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> roomTypesService.updateRoomType(99, validReq()));

            assertEquals("Không tìm thấy loại phòng với ID: 99", ex.getMessage());
            verify(roomTypeRepository, never()).save(any());
        }

        /**
         * UT-RTY-007 | Đường đi P3 (D1 = Sai, D2 = Đúng, D3 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Tìm thấy loại phòng nhưng giá ngày < giá giờ.
         * Kết quả mong đợi: Ném IllegalArgumentException; không kiểm tra trùng tên và không lưu.
         */
        @Test
        @DisplayName("UT-RTY-007: Giá thuê theo ngày nhỏ hơn giá thuê theo giờ khi cập nhật")
        void utRty007_dailyLessThanHourlyOnUpdate() {
            when(roomTypeRepository.findById(1)).thenReturn(Optional.of(entity(1, "Standard")));
            RoomTypeRequest req = validReq();
            req.setDailyRate(new BigDecimal("100000"));
            req.setHourlyRate(new BigDecimal("200000"));

            assertThrows(IllegalArgumentException.class, () -> roomTypesService.updateRoomType(1, req));
            verify(roomTypeRepository, never()).existsByRoomTypeNameIgnoreCaseAndRoomTypeIdNot(anyString(), anyInt());
            verify(roomTypeRepository, never()).save(any());
        }

        /**
         * UT-RTY-008 | Đường đi P4 (D1 = Sai, D2 = Đúng, D3 = Sai, D4 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Tên mới trùng loại phòng khác.
         * Kết quả mong đợi: Ném DuplicateResourceException; không lưu.
         */
        @Test
        @DisplayName("UT-RTY-008: Tên loại phòng mới trùng với loại phòng khác")
        void utRty008_duplicateNameOtherRoomType() {
            when(roomTypeRepository.findById(1)).thenReturn(Optional.of(entity(1, "Standard")));
            when(roomTypeRepository.existsByRoomTypeNameIgnoreCaseAndRoomTypeIdNot("Suite", 1)).thenReturn(true);

            RoomTypeRequest req = validReq();
            req.setRoomTypeName("Suite");

            assertThrows(DuplicateResourceException.class, () -> roomTypesService.updateRoomType(1, req));
            verify(roomTypeRepository, never()).save(any());
        }

        /**
         * UT-RTY-009 | Đường đi P5 (D1 = Sai, D2 = Đúng, D3 = Sai, D4 = Sai) | Loại: Normal (N)
         * Đầu vào: Tất cả 5 trường thông tin mới hợp lệ, không trùng loại phòng khác.
         * Kết quả mong đợi: Kiểm tra trùng loại trừ ID=1; cập nhật cả 5 trường và lưu 1 lần.
         */
        @Test
        @DisplayName("UT-RTY-009: Cập nhật đủ 5 trường loại phòng thành công")
        void utRty009_updateSuccess() {
            room_types cur = entity(1, "Standard");
            when(roomTypeRepository.findById(1)).thenReturn(Optional.of(cur));
            when(roomTypeRepository.existsByRoomTypeNameIgnoreCaseAndRoomTypeIdNot("Deluxe Plus", 1)).thenReturn(false);
            when(roomTypeRepository.save(any(room_types.class))).thenAnswer(inv -> inv.getArgument(0));
            when(roomTypeMapper.toRoomTypeResponse(any(room_types.class))).thenAnswer(inv -> toResp(inv.getArgument(0)));

            RoomTypeRequest req = new RoomTypeRequest();
            req.setRoomTypeName("  Deluxe Plus  ");
            req.setNumberOfBeds(3);
            req.setMaximumOccupancy(5);
            req.setDailyRate(new BigDecimal("1200000"));
            req.setHourlyRate(new BigDecimal("350000"));

            RoomTypeResponse res = roomTypesService.updateRoomType(1, req);

            assertEquals("Deluxe Plus", res.getRoomTypeName());
            assertEquals(3, res.getNumberOfBeds());
            assertEquals(5, res.getMaximumOccupancy());
            assertEquals(new BigDecimal("1200000"), res.getDailyRate());
            assertEquals(new BigDecimal("350000"), res.getHourlyRate());
            verify(roomTypeRepository).existsByRoomTypeNameIgnoreCaseAndRoomTypeIdNot("Deluxe Plus", 1);
            verify(roomTypeRepository, times(1)).save(cur);
        }
    }

    // =========================================================================
    // FN-RTY-003: Xóa loại phòng (4 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-RTY-003: Xóa loại phòng (UC-RTY-003, V(G)=4)")
    class DeleteRoomTypeTests {

        /**
         * UT-RTY-010 | Đường đi P1 (D1 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Mã loại phòng null, 0 hoặc số âm.
         * Kết quả mong đợi: Ném IllegalArgumentException; không truy vấn và không xóa.
         */
        @Test
        @DisplayName("UT-RTY-010: Mã loại phòng null, 0 hoặc số âm khi xóa")
        void utRty010_invalidIdOnDelete() {
            assertThrows(IllegalArgumentException.class, () -> roomTypesService.deleteRoomType(null));
            assertThrows(IllegalArgumentException.class, () -> roomTypesService.deleteRoomType(0));
            assertThrows(IllegalArgumentException.class, () -> roomTypesService.deleteRoomType(-1));
            verifyNoInteractions(roomTypeRepository, roomRepository);
        }

        /**
         * UT-RTY-011 | Đường đi P2 (D1 = Sai, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Không tìm thấy loại phòng theo mã 99.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không kiểm tra phòng tham chiếu và không xóa.
         */
        @Test
        @DisplayName("UT-RTY-011: Không tìm thấy loại phòng theo mã khi xóa")
        void utRty011_notFoundOnDelete() {
            when(roomTypeRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> roomTypesService.deleteRoomType(99));

            assertEquals("Không tìm thấy loại phòng với ID: 99", ex.getMessage());
            verifyNoInteractions(roomRepository);
            verify(roomTypeRepository, never()).delete(any());
        }

        /**
         * UT-RTY-012 | Đường đi P3 (D1 = Sai, D2 = Đúng, D3 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Loại phòng đang được ít nhất một phòng sử dụng.
         * Kết quả mong đợi: Ném IllegalStateException (thông báo chứa tên loại phòng); không gọi xóa.
         */
        @Test
        @DisplayName("UT-RTY-012: Loại phòng đang được phòng sử dụng -> từ chối xóa")
        void utRty012_inUseByRooms() {
            room_types rt = entity(1, "Standard");
            when(roomTypeRepository.findById(1)).thenReturn(Optional.of(rt));
            when(roomRepository.existsByRoomTypesRoomTypeId(1)).thenReturn(true);

            IllegalStateException ex = assertThrows(
                    IllegalStateException.class,
                    () -> roomTypesService.deleteRoomType(1));

            assertEquals("Không thể xóa loại phòng 'Standard' vì đang có phòng sử dụng loại phòng này", ex.getMessage());
            verify(roomTypeRepository, never()).delete(any());
        }

        /**
         * UT-RTY-013 | Đường đi P4 (D1 = Sai, D2 = Đúng, D3 = Sai) | Loại: Normal (N)
         * Tiền điều kiện: Loại phòng tồn tại và chưa có phòng nào sử dụng.
         * Kết quả mong đợi: Thực hiện xóa đúng 1 lần; không phát sinh ngoại lệ.
         */
        @Test
        @DisplayName("UT-RTY-013: Xóa loại phòng thành công khi chưa có phòng sử dụng")
        void utRty013_deleteSuccess() {
            room_types rt = entity(1, "Standard");
            when(roomTypeRepository.findById(1)).thenReturn(Optional.of(rt));
            when(roomRepository.existsByRoomTypesRoomTypeId(1)).thenReturn(false);

            roomTypesService.deleteRoomType(1);

            verify(roomTypeRepository, times(1)).delete(rt);
        }
    }
}
