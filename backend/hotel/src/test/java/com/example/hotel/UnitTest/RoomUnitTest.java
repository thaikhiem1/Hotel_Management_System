package com.example.hotel.UnitTest;

import com.example.hotel.Enums.BookingStatus;
import com.example.hotel.Enums.PricingMethod;
import com.example.hotel.Enums.RoomDisplayStatus;
import com.example.hotel.Enums.RoomStatus;
import com.example.hotel.exception.BusinessValidationException;
import com.example.hotel.exception.ConcurrentUpdateException;
import com.example.hotel.exception.DuplicateResourceException;
import com.example.hotel.exception.ResourceInUseException;
import com.example.hotel.exception.ResourceNotFoundException;
import com.example.hotel.mapper.RoomMapper;
import com.example.hotel.models.dto.request.RoomRequest;
import com.example.hotel.models.dto.response.RoomMapItemResponse;
import com.example.hotel.models.dto.response.RoomMapResponse;
import com.example.hotel.models.dto.response.RoomResponse;
import com.example.hotel.models.entities.booking_details;
import com.example.hotel.models.entities.customers;
import com.example.hotel.models.entities.rental_receipts;
import com.example.hotel.models.entities.room_types;
import com.example.hotel.models.entities.rooms;
import com.example.hotel.repositorys.BookingDetailRepository;
import com.example.hotel.repositorys.RoomRepository;
import com.example.hotel.repositorys.RoomTypeRepository;
import com.example.hotel.services.impl.RoomMapService;
import com.example.hotel.services.impl.RoomService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Bộ Unit Test phân hệ Quản lý Phòng (ROM).
 * Ánh xạ 1-1 từ Lab2_V2.xls (sheets FN-ROM-001, FN-ROM-002, FN-ROM-003) và TestDesignSpecification_V2.docx.
 * Tổng số test case: 21 (UT-ROM-001 đến UT-ROM-021).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("ROM - Unit Test Phân hệ Quản lý Phòng")
class RoomUnitTest {

    @Mock RoomRepository roomRepository;
    @Mock RoomTypeRepository roomTypeRepository;
    @Mock BookingDetailRepository bookingDetailRepository;
    @Mock RoomMapper roomMapper;

    @InjectMocks RoomService roomService;
    @InjectMocks RoomMapService roomMapService;

    private static room_types roomType(Integer id, String name) {
        room_types rt = new room_types();
        rt.setRoomTypeId(id);
        rt.setRoomTypeName(name);
        rt.setNumberOfBeds(1);
        rt.setMaximumOccupancy(2);
        rt.setDailyRate(new BigDecimal("500000"));
        rt.setHourlyRate(new BigDecimal("150000"));
        return rt;
    }

    private static rooms sampleRoom(Integer id, String code, RoomStatus status, room_types rt) {
        rooms r = new rooms();
        r.setRoomId(id);
        r.setRoomCode(code);
        r.setRoomStatus(status);
        r.setRoomTypes(rt);
        r.setNote("Tầng 1");
        return r;
    }

    private static RoomRequest roomReq(String code, Integer typeId, RoomStatus status, String note) {
        RoomRequest req = new RoomRequest();
        req.setRoomCode(code);
        req.setRoomTypeId(typeId);
        req.setRoomStatus(status);
        req.setNote(note);
        return req;
    }

    // =========================================================================
    // FN-ROM-001: Cập nhật thông tin và chuyển trạng thái phòng (10 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-ROM-001: Cập nhật thông tin & chuyển trạng thái phòng (UC-ROM-002, V(G)=10)")
    class UpdateRoomTests {


