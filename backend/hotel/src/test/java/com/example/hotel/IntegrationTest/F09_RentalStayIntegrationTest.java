package com.example.hotel.IntegrationTest;

import com.example.hotel.Enums.BookingStatus;
import com.example.hotel.Enums.InvoiceStatus;
import com.example.hotel.Enums.ReceiptStatus;
import com.example.hotel.Enums.Role;
import com.example.hotel.Enums.RoomStatus;
import com.example.hotel.config.ClockConfig;
import com.example.hotel.models.entities.accounts;
import com.example.hotel.models.entities.booking_details;
import com.example.hotel.models.entities.customers;
import com.example.hotel.models.entities.employees;
import com.example.hotel.models.entities.invoices;
import com.example.hotel.models.entities.rental_receipts;
import com.example.hotel.models.entities.room_types;
import com.example.hotel.models.entities.rooms;
import com.example.hotel.models.entities.service_categories;
import com.example.hotel.models.entities.services;
import com.example.hotel.repositorys.AccountRepository;
import com.example.hotel.repositorys.BookingDetailRepository;
import com.example.hotel.repositorys.CustomerRepository;
import com.example.hotel.repositorys.EmployeeRepository;
import com.example.hotel.repositorys.InvoiceRepository;
import com.example.hotel.repositorys.RentalReceiptRepository;
import com.example.hotel.repositorys.RoomRepository;
import com.example.hotel.repositorys.RoomTypeRepository;
import com.example.hotel.repositorys.ServiceCategoriesRepository;
import com.example.hotel.repositorys.ServicesRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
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
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Bộ Integration Test F09 - Integration Test Đặt phòng, Hủy đặt, Nhận phòng & Trả phòng theo Test Plan (T08).
 * Tổng số ca tích hợp trong phân hệ: 46.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@DisplayName("F09 - Integration Test Đặt phòng, Hủy đặt, Nhận phòng & Trả phòng")
class F09_RentalStayIntegrationTest {

    @Nested
    @DisplayName("Lập Phiếu thuê & Kiểm tra Trùng lịch")
    class RentalReceiptIntegrationTest {


        @Autowired MockMvc mvc;
        @Autowired ObjectMapper json;
        @Autowired RoomTypeRepository roomTypeRepository;
        @Autowired RoomRepository roomRepository;
        @Autowired CustomerRepository customerRepository;
        @Autowired AccountRepository accountRepository;
        @Autowired EmployeeRepository employeeRepository;
        @Autowired PasswordEncoder passwordEncoder;

        String token;
        int staffEmployeeId;
        int customerId;
        rooms standard, suite, maintenance, cleaning;

