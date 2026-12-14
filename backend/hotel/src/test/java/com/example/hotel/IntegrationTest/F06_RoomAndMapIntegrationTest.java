package com.example.hotel.IntegrationTest;

import com.example.hotel.Enums.BookingStatus;
import com.example.hotel.Enums.PricingMethod;
import com.example.hotel.Enums.Role;
import com.example.hotel.Enums.RoomStatus;
import com.example.hotel.config.ClockConfig;
import com.example.hotel.models.entities.accounts;
import com.example.hotel.models.entities.booking_details;
import com.example.hotel.models.entities.customers;
import com.example.hotel.models.entities.employees;
import com.example.hotel.models.entities.rental_receipts;
import com.example.hotel.models.entities.room_types;
import com.example.hotel.models.entities.rooms;
import com.example.hotel.repositorys.AccountRepository;
import com.example.hotel.repositorys.CustomerRepository;
import com.example.hotel.repositorys.EmployeeRepository;
import com.example.hotel.repositorys.RentalReceiptRepository;
import com.example.hotel.repositorys.RoomRepository;
import com.example.hotel.repositorys.RoomTypeRepository;
import com.example.hotel.services.impl.RentalPricing;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Bộ Integration Test F06 - Integration Test Quản lý Phòng & Sơ đồ Phòng theo Test Plan (T08).
 * Tổng số ca tích hợp trong phân hệ: 25.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@DisplayName("F06 - Integration Test Quản lý Phòng & Sơ đồ Phòng")
class F06_RoomAndMapIntegrationTest {

    @Nested
    @DisplayName("Quản lý Phòng & Chuyển trạng thái")
    class RoomManagementIntegrationTest {


        @Autowired MockMvc mvc;
        @Autowired ObjectMapper json;
        @Autowired AccountRepository accountRepository;
        @Autowired EmployeeRepository employeeRepository;
        @Autowired PasswordEncoder passwordEncoder;
        @Autowired RoomTypeRepository roomTypeRepository;
        @Autowired RoomRepository roomRepository;
        @Autowired CustomerRepository customerRepository;

        @Value("${app.bootstrap-admin.username}") String adminUser;
        @Value("${app.bootstrap-admin.password}") String adminPass;

        String adminToken;   // token của tài khoản quản lý (manager)
        String receptionistToken;
        int customerId;
        room_types typeA, typeB;

        @BeforeEach
        void setUp() throws Exception {
            accounts admin = accountRepository.findByUsername(adminUser).orElseThrow();
            admin.setPasswordHash(passwordEncoder.encode(adminPass));
            accountRepository.saveAndFlush(admin);
            accounts manager = accountRepository.findByUsername("manager").orElseThrow();
            manager.setPasswordHash(passwordEncoder.encode("Mgr@12345"));
            accountRepository.saveAndFlush(manager);
            adminToken = login("manager", "Mgr@12345"); // chỉ quản lý được thêm/sửa/xóa phòng; tên biến giữ nguyên

            employees e = new employees();
            e.setFullName("Le Tan Quan Ly Phong");
            e.setPosition(Role.RECEPTIONIST.name());
            e.setSalary(BigDecimal.ZERO);
            e.setPhone("0977000003");
            e.setCitizenId("079700000003");
            e.setDateOfBirth(LocalDate.of(2000, 1, 1));
            e.setGender("Nam");
            e.setEmail("rm_rt@x.vn");
            e.setIsActive(true);
            e = employeeRepository.save(e);
            accounts a = new accounts();
            a.setUsername("rm_rt");
            a.setPasswordHash(passwordEncoder.encode("Pass@1234"));
            a.setRole(Role.RECEPTIONIST);
            a.setEmployee(e);
            a.setIsActive(true);
            accountRepository.save(a);
            receptionistToken = login("rm_rt", "Pass@1234");

            typeA = type("RM-Type-A", "800000", "100000");
            typeB = type("RM-Type-B", "900000", "120000");

            customers c = new customers();
            c.setFullName("Khach Quan Ly Phong");
            c.setPhone("0987000666");
            c.setCitizenId("RM-CCCD-1");
            c.setNationality("Viet Nam");
            c.setGender("Nam");
            customerId = customerRepository.save(c).getCustomerId();
        }

        // ------------------------------------------------------------------ tiện ích