        /**
         * Test Case: UT-ROM-001 - Mã phòng truyền vào bị rỗng (null) | Loại: Abnormal (A) | Hàm: FN-ROM-001
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra roomId != null trước khi khóa bản ghi)
         * Dữ liệu đầu vào: Mã ID phòng truyền vào: roomId = null; Mã phòng & Ghi chú mới: roomCode = "P101", note = "Tầng 1"; Trạng thái phòng đích: null (không gửi / giữ nguyên trạng thái hiện tại); Loại phòng mới: roomTypeId = 1 ("Standard")
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Không khóa phòng và không lưu dữ liệu (Lỗi thiếu mã phòng)
         */
        @Test
        @DisplayName("UT-ROM-001: Mã phòng truyền vào bị rỗng (null)")
        void utRom001_nullRoomId() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class,
                    () -> roomService.UpdateRoom(null, roomReq("P101", 1, RoomStatus.AVAILABLE, "")));
            assertTrue(thrown.getMessage().contains("Mã phòng không được để trống"), thrown.getMessage());
            verifyNoInteractions(roomRepository, roomTypeRepository, bookingDetailRepository);
        }


        /**
         * Test Case: UT-ROM-002 - Không tìm thấy phòng sau khi khóa bản ghi | Loại: Abnormal (A) | Hàm: FN-ROM-001
         * Tiền điều kiện: Không tìm thấy phòng sau khi khóa bản ghi roomId = 99
         * Dữ liệu đầu vào: Mã ID phòng truyền vào: roomId = 99; Mã phòng & Ghi chú mới: roomCode = "P101", note = "Tầng 1"; Trạng thái phòng đích: null (không gửi / giữ nguyên trạng thái hiện tại); Loại phòng mới: roomTypeId = 1 ("Standard")
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Sai)
         * Kết quả mong đợi: Không khóa phòng và không lưu dữ liệu (Lỗi không tìm thấy phòng)
         */
        @Test
        @DisplayName("UT-ROM-002: Không tìm thấy phòng sau khi khóa bản ghi")
        void utRom002_roomNotFound() {
            when(roomRepository.findAllByIdForUpdate(List.of(99))).thenReturn(List.of());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> roomService.UpdateRoom(99, roomReq("P101", 1, RoomStatus.AVAILABLE, "")));

            assertEquals("Không tìm thấy phòng.", ex.getMessage());
            verify(roomRepository, never()).saveAndFlush(any());
        }


        /**
         * Test Case: UT-ROM-003 - Phòng đang có khách lưu trú (CHECKED_IN) -> từ chối cập nhật | Loại: Abnormal (A) | Hàm: FN-ROM-001
         * Tiền điều kiện: Phòng id = 1 ("P101") đang có lượt lưu trú CHECKED_IN
         * Dữ liệu đầu vào: Mã ID phòng truyền vào: roomId = 1; Mã phòng & Ghi chú mới: roomCode = "P101", note = "Tầng 1"; Trạng thái phòng đích: null (không gửi / giữ nguyên trạng thái hiện tại); Loại phòng mới: roomTypeId = 1 ("Standard")
         * Đường đi Basis Path: P3 (D2 = Đúng, D3 = Đúng)
         * Kết quả mong đợi: Dừng trước bước kiểm tra trùng mã và không lưu (Lỗi nghiệp vụ phòng đang có khách / trái quy tắc / có đặt trước)
         */
        @Test
        @DisplayName("UT-ROM-003: Phòng đang có khách lưu trú (CHECKED_IN) -> từ chối cập nhật")
        void utRom003_roomCurrentlyOccupied() {
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, roomType(1, "Standard"));
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.CHECKED_IN)).thenReturn(true);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.RESERVED)).thenReturn(false);

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> roomService.UpdateRoom(1, roomReq("P102", 1, RoomStatus.AVAILABLE, "")));

            assertEquals("Phòng P101 đang có khách nên không thể cập nhật.", ex.getMessage());
            verify(roomRepository, never()).existsByRoomCode(anyString());
            verify(roomRepository, never()).saveAndFlush(any());
        }


        /**
         * Test Case: UT-ROM-004 - Đổi mã phòng sang mã đã thuộc phòng khác | Loại: Abnormal (A) | Hàm: FN-ROM-001
         * Tiền điều kiện: Phòng id = 1 ("P101") trạng thái AVAILABLE, không có đặt trước; Mã phòng "P102" đã tồn tại ở phòng khác
         * Dữ liệu đầu vào: Mã ID phòng truyền vào: roomId = 1; Mã phòng & Ghi chú mới: roomCode = "P102", note = "Tầng 1"; Trạng thái phòng đích: null (không gửi / giữ nguyên trạng thái hiện tại); Loại phòng mới: roomTypeId = 1 ("Standard")
         * Đường đi Basis Path: P4 (D3 = Sai, D4 = Đúng)
         * Kết quả mong đợi: Từ chối cập nhật, không lưu dữ liệu (Lỗi trùng lặp mã phòng)
         */
        @Test
        @DisplayName("UT-ROM-004: Đổi mã phòng sang mã đã thuộc phòng khác")
        void utRom004_duplicateRoomCode() {
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, roomType(1, "Standard"));
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.CHECKED_IN)).thenReturn(false);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.RESERVED)).thenReturn(false);
            when(roomRepository.existsByRoomCode("P102")).thenReturn(true);

            DuplicateResourceException thrown = assertThrows(
                    DuplicateResourceException.class,
                    () -> roomService.UpdateRoom(1, roomReq("P102", 1, RoomStatus.AVAILABLE, "")));
            assertTrue(thrown.getMessage().contains("Mã phòng đã tồn tại"), thrown.getMessage());

            verify(roomRepository, never()).saveAndFlush(any());
        }


        /**
         * Test Case: UT-ROM-005 - Mã loại phòng mới không tồn tại | Loại: Abnormal (A) | Hàm: FN-ROM-001
         * Tiền điều kiện: Phòng id = 1 ("P101") trạng thái AVAILABLE, không có đặt trước; Loại phòng roomTypeId = 99 không tồn tại
         * Dữ liệu đầu vào: Mã ID phòng truyền vào: roomId = 1; Mã phòng & Ghi chú mới: roomCode = "P101", note = "Tầng 1"; Trạng thái phòng đích: null (không gửi / giữ nguyên trạng thái hiện tại); Loại phòng mới: roomTypeId = 99
         * Đường đi Basis Path: P5 (D4 = Sai, D5 = Sai)
         * Kết quả mong đợi: Từ chối cập nhật, không lưu dữ liệu (Lỗi không tìm thấy loại phòng)
         */
        @Test
        @DisplayName("UT-ROM-005: Mã loại phòng mới không tồn tại")
        void utRom005_roomTypeNotFound() {
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, roomType(1, "Standard"));
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.CHECKED_IN)).thenReturn(false);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.RESERVED)).thenReturn(false);
            when(roomTypeRepository.findById(99)).thenReturn(Optional.empty());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> roomService.UpdateRoom(1, roomReq("P101", 99, RoomStatus.AVAILABLE, "")));

            assertEquals("Không tìm thấy loại phòng.", ex.getMessage());
            verify(roomRepository, never()).saveAndFlush(any());
        }


        /**
         * Test Case: UT-ROM-006 - Chuyển trạng thái trái vòng đời (AVAILABLE -> CLEANING) | Loại: Abnormal (A) | Hàm: FN-ROM-001
         * Tiền điều kiện: Phòng id = 1 ("P101") trạng thái AVAILABLE, không có đặt trước
         * Dữ liệu đầu vào: Mã ID phòng truyền vào: roomId = 1; Mã phòng & Ghi chú mới: roomCode = "P101", note = "Tầng 1"; Trạng thái phòng đích: CLEANING (từ AVAILABLE chuyển thẳng trái vòng đời); Loại phòng mới: roomTypeId = 1 ("Standard")
         * Đường đi Basis Path: P6 (D5 = Đúng, D6 = Đúng, D7 = Sai)
         * Kết quả mong đợi: Từ chối cập nhật, không lưu dữ liệu (Lỗi nghiệp vụ phòng đang có khách / trái quy tắc / có đặt trước)
         */
        @Test
        @DisplayName("UT-ROM-006: Chuyển trạng thái trái vòng đời (AVAILABLE -> CLEANING)")
        void utRom006_invalidStatusTransition() {
            room_types rt = roomType(1, "Standard");
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, rt);
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.CHECKED_IN)).thenReturn(false);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.RESERVED)).thenReturn(false);
            when(roomTypeRepository.findById(1)).thenReturn(Optional.of(rt));

            assertThrows(
                    BusinessValidationException.class,
                    () -> roomService.UpdateRoom(1, roomReq("P101", 1, RoomStatus.CLEANING, "")));

            verify(roomRepository, never()).saveAndFlush(any());
        }


        /**
         * Test Case: UT-ROM-007 - Phòng đang có đặt trước -> từ chối chuyển sang Đang bảo trì | Loại: Abnormal (A) | Hàm: FN-ROM-001
         * Tiền điều kiện: Phòng id = 1 ("P101") trạng thái AVAILABLE và đang có lượt đặt trước RESERVED
         * Dữ liệu đầu vào: Mã ID phòng truyền vào: roomId = 1; Mã phòng & Ghi chú mới: roomCode = "P101", note = "Tầng 1"; Trạng thái phòng đích: UNDER_MAINTENANCE (khi đang có đặt trước); Loại phòng mới: roomTypeId = 1 ("Standard")
         * Đường đi Basis Path: P7 (D6 = Đúng, D7 = Đúng, D8 = Đúng)
         * Kết quả mong đợi: Từ chối cập nhật, không lưu dữ liệu (Lỗi nghiệp vụ phòng đang có khách / trái quy tắc / có đặt trước)
         */
        @Test
        @DisplayName("UT-ROM-007: Phòng đang có đặt trước -> từ chối chuyển sang Đang bảo trì")
        void utRom007_reservedCannotMoveToMaintenance() {
            room_types rt = roomType(1, "Standard");
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, rt);
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.CHECKED_IN)).thenReturn(false);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.RESERVED)).thenReturn(true);
            when(roomTypeRepository.findById(1)).thenReturn(Optional.of(rt));

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> roomService.UpdateRoom(1, roomReq("P101", 1, RoomStatus.UNDER_MAINTENANCE, "")));

            assertTrue(ex.getMessage().contains("đang có lượt đặt sắp tới"));
            verify(roomRepository, never()).saveAndFlush(any());
        }


        /**
         * Test Case: UT-ROM-008 - Phòng đang có đặt trước -> từ chối đổi sang loại phòng khác | Loại: Abnormal (A) | Hàm: FN-ROM-001
         * Tiền điều kiện: Phòng id = 1 ("P101") trạng thái AVAILABLE và đang có lượt đặt trước RESERVED
         * Dữ liệu đầu vào: Mã ID phòng truyền vào: roomId = 1; Mã phòng & Ghi chú mới: roomCode = "P101", note = "Tầng 1"; Trạng thái phòng đích: null (không gửi / giữ nguyên trạng thái hiện tại); Loại phòng mới: roomTypeId = 2 ("Deluxe", đổi loại phòng)
         * Đường đi Basis Path: P8 (D6 = Sai, D9 = Đúng)
         * Kết quả mong đợi: Từ chối cập nhật, không lưu dữ liệu (Lỗi nghiệp vụ phòng đang có khách / trái quy tắc / có đặt trước)
         */
        @Test
        @DisplayName("UT-ROM-008: Phòng đang có đặt trước -> từ chối đổi sang loại phòng khác")
        void utRom008_reservedCannotChangeRoomType() {
            room_types rt1 = roomType(1, "Standard");
            room_types rt2 = roomType(2, "VIP");
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, rt1);
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.CHECKED_IN)).thenReturn(false);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.RESERVED)).thenReturn(true);
            when(roomTypeRepository.findById(2)).thenReturn(Optional.of(rt2));

            BusinessValidationException ex = assertThrows(
                    BusinessValidationException.class,
                    () -> roomService.UpdateRoom(1, roomReq("P101", 2, null, "Note")));

            assertEquals("Phòng P101 đang có lượt đặt sắp tới nên không thể đổi loại phòng.", ex.getMessage());
            verify(roomRepository, never()).saveAndFlush(any());
        }


        /**
         * Test Case: UT-ROM-009 - Cập nhật mã phòng, loại phòng, ghi chú và giữ nguyên trạng thái hiện tại | Loại: Normal (N) | Hàm: FN-ROM-001
         * Tiền điều kiện: Phòng id = 1 ("P101") trạng thái AVAILABLE, không có đặt trước
         * Dữ liệu đầu vào: Mã ID phòng truyền vào: roomId = 1; Mã phòng & Ghi chú mới: roomCode = "P109", note = "Ghi chú mới"; Trạng thái phòng đích: null (không gửi / giữ nguyên trạng thái hiện tại); Loại phòng mới: roomTypeId = 2 ("Deluxe", đổi loại phòng)
         * Đường đi Basis Path: P9 (D5 = Đúng, D6 = Sai, D9 = Sai)
         * Kết quả mong đợi: Giữ nguyên trạng thái AVAILABLE, lưu "P109", loại phòng id = 2 ("Deluxe"), "Ghi chú mới" thành công ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ROM-009: Cập nhật mã phòng, loại phòng, ghi chú và giữ nguyên trạng thái hiện tại")
        void utRom009_updateFieldsKeepStatus() {
            room_types rt1 = roomType(1, "Standard");
            room_types rt2 = roomType(2, "Deluxe");
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, rt1);
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.CHECKED_IN)).thenReturn(false);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.RESERVED)).thenReturn(false);
            when(roomRepository.existsByRoomCode("P109")).thenReturn(false);
            when(roomTypeRepository.findById(2)).thenReturn(Optional.of(rt2));
            when(roomRepository.saveAndFlush(any(rooms.class))).thenAnswer(inv -> inv.getArgument(0));
            when(roomMapper.toRoomResponse(r, false, false)).thenReturn(
                    new RoomResponse(1, "P109", 2, "Deluxe", rt2.getDailyRate(), rt2.getHourlyRate(),
                            RoomStatus.AVAILABLE, "Ghi chú mới", false, false));

            RoomResponse res = roomService.UpdateRoom(1, roomReq("P109", 2, null, "Ghi chú mới"));

            assertEquals("P109", res.getRoomCode());
            assertEquals(RoomStatus.AVAILABLE, res.getRoomStatus());
            assertEquals("Ghi chú mới", res.getNote());
            verify(roomRepository).saveAndFlush(r);
        }


        /**
         * Test Case: UT-ROM-010 - Phòng CLEANING hoàn tất dọn dẹp chuyển sang AVAILABLE dù có lịch RESERVED | Loại: Normal (N) | Hàm: FN-ROM-001
         * Tiền điều kiện: Phòng id = 1 ("P101") trạng thái CLEANING và đang có lượt đặt trước RESERVED
         * Dữ liệu đầu vào: Mã ID phòng truyền vào: roomId = 1; Mã phòng & Ghi chú mới: roomCode = "P101", note = "Tầng 1"; Trạng thái phòng đích: AVAILABLE (hoàn tất dọn từ CLEANING); Loại phòng mới: roomTypeId = 1 ("Standard")
         * Đường đi Basis Path: P10 (D5 = Đúng, D6 = Đúng, D7 = Đúng, D8 = Sai, D9 = Sai)
         * Kết quả mong đợi: Cho phép chuyển trạng thái từ CLEANING về AVAILABLE và lưu thành công ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ROM-010: Phòng CLEANING hoàn tất dọn dẹp chuyển sang AVAILABLE dù có lịch RESERVED")
        void utRom010_cleaningToAvailableWithReservedAllowed() {
            room_types rt = roomType(1, "Standard");
            rooms r = sampleRoom(1, "P101", RoomStatus.CLEANING, rt);
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.CHECKED_IN)).thenReturn(false);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.RESERVED)).thenReturn(true);
            when(roomTypeRepository.findById(1)).thenReturn(Optional.of(rt));
            when(roomRepository.saveAndFlush(any(rooms.class))).thenAnswer(inv -> inv.getArgument(0));
            when(roomMapper.toRoomResponse(r, false, true)).thenReturn(
                    new RoomResponse(1, "P101", 1, "Standard", rt.getDailyRate(), rt.getHourlyRate(),
                            RoomStatus.AVAILABLE, "Tầng 1", false, true));

            RoomResponse res = roomService.UpdateRoom(1, roomReq("P101", 1, RoomStatus.AVAILABLE, "Tầng 1"));

            assertEquals(RoomStatus.AVAILABLE, res.getRoomStatus());
            verify(roomRepository).saveAndFlush(r);
        }
    }

    // =========================================================================
    // FN-ROM-002: Xóa phòng (4 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-ROM-002: Xóa phòng (UC-ROM-003, V(G)=4)")
    class DeleteRoomTests {


        /**
         * Test Case: UT-ROM-011 - Mã phòng rỗng khi xóa | Loại: Abnormal (A) | Hàm: FN-ROM-002
         * Tiền điều kiện: Hệ thống sẵn sàng (kiểm tra roomId != null trước khi khóa)
         * Dữ liệu đầu vào: Mã phòng: roomId = null
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Không truy vấn và không xóa (Lỗi thiếu mã phòng)
         */
        @Test
        @DisplayName("UT-ROM-011: Mã phòng rỗng khi xóa")
        void utRom011_nullIdOnDelete() {
            IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> roomService.DeletedRoom(null));
            assertTrue(thrown.getMessage().contains("Mã phòng không được để trống"), thrown.getMessage());
            verifyNoInteractions(roomRepository, bookingDetailRepository);
        }


        /**
         * Test Case: UT-ROM-012 - Không tìm thấy phòng theo mã khi xóa | Loại: Abnormal (A) | Hàm: FN-ROM-002
         * Tiền điều kiện: Không tìm thấy phòng theo roomId = 99
         * Dữ liệu đầu vào: Mã phòng: roomId = 99
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Sai)
         * Kết quả mong đợi: Không gọi thao tác xóa phòng (Lỗi không tìm thấy phòng)
         */
        @Test
        @DisplayName("UT-ROM-012: Không tìm thấy phòng theo mã khi xóa")
        void utRom012_notFoundOnDelete() {
            when(roomRepository.findAllByIdForUpdate(List.of(99))).thenReturn(List.of());

            ResourceNotFoundException ex = assertThrows(
                    ResourceNotFoundException.class,
                    () -> roomService.DeletedRoom(99));

            assertEquals("Không tìm thấy phòng.", ex.getMessage());
            verify(roomRepository, never()).delete(any(rooms.class));
        }


        /**
         * Test Case: UT-ROM-013 - Phòng đã có lịch sử đặt phòng -> từ chối xóa | Loại: Abnormal (A) | Hàm: FN-ROM-002
         * Tiền điều kiện: Phòng id = 1 ("P101") đã từng phát sinh chi tiết đặt phòng
         * Dữ liệu đầu vào: Mã phòng: roomId = 1
         * Đường đi Basis Path: P3 (D1 = Sai, D2 = Đúng, D3 = Đúng)
         * Kết quả mong đợi: Không gọi thao tác xóa phòng (Lỗi phòng đang có lịch sử sử dụng không thể xóa)
         */
        @Test
        @DisplayName("UT-ROM-013: Phòng đã có lịch sử đặt phòng -> từ chối xóa")
        void utRom013_roomHasBookingHistory() {
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, roomType(1, "Standard"));
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));
            when(bookingDetailRepository.existsByRoomRoomId(1)).thenReturn(true);

            ResourceInUseException ex = assertThrows(
                    ResourceInUseException.class,
                    () -> roomService.DeletedRoom(1));

            assertTrue(ex.getMessage().contains("đã có lịch sử đặt phòng nên không thể xóa"));
            verify(roomRepository, never()).delete(any(rooms.class));
        }


        /**
         * Test Case: UT-ROM-014 - Xóa phòng thành công khi chưa có lịch sử đặt phòng | Loại: Normal (N) | Hàm: FN-ROM-002
         * Tiền điều kiện: Phòng id = 1 ("P101") tồn tại và chưa từng có chi tiết đặt phòng nào
         * Dữ liệu đầu vào: Mã phòng: roomId = 1
         * Đường đi Basis Path: P4 (D1 = Sai, D2 = Đúng, D3 = Sai)
         * Kết quả mong đợi: Thực hiện xóa phòng id = 1 đúng một lần ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ROM-014: Xóa phòng thành công khi chưa có lịch sử đặt phòng")
        void utRom014_deleteRoomSuccess() {
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, roomType(1, "Standard"));
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));
            when(bookingDetailRepository.existsByRoomRoomId(1)).thenReturn(false);

            roomService.DeletedRoom(1);

            verify(roomRepository, times(1)).delete(r);
        }
    }

    // =========================================================================
    // FN-ROM-003: Tổng hợp trạng thái hiển thị sơ đồ phòng (7 UT)
    // =========================================================================
    @Nested
    @DisplayName("FN-ROM-003: Tổng hợp trạng thái hiển thị sơ đồ phòng (UC-ROM-005, V(G)=7)")
    class RoomMapTests {

        private final ZoneId hotelZone = ZoneId.of("Asia/Ho_Chi_Minh");

        private booking_details detail(Integer id, rooms room, String receiptCode, String customerName,
                                       BookingStatus status, LocalDateTime checkIn, LocalDateTime checkOut) {
            customers c = new customers();
            c.setCustomerId(id);
            c.setFullName(customerName);
            c.setPhone("090000000" + id);

            rental_receipts rec = new rental_receipts();
            rec.setRentalReceiptId(100 + id);
            rec.setReceiptCode(receiptCode);
            rec.setCustomer(c);

            booking_details d = new booking_details();
            d.setBookingDetailId(id);
            d.setRentalReceipt(rec);
            d.setRoom(room);
            d.setNumberOfGuests(2);
            d.setCheckInAt(checkIn);
            d.setCheckOutAt(checkOut);
            d.setActualCheckInAt(status == BookingStatus.CHECKED_IN ? checkIn : null);
            d.setBookingStatus(status);
            d.setPricingMethod(PricingMethod.NGAY);
            return d;
        }

        @SuppressWarnings("unchecked")
        private RoomMapItemResponse runMapForSingleRoom(rooms room, List<booking_details> details,
                                                        LocalDateTime start, LocalDateTime end, String keyword) {
            when(roomRepository.findAll(any(Specification.class), any(Pageable.class)))
                    .thenReturn(new PageImpl<>(List.of(room)));
            when(bookingDetailRepository.findForRoomMap(anyList(), any(), any())).thenReturn(details);
            when(roomRepository.count(any(Specification.class))).thenReturn(1L);

            RoomMapResponse res = roomMapService.getRoomMap(0, 10, start.toString(), end.toString(), null, keyword);
            return res.getRooms().getContent().get(0);
        }


        /**
         * Test Case: UT-ROM-015 - Phòng bảo trì ưu tiên hiển thị MAINTENANCE dù đang có đặt trước | Loại: Normal (N) | Hàm: FN-ROM-003
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Trạng thái vận hành gốc của phòng "P101": UNDER_MAINTENANCE; Danh sách lượt đặt / lưu trú gắn với phòng (mốc 2026-12-02 10:00:00): [PT-01 RESERVED "Khách A" (2026-12-02 11:00 -> 2026-12-03 10:00)]; Khoảng thời gian xem & Từ khóa lọc: [2026-12-02 09:00, 2026-12-03 10:00), keyword = null
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Hiển thị Bảo trì (MAINTENANCE); booking = null; reservationCount = 1 ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ROM-015: Phòng bảo trì ưu tiên hiển thị MAINTENANCE dù đang có đặt trước")
        void utRom015_maintenancePriorityOverReserved() {
            LocalDateTime now = LocalDateTime.now(hotelZone);
            rooms r = sampleRoom(1, "P101", RoomStatus.UNDER_MAINTENANCE, roomType(1, "Standard"));
            booking_details res = detail(1, r, "PT-01", "Khách A", BookingStatus.RESERVED, now.plusHours(1), now.plusDays(1));

            RoomMapItemResponse item = runMapForSingleRoom(r, List.of(res), now.minusHours(1), now.plusDays(1), null);

            assertEquals(RoomDisplayStatus.MAINTENANCE, item.getDisplayStatus());
            assertEquals(1, item.getReservationCount());
            assertNull(item.getBooking());
        }


        /**
         * Test Case: UT-ROM-016 - Phòng đang dọn dẹp ưu tiên hiển thị CLEANING | Loại: Normal (N) | Hàm: FN-ROM-003
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Trạng thái vận hành gốc của phòng "P101": CLEANING; Danh sách lượt đặt / lưu trú gắn với phòng (mốc 2026-12-02 10:00:00): [] (danh sách rỗng); Khoảng thời gian xem & Từ khóa lọc: [2026-12-02 09:00, 2026-12-03 10:00), keyword = null
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Đúng)
         * Kết quả mong đợi: Hiển thị Dọn dẹp (CLEANING) ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ROM-016: Phòng đang dọn dẹp ưu tiên hiển thị CLEANING")
        void utRom016_cleaningStatus() {
            LocalDateTime now = LocalDateTime.now(hotelZone);
            rooms r = sampleRoom(1, "P101", RoomStatus.CLEANING, roomType(1, "Standard"));

            RoomMapItemResponse item = runMapForSingleRoom(r, List.of(), now.minusHours(1), now.plusDays(1), null);

            assertEquals(RoomDisplayStatus.CLEANING, item.getDisplayStatus());
        }


        /**
         * Test Case: UT-ROM-017 - Phòng có lượt CHECKED_IN và RESERVED kế tiếp -> hiển thị OCCUPIED | Loại: Normal (N) | Hàm: FN-ROM-003
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Trạng thái vận hành gốc của phòng "P101": AVAILABLE; Danh sách lượt đặt / lưu trú gắn với phòng (mốc 2026-12-02 10:00:00): [PT-01 CHECKED_IN "Khách Đang Ở" (07:00 -> 13:00), PT-02 RESERVED "Khách Kế Tiếp" (15:00 -> 2026-12-03 10:00)]; Khoảng thời gian xem & Từ khóa lọc: [2026-12-01 10:00, 2026-12-04 10:00), keyword = null
         * Đường đi Basis Path: P3 (D1 = Sai, D2 = Sai, D3 = Đúng)
         * Kết quả mong đợi: Hiển thị Đang có khách (OCCUPIED); booking tóm tắt = "Khách Đang Ở"; reservationCount = 1 ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ROM-017: Phòng có lượt CHECKED_IN và RESERVED kế tiếp -> hiển thị OCCUPIED")
        void utRom017_occupiedTakesPriorityOverReserved() {
            LocalDateTime now = LocalDateTime.now(hotelZone);
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, roomType(1, "Standard"));
            booking_details inStay = detail(1, r, "PT-01", "Khách Đang Ở", BookingStatus.CHECKED_IN,
                    now.minusHours(3), now.plusHours(3));
            booking_details nextRes = detail(2, r, "PT-02", "Khách Kế Tiếp", BookingStatus.RESERVED,
                    now.plusHours(5), now.plusDays(1));

            RoomMapItemResponse item = runMapForSingleRoom(r, List.of(inStay, nextRes), now.minusDays(1), now.plusDays(2), null);

            assertEquals(RoomDisplayStatus.OCCUPIED, item.getDisplayStatus());
            assertNotNull(item.getBooking());
            assertEquals("Khách Đang Ở", item.getBooking().getCustomerName());
            assertEquals(1, item.getReservationCount());
        }


        /**
         * Test Case: UT-ROM-018 - Biên giờ nhận - Lượt RESERVED gần nhất có giờ nhận <= hiện tại -> canCheckIn = true | Loại: Boundary (B) | Hàm: FN-ROM-003
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Trạng thái vận hành gốc của phòng "P101": AVAILABLE; Danh sách lượt đặt / lưu trú gắn với phòng (mốc 2026-12-02 10:00:00): [PT-02 RESERVED "Khách Sau" (16:00 -> 2026-12-03 10:00), PT-01 RESERVED "Khách Gần" (09:50 -> 14:00)]; Khoảng thời gian xem & Từ khóa lọc: [2026-12-01 10:00, 2026-12-04 10:00), keyword = null
         * Đường đi Basis Path: P4 (D1..D3 = Sai, D4 = Đúng, D5 = Đúng)
         * Kết quả mong đợi: Hiển thị Đã đặt trước (RESERVED); chọn "Khách Gần"; canCheckIn = true; reservationCount = 2 ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ROM-018: Biên giờ nhận - Lượt RESERVED gần nhất có giờ nhận <= hiện tại -> canCheckIn = true")
        void utRom018_reservedReadyForCheckIn() {
            LocalDateTime now = LocalDateTime.now(hotelZone);
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, roomType(1, "Standard"));
            booking_details near = detail(1, r, "PT-01", "Khách Gần", BookingStatus.RESERVED,
                    now.minusMinutes(10), now.plusHours(4));
            booking_details far = detail(2, r, "PT-02", "Khách Sau", BookingStatus.RESERVED,
                    now.plusHours(6), now.plusDays(1));

            RoomMapItemResponse item = runMapForSingleRoom(r, List.of(far, near), now.minusDays(1), now.plusDays(2), null);

            assertEquals(RoomDisplayStatus.RESERVED, item.getDisplayStatus());
            assertEquals("Khách Gần", item.getBooking().getCustomerName());
            assertTrue(item.isCanCheckIn());
            assertEquals(2, item.getReservationCount());
        }


        /**
         * Test Case: UT-ROM-019 - Biên giờ nhận - Lượt RESERVED ở tương lai -> canCheckIn = false | Loại: Boundary (B) | Hàm: FN-ROM-003
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Trạng thái vận hành gốc của phòng "P101": AVAILABLE; Danh sách lượt đặt / lưu trú gắn với phòng (mốc 2026-12-02 10:00:00): [PT-01 RESERVED "Khách Tương Lai" (2026-12-02 12:00 -> 2026-12-03 10:00)]; Khoảng thời gian xem & Từ khóa lọc: [2026-12-01 10:00, 2026-12-04 10:00), keyword = null
         * Đường đi Basis Path: P5 (D1..D3 = Sai, D4 = Đúng, D5 = Sai)
         * Kết quả mong đợi: Hiển thị Đã đặt trước (RESERVED); canCheckIn = false (chặn nhận sớm) ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ROM-019: Biên giờ nhận - Lượt RESERVED ở tương lai -> canCheckIn = false")
        void utRom019_reservedTooEarlyForCheckIn() {
            LocalDateTime now = LocalDateTime.now(hotelZone);
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, roomType(1, "Standard"));
            booking_details futureRes = detail(1, r, "PT-01", "Khách Tương Lai", BookingStatus.RESERVED,
                    now.plusHours(2), now.plusDays(1));

            RoomMapItemResponse item = runMapForSingleRoom(r, List.of(futureRes), now.minusDays(1), now.plusDays(2), null);

            assertEquals(RoomDisplayStatus.RESERVED, item.getDisplayStatus());
            assertFalse(item.isCanCheckIn());
        }


        /**
         * Test Case: UT-ROM-020 - Phòng AVAILABLE không có đặt/lưu trú -> hiển thị AVAILABLE | Loại: Normal (N) | Hàm: FN-ROM-003
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Trạng thái vận hành gốc của phòng "P101": AVAILABLE; Danh sách lượt đặt / lưu trú gắn với phòng (mốc 2026-12-02 10:00:00): [] (danh sách rỗng); Khoảng thời gian xem & Từ khóa lọc: [2026-12-02 09:00, 2026-12-03 10:00), keyword = null
         * Đường đi Basis Path: P6 (D1..D4 = Sai, D5 = Sai, D6 = Sai)
         * Kết quả mong đợi: Hiển thị Sẵn sàng (AVAILABLE); booking = null; reservationCount = 0 ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ROM-020: Phòng AVAILABLE không có đặt/lưu trú -> hiển thị AVAILABLE")
        void utRom020_availableWithNoBookings() {
            LocalDateTime now = LocalDateTime.now(hotelZone);
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, roomType(1, "Standard"));

            RoomMapItemResponse item = runMapForSingleRoom(r, List.of(), now.minusHours(1), now.plusDays(1), null);

            assertEquals(RoomDisplayStatus.AVAILABLE, item.getDisplayStatus());
            assertNull(item.getBooking());
            assertEquals(0, item.getReservationCount());
        }


        /**
         * Test Case: UT-ROM-021 - Lọc theo từ khóa -> matchedBooking trả về đúng lượt đặt khớp từ khóa | Loại: Normal (N) | Hàm: FN-ROM-003
         * Tiền điều kiện: Hệ thống sẵn sàng.
         * Dữ liệu đầu vào: Trạng thái vận hành gốc của phòng "P101": AVAILABLE; Danh sách lượt đặt / lưu trú gắn với phòng (mốc 2026-12-02 10:00:00): [PT-01 RESERVED "Nguyễn Văn X" (11:00 -> 14:00), PT-02 RESERVED "Trần Thị Yến" (15:00 -> 19:00)]; Khoảng thời gian xem & Từ khóa lọc: [2026-12-01 10:00, 2026-12-04 10:00), keyword = "Yến"
         * Đường đi Basis Path: P7 (D1..D3 = Sai, D4 = Đúng, D6 = Đúng)
         * Kết quả mong đợi: matchedBooking trả về đúng lượt "PT-02" ("Trần Thị Yến") trong khoảng xem ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ROM-021: Lọc theo từ khóa -> matchedBooking trả về đúng lượt đặt khớp từ khóa")
        void utRom021_keywordMatchSecondBooking() {
            LocalDateTime now = LocalDateTime.now(hotelZone);
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, roomType(1, "Standard"));
            booking_details first = detail(1, r, "PT-01", "Nguyễn Văn X", BookingStatus.RESERVED,
                    now.plusHours(1), now.plusHours(4));
            booking_details second = detail(2, r, "PT-02", "Trần Thị Yến", BookingStatus.RESERVED,
                    now.plusHours(5), now.plusHours(9));

            RoomMapItemResponse item = runMapForSingleRoom(
                    r, List.of(first, second), now.minusDays(1), now.plusDays(2), "Yến");

            assertNotNull(item.getMatchedBooking());
            assertEquals("Trần Thị Yến", item.getMatchedBooking().getCustomerName());
            assertEquals("PT-02", item.getMatchedBooking().getReceiptCode());
        }
    }

    // =========================================================================
    // FN-ROM-004: Tạo mới phòng (4 UT: UT-ROM-022 đến UT-ROM-025)
    // =========================================================================
    @Nested
    @DisplayName("FN-ROM-004: Tạo mới phòng (UC-ROM-001, V(G)=4)")
    class CreateRoomTests {

        /**
         * Test Case: UT-ROM-022 - Mã phòng tạo mới đã tồn tại trong kho dữ liệu | Loại: Abnormal (A) | Hàm: FN-ROM-004
         * Tiền điều kiện: Mã phòng "P101" đã tồn tại trong kho dữ liệu
         * Dữ liệu đầu vào: Mã phòng truyền vào: roomCode = "P101"; Mã loại phòng & Trạng thái: roomTypeId = 1, roomStatus = AVAILABLE
         * Đường đi Basis Path: P1 (D1 = Đúng)
         * Kết quả mong đợi: Không truy vấn loại phòng và không lưu (Lỗi mã phòng đã tồn tại)
         */
        @Test
        @DisplayName("UT-ROM-022: Mã phòng tạo mới đã tồn tại trong kho dữ liệu")
        void utRom022_duplicateRoomCodeOnCreate() {
            when(roomRepository.existsByRoomCode("P101")).thenReturn(true);

            DuplicateResourceException ex = assertThrows(
                    DuplicateResourceException.class,
                    () -> roomService.CreateRoom(roomReq("P101", 1, RoomStatus.AVAILABLE, "Tầng 1")));

            assertEquals("Mã phòng đã tồn tại", ex.getMessage());
            verifyNoInteractions(roomTypeRepository, roomMapper);
            verify(roomRepository, never()).save(any());
        }

        /**
         * Test Case: UT-ROM-023 - Thiếu mã loại phòng khi tạo phòng mới (roomTypeId = null) | Loại: Abnormal (A) | Hàm: FN-ROM-004
         * Tiền điều kiện: Mã phòng "P301" chưa tồn tại trong kho dữ liệu
         * Dữ liệu đầu vào: Mã phòng truyền vào: roomCode = "P301"; Mã loại phòng & Trạng thái: roomTypeId = null, roomStatus = AVAILABLE
         * Đường đi Basis Path: P2 (D1 = Sai, D2 = Đúng)
         * Kết quả mong đợi: Không truy vấn loại phòng và không lưu (Lỗi thiếu mã loại phòng)
         */
        @Test
        @DisplayName("UT-ROM-023: Thiếu mã loại phòng khi tạo phòng mới (roomTypeId = null)")
        void utRom023_nullRoomTypeIdOnCreate() {
            when(roomRepository.existsByRoomCode("P301")).thenReturn(false);

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> roomService.CreateRoom(roomReq("P301", null, RoomStatus.AVAILABLE, "Tầng 3")));

            assertEquals("Room type ID is required", ex.getMessage());
            verifyNoInteractions(roomTypeRepository, roomMapper);
            verify(roomRepository, never()).save(any());
        }

        /**
         * Test Case: UT-ROM-024 - Không tìm thấy loại phòng theo mã khi tạo phòng mới | Loại: Abnormal (A) | Hàm: FN-ROM-004
         * Tiền điều kiện: Mã phòng "P301" chưa tồn tại trong kho dữ liệu; Loại phòng roomTypeId = 99 không tồn tại
         * Dữ liệu đầu vào: Mã phòng truyền vào: roomCode = "P301"; Mã loại phòng & Trạng thái: roomTypeId = 99, roomStatus = AVAILABLE
         * Đường đi Basis Path: P3 (D1 = Sai, D2 = Sai, D3 = Sai)
         * Kết quả mong đợi: Dừng xử lý, không lưu phòng mới (Lỗi không tìm thấy loại phòng)
         */
        @Test
        @DisplayName("UT-ROM-024: Không tìm thấy loại phòng theo mã khi tạo phòng mới")
        void utRom024_roomTypeNotFoundOnCreate() {
            when(roomRepository.existsByRoomCode("P301")).thenReturn(false);
            when(roomTypeRepository.findById(99)).thenReturn(Optional.empty());

            RuntimeException ex = assertThrows(
                    RuntimeException.class,
                    () -> roomService.CreateRoom(roomReq("P301", 99, RoomStatus.AVAILABLE, "Tầng 3")));

            assertEquals("Room Type not exists", ex.getMessage());
            verifyNoInteractions(roomMapper);
            verify(roomRepository, never()).save(any());
        }

        /**
         * Test Case: UT-ROM-025 - Tạo mới phòng hợp lệ thành công | Loại: Normal (N) | Hàm: FN-ROM-004
         * Tiền điều kiện: Mã phòng "P301" chưa tồn tại trong kho dữ liệu; Loại phòng roomTypeId = 1 ("Deluxe") tồn tại
         * Dữ liệu đầu vào: Mã phòng truyền vào: roomCode = "P301"; Mã loại phòng & Trạng thái: roomTypeId = 1, roomStatus = AVAILABLE
         * Đường đi Basis Path: P4 (D1 = Sai, D2 = Sai, D3 = Đúng)
         * Kết quả mong đợi: Gán loại phòng id = 1, lưu phòng "P301" và trả về kết quả hợp lệ ((Không phát sinh lỗi))
         */
        @Test
        @DisplayName("UT-ROM-025: Tạo mới phòng hợp lệ thành công")
        void utRom025_createRoomSuccess() {
            room_types rt = roomType(1, "Deluxe");
            RoomRequest req = roomReq("P301", 1, RoomStatus.AVAILABLE, "Tầng 3");
            rooms mapped = sampleRoom(null, "P301", RoomStatus.AVAILABLE, null);
            rooms saved = sampleRoom(30, "P301", RoomStatus.AVAILABLE, rt);
            RoomResponse expectedResp = new RoomResponse(
                    30, "P301", 1, "Deluxe", rt.getDailyRate(), rt.getHourlyRate(),
                    RoomStatus.AVAILABLE, "Tầng 3", false, false);

            when(roomRepository.existsByRoomCode("P301")).thenReturn(false);
            when(roomTypeRepository.findById(1)).thenReturn(Optional.of(rt));
            when(roomMapper.toEntity(req)).thenReturn(mapped);
            when(roomRepository.save(mapped)).thenReturn(saved);
            when(roomMapper.toRoomResponse(saved)).thenReturn(expectedResp);

            RoomResponse res = roomService.CreateRoom(req);

            assertEquals(rt, mapped.getRoomTypes());
            assertEquals("P301", res.getRoomCode());
            assertEquals(1, res.getRoomTypeId());
            assertEquals(RoomStatus.AVAILABLE, res.getRoomStatus());
            verify(roomRepository, times(1)).save(mapped);
        }
    }
}