        @BeforeEach
        void setUp() throws Exception {
            // Phiếu thuê chỉ dành cho lễ tân: đăng nhập bằng tài khoản lễ tân tự tạo (được rollback sau test)
            employees staff = new employees();
            staff.setFullName("Le Tan Phieu Thue");
            staff.setPosition(Role.RECEPTIONIST.name());
            staff.setSalary(BigDecimal.ZERO);
            staff.setPhone("0966000001");
            staff.setCitizenId("079600000001");
            staff.setDateOfBirth(java.time.LocalDate.of(2000, 1, 1));
            staff.setGender("Nam");
            staff.setEmail("rr_staff@x.vn");
            staff.setIsActive(true);
            staff = employeeRepository.save(staff);
            accounts account = new accounts();
            account.setUsername("rr_staff");
            account.setPasswordHash(passwordEncoder.encode("Pass@1234"));
            account.setRole(Role.RECEPTIONIST);
            account.setEmployee(staff);
            account.setIsActive(true);
            accountRepository.save(account);

            MvcResult login = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of("username", "rr_staff", "password", "Pass@1234"))))
                    .andExpect(status().isOk()).andReturn();
            JsonNode data = json.readTree(login.getResponse().getContentAsString()).get("data");
            token = data.get("accessToken").asText();
            staffEmployeeId = data.get("user").get("employee").get("employeeId").asInt();

            room_types std = roomType("RT-Standard", 2, new BigDecimal("800000"), new BigDecimal("100000"));
            room_types ste = roomType("RT-Suite", 4, new BigDecimal("2500000"), new BigDecimal("250000"));
            standard = room("RT101", RoomStatus.AVAILABLE, std);
            suite = room("RT102", RoomStatus.AVAILABLE, ste);
            maintenance = room("RT103", RoomStatus.UNDER_MAINTENANCE, std);
            cleaning = room("RT104", RoomStatus.CLEANING, std);

            customers c = new customers();
            c.setFullName("Khach Thu Nghiem");
            c.setPhone("0987000111");
            c.setCitizenId("RT-CCCD-1");
            c.setNationality("Viet Nam");
            c.setGender("Nam");
            customerId = customerRepository.save(c).getCustomerId();
        }

        private room_types roomType(String name, int max, BigDecimal daily, BigDecimal hourly) {
            room_types t = new room_types();
            t.setRoomTypeName(name);
            t.setNumberOfBeds(max / 2);
            t.setMaximumOccupancy(max);
            t.setDailyRate(daily);
            t.setHourlyRate(hourly);
            return roomTypeRepository.save(t);
        }

        private rooms room(String code, RoomStatus status, room_types type) {
            rooms r = new rooms();
            r.setRoomCode(code);
            r.setRoomStatus(status);
            r.setRoomTypes(type);
            return roomRepository.save(r);
        }

        private Map<String, Object> detail(rooms room, int guests, String in, String out, String method) {
            return Map.of("roomId", room.getRoomId(), "numberOfGuests", guests,
                    "checkIn", in, "checkOut", out, "pricingMethod", method);
        }

        private MockHttpServletRequestBuilder authed(MockHttpServletRequestBuilder b) {
            return b.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON);
        }

        private String body(Object o) throws Exception {
            return json.writeValueAsString(o);
        }

        private Map<String, Object> createBody(List<Map<String, Object>> details) {
            return Map.of("customerId", customerId, "details", details);
        }

        // ------------------------------------------------------------------ bảo mật

            /**
         * Test Case: IT-F09-001 (unauthenticated_returns401) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản unauthenticated_returns401 theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-001: unauthenticated_returns401")
        void unauthenticated_returns401() throws Exception {
            mvc.perform(post("/api/rental-receipts").contentType(MediaType.APPLICATION_JSON)
                            .content(body(createBody(List.of()))))
                    .andExpect(status().isUnauthorized());
            mvc.perform(get("/api/rental-receipts/available-rooms")).andExpect(status().isUnauthorized());
        }

        // ------------------------------------------------------------------ UC-REN-010

            /**
         * Test Case: IT-F09-002 (estimate_computesPerLineAndTotal) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản estimate_computesPerLineAndTotal theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-002: estimate_computesPerLineAndTotal")
        void estimate_computesPerLineAndTotal() throws Exception {
            List<Map<String, Object>> details = List.of(
                    detail(standard, 2, "2026-12-20T14:00:00", "2026-12-22T12:00:00", "NGAY"),   // 2 đêm x 800k
                    detail(suite, 3, "2026-12-20T10:00:00", "2026-12-20T13:30:00", "GIO"));      // 4 giờ x 250k
            mvc.perform(authed(post("/api/rental-receipts/estimate")).content(body(Map.of("details", details))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.lines[0].billedUnits").value(2))
                    .andExpect(jsonPath("$.data.lines[0].unitPrice").value(800000.0))
                    .andExpect(jsonPath("$.data.lines[0].amount").value(1600000.0))
                    .andExpect(jsonPath("$.data.lines[1].billedUnits").value(4))
                    .andExpect(jsonPath("$.data.lines[1].amount").value(1000000.0))
                    .andExpect(jsonPath("$.data.totalAmount").value(2600000.0));
        }

            /**
         * Test Case: IT-F09-003 (estimate_reportsEveryInvalidLine) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản estimate_reportsEveryInvalidLine theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-003: estimate_reportsEveryInvalidLine")
        void estimate_reportsEveryInvalidLine() throws Exception {
            List<Map<String, Object>> details = List.of(
                    detail(standard, 5, "2026-12-20T14:00:00", "2026-12-22T12:00:00", "NGAY"),   // 5 > 2
                    detail(standard, 1, "2026-12-20T14:00:00", "2026-12-22T12:00:00", "NGAY"),   // trùng phòng
                    detail(suite, 1, "2026-12-22T12:00:00", "2026-12-20T14:00:00", "NGAY"),      // trả trước nhận
                    detail(maintenance, 1, "2026-12-20T14:00:00", "2026-12-22T12:00:00", "NGAY"),
                    detail(cleaning, 1, "2026-12-20T14:00:00", "2026-12-22T12:00:00", "NGAY"));
            mvc.perform(authed(post("/api/rental-receipts/estimate")).content(body(Map.of("details", details))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.fieldErrors['details[0].numberOfGuests']")
                            .value("Phòng RT101 chỉ cho phép tối đa 2 khách"))
                    .andExpect(jsonPath("$.fieldErrors['details[1].roomId']")
                            .value("Phòng RT101 đã có trong danh sách đặt phòng"))
                    .andExpect(jsonPath("$.fieldErrors['details[2].checkOut']")
                            .value("Thời gian nhận phòng phải trước thời gian trả phòng"))
                    .andExpect(jsonPath("$.fieldErrors['details[3].roomId']").value("Phòng RT103 đang bảo trì"))
                    .andExpect(jsonPath("$.fieldErrors['details[4].roomId']").value("Phòng RT104 đang dọn dẹp"));
        }

            /**
         * Test Case: IT-F09-004 (estimate_requiresAtLeastOneRoom) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản estimate_requiresAtLeastOneRoom theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-004: estimate_requiresAtLeastOneRoom")
        void estimate_requiresAtLeastOneRoom() throws Exception {
            mvc.perform(authed(post("/api/rental-receipts/estimate")).content(body(Map.of("details", List.of()))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.fieldErrors.details")
                            .value("Vui lòng chọn ít nhất một phòng để tính chi phí"));
        }

            /**
         * Test Case: IT-F09-005 (estimate_rejectsUnknownPricingMethod) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản estimate_rejectsUnknownPricingMethod theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-005: estimate_rejectsUnknownPricingMethod")
        void estimate_rejectsUnknownPricingMethod() throws Exception {
            String bad = "{\"details\":[{\"roomId\":" + standard.getRoomId() + ",\"numberOfGuests\":1,"
                    + "\"checkIn\":\"2026-12-20T14:00:00\",\"checkOut\":\"2026-12-21T12:00:00\",\"pricingMethod\":\"TUAN\"}]}";
            mvc.perform(authed(post("/api/rental-receipts/estimate")).content(bad))
                    .andExpect(status().isBadRequest());
        }

        // ------------------------------------------------------------------ UC-REN-001

        private JsonNode createOk(List<Map<String, Object>> details) throws Exception {
            MvcResult r = mvc.perform(authed(post("/api/rental-receipts")).content(body(createBody(details))))
                    .andExpect(status().isCreated()).andReturn();
            return json.readTree(r.getResponse().getContentAsString()).get("data");
        }

            /**
         * Test Case: IT-F09-006 (create_savesReceiptWithServerSideStatusEmployeeAndPrice) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản create_savesReceiptWithServerSideStatusEmployeeAndPrice theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-006: create_savesReceiptWithServerSideStatusEmployeeAndPrice")
        void create_savesReceiptWithServerSideStatusEmployeeAndPrice() throws Exception {
            // Cố tình gửi kèm đơn giá/thành tiền giả: máy chủ phải bỏ qua và tự tính
            Map<String, Object> d1 = new java.util.HashMap<>(
                    detail(standard, 2, "2026-12-20T14:00:00", "2026-12-22T12:00:00", "NGAY"));
            d1.put("unitPrice", 1);
            d1.put("estimatedAmount", 1);
            JsonNode created = createOk(List.of(d1,
                    detail(suite, 3, "2026-12-20T10:00:00", "2026-12-20T13:30:00", "GIO")));

            assertTrue(created.get("receiptCode").asText().matches("PT\\d{3,}"), "mã phiếu do hệ thống sinh");
            assertEquals("DA_XAC_NHAN", created.get("receiptStatus").asText());
            assertEquals(staffEmployeeId, created.get("employeeId").asInt());
            assertEquals(customerId, created.get("customer").get("customerId").asInt());
            assertEquals(0, new BigDecimal("2600000").compareTo(created.get("estimatedTotalAmount").decimalValue()));
            assertEquals(2, created.get("details").size());
            for (JsonNode d : created.get("details")) {
                assertEquals("RESERVED", d.get("bookingStatus").asText());
            }
            assertEquals(0, new BigDecimal("800000").compareTo(created.get("details").get(0).get("unitPrice").decimalValue()));

            // Xem lại phiếu vừa tạo
            mvc.perform(authed(get("/api/rental-receipts/" + created.get("rentalReceiptId").asInt())))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.receiptCode").value(created.get("receiptCode").asText()))
                    .andExpect(jsonPath("$.data.details.length()").value(2));
        }

            /**
         * Test Case: IT-F09-007 (create_requiresCustomerAndRoom) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản create_requiresCustomerAndRoom theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-007: create_requiresCustomerAndRoom")
        void create_requiresCustomerAndRoom() throws Exception {
            mvc.perform(authed(post("/api/rental-receipts")).content(body(Map.of("details", List.of(
                            detail(standard, 1, "2026-12-20T14:00:00", "2026-12-21T12:00:00", "NGAY"))))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.fieldErrors.customerId").value("Vui lòng chọn khách hàng"));

            mvc.perform(authed(post("/api/rental-receipts")).content(body(createBody(List.of()))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.fieldErrors.details").value("Phiếu thuê phải có ít nhất một phòng"));
        }

            /**
         * Test Case: IT-F09-008 (create_unknownCustomer_returns404) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản create_unknownCustomer_returns404 theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-008: create_unknownCustomer_returns404")
        void create_unknownCustomer_returns404() throws Exception {
            mvc.perform(authed(post("/api/rental-receipts")).content(body(Map.of(
                            "customerId", 999999,
                            "details", List.of(detail(standard, 1, "2026-12-20T14:00:00", "2026-12-21T12:00:00", "NGAY"))))))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.message")
                            .value("Khách hàng không còn hợp lệ. Vui lòng tìm kiếm và chọn khách hàng khác."));
        }

            /**
         * Test Case: IT-F09-009 (create_overlappingRoom_returns409AndAdjacentIsAllowed) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản create_overlappingRoom_returns409AndAdjacentIsAllowed theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-009: create_overlappingRoom_returns409AndAdjacentIsAllowed")
        void create_overlappingRoom_returns409AndAdjacentIsAllowed() throws Exception {
            createOk(List.of(detail(standard, 2, "2026-12-20T14:00:00", "2026-12-22T12:00:00", "NGAY")));

            // chồng lấn (BR-REN-001-07)
            mvc.perform(authed(post("/api/rental-receipts")).content(body(createBody(List.of(
                            detail(standard, 1, "2026-12-21T10:00:00", "2026-12-23T10:00:00", "NGAY"))))))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("RT101")))
                    .andExpect(jsonPath("$.data.unavailableRoomIds[0]").value(standard.getRoomId()));

            // tiếp giáp: nhận đúng lúc phòng trước trả (BR-REN-009-04)
            createOk(List.of(detail(standard, 1, "2026-12-22T12:00:00", "2026-12-23T12:00:00", "NGAY")));
        }

            /**
         * Test Case: IT-F09-010 (create_priceChanged_returns409WithNewEstimate) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản create_priceChanged_returns409WithNewEstimate theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-010: create_priceChanged_returns409WithNewEstimate")
        void create_priceChanged_returns409WithNewEstimate() throws Exception {
            Map<String, Object> request = new java.util.HashMap<>(createBody(List.of(
                    detail(standard, 2, "2026-12-20T14:00:00", "2026-12-22T12:00:00", "NGAY"))));
            request.put("expectedTotalAmount", 1000000);   // người dùng đang xem số tiền cũ
            mvc.perform(authed(post("/api/rental-receipts")).content(body(request)))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.data.totalAmount").value(1600000.0));

            request.put("expectedTotalAmount", 1600000);   // xác nhận giá mới
            mvc.perform(authed(post("/api/rental-receipts")).content(body(request)))
                    .andExpect(status().isCreated());
        }

            /**
         * Test Case: IT-F09-011 (create_rejectsInvalidRooms) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản create_rejectsInvalidRooms theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-011: create_rejectsInvalidRooms")
        void create_rejectsInvalidRooms() throws Exception {
            mvc.perform(authed(post("/api/rental-receipts")).content(body(createBody(List.of(
                            detail(maintenance, 1, "2026-12-20T14:00:00", "2026-12-21T12:00:00", "NGAY"))))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.fieldErrors['details[0].roomId']").value("Phòng RT103 đang bảo trì"));

            mvc.perform(authed(post("/api/rental-receipts")).content(body(createBody(List.of(
                            detail(standard, 3, "2026-12-20T14:00:00", "2026-12-21T12:00:00", "NGAY"))))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.fieldErrors['details[0].numberOfGuests']")
                            .value("Phòng RT101 chỉ cho phép tối đa 2 khách"));
        }

        // ------------------------------------------------------------------ UC-REN-009

            /**
         * Test Case: IT-F09-012 (availableRooms_excludesBlockedRoomsAndOverlaps) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản availableRooms_excludesBlockedRoomsAndOverlaps theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-012: availableRooms_excludesBlockedRoomsAndOverlaps")
        void availableRooms_excludesBlockedRoomsAndOverlaps() throws Exception {
            createOk(List.of(detail(suite, 2, "2026-12-20T14:00:00", "2026-12-22T12:00:00", "NGAY")));

            // 21/12 -> 23/12: suite bị chồng lấn; bảo trì + dọn dẹp bị loại
            MvcResult r = mvc.perform(authed(get("/api/rental-receipts/available-rooms")
                            .param("checkIn", "2026-12-21T14:00:00").param("checkOut", "2026-12-23T12:00:00")))
                    .andExpect(status().isOk()).andReturn();
            List<String> codes = codes(r);
            assertTrue(codes.contains("RT101"));
            assertTrue(!codes.contains("RT102") && !codes.contains("RT103") && !codes.contains("RT104"), codes.toString());

            // tiếp giáp (bắt đầu đúng giờ trả của suite): suite lại khả dụng
            codes = codes(mvc.perform(authed(get("/api/rental-receipts/available-rooms")
                            .param("checkIn", "2026-12-22T12:00:00").param("checkOut", "2026-12-23T12:00:00")))
                    .andExpect(status().isOk()).andReturn());
            assertTrue(codes.contains("RT102"), codes.toString());

            // thông tin ô phòng (BR-REN-009-06)
            MvcResult tiles = mvc.perform(authed(get("/api/rental-receipts/available-rooms")
                            .param("checkIn", "2026-12-22T12:00:00").param("checkOut", "2026-12-23T12:00:00")))
                    .andExpect(status().isOk()).andReturn();
            JsonNode suiteTile = null;
            for (JsonNode n : json.readTree(tiles.getResponse().getContentAsString()).get("data")) {
                if ("RT102".equals(n.get("roomCode").asText())) suiteTile = n;
            }
            assertTrue(suiteTile != null);
            assertEquals("RT-Suite", suiteTile.get("roomTypeName").asText());
            assertEquals(4, suiteTile.get("maximumOccupancy").asInt());
            assertEquals(2, suiteTile.get("numberOfBeds").asInt());
            assertEquals(suite.getRoomTypes().getRoomTypeId(), suiteTile.get("roomTypeId").asInt());
            assertEquals(0, new BigDecimal("2500000").compareTo(suiteTile.get("dailyRate").decimalValue()));
            assertEquals(0, new BigDecimal("250000").compareTo(suiteTile.get("hourlyRate").decimalValue()));
        }

            /**
         * Test Case: IT-F09-013 (availableRooms_validatesTimeRange) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản availableRooms_validatesTimeRange theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-013: availableRooms_validatesTimeRange")
        void availableRooms_validatesTimeRange() throws Exception {
            mvc.perform(authed(get("/api/rental-receipts/available-rooms").param("checkIn", "2026-12-21T14:00:00")))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Vui lòng nhập thời gian nhận phòng và trả phòng dự kiến."));
            mvc.perform(authed(get("/api/rental-receipts/available-rooms")
                            .param("checkIn", "2026-12-21T14:00:00").param("checkOut", "2026-12-21T14:00:00")))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Thời gian nhận phòng phải trước thời gian trả phòng."));
            mvc.perform(authed(get("/api/rental-receipts/available-rooms")
                            .param("checkIn", "khong-phai-ngay").param("checkOut", "2026-12-21T14:00:00")))
                    .andExpect(status().isBadRequest());
        }

        private List<String> codes(MvcResult r) throws Exception {
            List<String> codes = new java.util.ArrayList<>();
            for (JsonNode n : json.readTree(r.getResponse().getContentAsString()).get("data")) {
                codes.add(n.get("roomCode").asText());
            }
            return codes;
        }

            /**
         * Test Case: IT-F09-014 (list_returnsNewestReceiptsFirstWithDetails) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản list_returnsNewestReceiptsFirstWithDetails theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-014: list_returnsNewestReceiptsFirstWithDetails")
        void list_returnsNewestReceiptsFirstWithDetails() throws Exception {
            createOk(List.of(detail(standard, 1, "2026-12-20T14:00:00", "2026-12-21T12:00:00", "NGAY")));
            JsonNode second = createOk(List.of(detail(suite, 2, "2026-12-20T14:00:00", "2026-12-21T12:00:00", "NGAY")));

            MvcResult r = mvc.perform(authed(get("/api/rental-receipts").param("page", "0").param("size", "5")))
                    .andExpect(status().isOk()).andReturn();
            JsonNode content = json.readTree(r.getResponse().getContentAsString()).get("data").get("content");
            assertEquals(second.get("rentalReceiptId").asInt(), content.get(0).get("rentalReceiptId").asInt());
            assertEquals("RT102", content.get(0).get("details").get(0).get("roomCode").asText());
            assertEquals(customerId, content.get(0).get("customer").get("customerId").asInt());
        }

        // ------------------------------------------------------------------ UC-REN-008

            /**
         * Test Case: IT-F09-015 (customerLookup_findsByIdNameOrPhone) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản customerLookup_findsByIdNameOrPhone theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-015: customerLookup_findsByIdNameOrPhone")
        void customerLookup_findsByIdNameOrPhone() throws Exception {
            mvc.perform(authed(get("/api/customers").param("search", String.valueOf(customerId))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content[?(@.customerId==" + customerId + ")]").exists());
            mvc.perform(authed(get("/api/customers").param("search", "0987000111")))
                    .andExpect(jsonPath("$.content[0].fullName").value("Khach Thu Nghiem"));
            mvc.perform(authed(get("/api/customers").param("search", "thu nghiem")))
                    .andExpect(jsonPath("$.content[0].customerId").value(customerId));
        }
    }
    @Nested
    @DisplayName("Hủy Chi tiết & Hủy Toàn bộ Phiếu thuê")
    class CancelBookingDetailIntegrationTest {


        @Autowired MockMvc mvc;
        @Autowired ObjectMapper json;
        @Autowired AccountRepository accountRepository;
        @Autowired EmployeeRepository employeeRepository;
        @Autowired PasswordEncoder passwordEncoder;
        @Autowired RoomTypeRepository roomTypeRepository;
        @Autowired RoomRepository roomRepository;
        @Autowired CustomerRepository customerRepository;
        @Autowired BookingDetailRepository bookingDetailRepository;
        @Autowired RentalReceiptRepository rentalReceiptRepository;

        @Value("${app.bootstrap-admin.username}") String adminUser;
        @Value("${app.bootstrap-admin.password}") String adminPass;

        String token;
        String adminToken;
        int customerId;
        int receptionistEmployeeId;
        rooms room1, room2, room3;

        @BeforeEach
        void setUp() throws Exception {
            accounts admin = accountRepository.findByUsername(adminUser).orElseThrow();
            admin.setPasswordHash(passwordEncoder.encode(adminPass));
            accountRepository.saveAndFlush(admin);
            adminToken = login(adminUser, adminPass);

            employees e = new employees();
            e.setFullName("Le Tan Huy Phong");
            e.setPosition(Role.RECEPTIONIST.name());
            e.setSalary(BigDecimal.ZERO);
            e.setPhone("0977000005");
            e.setCitizenId("079700000005");
            e.setDateOfBirth(LocalDate.of(2000, 1, 1));
            e.setGender("Nam");
            e.setEmail("hp_rt@x.vn");
            e.setIsActive(true);
            e = employeeRepository.save(e);
            receptionistEmployeeId = e.getEmployeeId();
            accounts a = new accounts();
            a.setUsername("hp_rt");
            a.setPasswordHash(passwordEncoder.encode("Pass@1234"));
            a.setRole(Role.RECEPTIONIST);
            a.setEmployee(e);
            a.setIsActive(true);
            accountRepository.save(a);
            token = login("hp_rt", "Pass@1234");

            room_types type = new room_types();
            type.setRoomTypeName("HP-Type");
            type.setNumberOfBeds(1);
            type.setMaximumOccupancy(2);
            type.setDailyRate(new BigDecimal("800000"));
            type.setHourlyRate(new BigDecimal("100000"));
            type = roomTypeRepository.save(type);
            room1 = room("HP101", type);
            room2 = room("HP102", type);
            room3 = room("HP103", type);

            customers c = new customers();
            c.setFullName("Khach Huy Phong");
            c.setPhone("0987000999");
            c.setCitizenId("HP-CCCD-1");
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

        private rooms room(String code, room_types type) {
            rooms r = new rooms();
            r.setRoomCode(code);
            r.setRoomStatus(RoomStatus.AVAILABLE);
            r.setRoomTypes(type);
            return roomRepository.save(r);
        }

        private ResultActions send(MockHttpServletRequestBuilder builder, String bearer, Object body) throws Exception {
            MockHttpServletRequestBuilder b = builder.header("Authorization", "Bearer " + bearer);
            if (body != null) {
                b = b.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
            }
            return mvc.perform(b);
        }

        /** Phiếu thuê theo giờ (nhận 1 giờ trước, trả 3 giờ sau) cho các phòng; trả về { mã phiếu, mã các chi tiết } */
        private int[] createReceipt(rooms... roomList) throws Exception {
            LocalDateTime now = LocalDateTime.now(ClockConfig.HOTEL_ZONE).withNano(0);
            List<Map<String, Object>> details = new ArrayList<>();
            for (rooms r : roomList) {
                details.add(Map.of("roomId", r.getRoomId(), "numberOfGuests", 1,
                        "checkIn", now.minusHours(1).toString(), "checkOut", now.plusHours(3).toString(),
                        "pricingMethod", "GIO"));
            }
            String res = send(post("/api/rental-receipts"), token, Map.of("customerId", customerId, "details", details))
                    .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
            JsonNode data = json.readTree(res).get("data");
            int[] ids = new int[roomList.length + 1];
            ids[0] = data.get("rentalReceiptId").asInt();
            for (int i = 0; i < roomList.length; i++) {
                ids[i + 1] = data.get("details").get(i).get("bookingDetailId").asInt();
            }
            return ids;
        }

        private ResultActions cancel(int receiptId, int detailId, String reason) throws Exception {
            return send(post("/api/rental-receipts/" + receiptId + "/details/" + detailId + "/cancel"), token,
                    reason == null ? Map.of() : Map.of("reason", reason));
        }

        private booking_details detail(int id) {
            return bookingDetailRepository.findById(id).orElseThrow();
        }

        private rental_receipts receipt(int id) {
            return rentalReceiptRepository.findById(id).orElseThrow();
        }

        // ------------------------------------------------------------------ hủy một trong nhiều phòng

            /**
         * Test Case: IT-F09-016 (cancelOneOfTwo_recordsHistory_recalculatesTotal_andKeepsReceiptConfirmed) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản cancelOneOfTwo_recordsHistory_recalculatesTotal_andKeepsReceiptConfirmed theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-016: cancelOneOfTwo_recordsHistory_recalculatesTotal_andKeepsReceiptConfirmed")
        void cancelOneOfTwo_recordsHistory_recalculatesTotal_andKeepsReceiptConfirmed() throws Exception {
            int[] ids = createReceipt(room1, room2);   // mỗi phòng 100000 (1 giờ tối thiểu... 4 giờ x 100000)
            BigDecimal perRoom = detail(ids[1]).getEstimatedAmount();

            cancel(ids[0], ids[1], "  Khách đổi lịch  ").andExpect(status().isOk())
                    .andExpect(jsonPath("$.message").value("Hủy phòng thành công"))
                    .andExpect(jsonPath("$.data.receiptStatus").value("DA_XAC_NHAN"))
                    .andExpect(jsonPath("$.data.details[0].bookingStatus").value("CANCELLED"))
                    .andExpect(jsonPath("$.data.details[0].cancelReason").value("Khách đổi lịch"))
                    .andExpect(jsonPath("$.data.details[0].cancelledBy").value("Le Tan Huy Phong"))
                    .andExpect(jsonPath("$.data.details[0].cancelledAt").exists())
                    .andExpect(jsonPath("$.data.details[1].bookingStatus").value("RESERVED"))
                    .andExpect(jsonPath("$.data.estimatedTotalAmount").value(perRoom.intValue()));

            booking_details d = detail(ids[1]);
            assertEquals(BookingStatus.CANCELLED, d.getBookingStatus());
            assertNotNull(d.getCancelledAt());
            assertEquals(receptionistEmployeeId, d.getCancelledBy().getEmployeeId());
            assertEquals(ReceiptStatus.DA_XAC_NHAN, receipt(ids[0]).getReceiptStatus());
            assertNull(receipt(ids[0]).getCancelledAt());
            // giá đã chốt của phòng còn lại không đổi
            assertEquals(0, perRoom.compareTo(detail(ids[2]).getEstimatedAmount()));
        }

            /**
         * Test Case: IT-F09-017 (cancelledRoom_canBeBookedAgainForTheSamePeriod) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản cancelledRoom_canBeBookedAgainForTheSamePeriod theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-017: cancelledRoom_canBeBookedAgainForTheSamePeriod")
        void cancelledRoom_canBeBookedAgainForTheSamePeriod() throws Exception {
            int[] ids = createReceipt(room1, room2);
            cancel(ids[0], ids[1], "Khách đổi lịch").andExpect(status().isOk());
            createReceipt(room1);   // cùng phòng, cùng khoảng thời gian: giờ đã được giải phóng
        }

            /**
         * Test Case: IT-F09-018 (cancelWhileAnotherRoomIsStaying_keepsReceiptInProgress) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản cancelWhileAnotherRoomIsStaying_keepsReceiptInProgress theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-018: cancelWhileAnotherRoomIsStaying_keepsReceiptInProgress")
        void cancelWhileAnotherRoomIsStaying_keepsReceiptInProgress() throws Exception {
            int[] ids = createReceipt(room1, room2);
            send(post("/api/booking-details/" + ids[1] + "/check-in"), token, Map.of("actualGuests", 1)).andExpect(status().isOk());

            cancel(ids[0], ids[2], "Phòng thứ hai không thuê nữa").andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.receiptStatus").value("DANG_LUU_TRU"));
            assertEquals(ReceiptStatus.DANG_LUU_TRU, receipt(ids[0]).getReceiptStatus());
        }

        // ------------------------------------------------------------------ hủy chi tiết cuối cùng

            /**
         * Test Case: IT-F09-019 (cancelLastRemainingDetail_cancelsTheWholeReceipt) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản cancelLastRemainingDetail_cancelsTheWholeReceipt theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-019: cancelLastRemainingDetail_cancelsTheWholeReceipt")
        void cancelLastRemainingDetail_cancelsTheWholeReceipt() throws Exception {
            int[] ids = createReceipt(room1, room2);
            cancel(ids[0], ids[1], "Lý do 1").andExpect(status().isOk());
            cancel(ids[0], ids[2], "Lý do cuối").andExpect(status().isOk())
                    .andExpect(jsonPath("$.message").value("Phiếu thuê đã được hủy do không còn phòng nào"))
                    .andExpect(jsonPath("$.data.receiptStatus").value("DA_HUY"))
                    .andExpect(jsonPath("$.data.cancelReason").value("Lý do cuối"))
                    .andExpect(jsonPath("$.data.cancelledAt").exists())
                    .andExpect(jsonPath("$.data.estimatedTotalAmount").value(0));

            rental_receipts r = receipt(ids[0]);
            assertEquals(ReceiptStatus.DA_HUY, r.getReceiptStatus());
            assertNotNull(r.getCancelledAt());
            assertEquals(receptionistEmployeeId, r.getCancelledBy().getEmployeeId());
        }

        // ------------------------------------------------------------------ không hợp lệ

            /**
         * Test Case: IT-F09-020 (cannotCancelStayingOrAlreadyCancelledDetail) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản cannotCancelStayingOrAlreadyCancelledDetail theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-020: cannotCancelStayingOrAlreadyCancelledDetail")
        void cannotCancelStayingOrAlreadyCancelledDetail() throws Exception {
            int[] ids = createReceipt(room1, room2);
            send(post("/api/booking-details/" + ids[1] + "/check-in"), token, Map.of("actualGuests", 1)).andExpect(status().isOk());

            cancel(ids[0], ids[1], "Đang ở mà hủy").andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Chi tiết đặt phòng không hợp lệ hoặc đã được xử lý."));
            assertEquals(BookingStatus.CHECKED_IN, detail(ids[1]).getBookingStatus());

            cancel(ids[0], ids[2], "Lần một").andExpect(status().isOk());
            cancel(ids[0], ids[2], "Lần hai").andExpect(status().isBadRequest());
            assertEquals("Lần một", detail(ids[2]).getCancelReason());
        }

            /**
         * Test Case: IT-F09-021 (reasonIsRequired_andLimitedTo255Characters) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản reasonIsRequired_andLimitedTo255Characters theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-021: reasonIsRequired_andLimitedTo255Characters")
        void reasonIsRequired_andLimitedTo255Characters() throws Exception {
            int[] ids = createReceipt(room1, room2);
            cancel(ids[0], ids[1], null).andExpect(status().isBadRequest());
            cancel(ids[0], ids[1], "   ").andExpect(status().isBadRequest());
            cancel(ids[0], ids[1], "x".repeat(256)).andExpect(status().isBadRequest());
            assertEquals(BookingStatus.RESERVED, detail(ids[1]).getBookingStatus());
            cancel(ids[0], ids[1], "x".repeat(255)).andExpect(status().isOk());
        }

            /**
         * Test Case: IT-F09-022 (unknownReceiptOrDetail_orDetailOfAnotherReceipt_isNotFound) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản unknownReceiptOrDetail_orDetailOfAnotherReceipt_isNotFound theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-022: unknownReceiptOrDetail_orDetailOfAnotherReceipt_isNotFound")
        void unknownReceiptOrDetail_orDetailOfAnotherReceipt_isNotFound() throws Exception {
            int[] first = createReceipt(room1);
            int[] second = createReceipt(room2);
            cancel(first[0], 987654, "Lý do").andExpect(status().isNotFound());
            cancel(987654, first[1], "Lý do").andExpect(status().isNotFound());
            cancel(first[0], second[1], "Lý do").andExpect(status().isNotFound());
            assertEquals(BookingStatus.RESERVED, detail(second[1]).getBookingStatus());
        }

        // ------------------------------------------------------------------ UC-REN-003: hủy toàn bộ phiếu

        private ResultActions cancelReceipt(int receiptId, String reason) throws Exception {
            return send(post("/api/rental-receipts/" + receiptId + "/cancel"), token,
                    reason == null ? Map.of() : Map.of("reason", reason));
        }

            /**
         * Test Case: IT-F09-023 (cancelWholeReceipt_cancelsEveryReservedRoom_zeroesTotal_andReleasesRooms) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản cancelWholeReceipt_cancelsEveryReservedRoom_zeroesTotal_andReleasesRooms theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-023: cancelWholeReceipt_cancelsEveryReservedRoom_zeroesTotal_andReleasesRooms")
        void cancelWholeReceipt_cancelsEveryReservedRoom_zeroesTotal_andReleasesRooms() throws Exception {
            int[] ids = createReceipt(room1, room2);

            cancelReceipt(ids[0], "  Khách hủy chuyến đi  ").andExpect(status().isOk())
                    .andExpect(jsonPath("$.message").value("Hủy phiếu thuê thành công"))
                    .andExpect(jsonPath("$.data.receiptStatus").value("DA_HUY"))
                    .andExpect(jsonPath("$.data.cancelReason").value("Khách hủy chuyến đi"))
                    .andExpect(jsonPath("$.data.cancelledAt").exists())
                    .andExpect(jsonPath("$.data.estimatedTotalAmount").value(0))
                    .andExpect(jsonPath("$.data.details[0].bookingStatus").value("CANCELLED"))
                    .andExpect(jsonPath("$.data.details[1].bookingStatus").value("CANCELLED"))
                    .andExpect(jsonPath("$.data.details[1].cancelReason").value("Khách hủy chuyến đi"));

            rental_receipts r = receipt(ids[0]);
            assertEquals(ReceiptStatus.DA_HUY, r.getReceiptStatus());
            assertEquals(receptionistEmployeeId, r.getCancelledBy().getEmployeeId());
            assertEquals(BookingStatus.CANCELLED, detail(ids[1]).getBookingStatus());
            assertEquals(BookingStatus.CANCELLED, detail(ids[2]).getBookingStatus());
            createReceipt(room1, room2);   // cả hai phòng đã được giải phóng
        }

            /**
         * Test Case: IT-F09-024 (cancelWholeReceipt_keepsEarlierRoomCancellationHistory) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản cancelWholeReceipt_keepsEarlierRoomCancellationHistory theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-024: cancelWholeReceipt_keepsEarlierRoomCancellationHistory")
        void cancelWholeReceipt_keepsEarlierRoomCancellationHistory() throws Exception {
            int[] ids = createReceipt(room1, room2);
            cancel(ids[0], ids[1], "Hủy phòng trước").andExpect(status().isOk());

            cancelReceipt(ids[0], "Hủy cả phiếu").andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.receiptStatus").value("DA_HUY"));
            assertEquals("Hủy phòng trước", detail(ids[1]).getCancelReason());
            assertEquals("Hủy cả phiếu", detail(ids[2]).getCancelReason());
        }

            /**
         * Test Case: IT-F09-025 (cancelWholeReceipt_isRejectedOnceAnyRoomHasStarted_andChangesNothing) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản cancelWholeReceipt_isRejectedOnceAnyRoomHasStarted_andChangesNothing theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-025: cancelWholeReceipt_isRejectedOnceAnyRoomHasStarted_andChangesNothing")
        void cancelWholeReceipt_isRejectedOnceAnyRoomHasStarted_andChangesNothing() throws Exception {
            int[] ids = createReceipt(room1, room2);
            send(post("/api/booking-details/" + ids[1] + "/check-in"), token, Map.of("actualGuests", 1)).andExpect(status().isOk());

            cancelReceipt(ids[0], "Không được hủy").andExpect(status().isBadRequest());
            assertEquals(BookingStatus.CHECKED_IN, detail(ids[1]).getBookingStatus());
            assertEquals(BookingStatus.RESERVED, detail(ids[2]).getBookingStatus());
            assertEquals(ReceiptStatus.DANG_LUU_TRU, receipt(ids[0]).getReceiptStatus());
        }

            /**
         * Test Case: IT-F09-026 (cancelWholeReceipt_secondTimeAndInvalidInput_areRejected) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản cancelWholeReceipt_secondTimeAndInvalidInput_areRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-026: cancelWholeReceipt_secondTimeAndInvalidInput_areRejected")
        void cancelWholeReceipt_secondTimeAndInvalidInput_areRejected() throws Exception {
            int[] ids = createReceipt(room1);
            cancelReceipt(ids[0], null).andExpect(status().isBadRequest());
            cancelReceipt(ids[0], "   ").andExpect(status().isBadRequest());
            cancelReceipt(ids[0], "x".repeat(256)).andExpect(status().isBadRequest());
            assertEquals(ReceiptStatus.DA_XAC_NHAN, receipt(ids[0]).getReceiptStatus());

            cancelReceipt(ids[0], "Lần một").andExpect(status().isOk());
            cancelReceipt(ids[0], "Lần hai").andExpect(status().isBadRequest());
            assertEquals("Lần một", receipt(ids[0]).getCancelReason());
            cancelReceipt(987654, "Không tồn tại").andExpect(status().isNotFound());
        }

            /**
         * Test Case: IT-F09-027 (cancelWholeReceipt_adminForbidden) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản cancelWholeReceipt_adminForbidden theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-027: cancelWholeReceipt_adminForbidden")
        void cancelWholeReceipt_adminForbidden() throws Exception {
            int[] ids = createReceipt(room1);
            send(post("/api/rental-receipts/" + ids[0] + "/cancel"), adminToken, Map.of("reason", "Chỉ được xem")).andExpect(status().isForbidden());
            assertEquals(ReceiptStatus.DA_XAC_NHAN, receipt(ids[0]).getReceiptStatus());
        }

        // ------------------------------------------------------------------ phân quyền

            /**
         * Test Case: IT-F09-028 (adminCannotCancel_andNoTokenIsRejected) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản adminCannotCancel_andNoTokenIsRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-028: adminCannotCancel_andNoTokenIsRejected")
        void adminCannotCancel_andNoTokenIsRejected() throws Exception {
            int[] ids = createReceipt(room1, room2);
            String path = "/api/rental-receipts/" + ids[0] + "/details/" + ids[1] + "/cancel";
            mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"x\"}"))
                    .andExpect(status().isUnauthorized());
            send(post(path), adminToken, Map.of("reason", "Quản trị viên chỉ được xem")).andExpect(status().isForbidden());
            assertEquals(BookingStatus.RESERVED, detail(ids[1]).getBookingStatus());
        }
    }
    @Nested
    @DisplayName("Nhận phòng Check-in")
    class StayCheckInIntegrationTest {


        @Autowired MockMvc mvc;
        @Autowired ObjectMapper json;
        @Autowired AccountRepository accountRepository;
        @Autowired EmployeeRepository employeeRepository;
        @Autowired PasswordEncoder passwordEncoder;
        @Autowired RoomTypeRepository roomTypeRepository;
        @Autowired RoomRepository roomRepository;
        @Autowired CustomerRepository customerRepository;
        @Autowired BookingDetailRepository bookingDetailRepository;
        @Autowired RentalReceiptRepository rentalReceiptRepository;

        @Value("${app.bootstrap-admin.username}") String adminUser;
        @Value("${app.bootstrap-admin.password}") String adminPass;

        static final String INVALID = "Chi tiết đặt phòng không hợp lệ hoặc đã được xử lý.";

        String token;

        /** Tài khoản admin có thể do migration seed tạo với mật khẩu khác cấu hình: đặt lại trong giao dịch test (được rollback) */
        private void resetAdminPassword() {
            accounts admin = accountRepository.findByUsername(adminUser).orElseThrow();
            admin.setPasswordHash(passwordEncoder.encode(adminPass));
            accountRepository.saveAndFlush(admin);
        }
        int customerId;
        LocalDateTime now;
        rooms room1, room2;

        @BeforeEach
        void setUp() throws Exception {
            resetAdminPassword();
            now = LocalDateTime.now(ClockConfig.HOTEL_ZONE).withNano(0);

            employees e = new employees();
            e.setFullName("Le Tan Test");
            e.setPosition(Role.RECEPTIONIST.name());
            e.setSalary(BigDecimal.ZERO);
            e.setPhone("0944000001");
            e.setCitizenId("079400000001");
            e.setDateOfBirth(LocalDate.of(2000, 1, 1));
            e.setGender("Nam");
            e.setEmail("stay_rt@x.vn");
            e.setIsActive(true);
            e = employeeRepository.save(e);
            accounts a = new accounts();
            a.setUsername("stay_rt");
            a.setPasswordHash(passwordEncoder.encode("Pass@1234"));
            a.setRole(Role.RECEPTIONIST);
            a.setEmployee(e);
            a.setIsActive(true);
            accountRepository.save(a);
            token = login("stay_rt", "Pass@1234");

            room_types type = new room_types();
            type.setRoomTypeName("ST-Type");
            type.setNumberOfBeds(1);
            type.setMaximumOccupancy(2);
            type.setDailyRate(new BigDecimal("800000"));
            type.setHourlyRate(new BigDecimal("100000"));
            type = roomTypeRepository.save(type);
            room1 = room("ST101", type);
            room2 = room("ST102", type);

            customers c = new customers();
            c.setFullName("Khach Nhan Phong");
            c.setPhone("0987000222");
            c.setCitizenId("ST-CCCD-1");
            c.setNationality("Viet Nam");
            c.setGender("Nam");
            customerId = customerRepository.save(c).getCustomerId();
        }

        private String login(String username, String password) throws Exception {
            String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of("username", username, "password", password))))
                    .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
            return json.readTree(res).get("data").get("accessToken").asText();
        }

        private rooms room(String code, room_types type) {
            rooms r = new rooms();
            r.setRoomCode(code);
            r.setRoomStatus(RoomStatus.AVAILABLE);
            r.setRoomTypes(type);
            return roomRepository.save(r);
        }

        /** Tạo phiếu thuê bằng API, trả về { receiptId, detailIds } */
        private JsonNode createReceipt(List<rooms> roomList, LocalDateTime in, LocalDateTime out) throws Exception {
            List<Map<String, Object>> details = roomList.stream().map(r -> Map.<String, Object>of(
                    "roomId", r.getRoomId(), "numberOfGuests", 1,
                    "checkIn", in.toString(), "checkOut", out.toString(), "pricingMethod", "GIO")).toList();
            String res = mvc.perform(post("/api/rental-receipts").header("Authorization", "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of("customerId", customerId, "details", details))))
                    .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
            return json.readTree(res).get("data");
        }

        private ResultActions context(int detailId) throws Exception {
            return mvc.perform(get("/api/booking-details/" + detailId + "/check-in")
                    .header("Authorization", "Bearer " + token));
        }

        private ResultActions checkIn(int detailId, Object guests) throws Exception {
            Map<String, Object> body = guests == null ? Map.of() : Map.of("actualGuests", guests);
            return mvc.perform(post("/api/booking-details/" + detailId + "/check-in")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body)));
        }

        private int detailId(JsonNode receipt, int index) {
            return receipt.get("details").get(index).get("bookingDetailId").asInt();
        }

        // ------------------------------------------------------------------ bảo mật

            /**
         * Test Case: IT-F09-029 (checkIn_requiresReceptionistLogin) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản checkIn_requiresReceptionistLogin theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-029: checkIn_requiresReceptionistLogin")
        void checkIn_requiresReceptionistLogin() throws Exception {
            JsonNode r = createReceipt(List.of(room1), now.minusHours(1), now.plusHours(3));
            int id = detailId(r, 0);

            mvc.perform(get("/api/booking-details/" + id + "/check-in")).andExpect(status().isUnauthorized());
            mvc.perform(post("/api/booking-details/" + id + "/check-in").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"actualGuests\":1}")).andExpect(status().isUnauthorized());

            // ADMIN không phải actor của chức năng này
            String adminToken = login(adminUser, adminPass);
            mvc.perform(get("/api/booking-details/" + id + "/check-in").header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isForbidden());
            mvc.perform(post("/api/booking-details/" + id + "/check-in").header("Authorization", "Bearer " + adminToken)
                    .contentType(MediaType.APPLICATION_JSON).content("{\"actualGuests\":1}"))
                    .andExpect(status().isForbidden());
        }

        // ------------------------------------------------------------------ luồng chính

            /**
         * Test Case: IT-F09-030 (checkIn_success_recordsActualTimeGuestsAndUpdatesReceipt) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản checkIn_success_recordsActualTimeGuestsAndUpdatesReceipt theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-030: checkIn_success_recordsActualTimeGuestsAndUpdatesReceipt")
        void checkIn_success_recordsActualTimeGuestsAndUpdatesReceipt() throws Exception {
            JsonNode r = createReceipt(List.of(room1), now.minusHours(1), now.plusHours(3));
            int id = detailId(r, 0);

            context(id).andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.roomCode").value("ST101"))
                    .andExpect(jsonPath("$.data.maximumOccupancy").value(2))
                    .andExpect(jsonPath("$.data.customerName").value("Khach Nhan Phong"));

            JsonNode d = json.readTree(checkIn(id, 2).andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString()).get("data");
            assertEquals("CHECKED_IN", d.get("bookingStatus").asText());
            assertEquals("DANG_LUU_TRU", d.get("receiptStatus").asText());
            assertEquals(2, d.get("actualGuests").asInt());
            LocalDateTime actual = LocalDateTime.parse(d.get("actualCheckIn").asText());
            assertTrue(!actual.isBefore(now) && !actual.isAfter(now.plusMinutes(5)), "Giờ nhận phòng do máy chủ xác định: " + actual);

            booking_details saved = bookingDetailRepository.findById(id).orElseThrow();
            assertEquals(BookingStatus.CHECKED_IN, saved.getBookingStatus());
            assertEquals(2, saved.getActualNumberOfGuests());
            assertNotNull(saved.getActualCheckInAt());
            assertEquals(ReceiptStatus.DANG_LUU_TRU,
                    rentalReceiptRepository.findById(r.get("rentalReceiptId").asInt()).orElseThrow().getReceiptStatus());
        }

            /**
         * Test Case: IT-F09-031 (checkIn_oneRoom_leavesTheOtherRoomOfTheReceiptReserved) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản checkIn_oneRoom_leavesTheOtherRoomOfTheReceiptReserved theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-031: checkIn_oneRoom_leavesTheOtherRoomOfTheReceiptReserved")
        void checkIn_oneRoom_leavesTheOtherRoomOfTheReceiptReserved() throws Exception {
            JsonNode r = createReceipt(List.of(room1, room2), now.minusHours(1), now.plusHours(3));

            checkIn(detailId(r, 0), 1).andExpect(status().isOk());

            assertEquals(BookingStatus.RESERVED,
                    bookingDetailRepository.findById(detailId(r, 1)).orElseThrow().getBookingStatus());
            assertEquals(ReceiptStatus.DANG_LUU_TRU,
                    rentalReceiptRepository.findById(r.get("rentalReceiptId").asInt()).orElseThrow().getReceiptStatus());
        }

        // ------------------------------------------------------------------ luồng ngoại lệ

            /**
         * Test Case: IT-F09-032 (checkIn_unknownOrAlreadyCheckedIn_isRejected) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản checkIn_unknownOrAlreadyCheckedIn_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-032: checkIn_unknownOrAlreadyCheckedIn_isRejected")
        void checkIn_unknownOrAlreadyCheckedIn_isRejected() throws Exception {
            context(999999).andExpect(status().isNotFound());
            checkIn(999999, 1).andExpect(status().isNotFound());

            JsonNode r = createReceipt(List.of(room1), now.minusHours(1), now.plusHours(3));
            int id = detailId(r, 0);
            checkIn(id, 1).andExpect(status().isOk());

            // E1: đã nhận phòng rồi nên không còn ở trạng thái RESERVED
            checkIn(id, 1).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value(INVALID));
            context(id).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value(INVALID));
        }

            /**
         * Test Case: IT-F09-033 (checkIn_beforeExpectedTime_isRejected) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản checkIn_beforeExpectedTime_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-033: checkIn_beforeExpectedTime_isRejected")
        void checkIn_beforeExpectedTime_isRejected() throws Exception {
            JsonNode r = createReceipt(List.of(room1), now.plusDays(2), now.plusDays(3));
            int id = detailId(r, 0);

            // E2
            context(id).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Chưa đến thời gian nhận phòng."));
            checkIn(id, 1).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Chưa đến thời gian nhận phòng."));
            assertEquals(BookingStatus.RESERVED, bookingDetailRepository.findById(id).orElseThrow().getBookingStatus());
        }

            /**
         * Test Case: IT-F09-034 (checkIn_invalidGuestCount_isRejected) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản checkIn_invalidGuestCount_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-034: checkIn_invalidGuestCount_isRejected")
        void checkIn_invalidGuestCount_isRejected() throws Exception {
            JsonNode r = createReceipt(List.of(room1), now.minusHours(1), now.plusHours(3));
            int id = detailId(r, 0);

            // E3: vượt sức chứa tối đa của phòng (2)
            checkIn(id, 3).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Phòng ST101 chỉ cho phép tối đa 2 khách."))
                    .andExpect(jsonPath("$.fieldErrors.actualGuests").exists());
            // E3: nhỏ hơn hoặc bằng 0, hoặc không nhập
            checkIn(id, 0).andExpect(status().isBadRequest());
            checkIn(id, -1).andExpect(status().isBadRequest());
            checkIn(id, null).andExpect(status().isBadRequest());

            assertEquals(BookingStatus.RESERVED, bookingDetailRepository.findById(id).orElseThrow().getBookingStatus());
        }

            /**
         * Test Case: IT-F09-035 (checkIn_roomNotReady_isRejected) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản checkIn_roomNotReady_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-035: checkIn_roomNotReady_isRejected")
        void checkIn_roomNotReady_isRejected() throws Exception {
            JsonNode r = createReceipt(List.of(room1), now.minusHours(1), now.plusHours(3));
            int id = detailId(r, 0);

            // E4: phòng đang dọn dẹp hoặc bảo trì
            room1.setRoomStatus(RoomStatus.CLEANING);
            roomRepository.saveAndFlush(room1);
            checkIn(id, 1).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Phòng ST101 đang dọn dẹp nên không thể tiếp nhận khách."));

            room1.setRoomStatus(RoomStatus.UNDER_MAINTENANCE);
            roomRepository.saveAndFlush(room1);
            context(id).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Phòng ST101 đang bảo trì nên không thể tiếp nhận khách."));
        }

            /**
         * Test Case: IT-F09-036 (checkIn_roomStillOccupiedByAnotherStay_isRejected) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản checkIn_roomStillOccupiedByAnotherStay_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-036: checkIn_roomStillOccupiedByAnotherStay_isRejected")
        void checkIn_roomStillOccupiedByAnotherStay_isRejected() throws Exception {
            // Lượt A đã quá giờ trả dự kiến nhưng khách chưa trả phòng, lượt B bắt đầu liền sau đó
            JsonNode a = createReceipt(List.of(room1), now.minusHours(3), now.minusHours(1));
            JsonNode b = createReceipt(List.of(room1), now.minusHours(1), now.plusHours(5));
            checkIn(detailId(a, 0), 1).andExpect(status().isOk());

            // E4: phòng đang có lượt lưu trú khác
            checkIn(detailId(b, 0), 1).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Phòng ST101 đang có lượt lưu trú khác."));
            assertEquals(BookingStatus.RESERVED, bookingDetailRepository.findById(detailId(b, 0)).orElseThrow().getBookingStatus());
        }
    }
    @Nested
    @DisplayName("Trả phòng Check-out & Lập Hóa đơn")
    class StayCheckOutIntegrationTest {


        @Autowired MockMvc mvc;
        @Autowired ObjectMapper json;
        @Autowired AccountRepository accountRepository;
        @Autowired EmployeeRepository employeeRepository;
        @Autowired PasswordEncoder passwordEncoder;
        @Autowired RoomTypeRepository roomTypeRepository;
        @Autowired RoomRepository roomRepository;
        @Autowired CustomerRepository customerRepository;
        @Autowired ServiceCategoriesRepository serviceCategoriesRepository;
        @Autowired ServicesRepository servicesRepository;
        @Autowired BookingDetailRepository bookingDetailRepository;
        @Autowired RentalReceiptRepository rentalReceiptRepository;
        @Autowired InvoiceRepository invoiceRepository;

        @Value("${app.bootstrap-admin.username}") String adminUser;
        @Value("${app.bootstrap-admin.password}") String adminPass;

        String token;
        int customerId;
        int receptionistEmployeeId;
        services water;      // 20000 / chai
        rooms room1, room2;

        @BeforeEach
        void setUp() throws Exception {
            accounts admin = accountRepository.findByUsername(adminUser).orElseThrow();
            admin.setPasswordHash(passwordEncoder.encode(adminPass));
            accountRepository.saveAndFlush(admin);

            employees e = new employees();
            e.setFullName("Le Tan Tra Phong");
            e.setPosition(Role.RECEPTIONIST.name());
            e.setSalary(BigDecimal.ZERO);
            e.setPhone("0977000002");
            e.setCitizenId("079700000002");
            e.setDateOfBirth(LocalDate.of(2000, 1, 1));
            e.setGender("Nam");
            e.setEmail("co_rt@x.vn");
            e.setIsActive(true);
            e = employeeRepository.save(e);
            receptionistEmployeeId = e.getEmployeeId();
            accounts a = new accounts();
            a.setUsername("co_rt");
            a.setPasswordHash(passwordEncoder.encode("Pass@1234"));
            a.setRole(Role.RECEPTIONIST);
            a.setEmployee(e);
            a.setIsActive(true);
            accountRepository.save(a);
            token = login("co_rt", "Pass@1234");

            room_types type = new room_types();
            type.setRoomTypeName("CO-Type");
            type.setNumberOfBeds(1);
            type.setMaximumOccupancy(2);
            type.setDailyRate(new BigDecimal("800000"));
            type.setHourlyRate(new BigDecimal("100000"));
            type = roomTypeRepository.save(type);
            room1 = room("CO101", type);
            room2 = room("CO102", type);

            customers c = new customers();
            c.setFullName("Khach Tra Phong");
            c.setPhone("0987000555");
            c.setCitizenId("CO-CCCD-1");
            c.setNationality("Viet Nam");
            c.setGender("Nam");
            customerId = customerRepository.save(c).getCustomerId();

            service_categories category = new service_categories();
            category.setServiceCategoriesName("CO-Category");
            category = serviceCategoriesRepository.save(category);
            services s = new services();
            s.setServiceName("CO-Water");
            s.setUnitPrice(new BigDecimal("20000"));
            s.setStockQuantity(10);
            s.setUnit("chai");
            s.setIsActive(true);
            s.setCategory(category);
            water = servicesRepository.save(s);
        }

        // ------------------------------------------------------------------ tiện ích

        private String login(String username, String password) throws Exception {
            String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of("username", username, "password", password))))
                    .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
            return json.readTree(res).get("data").get("accessToken").asText();
        }

        private rooms room(String code, room_types type) {
            rooms r = new rooms();
            r.setRoomCode(code);
            r.setRoomStatus(RoomStatus.AVAILABLE);
            r.setRoomTypes(type);
            return roomRepository.save(r);
        }

        private ResultActions send(MockHttpServletRequestBuilder builder, String bearer, Object body) throws Exception {
            MockHttpServletRequestBuilder b = builder.header("Authorization", "Bearer " + bearer);
            if (body != null) {
                b = b.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
            }
            return mvc.perform(b);
        }

        /** Tạo một phiếu thuê cho các phòng (theo giờ, bắt đầu 1 giờ trước) và trả về mã các chi tiết theo thứ tự phòng */
        private int[] createReceipt(String pricing, rooms... roomList) throws Exception {
            LocalDateTime now = LocalDateTime.now(ClockConfig.HOTEL_ZONE).withNano(0);
            List<Map<String, Object>> details = new java.util.ArrayList<>();
            for (rooms r : roomList) {
                details.add(Map.of("roomId", r.getRoomId(), "numberOfGuests", 1,
                        "checkIn", now.minusHours(1).toString(), "checkOut", now.plusHours(3).toString(),
                        "pricingMethod", pricing));
            }
            String res = send(post("/api/rental-receipts"), token,
                    Map.of("customerId", customerId, "details", details))
                    .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
            JsonNode nodes = json.readTree(res).get("data").get("details");
            int[] ids = new int[roomList.length];
            for (int i = 0; i < ids.length; i++) {
                ids[i] = nodes.get(i).get("bookingDetailId").asInt();
            }
            return ids;
        }

        private void checkIn(int detailId) throws Exception {
            send(post("/api/booking-details/" + detailId + "/check-in"), token, Map.of("actualGuests", 1))
                    .andExpect(status().isOk());
        }

        private void recordWater(int detailId, int quantity) throws Exception {
            send(post("/api/booking-details/" + detailId + "/services"), token,
                    Map.of("lines", List.of(Map.of("serviceId", water.getServiceId(), "quantity", quantity))))
                    .andExpect(status().isCreated());
        }

        private ResultActions context(int id) throws Exception {
            return send(get("/api/booking-details/" + id + "/check-out"), token, null);
        }

        private ResultActions checkOut(int id, Object body) throws Exception {
            return send(post("/api/booking-details/" + id + "/check-out"), token, body);
        }

        private int stay(String pricing) throws Exception {
            int id = createReceipt(pricing, room1)[0];
            checkIn(id);
            return id;
        }

        private booking_details detail(int id) {
            return bookingDetailRepository.findById(id).orElseThrow();
        }

        // ------------------------------------------------------------------ bảo mật

            /**
         * Test Case: IT-F09-037 (security_onlyReceptionistCanCheckOut) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản security_onlyReceptionistCanCheckOut theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-037: security_onlyReceptionistCanCheckOut")
        void security_onlyReceptionistCanCheckOut() throws Exception {
            int id = stay("GIO");
            mvc.perform(get("/api/booking-details/" + id + "/check-out")).andExpect(status().isUnauthorized());
            mvc.perform(post("/api/booking-details/" + id + "/check-out")).andExpect(status().isUnauthorized());

            String adminToken = login(adminUser, adminPass);
            send(get("/api/booking-details/" + id + "/check-out"), adminToken, null).andExpect(status().isForbidden());
            send(post("/api/booking-details/" + id + "/check-out"), adminToken, Map.of()).andExpect(status().isForbidden());
            assertEquals(BookingStatus.CHECKED_IN, detail(id).getBookingStatus());
        }

        // ------------------------------------------------------------------ mở biểu mẫu

            /**
         * Test Case: IT-F09-038 (context_showsEstimateWithServices_andChangesNothing) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản context_showsEstimateWithServices_andChangesNothing theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-038: context_showsEstimateWithServices_andChangesNothing")
        void context_showsEstimateWithServices_andChangesNothing() throws Exception {
            int id = stay("GIO");
            recordWater(id, 2);

            context(id).andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.roomCode").value("CO101"))
                    .andExpect(jsonPath("$.data.customerName").value("Khach Tra Phong"))
                    .andExpect(jsonPath("$.data.pricingMethod").value("GIO"))
                    .andExpect(jsonPath("$.data.billedUnits").value(1))
                    .andExpect(jsonPath("$.data.roomAmount").value(100000))
                    .andExpect(jsonPath("$.data.services.length()").value(1))
                    .andExpect(jsonPath("$.data.services[0].serviceName").value("CO-Water"))
                    .andExpect(jsonPath("$.data.serviceAmount").value(40000))
                    .andExpect(jsonPath("$.data.totalAmount").value(140000));

            assertEquals(BookingStatus.CHECKED_IN, detail(id).getBookingStatus());
            assertEquals(0, invoiceRepository.findAll().stream()
                    .filter(i -> i.getBookingDetail().getBookingDetailId() == id).count());
        }

            /**
         * Test Case: IT-F09-039 (context_ofStayThatIsNotInProgress_isRejected) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản context_ofStayThatIsNotInProgress_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-039: context_ofStayThatIsNotInProgress_isRejected")
        void context_ofStayThatIsNotInProgress_isRejected() throws Exception {
            int reserved = createReceipt("GIO", room1)[0];   // mới đặt, chưa nhận phòng
            context(reserved).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Lượt lưu trú không hợp lệ hoặc đã được trả phòng."));
            checkOut(reserved, Map.of()).andExpect(status().isBadRequest());
            context(987654).andExpect(status().isNotFound());
        }

        // ------------------------------------------------------------------ trả phòng

            /**
         * Test Case: IT-F09-040 (checkOut_createsUnpaidInvoice_marksRoomCleaning_andClosesReceipt) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản checkOut_createsUnpaidInvoice_marksRoomCleaning_andClosesReceipt theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-040: checkOut_createsUnpaidInvoice_marksRoomCleaning_andClosesReceipt")
        void checkOut_createsUnpaidInvoice_marksRoomCleaning_andClosesReceipt() throws Exception {
            int id = stay("GIO");
            recordWater(id, 2);

            checkOut(id, Map.of("expectedTotalAmount", 140000)).andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.bookingStatus").value("CHECKED_OUT"))
                    .andExpect(jsonPath("$.data.receiptStatus").value("DA_TRA_PHONG"))
                    .andExpect(jsonPath("$.data.roomStatus").value("CLEANING"))
                    .andExpect(jsonPath("$.data.invoiceStatus").value("UNPAID"))
                    .andExpect(jsonPath("$.data.billedUnits").value(1))
                    .andExpect(jsonPath("$.data.roomAmount").value(100000))
                    .andExpect(jsonPath("$.data.serviceAmount").value(40000))
                    .andExpect(jsonPath("$.data.totalAmount").value(140000));

            booking_details d = detail(id);
            assertEquals(BookingStatus.CHECKED_OUT, d.getBookingStatus());
            assertNotNull(d.getActualCheckOutAt());
            assertTrue(!d.getActualCheckOutAt().isBefore(d.getActualCheckInAt()));
            assertEquals(RoomStatus.CLEANING, roomRepository.findById(room1.getRoomId()).orElseThrow().getRoomStatus());
            assertEquals(ReceiptStatus.DA_TRA_PHONG,
                    rentalReceiptRepository.findById(d.getRentalReceipt().getRentalReceiptId()).orElseThrow().getReceiptStatus());

            invoices invoice = invoiceRepository.findByBookingDetailBookingDetailId(id).orElseThrow();
            assertTrue(invoice.getInvoiceCode().startsWith("HD"));
            assertEquals(InvoiceStatus.UNPAID, invoice.getInvoiceStatus());
            assertEquals(receptionistEmployeeId, invoice.getEmployee().getEmployeeId());
            assertEquals(0, new BigDecimal("140000").compareTo(invoice.getTotalAmount()));
        }

            /**
         * Test Case: IT-F09-041 (checkOut_dailyPricing_chargesAtLeastOneNight) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản checkOut_dailyPricing_chargesAtLeastOneNight theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-041: checkOut_dailyPricing_chargesAtLeastOneNight")
        void checkOut_dailyPricing_chargesAtLeastOneNight() throws Exception {
            int id = stay("NGAY");
            checkOut(id, null).andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.pricingMethod").value("NGAY"))
                    .andExpect(jsonPath("$.data.billedUnits").value(1))
                    .andExpect(jsonPath("$.data.roomAmount").value(800000))
                    .andExpect(jsonPath("$.data.serviceAmount").value(0))
                    .andExpect(jsonPath("$.data.totalAmount").value(800000));
        }

            /**
         * Test Case: IT-F09-042 (checkOut_secondTime_isRejected_andKeepsSingleInvoice) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản checkOut_secondTime_isRejected_andKeepsSingleInvoice theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-042: checkOut_secondTime_isRejected_andKeepsSingleInvoice")
        void checkOut_secondTime_isRejected_andKeepsSingleInvoice() throws Exception {
            int id = stay("GIO");
            checkOut(id, Map.of()).andExpect(status().isOk());
            checkOut(id, Map.of()).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Lượt lưu trú không hợp lệ hoặc đã được trả phòng."));
            context(id).andExpect(status().isBadRequest());
            assertEquals(1, invoiceRepository.findAll().stream()
                    .filter(i -> i.getBookingDetail().getBookingDetailId() == id).count());
        }

            /**
         * Test Case: IT-F09-043 (checkOut_withStaleExpectedTotal_returns409WithNewBill_andChangesNothing) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản checkOut_withStaleExpectedTotal_returns409WithNewBill_andChangesNothing theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-043: checkOut_withStaleExpectedTotal_returns409WithNewBill_andChangesNothing")
        void checkOut_withStaleExpectedTotal_returns409WithNewBill_andChangesNothing() throws Exception {
            int id = stay("GIO");
            recordWater(id, 1);   // tổng thực tế 120000, giao diện đang xem 100000

            checkOut(id, Map.of("expectedTotalAmount", 100000)).andExpect(status().isConflict())
                    .andExpect(jsonPath("$.message").value("Chi phí đã thay đổi. Vui lòng kiểm tra và xác nhận lại chi phí mới."))
                    .andExpect(jsonPath("$.data.totalAmount").value(120000))
                    .andExpect(jsonPath("$.data.serviceAmount").value(20000));

            assertEquals(BookingStatus.CHECKED_IN, detail(id).getBookingStatus());
            assertEquals(RoomStatus.AVAILABLE, roomRepository.findById(room1.getRoomId()).orElseThrow().getRoomStatus());
            assertTrue(invoiceRepository.findByBookingDetailBookingDetailId(id).isEmpty());

            checkOut(id, Map.of("expectedTotalAmount", 120000)).andExpect(status().isOk());
        }

            /**
         * Test Case: IT-F09-044 (invoice_keepsRecordedPrices_whenServicePriceChangesAfterwards) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản invoice_keepsRecordedPrices_whenServicePriceChangesAfterwards theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-044: invoice_keepsRecordedPrices_whenServicePriceChangesAfterwards")
        void invoice_keepsRecordedPrices_whenServicePriceChangesAfterwards() throws Exception {
            int id = stay("GIO");
            recordWater(id, 2);
            checkOut(id, Map.of()).andExpect(status().isOk());

            water.setUnitPrice(new BigDecimal("99000"));
            servicesRepository.saveAndFlush(water);

            invoices invoice = invoiceRepository.findByBookingDetailBookingDetailId(id).orElseThrow();
            assertEquals(0, new BigDecimal("40000").compareTo(invoice.getServiceAmount()));
            assertEquals(0, new BigDecimal("140000").compareTo(invoice.getTotalAmount()));
        }

        // ------------------------------------------------------------------ trạng thái phiếu thuê nhiều phòng

            /**
         * Test Case: IT-F09-045 (receiptStatus_staysInProgressWhileAnotherRoomIsStillOccupied_thenClosed) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản receiptStatus_staysInProgressWhileAnotherRoomIsStillOccupied_thenClosed theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-045: receiptStatus_staysInProgressWhileAnotherRoomIsStillOccupied_thenClosed")
        void receiptStatus_staysInProgressWhileAnotherRoomIsStillOccupied_thenClosed() throws Exception {
            int[] ids = createReceipt("GIO", room1, room2);
            checkIn(ids[0]);
            checkIn(ids[1]);
            int receiptId = detail(ids[0]).getRentalReceipt().getRentalReceiptId();

            checkOut(ids[0], Map.of()).andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.receiptStatus").value("DANG_LUU_TRU"));
            assertEquals(ReceiptStatus.DANG_LUU_TRU, rentalReceiptRepository.findById(receiptId).orElseThrow().getReceiptStatus());

            checkOut(ids[1], Map.of()).andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.receiptStatus").value("DA_TRA_PHONG"));
        }

            /**
         * Test Case: IT-F09-046 (receiptStatus_backToConfirmed_whenOnlyReservedDetailsRemain) | Hàm: F09 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản receiptStatus_backToConfirmed_whenOnlyReservedDetailsRemain theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F09-046: receiptStatus_backToConfirmed_whenOnlyReservedDetailsRemain")
        void receiptStatus_backToConfirmed_whenOnlyReservedDetailsRemain() throws Exception {
            int[] ids = createReceipt("GIO", room1, room2);
            checkIn(ids[0]);   // phòng còn lại chưa nhận

            checkOut(ids[0], Map.of()).andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.receiptStatus").value("DA_XAC_NHAN"));
        }
    }
}