        private String login(String username, String password) throws Exception {
            String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of("username", username, "password", password))))
                    .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
            return json.readTree(res).get("data").get("accessToken").asText();
        }

        private room_types type(String name, String daily, String hourly) {
            room_types t = new room_types();
            t.setRoomTypeName(name);
            t.setNumberOfBeds(1);
            t.setMaximumOccupancy(2);
            t.setDailyRate(new BigDecimal(daily));
            t.setHourlyRate(new BigDecimal(hourly));
            return roomTypeRepository.save(t);
        }

        private rooms room(String code, RoomStatus status) {
            rooms r = new rooms();
            r.setRoomCode(code);
            r.setRoomStatus(status);
            r.setRoomTypes(typeA);
            return roomRepository.save(r);
        }

        private ResultActions send(MockHttpServletRequestBuilder builder, String bearer, Object body) throws Exception {
            MockHttpServletRequestBuilder b = builder.header("Authorization", "Bearer " + bearer);
            if (body != null) {
                b = b.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
            }
            return mvc.perform(b);
        }

        /** Body cập nhật phòng; status null thì không gửi trường room_status */
        private Map<String, Object> update(rooms room, room_types type, String status, String note) {
            Map<String, Object> body = new HashMap<>();
            body.put("room_code", room.getRoomCode());
            body.put("room_type_id", type.getRoomTypeId());
            if (status != null) {
                body.put("room_status", status);
            }
            body.put("note", note);
            return body;
        }

        private ResultActions updateRoom(rooms room, Object body) throws Exception {
            return send(put("/api/rooms/" + room.getRoomId()), adminToken, body);
        }

        /** Tạo phiếu thuê cho phòng (đã đặt, chưa nhận); trả về mã chi tiết đặt phòng */
        private int reserve(rooms room) throws Exception {
            LocalDateTime now = LocalDateTime.now(ClockConfig.HOTEL_ZONE).withNano(0);
            Map<String, Object> detail = Map.of("roomId", room.getRoomId(), "numberOfGuests", 1,
                    "checkIn", now.minusHours(1).toString(), "checkOut", now.plusHours(3).toString(),
                    "pricingMethod", "GIO");
            String res = send(post("/api/rental-receipts"), receptionistToken,
                    Map.of("customerId", customerId, "details", List.of(detail)))
                    .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
            return json.readTree(res).get("data").get("details").get(0).get("bookingDetailId").asInt();
        }

        private void checkIn(int detailId) throws Exception {
            send(post("/api/booking-details/" + detailId + "/check-in"), receptionistToken, Map.of("actualGuests", 1))
                    .andExpect(status().isOk());
        }

        // ------------------------------------------------------------------ chuyển trạng thái

            /**
         * Test Case: IT-F06-001 (availableAndMaintenance_canSwitchBack_andForth) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản availableAndMaintenance_canSwitchBack_andForth theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-001: availableAndMaintenance_canSwitchBack_andForth")
        void availableAndMaintenance_canSwitchBack_andForth() throws Exception {
            rooms r = room("RM101", RoomStatus.AVAILABLE);
            updateRoom(r, update(r, typeA, "UNDER_MAINTENANCE", "Hỏng điều hòa")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.room_status").value("UNDER_MAINTENANCE"))
                    .andExpect(jsonPath("$.note").value("Hỏng điều hòa"));
            updateRoom(r, update(r, typeA, "AVAILABLE", null)).andExpect(status().isOk())
                    .andExpect(jsonPath("$.room_status").value("AVAILABLE"));
        }

            /**
         * Test Case: IT-F06-002 (completeCleaningAndMaintenance_makeRoomAvailable_andKeepNote) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản completeCleaningAndMaintenance_makeRoomAvailable_andKeepNote theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-002: completeCleaningAndMaintenance_makeRoomAvailable_andKeepNote")
        void completeCleaningAndMaintenance_makeRoomAvailable_andKeepNote() throws Exception {
            rooms cleaning = room("RM110", RoomStatus.CLEANING);
            cleaning.setNote("Tầng 1");
            roomRepository.save(cleaning);
            send(patch("/api/rooms/" + cleaning.getRoomId() + "/cleaning-complete"), adminToken, null)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.room_status").value("AVAILABLE"))
                    .andExpect(jsonPath("$.note").value("Tầng 1"));

            rooms broken = room("RM111", RoomStatus.UNDER_MAINTENANCE);
            send(patch("/api/rooms/" + broken.getRoomId() + "/maintenance-complete"), adminToken, null)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.room_status").value("AVAILABLE"));
            assertEquals(RoomStatus.AVAILABLE, roomRepository.findById(broken.getRoomId()).orElseThrow().getRoomStatus());
        }

            /**
         * Test Case: IT-F06-003 (completeAction_onRoomInAnotherStatus_returnsConflict) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản completeAction_onRoomInAnotherStatus_returnsConflict theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-003: completeAction_onRoomInAnotherStatus_returnsConflict")
        void completeAction_onRoomInAnotherStatus_returnsConflict() throws Exception {
            rooms broken = room("RM112", RoomStatus.UNDER_MAINTENANCE);
            send(patch("/api/rooms/" + broken.getRoomId() + "/cleaning-complete"), adminToken, null)
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.message")
                            .value("Phòng RM112 không còn ở trạng thái Đang dọn dẹp. Vui lòng tải lại sơ đồ phòng."));
            assertEquals(RoomStatus.UNDER_MAINTENANCE,
                    roomRepository.findById(broken.getRoomId()).orElseThrow().getRoomStatus());

            rooms available = room("RM113", RoomStatus.AVAILABLE);
            send(patch("/api/rooms/" + available.getRoomId() + "/maintenance-complete"), adminToken, null)
                    .andExpect(status().isConflict());
            send(patch("/api/rooms/987654/cleaning-complete"), adminToken, null).andExpect(status().isNotFound());
        }

            /**
         * Test Case: IT-F06-004 (completeAction_byReceptionist_isForbidden) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản completeAction_byReceptionist_isForbidden theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-004: completeAction_byReceptionist_isForbidden")
        void completeAction_byReceptionist_isForbidden() throws Exception {
            rooms cleaning = room("RM114", RoomStatus.CLEANING);
            send(patch("/api/rooms/" + cleaning.getRoomId() + "/cleaning-complete"), receptionistToken, null)
                    .andExpect(status().isForbidden());
            assertEquals(RoomStatus.CLEANING, roomRepository.findById(cleaning.getRoomId()).orElseThrow().getRoomStatus());
        }

            /**
         * Test Case: IT-F06-005 (cleaningRoom_canBecomeAvailable_butCleaningCannotBeSetManually) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản cleaningRoom_canBecomeAvailable_butCleaningCannotBeSetManually theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-005: cleaningRoom_canBecomeAvailable_butCleaningCannotBeSetManually")
        void cleaningRoom_canBecomeAvailable_butCleaningCannotBeSetManually() throws Exception {
            rooms cleaning = room("RM102", RoomStatus.CLEANING);
            updateRoom(cleaning, update(cleaning, typeA, "AVAILABLE", null)).andExpect(status().isOk())
                    .andExpect(jsonPath("$.room_status").value("AVAILABLE"));

            rooms available = room("RM103", RoomStatus.AVAILABLE);
            updateRoom(available, update(available, typeA, "CLEANING", null)).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message")
                            .value("Phòng RM103 đang ở trạng thái Trống nên không thể chuyển sang Đang dọn dẹp."));
            assertEquals(RoomStatus.AVAILABLE, roomRepository.findById(available.getRoomId()).orElseThrow().getRoomStatus());
        }

            /**
         * Test Case: IT-F06-006 (missingStatus_keepsCurrentStatus) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản missingStatus_keepsCurrentStatus theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-006: missingStatus_keepsCurrentStatus")
        void missingStatus_keepsCurrentStatus() throws Exception {
            rooms r = room("RM104", RoomStatus.CLEANING);
            updateRoom(r, update(r, typeA, null, "Chỉ sửa ghi chú")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.room_status").value("CLEANING"))
                    .andExpect(jsonPath("$.note").value("Chỉ sửa ghi chú"));
        }

        // ------------------------------------------------------------------ phòng đang có khách

            /**
         * Test Case: IT-F06-007 (occupiedRoom_cannotBeUpdatedOrDeleted) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản occupiedRoom_cannotBeUpdatedOrDeleted theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-007: occupiedRoom_cannotBeUpdatedOrDeleted")
        void occupiedRoom_cannotBeUpdatedOrDeleted() throws Exception {
            rooms r = room("RM105", RoomStatus.AVAILABLE);
            checkIn(reserve(r));

            updateRoom(r, update(r, typeA, "UNDER_MAINTENANCE", null)).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Phòng RM105 đang có khách nên không thể cập nhật."));
            updateRoom(r, update(r, typeB, "AVAILABLE", "đổi loại")).andExpect(status().isBadRequest());
            send(delete("/api/rooms/" + r.getRoomId()), adminToken, null).andExpect(status().isConflict());

            rooms stored = roomRepository.findById(r.getRoomId()).orElseThrow();
            assertEquals(RoomStatus.AVAILABLE, stored.getRoomStatus());
            assertEquals(typeA.getRoomTypeId(), stored.getRoomTypes().getRoomTypeId());
        }

        // ------------------------------------------------------------------ phòng có lượt đặt sắp tới

            /**
         * Test Case: IT-F06-008 (reservedRoom_allowsNoteChange_butNotMaintenanceOrTypeChange) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản reservedRoom_allowsNoteChange_butNotMaintenanceOrTypeChange theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-008: reservedRoom_allowsNoteChange_butNotMaintenanceOrTypeChange")
        void reservedRoom_allowsNoteChange_butNotMaintenanceOrTypeChange() throws Exception {
            rooms r = room("RM106", RoomStatus.AVAILABLE);
            reserve(r);

            updateRoom(r, update(r, typeA, "AVAILABLE", "Khách VIP")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.note").value("Khách VIP"))
                    .andExpect(jsonPath("$.has_upcoming_booking").value(true));
            updateRoom(r, update(r, typeA, "UNDER_MAINTENANCE", null)).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value(
                            "Phòng RM106 đang có lượt đặt sắp tới nên không thể chuyển sang Đang sửa chữa."));
            updateRoom(r, update(r, typeB, "AVAILABLE", null)).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value(
                            "Phòng RM106 đang có lượt đặt sắp tới nên không thể đổi loại phòng."));
            assertEquals(typeA.getRoomTypeId(), roomRepository.findById(r.getRoomId()).orElseThrow().getRoomTypes().getRoomTypeId());
        }

        // ------------------------------------------------------------------ cờ trạng thái và xóa phòng

            /**
         * Test Case: IT-F06-009 (list_flagsRoomsWithActiveStayOrUpcomingBooking) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản list_flagsRoomsWithActiveStayOrUpcomingBooking theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-009: list_flagsRoomsWithActiveStayOrUpcomingBooking")
        void list_flagsRoomsWithActiveStayOrUpcomingBooking() throws Exception {
            rooms occupied = room("RM107", RoomStatus.AVAILABLE);
            rooms reserved = room("RM108", RoomStatus.AVAILABLE);
            rooms idle = room("RM109", RoomStatus.AVAILABLE);
            checkIn(reserve(occupied));
            reserve(reserved);

            String body = send(get("/api/rooms"), adminToken, null).andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString();
            for (com.fasterxml.jackson.databind.JsonNode n : json.readTree(body)) {
                switch (n.get("room_code").asText()) {
                    case "RM107" -> {
                        assertEquals(true, n.get("has_active_stay").asBoolean());
                        assertEquals(false, n.get("has_upcoming_booking").asBoolean());
                    }
                    case "RM108" -> {
                        assertEquals(false, n.get("has_active_stay").asBoolean());
                        assertEquals(true, n.get("has_upcoming_booking").asBoolean());
                    }
                    case "RM109" -> {
                        assertEquals(false, n.get("has_active_stay").asBoolean());
                        assertEquals(false, n.get("has_upcoming_booking").asBoolean());
                    }
                    default -> { }
                }
            }
            assertEquals(RoomStatus.AVAILABLE, idle.getRoomStatus());
        }

            /**
         * Test Case: IT-F06-010 (delete_roomWithoutHistoryWorks_roomWithHistoryIsRejected) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản delete_roomWithoutHistoryWorks_roomWithHistoryIsRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-010: delete_roomWithoutHistoryWorks_roomWithHistoryIsRejected")
        void delete_roomWithoutHistoryWorks_roomWithHistoryIsRejected() throws Exception {
            rooms clean = room("RM110", RoomStatus.AVAILABLE);
            send(delete("/api/rooms/" + clean.getRoomId()), adminToken, null).andExpect(status().isNoContent());

            rooms used = room("RM111", RoomStatus.AVAILABLE);
            reserve(used);
            send(delete("/api/rooms/" + used.getRoomId()), adminToken, null).andExpect(status().isConflict())
                    .andExpect(jsonPath("$.message").value(
                            "Phòng RM111 đã có lịch sử đặt phòng nên không thể xóa. Hãy chuyển phòng sang đang sửa chữa nếu không còn sử dụng."));

            send(put("/api/rooms/987654"), adminToken, update(used, typeA, "AVAILABLE", null)).andExpect(status().isNotFound());
        }
    }
    @Nested
    @DisplayName("Sơ đồ Phòng 5 trạng thái & Bộ lọc AND")
    class RoomMapIntegrationTest {


        // Cửa sổ xem: 10/01/2030 00:00 -> 20/01/2030 00:00
        static final String FROM = "2030-01-10T00:00:00";
        static final String TO = "2030-01-20T00:00:00";

        @Autowired MockMvc mvc;
        @Autowired ObjectMapper json;
        @Autowired RoomTypeRepository roomTypeRepository;
        @Autowired RoomRepository roomRepository;
        @Autowired CustomerRepository customerRepository;
        @Autowired EmployeeRepository employeeRepository;
        @Autowired RentalReceiptRepository rentalReceiptRepository;

        @PersistenceContext EntityManager em;

        @Autowired com.example.hotel.repositorys.AccountRepository accountRepository;
        @Autowired org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;
        @Value("${app.bootstrap-admin.username}") String adminUser;
        @Value("${app.bootstrap-admin.password}") String adminPass;

        String token;

        /** Tài khoản admin có thể do migration seed tạo với mật khẩu khác cấu hình: đặt lại trong giao dịch test (được rollback) */
        private void resetAdminPassword() {
            accounts admin = accountRepository.findByUsername(adminUser).orElseThrow();
            admin.setPasswordHash(passwordEncoder.encode(adminPass));
            accountRepository.saveAndFlush(admin);
        }
        employees employee;
        room_types type;
        customers alice;
        customers bob;

        @BeforeEach
        void setUp() throws Exception {
            resetAdminPassword();
            MvcResult login = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of("username", adminUser, "password", adminPass))))
                    .andExpect(status().isOk()).andReturn();
            JsonNode data = json.readTree(login.getResponse().getContentAsString()).get("data");
            token = data.get("accessToken").asText();
            employee = employeeRepository.findById(data.get("user").get("employee").get("employeeId").asInt()).orElseThrow();

            room_types t = new room_types();
            t.setRoomTypeName("MAP-Type");
            t.setNumberOfBeds(1);
            t.setMaximumOccupancy(2);
            t.setDailyRate(new BigDecimal("800000"));
            t.setHourlyRate(new BigDecimal("100000"));
            type = roomTypeRepository.save(t);

            alice = customer("Alice Nguyen", "0988000001", "MAP-CCCD-1");
            bob = customer("Bob Tran", "0988000002", "MAP-CCCD-2");
        }

        // ------------------------------------------------------------------ dữ liệu

        private customers customer(String name, String phone, String citizenId) {
            customers c = new customers();
            c.setFullName(name);
            c.setPhone(phone);
            c.setCitizenId(citizenId);
            c.setNationality("Viet Nam");
            c.setGender("Nam");
            return customerRepository.save(c);
        }

        private rooms room(String code, RoomStatus status) {
            rooms r = new rooms();
            r.setRoomCode(code);
            r.setRoomStatus(status);
            r.setRoomTypes(type);
            return roomRepository.save(r);
        }

        /** Trigger DB không cho đặt phòng đang bảo trì/dọn dẹp, nên đổi trạng thái phòng SAU khi đã có lượt đặt */
        private rooms setStatus(rooms room, RoomStatus status) {
            room.setRoomStatus(status);
            return roomRepository.saveAndFlush(room);
        }

        /** Mỗi lượt đặt nằm trong một phiếu riêng; CHECKED_IN có đủ thông tin thực tế theo ràng buộc DB */
        private booking_details book(rooms room, customers customer, BookingStatus status,
                                     String checkIn, String checkOut) {
            LocalDateTime in = LocalDateTime.parse(checkIn);
            LocalDateTime out = LocalDateTime.parse(checkOut);
            rental_receipts receipt = new rental_receipts();
            receipt.setCustomer(customer);
            receipt.setEmployee(employee);
            receipt.setRentalDate(LocalDateTime.now());

            booking_details d = new booking_details();
            d.setRoom(room);
            d.setNumberOfGuests(1);
            d.setCheckInAt(in);
            d.setCheckOutAt(out);
            d.setPricingMethod(PricingMethod.NGAY);
            d.setUnitPrice(type.getDailyRate());
            int units = RentalPricing.billedUnits(PricingMethod.NGAY, in, out);
            d.setEstimatedUnits(units);
            d.setEstimatedAmount(RentalPricing.amount(type.getDailyRate(), units));
            d.setBookingStatus(status);
            switch (status) {
                case CHECKED_IN -> {
                    d.setActualCheckInAt(in);
                    d.setActualNumberOfGuests(1);
                }
                case CHECKED_OUT -> {
                    d.setActualCheckInAt(in);
                    d.setActualNumberOfGuests(1);
                    d.setActualCheckOutAt(out);
                }
                case CANCELLED -> {
                    d.setCancelledAt(LocalDateTime.now());
                }
                default -> { }
            }
            receipt.addBookingDetail(d);
            rentalReceiptRepository.saveAndFlush(receipt);
            em.refresh(receipt); // đọc lại mã phiếu do DB sinh
            return d;
        }

        // ------------------------------------------------------------------ gọi API

        private MockHttpServletRequestBuilder map(String... kv) {
            MockHttpServletRequestBuilder b = get("/api/room-map").header("Authorization", "Bearer " + token);
            for (int i = 0; i < kv.length; i += 2) {
                b.param(kv[i], kv[i + 1]);
            }
            return b;
        }

        private JsonNode call(String... kv) throws Exception {
            MvcResult r = mvc.perform(map(kv)).andExpect(status().isOk()).andReturn();
            return json.readTree(r.getResponse().getContentAsString()).get("data");
        }

        private JsonNode item(JsonNode data, String code) {
            for (JsonNode n : data.get("rooms").get("content")) {
                if (code.equals(n.get("roomCode").asText())) {
                    return n;
                }
            }
            return null;
        }

        private List<String> codes(JsonNode data, String prefix) {
            List<String> list = new ArrayList<>();
            for (JsonNode n : data.get("rooms").get("content")) {
                String c = n.get("roomCode").asText();
                if (c.startsWith(prefix)) {
                    list.add(c);
                }
            }
            return list;
        }

        // ------------------------------------------------------------------ UC-ROM-005

            /**
         * Test Case: IT-F06-011 (unauthenticated_returns401WithUseCaseMessage) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản unauthenticated_returns401WithUseCaseMessage theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-011: unauthenticated_returns401WithUseCaseMessage")
        void unauthenticated_returns401WithUseCaseMessage() throws Exception {
            mvc.perform(get("/api/room-map"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.message")
                            .value("Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại."));
        }

            /**
         * Test Case: IT-F06-012 (defaultWindow_isFromNowToEndOfTodayAndPagingIsZeroBySixteen) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản defaultWindow_isFromNowToEndOfTodayAndPagingIsZeroBySixteen theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-012: defaultWindow_isFromNowToEndOfTodayAndPagingIsZeroBySixteen")
        void defaultWindow_isFromNowToEndOfTodayAndPagingIsZeroBySixteen() throws Exception {
            for (int i = 1; i <= 18; i++) {
                room(String.format("MP%02d", i), RoomStatus.AVAILABLE);
            }
            JsonNode data = call();
            LocalDateTime from = LocalDateTime.parse(data.get("windowFrom").asText());
            LocalDateTime to = LocalDateTime.parse(data.get("windowTo").asText());
            assertTrue(to.equals(from.toLocalDate().plusDays(1).atStartOfDay()), "kết thúc là hết ngày hiện tại");
            assertEquals(0, data.get("rooms").get("number").asInt());
            assertEquals(16, data.get("rooms").get("size").asInt());
            assertTrue(data.get("rooms").get("content").size() <= 16);
            assertTrue(data.get("rooms").get("totalElements").asInt() >= 18);
            assertTrue(data.get("rooms").get("totalPages").asInt() >= 2);
        }

            /**
         * Test Case: IT-F06-013 (paging_secondPageContinuesWithoutRepeatingRooms) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản paging_secondPageContinuesWithoutRepeatingRooms theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-013: paging_secondPageContinuesWithoutRepeatingRooms")
        void paging_secondPageContinuesWithoutRepeatingRooms() throws Exception {
            for (int i = 1; i <= 18; i++) {
                room(String.format("MQ%02d", i), RoomStatus.AVAILABLE);
            }
            List<String> seen = new ArrayList<>();
            int totalPages = call("size", "5").get("rooms").get("totalPages").asInt();
            for (int p = 0; p < totalPages; p++) {
                JsonNode data = call("size", "5", "page", String.valueOf(p));
                for (JsonNode n : data.get("rooms").get("content")) {
                    seen.add(n.get("roomCode").asText());
                }
            }
            assertEquals(seen.size(), seen.stream().distinct().count(), "mỗi phòng chỉ xuất hiện một lần");
            assertEquals(call().get("statusCounts").get("ALL").asInt(), seen.size());
            // thứ tự do cơ sở dữ liệu quyết định (collation), chỉ kiểm tra trên các phòng của test này
            List<String> mine = seen.stream().filter(c -> c.startsWith("MQ")).toList();
            List<String> sortedMine = new ArrayList<>(mine);
            sortedMine.sort(String::compareTo);
            assertEquals(sortedMine, mine, "sắp xếp theo mã phòng");
        }

            /**
         * Test Case: IT-F06-014 (displayStatus_followsThePriorityOrder) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản displayStatus_followsThePriorityOrder theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-014: displayStatus_followsThePriorityOrder")
        void displayStatus_followsThePriorityOrder() throws Exception {
            rooms maintenance = room("ST-M", RoomStatus.AVAILABLE);
            rooms cleaning = room("ST-C", RoomStatus.AVAILABLE);
            rooms occupied = room("ST-O", RoomStatus.AVAILABLE);
            rooms occupiedWithFuture = room("ST-OF", RoomStatus.AVAILABLE);
            rooms reserved = room("ST-R", RoomStatus.AVAILABLE);
            rooms free = room("ST-A", RoomStatus.AVAILABLE);

            book(maintenance, alice, BookingStatus.RESERVED, "2030-01-12T14:00:00", "2030-01-13T12:00:00");
            book(cleaning, alice, BookingStatus.RESERVED, "2030-01-12T14:00:00", "2030-01-13T12:00:00");
            book(occupied, alice, BookingStatus.CHECKED_IN, "2030-01-09T14:00:00", "2030-01-11T12:00:00");
            book(occupiedWithFuture, alice, BookingStatus.CHECKED_IN, "2030-01-09T14:00:00", "2030-01-11T12:00:00");
            book(occupiedWithFuture, bob, BookingStatus.RESERVED, "2030-01-15T14:00:00", "2030-01-16T12:00:00");
            book(reserved, alice, BookingStatus.RESERVED, "2030-01-12T14:00:00", "2030-01-13T12:00:00");
            setStatus(maintenance, RoomStatus.UNDER_MAINTENANCE);
            setStatus(cleaning, RoomStatus.CLEANING);

            JsonNode data = call("from", FROM, "to", TO, "size", "100");
            assertEquals("MAINTENANCE", item(data, "ST-M").get("displayStatus").asText());
            assertEquals("CLEANING", item(data, "ST-C").get("displayStatus").asText());
            assertEquals("OCCUPIED", item(data, "ST-O").get("displayStatus").asText());
            // đang có khách thì ưu tiên hiển thị đang có khách dù có đặt phòng tương lai
            JsonNode of = item(data, "ST-OF");
            assertEquals("OCCUPIED", of.get("displayStatus").asText());
            assertEquals("CHECKED_IN", of.get("booking").get("bookingStatus").asText());
            assertEquals(1, of.get("reservationCount").asInt());
            assertEquals("RESERVED", item(data, "ST-R").get("displayStatus").asText());
            assertEquals("AVAILABLE", item(data, "ST-A").get("displayStatus").asText());
            assertEquals("UNDER_MAINTENANCE", item(data, "ST-M").get("operationalStatus").asText());
            // phòng bảo trì chỉ hiển thị thông tin phòng, không kèm lượt đặt
            assertTrue(item(data, "ST-M").get("booking").isNull());
        }

            /**
         * Test Case: IT-F06-015 (window_onlyIntersectingReservationsCount_adjacentAndCancelledAndCheckedOutDoNot) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản window_onlyIntersectingReservationsCount_adjacentAndCancelledAndCheckedOutDoNot theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-015: window_onlyIntersectingReservationsCount_adjacentAndCancelledAndCheckedOutDoNot")
        void window_onlyIntersectingReservationsCount_adjacentAndCancelledAndCheckedOutDoNot() throws Exception {
            rooms before = room("WN-BEFORE", RoomStatus.AVAILABLE);
            rooms touchingStart = room("WN-TOUCH-START", RoomStatus.AVAILABLE);
            rooms touchingEnd = room("WN-TOUCH-END", RoomStatus.AVAILABLE);
            rooms inside = room("WN-INSIDE", RoomStatus.AVAILABLE);
            rooms cancelled = room("WN-CANCELLED", RoomStatus.AVAILABLE);
            rooms checkedOut = room("WN-CHECKEDOUT", RoomStatus.AVAILABLE);

            book(before, alice, BookingStatus.RESERVED, "2030-01-01T14:00:00", "2030-01-05T12:00:00");
            book(touchingStart, alice, BookingStatus.RESERVED, "2030-01-08T14:00:00", "2030-01-10T00:00:00");
            book(touchingEnd, alice, BookingStatus.RESERVED, "2030-01-20T00:00:00", "2030-01-21T12:00:00");
            book(inside, alice, BookingStatus.RESERVED, "2030-01-19T14:00:00", "2030-01-21T12:00:00");
            book(cancelled, alice, BookingStatus.CANCELLED, "2030-01-12T14:00:00", "2030-01-13T12:00:00");
            book(checkedOut, alice, BookingStatus.CHECKED_OUT, "2030-01-12T14:00:00", "2030-01-13T12:00:00");

            JsonNode data = call("from", FROM, "to", TO, "size", "100");
            assertEquals("AVAILABLE", item(data, "WN-BEFORE").get("displayStatus").asText());
            assertEquals("AVAILABLE", item(data, "WN-TOUCH-START").get("displayStatus").asText());
            assertEquals("AVAILABLE", item(data, "WN-TOUCH-END").get("displayStatus").asText());
            assertEquals("RESERVED", item(data, "WN-INSIDE").get("displayStatus").asText());
            assertEquals("AVAILABLE", item(data, "WN-CANCELLED").get("displayStatus").asText());
            assertEquals("AVAILABLE", item(data, "WN-CHECKEDOUT").get("displayStatus").asText());
        }

            /**
         * Test Case: IT-F06-016 (roomWithSeveralReservations_appearsOnceWithNearestAsSummary) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản roomWithSeveralReservations_appearsOnceWithNearestAsSummary theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-016: roomWithSeveralReservations_appearsOnceWithNearestAsSummary")
        void roomWithSeveralReservations_appearsOnceWithNearestAsSummary() throws Exception {
            rooms r = room("MULTI-1", RoomStatus.AVAILABLE);
            book(r, bob, BookingStatus.RESERVED, "2030-01-16T14:00:00", "2030-01-17T12:00:00");
            book(r, alice, BookingStatus.RESERVED, "2030-01-12T14:00:00", "2030-01-13T12:00:00");

            JsonNode data = call("from", FROM, "to", TO, "size", "100");
            assertEquals(1, codes(data, "MULTI-").size());
            JsonNode it = item(data, "MULTI-1");
            assertEquals(2, it.get("reservationCount").asInt());
            assertEquals("Alice Nguyen", it.get("booking").get("customerName").asText());
            assertTrue(it.get("booking").get("receiptCode").asText().startsWith("PT"));
        }

            /**
         * Test Case: IT-F06-017 (canCheckIn_onlyWhenReservationHasReachedItsCheckInTime) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản canCheckIn_onlyWhenReservationHasReachedItsCheckInTime theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-017: canCheckIn_onlyWhenReservationHasReachedItsCheckInTime")
        void canCheckIn_onlyWhenReservationHasReachedItsCheckInTime() throws Exception {
            rooms due = room("CI-DUE", RoomStatus.AVAILABLE);
            rooms later = room("CI-LATER", RoomStatus.AVAILABLE);
            // cửa sổ trong quá khứ xa; lượt đặt đã đến giờ so với "bây giờ"
            book(due, alice, BookingStatus.RESERVED, "2020-03-01T14:00:00", "2020-03-02T12:00:00");
            book(later, alice, BookingStatus.RESERVED, "2030-01-12T14:00:00", "2030-01-13T12:00:00");

            JsonNode pastWindow = call("from", "2020-02-28T00:00:00", "to", "2020-03-05T00:00:00", "size", "100");
            assertTrue(item(pastWindow, "CI-DUE").get("canCheckIn").asBoolean());
            JsonNode futureWindow = call("from", FROM, "to", TO, "size", "100");
            assertFalse(item(futureWindow, "CI-LATER").get("canCheckIn").asBoolean());
        }

            /**
         * Test Case: IT-F06-018 (counts_groupRoomsByDisplayStatus) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản counts_groupRoomsByDisplayStatus theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-018: counts_groupRoomsByDisplayStatus")
        void counts_groupRoomsByDisplayStatus() throws Exception {
            room("CT-A", RoomStatus.AVAILABLE);
            room("CT-C", RoomStatus.CLEANING);
            room("CT-M", RoomStatus.UNDER_MAINTENANCE);
            JsonNode before = call("from", FROM, "to", TO, "size", "100");
            long cleaningBefore = before.get("statusCounts").get("CLEANING").asLong();

            room("CT-C2", RoomStatus.CLEANING);
            JsonNode after = call("from", FROM, "to", TO, "size", "100");
            assertEquals(cleaningBefore + 1, after.get("statusCounts").get("CLEANING").asLong());
            long sum = 0;
            for (String k : List.of("AVAILABLE", "RESERVED", "OCCUPIED", "CLEANING", "MAINTENANCE")) {
                sum += after.get("statusCounts").get(k).asLong();
            }
            assertEquals(after.get("statusCounts").get("ALL").asLong(), sum);
        }

        // ------------------------------------------------------------------ UC-ROM-006

            /**
         * Test Case: IT-F06-019 (filter_byDisplayStatusCleaning) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản filter_byDisplayStatusCleaning theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-019: filter_byDisplayStatusCleaning")
        void filter_byDisplayStatusCleaning() throws Exception {
            room("OP-A", RoomStatus.AVAILABLE);
            room("OP-C", RoomStatus.CLEANING);
            room("OP-M", RoomStatus.UNDER_MAINTENANCE);

            JsonNode data = call("displayStatus", "CLEANING", "size", "100");
            for (JsonNode n : data.get("rooms").get("content")) {
                assertEquals("CLEANING", n.get("operationalStatus").asText());
            }
            assertNotNull(item(data, "OP-C"));
            assertNull(item(data, "OP-A"));
            assertNull(item(data, "OP-M"));
        }

            /**
         * Test Case: IT-F06-020 (filter_byDisplayStatusTab) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản filter_byDisplayStatusTab theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-020: filter_byDisplayStatusTab")
        void filter_byDisplayStatusTab() throws Exception {
            room("DS-A", RoomStatus.AVAILABLE);
            rooms r = room("DS-R", RoomStatus.AVAILABLE);
            book(r, alice, BookingStatus.RESERVED, "2030-01-12T14:00:00", "2030-01-13T12:00:00");

            JsonNode data = call("from", FROM, "to", TO, "displayStatus", "RESERVED", "size", "100");
            assertNotNull(item(data, "DS-R"));
            assertNull(item(data, "DS-A"));
            // số phòng theo tab vẫn tính trên toàn bộ phòng, không bị thu hẹp bởi tab đang chọn
            assertTrue(data.get("statusCounts").get("AVAILABLE").asLong() >= 1);
        }

            /**
         * Test Case: IT-F06-021 (filter_byKeyword) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản filter_byKeyword theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-021: filter_byKeyword")
        void filter_byKeyword() throws Exception {
            rooms r1 = room("KW-1", RoomStatus.AVAILABLE);
            rooms r2 = room("KW-2", RoomStatus.AVAILABLE);
            rooms r3 = room("KW-3", RoomStatus.AVAILABLE);
            // KW-1: Alice đang ở (cũ), Bob đã đặt sau đó
            book(r1, alice, BookingStatus.CHECKED_IN, "2030-01-10T00:00:00", "2030-01-11T12:00:00");
            book(r1, bob, BookingStatus.RESERVED, "2030-01-15T14:00:00", "2030-01-16T12:00:00");
            // KW-2: Alice đã đặt
            book(r2, alice, BookingStatus.RESERVED, "2030-01-12T14:00:00", "2030-01-13T12:00:00");
            // KW-3: Bob đã đặt
            book(r3, bob, BookingStatus.RESERVED, "2030-01-12T14:00:00", "2030-01-13T12:00:00");

            // khách Alice -> KW-1 (đang ở) và KW-2 (đã đặt), không có KW-3 của Bob
            JsonNode both = call("from", FROM, "to", TO, "keyword", "alice", "size", "100");
            assertEquals(List.of("KW-1", "KW-2"), codes(both, "KW-"));
            assertEquals("Alice Nguyen", item(both, "KW-2").get("matchedBooking").get("customerName").asText());

            // chỉ theo khách Bob -> KW-1, KW-3
            JsonNode bobOnly = call("from", FROM, "to", TO, "keyword", "bob", "size", "100");
            assertEquals(List.of("KW-1", "KW-3"), codes(bobOnly, "KW-"));

            // theo mã phiếu thuê
            String receiptCode = item(both, "KW-2").get("matchedBooking").get("receiptCode").asText();
            JsonNode byCode = call("from", FROM, "to", TO, "keyword", receiptCode, "size", "100");
            assertNotNull(item(byCode, "KW-2"));

            // theo số điện thoại
            JsonNode byPhone = call("from", FROM, "to", TO, "keyword", "0988000002", "size", "100");
            assertEquals(List.of("KW-1", "KW-3"), codes(byPhone, "KW-"));
        }

            /**
         * Test Case: IT-F06-022 (filter_combinedConditionsAreAnded) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản filter_combinedConditionsAreAnded theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-022: filter_combinedConditionsAreAnded")
        void filter_combinedConditionsAreAnded() throws Exception {
            rooms cleaningWithBooking = room("AND-C", RoomStatus.AVAILABLE);
            rooms availableWithBooking = room("AND-A", RoomStatus.AVAILABLE);
            book(cleaningWithBooking, alice, BookingStatus.RESERVED, "2030-01-12T14:00:00", "2030-01-13T12:00:00");
            book(availableWithBooking, alice, BookingStatus.RESERVED, "2030-01-12T14:00:00", "2030-01-13T12:00:00");
            setStatus(cleaningWithBooking, RoomStatus.CLEANING);

            JsonNode data = call("from", FROM, "to", TO, "displayStatus", "RESERVED", "keyword", "alice", "size", "100");
            assertNotNull(item(data, "AND-A"));
            assertNull(item(data, "AND-C"));
        }

            /**
         * Test Case: IT-F06-023 (filter_onlyStartGiven_endsAtEndOfToday_andOnlyEndGiven_startsNow) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản filter_onlyStartGiven_endsAtEndOfToday_andOnlyEndGiven_startsNow theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-023: filter_onlyStartGiven_endsAtEndOfToday_andOnlyEndGiven_startsNow")
        void filter_onlyStartGiven_endsAtEndOfToday_andOnlyEndGiven_startsNow() throws Exception {
            // chỉ có mốc kết thúc trong quá khứ -> bắt đầu mặc định (bây giờ) không nhỏ hơn kết thúc
            mvc.perform(map("to", "2000-01-01T00:00:00"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message")
                            .value("Khoảng thời gian không hợp lệ. Thời điểm bắt đầu phải nhỏ hơn thời điểm kết thúc."));
            // chỉ có mốc bắt đầu ở hôm nay lúc 00:00 -> hợp lệ nếu còn trước hết ngày hiện tại
            JsonNode data = call("from", LocalDateTime.now().toLocalDate().atStartOfDay().toString());
            assertEquals(LocalDateTime.parse(data.get("windowFrom").asText()).toLocalDate().plusDays(1).atStartOfDay(),
                    LocalDateTime.parse(data.get("windowTo").asText()));
        }

        // ------------------------------------------------------------------ lỗi đầu vào

            /**
         * Test Case: IT-F06-024 (invalidInputs_returnUseCaseMessages) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản invalidInputs_returnUseCaseMessages theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-024: invalidInputs_returnUseCaseMessages")
        void invalidInputs_returnUseCaseMessages() throws Exception {
            mvc.perform(map("from", FROM, "to", FROM))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message")
                            .value("Khoảng thời gian không hợp lệ. Thời điểm bắt đầu phải nhỏ hơn thời điểm kết thúc."));
            mvc.perform(map("from", "khong-phai-ngay"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message")
                            .value("Khoảng thời gian không hợp lệ. Thời điểm bắt đầu phải nhỏ hơn thời điểm kết thúc."));
            mvc.perform(map("displayStatus", "XYZ"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Trạng thái lọc không hợp lệ."));
            mvc.perform(map("keyword", "<script>"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message")
                            .value("Thông tin đặt phòng không hợp lệ. Vui lòng kiểm tra lại."));
        }

            /**
         * Test Case: IT-F06-025 (blankFilters_areIgnored) | Hàm: F06 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản blankFilters_areIgnored theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F06-025: blankFilters_areIgnored")
        void blankFilters_areIgnored() throws Exception {
            room("BL-1", RoomStatus.AVAILABLE);
            JsonNode data = call("displayStatus", "", "keyword", "  ", "size", "100");
            assertNotNull(item(data, "BL-1"));
        }
    }
}
