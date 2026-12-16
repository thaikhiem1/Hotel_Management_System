package com.example.hotel.UnitTest;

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

import static org.junit.jupiter.api.Assertions.assertTrue;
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
         * Test Case: UT-RTY-001 - Giá thuê theo ngày nhỏ hơn giá thuê theo giờ | Loại: Abnormal (A) | Hàm: FN-RTY-001
         * Tiền điều kiện: Tên loại phòng cần tạo chưa tồn tại trong hệ thống
         * Dữ liệu đầu vào: Tên loại phòng / Số giường / Sức chứa: name = "Deluxe", numberOfBeds = 2, maximumOccupancy = 3; Giá thuê theo ngày / giờ: dailyRate = 150.000, hourlyRate = 200.000 (ngày < giờ)
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Không kiểm tra trùng tên và không lưu (Lỗi tham số giá không hợp lệ)
         */
        @Test
        @DisplayName("UT-RTY-001: Giá thuê theo ngày nhỏ hơn giá thuê theo giờ")
        void utRty001_dailyRateLessThanHourlyRate() {
            RoomTypeRequest req = validReq();
            req.setDailyRate(new BigDecimal("150000"));
            req.setHourlyRate(new BigDecimal("200000"));

            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> roomTypesService.createRoomType(req));
            assertTrue(thrown.getMessage().contains("Giá thuê theo ngày ("), thrown.getMessage());
            assertTrue(thrown.getMessage().contains("không được nhỏ hơn giá thuê theo giờ"), thrown.getMessage());
            verifyNoInteractions(roomTypeRepository, roomTypeMapper);
        }


        /**
         * Test Case: UT-RTY-002 - Giá hợp lệ nhưng tên loại phòng đã tồn tại | Loại: Abnormal (A) | Hàm: FN-RTY-001
         * Tiền điều kiện: Tên loại phòng "Deluxe" đã tồn tại trong kho dữ liệu
         * Dữ liệu đầu vào: Tên loại phòng / Số giường / Sức chứa: name = "Deluxe", numberOfBeds = 2, maximumOccupancy = 3; Giá thuê theo ngày / giờ: dailyRate = 800.000, hourlyRate = 200.000 (ngày > giờ)
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Đúng)
         * Kết quả mong đợi: Không lưu loại phòng (Lỗi trùng lặp tên loại phòng)
         */
        @Test
        @DisplayName("UT-RTY-002: Giá hợp lệ nhưng tên loại phòng đã tồn tại")
        void utRty002_duplicateRoomTypeName() {
            RoomTypeRequest req = validReq();
            when(roomTypeRepository.existsByRoomTypeNameIgnoreCase("Deluxe")).thenReturn(true);

            DuplicateResourceException thrown = assertThrows(DuplicateResourceException.class, () -> roomTypesService.createRoomType(req));
            assertTrue(thrown.getMessage().contains("Tên loại phòng"), thrown.getMessage());
            assertTrue(thrown.getMessage().contains("đã tồn tại trong hệ thống"), thrown.getMessage());
            verify(roomTypeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-RTY-003 - Thêm loại phòng thành công với tên có khoảng trắng hai đầu | Loại: Normal (N) | Hàm: FN-RTY-001
         * Tiền điều kiện: Tên loại phòng cần tạo chưa tồn tại trong hệ thống
         * Dữ liệu đầu vào: Tên loại phòng / Số giường / Sức chứa: name = "  DELUXE VIP  ", numberOfBeds = 2, maximumOccupancy = 3; Giá thuê theo ngày / giờ: dailyRate = 800.000, hourlyRate = 200.000 (ngày > giờ)
         * Đường đi Basis Path: P3 (D1 = Sai, D2 = Sai)
         * Kết quả mong đợi: Cắt khoảng trắng thành "DELUXE VIP", lưu một lần và trả về thông tin loại phòng mới ((Không phát sinh lỗi))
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
         * Test Case: UT-RTY-004 - Biên D1 - Giá thuê theo ngày bằng đúng giá thuê theo giờ | Loại: Boundary (B) | Hàm: FN-RTY-001
         * Tiền điều kiện: Tên loại phòng cần tạo chưa tồn tại trong hệ thống
         * Dữ liệu đầu vào: Tên loại phòng / Số giường / Sức chứa: name = "Deluxe", numberOfBeds = 2, maximumOccupancy = 3; Giá thuê theo ngày / giờ: dailyRate = 300.000, hourlyRate = 300.000 (biên ngày = giờ)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Chấp nhận giá bằng nhau 300.000 = 300.000, lưu loại phòng "Deluxe" thành công ((Không phát sinh lỗi))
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
         * Test Case: UT-RTY-005 - Mã loại phòng cập nhật = null | Loại: Abnormal (A) | Hàm: FN-RTY-002
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra id <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã loại phòng: roomTypeId = null; Tên / Số giường / Sức chứa mới: name = "Deluxe", beds = 2, maxOccupancy = 3; Giá thuê theo ngày / giờ mới: dailyRate = 800.000, hourlyRate = 200.000
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Không truy vấn kho dữ liệu và không lưu (Lỗi mã loại phòng không hợp lệ)
         */
        @Test
        @DisplayName("UT-RTY-005: Mã loại phòng cập nhật = null")
        void utRty005a_nullId() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> roomTypesService.updateRoomType(null, validReq()));
            assertTrue(thrown.getMessage().contains("Mã loại phòng không hợp lệ"), thrown.getMessage());
            verifyNoInteractions(roomTypeRepository);
        }


        /**
         * Test Case: UT-RTY-006 - Biên mã loại phòng cập nhật = 0 | Loại: Boundary (B) | Hàm: FN-RTY-002
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra id <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã loại phòng: roomTypeId = 0 (biên dưới); Tên / Số giường / Sức chứa mới: name = "Deluxe", beds = 2, maxOccupancy = 3; Giá thuê theo ngày / giờ mới: dailyRate = 800.000, hourlyRate = 200.000
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Không truy vấn kho dữ liệu và không lưu (Lỗi mã loại phòng không hợp lệ)
         */
        @Test
        @DisplayName("UT-RTY-006: Biên mã loại phòng cập nhật = 0")
        void utRty005b_zeroId() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> roomTypesService.updateRoomType(0, validReq()));
            assertTrue(thrown.getMessage().contains("Mã loại phòng không hợp lệ"), thrown.getMessage());
            verifyNoInteractions(roomTypeRepository);
        }


        /**
         * Test Case: UT-RTY-007 - Mã loại phòng cập nhật số âm (-3) | Loại: Abnormal (A) | Hàm: FN-RTY-002
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra id <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã loại phòng: roomTypeId = -3 (số âm); Tên / Số giường / Sức chứa mới: name = "Deluxe", beds = 2, maxOccupancy = 3; Giá thuê theo ngày / giờ mới: dailyRate = 800.000, hourlyRate = 200.000
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Không truy vấn kho dữ liệu và không lưu (Lỗi mã loại phòng không hợp lệ)
         */
        @Test
        @DisplayName("UT-RTY-007: Mã loại phòng cập nhật số âm (-3)")
        void utRty005c_negativeId() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> roomTypesService.updateRoomType(-3, validReq()));
            assertTrue(thrown.getMessage().contains("Mã loại phòng không hợp lệ"), thrown.getMessage());
            verifyNoInteractions(roomTypeRepository);
        }


        /**
         * Test Case: UT-RTY-008 - Không tìm thấy loại phòng theo mã | Loại: Abnormal (A) | Hàm: FN-RTY-002
         * Tiền điều kiện: Không tìm thấy loại phòng với id = 99
         * Dữ liệu đầu vào: Mã loại phòng: roomTypeId = 99; Tên / Số giường / Sức chứa mới: name = "Deluxe", beds = 2, maxOccupancy = 3; Giá thuê theo ngày / giờ mới: dailyRate = 800.000, hourlyRate = 200.000
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Sai)
         * Kết quả mong đợi: Không lưu dữ liệu (Lỗi không tìm thấy loại phòng)
         */
        @Test
        @DisplayName("UT-RTY-008: Không tìm thấy loại phòng theo mã")
        void utRty006_notFound() {
            when(roomTypeRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> roomTypesService.updateRoomType(99, validReq()));

            assertEquals("Không tìm thấy loại phòng với ID: 99", ex.getMessage());
            verify(roomTypeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-RTY-009 - Giá thuê theo ngày nhỏ hơn giá thuê theo giờ khi cập nhật | Loại: Abnormal (A) | Hàm: FN-RTY-002
         * Tiền điều kiện: Loại phòng id = 1 ("Standard", 500.000/150.000) tồn tại
         * Dữ liệu đầu vào: Mã loại phòng: roomTypeId = 1; Tên / Số giường / Sức chứa mới: name = "Deluxe", beds = 2, maxOccupancy = 3; Giá thuê theo ngày / giờ mới: dailyRate = 100.000, hourlyRate = 200.000 (ngày < giờ)
         * Đường đi Basis Path: P3 (D1 = Sai, D2 = Đúng, D3 = Đúng)
         * Kết quả mong đợi: Không kiểm tra trùng tên và không lưu (Lỗi tham số giá không hợp lệ)
         */
        @Test
        @DisplayName("UT-RTY-009: Giá thuê theo ngày nhỏ hơn giá thuê theo giờ khi cập nhật")
        void utRty007_dailyLessThanHourlyOnUpdate() {
            when(roomTypeRepository.findById(1)).thenReturn(Optional.of(entity(1, "Standard")));
            RoomTypeRequest req = validReq();
            req.setDailyRate(new BigDecimal("100000"));
            req.setHourlyRate(new BigDecimal("200000"));

            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> roomTypesService.updateRoomType(1, req));
            assertTrue(thrown.getMessage().contains("Giá thuê theo ngày ("), thrown.getMessage());
            assertTrue(thrown.getMessage().contains("không được nhỏ hơn giá thuê theo giờ"), thrown.getMessage());
            verify(roomTypeRepository, never()).existsByRoomTypeNameIgnoreCaseAndRoomTypeIdNot(anyString(), anyInt());
            verify(roomTypeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-RTY-010 - Tên loại phòng mới trùng với loại phòng khác | Loại: Abnormal (A) | Hàm: FN-RTY-002
         * Tiền điều kiện: Loại phòng id = 1 ("Standard", 500.000/150.000) tồn tại; Tên mới "Suite" đã thuộc về loại phòng khác (id != 1)
         * Dữ liệu đầu vào: Mã loại phòng: roomTypeId = 1; Tên / Số giường / Sức chứa mới: name = "Suite", beds = 2, maxOccupancy = 3; Giá thuê theo ngày / giờ mới: dailyRate = 800.000, hourlyRate = 200.000
         * Đường đi Basis Path: P4 (D1 = Sai, D2 = Đúng, D3 = Sai, D4 = Đúng)
         * Kết quả mong đợi: Dừng xử lý, không lưu (Lỗi trùng lặp tên loại phòng)
         */
        @Test
        @DisplayName("UT-RTY-010: Tên loại phòng mới trùng với loại phòng khác")
        void utRty008_duplicateNameOtherRoomType() {
            when(roomTypeRepository.findById(1)).thenReturn(Optional.of(entity(1, "Standard")));
            when(roomTypeRepository.existsByRoomTypeNameIgnoreCaseAndRoomTypeIdNot("Suite", 1)).thenReturn(true);

            RoomTypeRequest req = validReq();
            req.setRoomTypeName("Suite");

            assertThrows(DuplicateResourceException.class, () -> roomTypesService.updateRoomType(1, req));
            verify(roomTypeRepository, never()).save(any());
        }


        /**
         * Test Case: UT-RTY-011 - Cập nhật đủ 5 trường loại phòng thành công | Loại: Normal (N) | Hàm: FN-RTY-002
         * Tiền điều kiện: Loại phòng id = 1 ("Standard", 500.000/150.000) tồn tại
         * Dữ liệu đầu vào: Mã loại phòng: roomTypeId = 1; Tên / Số giường / Sức chứa mới: name = "  Deluxe Plus  ", beds = 3, maxOccupancy = 5; Giá thuê theo ngày / giờ mới: dailyRate = 1.200.000, hourlyRate = 350.000
         * Đường đi Basis Path: P5 (D1 = Sai, D2 = Đúng, D3 = Sai, D4 = Sai)
         * Kết quả mong đợi: Kiểm tra trùng loại trừ id = 1, cập nhật đủ 5 trường ("Deluxe Plus", 3, 5, 1.200.000, 350.000) và lưu một lần ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-RTY-011: Cập nhật đủ 5 trường loại phòng thành công")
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
         * Test Case: UT-RTY-012 - Mã loại phòng xóa = null | Loại: Abnormal (A) | Hàm: FN-RTY-003
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra id <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã loại phòng: roomTypeId = null
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Không truy vấn và không gọi thao tác xóa (Lỗi mã loại phòng không hợp lệ)
         */
        @Test
        @DisplayName("UT-RTY-012: Mã loại phòng xóa = null")
        void utRty010a_nullIdOnDelete() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> roomTypesService.deleteRoomType(null));
            assertTrue(thrown.getMessage().contains("Mã loại phòng không hợp lệ"), thrown.getMessage());
            verifyNoInteractions(roomTypeRepository, roomRepository);
        }


        /**
         * Test Case: UT-RTY-013 - Biên mã loại phòng xóa = 0 | Loại: Boundary (B) | Hàm: FN-RTY-003
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra id <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã loại phòng: roomTypeId = 0 (biên dưới)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Không truy vấn và không gọi thao tác xóa (Lỗi mã loại phòng không hợp lệ)
         */
        @Test
        @DisplayName("UT-RTY-013: Biên mã loại phòng xóa = 0")
        void utRty010b_zeroIdOnDelete() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> roomTypesService.deleteRoomType(0));
            assertTrue(thrown.getMessage().contains("Mã loại phòng không hợp lệ"), thrown.getMessage());
            verifyNoInteractions(roomTypeRepository, roomRepository);
        }


        /**
         * Test Case: UT-RTY-014 - Mã loại phòng xóa số âm (-1) | Loại: Abnormal (A) | Hàm: FN-RTY-003
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra id <= 0 trước khi truy vấn kho dữ liệu)
         * Dữ liệu đầu vào: Mã loại phòng: roomTypeId = -1 (số âm)
         * Đường đi Basis Path: Basis Path
         * Kết quả mong đợi: Không truy vấn và không gọi thao tác xóa (Lỗi mã loại phòng không hợp lệ)
         */
        @Test
        @DisplayName("UT-RTY-014: Mã loại phòng xóa số âm (-1)")
        void utRty010c_negativeIdOnDelete() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> roomTypesService.deleteRoomType(-1));
            assertTrue(thrown.getMessage().contains("Mã loại phòng không hợp lệ"), thrown.getMessage());
            verifyNoInteractions(roomTypeRepository, roomRepository);
        }


        /**
         * Test Case: UT-RTY-015 - Không tìm thấy loại phòng theo mã khi xóa | Loại: Abnormal (A) | Hàm: FN-RTY-003
         * Tiền điều kiện: Không tìm thấy loại phòng theo id = 99
         * Dữ liệu đầu vào: Mã loại phòng: roomTypeId = 99
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Sai)
         * Kết quả mong đợi: Không kiểm tra tham chiếu phòng và không gọi xóa (Lỗi không tìm thấy loại phòng)
         */
        @Test
        @DisplayName("UT-RTY-015: Không tìm thấy loại phòng theo mã khi xóa")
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
         * Test Case: UT-RTY-016 - Loại phòng đang được phòng sử dụng -> từ chối xóa | Loại: Abnormal (A) | Hàm: FN-RTY-003
         * Tiền điều kiện: Loại phòng id = 1 ("Standard") tồn tại và đang có phòng tham chiếu
         * Dữ liệu đầu vào: Mã loại phòng: roomTypeId = 1
         * Đường đi Basis Path: P3 (D1 = Sai, D2 = Đúng, D3 = Đúng)
         * Kết quả mong đợi: Từ chối xóa, giữ nguyên dữ liệu loại phòng "Standard" (Lỗi xung đột do loại phòng đang được sử dụng)
         */
        @Test
        @DisplayName("UT-RTY-016: Loại phòng đang được phòng sử dụng -> từ chối xóa")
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
         * Test Case: UT-RTY-017 - Xóa loại phòng thành công khi chưa có phòng sử dụng | Loại: Normal (N) | Hàm: FN-RTY-003
         * Tiền điều kiện: Loại phòng id = 1 ("Standard") tồn tại và chưa có phòng nào tham chiếu
         * Dữ liệu đầu vào: Mã loại phòng: roomTypeId = 1
         * Đường đi Basis Path: P4 (D1 = Sai, D2 = Đúng, D3 = Sai)
         * Kết quả mong đợi: Thực hiện xóa loại phòng id = 1 đúng một lần thành công ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-RTY-017: Xóa loại phòng thành công khi chưa có phòng sử dụng")
        void utRty013_deleteSuccess() {
            room_types rt = entity(1, "Standard");
            when(roomTypeRepository.findById(1)).thenReturn(Optional.of(rt));
            when(roomRepository.existsByRoomTypesRoomTypeId(1)).thenReturn(false);

            roomTypesService.deleteRoomType(1);

            verify(roomTypeRepository, times(1)).delete(rt);
        }
    }
}
