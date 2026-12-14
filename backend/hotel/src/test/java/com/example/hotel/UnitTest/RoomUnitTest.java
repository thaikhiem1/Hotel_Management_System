package com.example.hotel.unittest;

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
         * UT-ROM-001 | Đường đi P1 (D1 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Mã phòng truyền vào bị thiếu (null).
         * Kết quả mong đợi: Ném IllegalArgumentException; không khóa và không lưu.
         */
        @Test
        @DisplayName("UT-ROM-001: Mã phòng truyền vào bị rỗng (null)")
        void utRom001_nullRoomId() {
            assertThrows(IllegalArgumentException.class,
                    () -> roomService.UpdateRoom(null, roomReq("P101", 1, RoomStatus.AVAILABLE, "")));
            verifyNoInteractions(roomRepository, roomTypeRepository, bookingDetailRepository);
        }

        /**
         * UT-ROM-002 | Đường đi P2 (D1 = Sai, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Không tìm thấy phòng sau khi thực hiện khóa dòng phòng.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không lưu.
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
         * UT-ROM-003 | Đường đi P3 (D2 = Đúng, D3 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Phòng đang có chi tiết lưu trú ở trạng thái CHECKED_IN.
         * Kết quả mong đợi: Ném BusinessValidationException; dừng trước bước kiểm tra trùng mã phòng.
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
         * UT-ROM-004 | Đường đi P4 (D3 = Sai, D4 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Phòng trống, đổi mã phòng sang mã đã thuộc phòng khác.
         * Kết quả mong đợi: Ném DuplicateResourceException; không lưu.
         */
        @Test
        @DisplayName("UT-ROM-004: Đổi mã phòng sang mã đã thuộc phòng khác")
        void utRom004_duplicateRoomCode() {
            rooms r = sampleRoom(1, "P101", RoomStatus.AVAILABLE, roomType(1, "Standard"));
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.CHECKED_IN)).thenReturn(false);
            when(bookingDetailRepository.existsByRoomRoomIdAndBookingStatus(1, BookingStatus.RESERVED)).thenReturn(false);
            when(roomRepository.existsByRoomCode("P102")).thenReturn(true);

            assertThrows(
                    DuplicateResourceException.class,
                    () -> roomService.UpdateRoom(1, roomReq("P102", 1, RoomStatus.AVAILABLE, "")));

            verify(roomRepository, never()).saveAndFlush(any());
        }

        /**
         * UT-ROM-005 | Đường đi P5 (D4 = Sai, D5 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Mã loại phòng mới không tồn tại trong kho dữ liệu.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không lưu.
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
         * UT-ROM-006 | Đường đi P6 (D5 = Đúng, D6 = Đúng, D7 = Sai) | Loại: Abnormal (A)
         * Đầu vào: Yêu cầu chuyển phòng từ AVAILABLE sang CLEANING (trái quy tắc vòng đời).
         * Kết quả mong đợi: Ném BusinessValidationException; không lưu.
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
         * UT-ROM-007 | Đường đi P7 (D6 = Đúng, D7 = Đúng, D8 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Phòng đang có lượt đặt trước RESERVED; yêu cầu chuyển AVAILABLE -> UNDER_MAINTENANCE.
         * Kết quả mong đợi: Ném BusinessValidationException về phòng đang có lượt đặt sắp tới.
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
         * UT-ROM-008 | Đường đi P8 (D6 = Sai, D9 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Phòng có đặt trước RESERVED; yêu cầu đổi sang loại phòng khác (id 2).
         * Kết quả mong đợi: Ném BusinessValidationException không thể đổi loại phòng khi có lượt đặt sắp tới.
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
         * UT-ROM-009 | Đường đi P9 (D5 = Đúng, D6 = Sai, D9 = Sai) | Loại: Normal (N)
         * Đầu vào: Phòng trống, không truyền trạng thái mới (null), đổi mã phòng, loại phòng và ghi chú hợp lệ.
         * Kết quả mong đợi: Giữ nguyên trạng thái hiện tại, lưu thông tin mới thành công.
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
         * UT-ROM-010 | Đường đi P10 (D5 = Đúng, D6 = Đúng, D7 = Đúng, D8 = Sai, D9 = Sai) | Loại: Normal (N)
         * Tiền điều kiện: Phòng đang CLEANING và đang có lịch đặt trước RESERVED.
         * Đầu vào: Chuyển trạng thái sang AVAILABLE.
         * Kết quả mong đợi: Cho phép chuyển về AVAILABLE và lưu thành công.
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
         * UT-ROM-011 | Đường đi P1 (D1 = Đúng) | Loại: Abnormal (A)
         * Đầu vào: Mã phòng null.
         * Kết quả mong đợi: Ném IllegalArgumentException; không truy vấn.
         */
        @Test
        @DisplayName("UT-ROM-011: Mã phòng rỗng khi xóa")
        void utRom011_nullIdOnDelete() {
            assertThrows(IllegalArgumentException.class, () -> roomService.DeletedRoom(null));
            verifyNoInteractions(roomRepository, bookingDetailRepository);
        }

        /**
         * UT-ROM-012 | Đường đi P2 (D1 = Sai, D2 = Sai) | Loại: Abnormal (A)
         * Tiền điều kiện: Không tìm thấy phòng theo mã.
         * Kết quả mong đợi: Ném ResourceNotFoundException; không xóa.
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
         * UT-ROM-013 | Đường đi P3 (D1 = Sai, D2 = Đúng, D3 = Đúng) | Loại: Abnormal (A)
         * Tiền điều kiện: Phòng đã từng phát sinh chi tiết đặt phòng (kể cả đã trả hoặc đã hủy).
         * Kết quả mong đợi: Ném ResourceInUseException; không gọi thao tác xóa.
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
         * UT-ROM-014 | Đường đi P4 (D1 = Sai, D2 = Đúng, D3 = Sai) | Loại: Normal (N)
         * Tiền điều kiện: Phòng tồn tại và chưa phát sinh chi tiết đặt phòng nào.
         * Kết quả mong đợi: Gọi xóa phòng đúng 1 lần.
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
         * UT-ROM-015 | Đường đi P1 (D1 = Đúng) | Loại: Normal (N)
         * Tiền điều kiện: Phòng trạng thái vận hành UNDER_MAINTENANCE dù có lượt đặt trước RESERVED trong ngày.
         * Kết quả mong đợi: Ưu tiên hiển thị MAINTENANCE; giữ nguyên reservationCount = 1.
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
         * UT-ROM-016 | Đường đi P2 (D1 = Sai, D2 = Đúng) | Loại: Normal (N)
         * Tiền điều kiện: Phòng đang ở trạng thái vận hành CLEANING.
         * Kết quả mong đợi: Hiển thị CLEANING (Cam).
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
         * UT-ROM-017 | Đường đi P3 (D1 = Sai, D2 = Sai, D3 = Đúng) | Loại: Normal (N)
         * Tiền điều kiện: Phòng AVAILABLE, có 1 lượt CHECKED_IN và 1 lượt RESERVED kế tiếp.
         * Kết quả mong đợi: Hiển thị OCCUPIED; booking tóm tắt lấy từ lượt đang lưu trú CHECKED_IN.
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
         * UT-ROM-018 | Đường đi P4 (D1..D3 = Sai, D4 = Đúng, D5 = Đúng) | Loại: Boundary (B)
         * Tiền điều kiện: Phòng có 2 lượt RESERVED; lượt gần nhất có giờ nhận dự kiến <= thời điểm hiện tại.
         * Kết quả mong đợi: Hiển thị RESERVED, chọn lượt gần nhất và canCheckIn = true.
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
         * UT-ROM-019 | Đường đi P5 (D1..D3 = Sai, D4 = Đúng, D5 = Sai) | Loại: Boundary (B)
         * Tiền điều kiện: Phòng có lượt RESERVED với giờ nhận dự kiến ở tương lai.
         * Kết quả mong đợi: Hiển thị RESERVED nhưng canCheckIn = false (chặn nhận phòng sớm).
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
         * UT-ROM-020 | Đường đi P6 (D1..D4 = Sai, D5 = Sai, D6 = Sai) | Loại: Normal (N)
         * Tiền điều kiện: Phòng AVAILABLE và không có lượt lưu trú hay đặt trước trong khoảng xem.
         * Kết quả mong đợi: Hiển thị AVAILABLE (Xanh lá), booking tóm tắt = null.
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
         * UT-ROM-021 | Đường đi P7 (D1..D3 = Sai, D4 = Đúng, D6 = Đúng) | Loại: Normal (N)
         * Tiền điều kiện: Phòng có nhiều lượt đặt và truyền vào từ khóa lọc khớp tên khách của lượt thứ hai.
         * Kết quả mong đợi: matchedBooking trả về đúng lượt đặt thứ hai khớp từ khóa trong khoảng [start, end).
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

    @Nested
    @DisplayName("Báo dọn phòng xong / sửa chữa xong")
    class CompleteRoomWorkTests {

        @Test
        @DisplayName("Dọn xong: Đang dọn dẹp -> Trống")
        void completeCleaning_makesRoomAvailable() {
            rooms r = sampleRoom(1, "P101", RoomStatus.CLEANING, roomType(1, "Standard"));
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));
            when(roomRepository.saveAndFlush(r)).thenReturn(r);

            roomService.CompleteCleaning(1);

            assertEquals(RoomStatus.AVAILABLE, r.getRoomStatus());
            verify(roomRepository).saveAndFlush(r);
        }

        @Test
        @DisplayName("Sửa xong: Đang sửa chữa -> Trống")
        void completeMaintenance_makesRoomAvailable() {
            rooms r = sampleRoom(1, "P101", RoomStatus.UNDER_MAINTENANCE, roomType(1, "Standard"));
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));
            when(roomRepository.saveAndFlush(r)).thenReturn(r);

            roomService.CompleteMaintenance(1);

            assertEquals(RoomStatus.AVAILABLE, r.getRoomStatus());
            verify(roomRepository).saveAndFlush(r);
        }

        @Test
        @DisplayName("Phòng đã đổi sang trạng thái khác -> 409 và giữ nguyên")
        void completeCleaning_wrongStatus_throwsConflict() {
            rooms r = sampleRoom(1, "P101", RoomStatus.UNDER_MAINTENANCE, roomType(1, "Standard"));
            when(roomRepository.findAllByIdForUpdate(List.of(1))).thenReturn(List.of(r));

            assertThrows(ConcurrentUpdateException.class, () -> roomService.CompleteCleaning(1));

            assertEquals(RoomStatus.UNDER_MAINTENANCE, r.getRoomStatus());
            verify(roomRepository, never()).saveAndFlush(any());
        }

        @Test
        @DisplayName("Không tìm thấy phòng -> 404")
        void completeMaintenance_unknownRoom_throwsNotFound() {
            when(roomRepository.findAllByIdForUpdate(List.of(99))).thenReturn(List.of());

            assertThrows(ResourceNotFoundException.class, () -> roomService.CompleteMaintenance(99));
        }
    }
}
