package com.example.hotel.IntegrationTest;

import com.example.hotel.Enums.BookingStatus;
import com.example.hotel.Enums.InvoiceStatus;
import com.example.hotel.Enums.PaymentMethod;
import com.example.hotel.Enums.PricingMethod;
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
import com.example.hotel.models.entities.service_usages;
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
import com.example.hotel.repositorys.ServiceUsageRepository;
import com.example.hotel.repositorys.ServicesRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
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
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Bộ Integration Test F10 - Integration Test Hóa đơn & Ràng buộc Schema CSDL theo Test Plan (T08).
 * Tổng số ca tích hợp trong phân hệ: 19.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@DisplayName("F10 - Integration Test Hóa đơn & Ràng buộc Schema CSDL")
class F10_InvoiceIntegrationTest {

    @Nested
    @DisplayName("Danh sách, Chi tiết & Thanh toán Hóa đơn")
    class InvoiceIntegrationTest {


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
        @Autowired InvoiceRepository invoiceRepository;

        @Value("${app.bootstrap-admin.username}") String adminUser;
        @Value("${app.bootstrap-admin.password}") String adminPass;

        String token;       // lễ tân
        String adminToken;  // chỉ được xem
        int customerId;
        int receptionistEmployeeId;
        services water;
        rooms room1, room2;
        long seededInvoices;

        @BeforeEach
        void setUp() throws Exception {
            seededInvoices = invoiceRepository.count();

            accounts admin = accountRepository.findByUsername(adminUser).orElseThrow();
            admin.setPasswordHash(passwordEncoder.encode(adminPass));
            accountRepository.saveAndFlush(admin);
            adminToken = login(adminUser, adminPass);

            employees e = new employees();
            e.setFullName("Le Tan Hoa Don");
            e.setPosition(Role.RECEPTIONIST.name());
            e.setSalary(BigDecimal.ZERO);
            e.setPhone("0977000004");
            e.setCitizenId("079700000004");
            e.setDateOfBirth(LocalDate.of(2000, 1, 1));
            e.setGender("Nam");
            e.setEmail("hd_rt@x.vn");
            e.setIsActive(true);
            e = employeeRepository.save(e);
            receptionistEmployeeId = e.getEmployeeId();
            accounts a = new accounts();
            a.setUsername("hd_rt");
            a.setPasswordHash(passwordEncoder.encode("Pass@1234"));
            a.setRole(Role.RECEPTIONIST);
            a.setEmployee(e);
            a.setIsActive(true);
            accountRepository.save(a);
            token = login("hd_rt", "Pass@1234");

            room_types type = new room_types();
            type.setRoomTypeName("HD-Type");
            type.setNumberOfBeds(1);
            type.setMaximumOccupancy(2);
            type.setDailyRate(new BigDecimal("800000"));
            type.setHourlyRate(new BigDecimal("100000"));
            type = roomTypeRepository.save(type);
            room1 = room("HD101", type);
            room2 = room("HD102", type);

            customers c = new customers();
            c.setFullName("Khach Hoa Don Rieng");
            c.setPhone("0987000777");
            c.setCitizenId("HD-CCCD-1");
            c.setNationality("Viet Nam");
            c.setGender("Nam");
            customerId = customerRepository.save(c).getCustomerId();

            service_categories category = new service_categories();
            category.setServiceCategoriesName("HD-Category");
            category = serviceCategoriesRepository.save(category);
            services s = new services();
            s.setServiceName("HD-Water");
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

        /** Đặt phòng, nhận phòng, ghi nhận 2 chai nước (nếu có), trả phòng; trả về mã hóa đơn */
        private int issueInvoice(rooms room, boolean withService) throws Exception {
            LocalDateTime now = LocalDateTime.now(ClockConfig.HOTEL_ZONE).withNano(0);
            Map<String, Object> detail = Map.of("roomId", room.getRoomId(), "numberOfGuests", 1,
                    "checkIn", now.minusHours(1).toString(), "checkOut", now.plusHours(3).toString(),
                    "pricingMethod", "GIO");
            String res = send(post("/api/rental-receipts"), token,
                    Map.of("customerId", customerId, "details", List.of(detail)))
                    .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
            int detailId = json.readTree(res).get("data").get("details").get(0).get("bookingDetailId").asInt();
            send(post("/api/booking-details/" + detailId + "/check-in"), token, Map.of("actualGuests", 1))
                    .andExpect(status().isOk());
            if (withService) {
                send(post("/api/booking-details/" + detailId + "/services"), token,
                        Map.of("lines", List.of(Map.of("serviceId", water.getServiceId(), "quantity", 2))))
                        .andExpect(status().isCreated());
            }
            String out = send(post("/api/booking-details/" + detailId + "/check-out"), token, Map.of())
                    .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
            return json.readTree(out).get("data").get("invoiceId").asInt();
        }

        private ResultActions list(String bearer, String query) throws Exception {
            return send(get("/api/invoices" + query), bearer, null);
        }

        // ------------------------------------------------------------------ danh sách

            /**
         * Test Case: IT-F10-001 (list_showsNewestFirst_withCustomerRoomAndEmployee) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản list_showsNewestFirst_withCustomerRoomAndEmployee theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-001: list_showsNewestFirst_withCustomerRoomAndEmployee")
        void list_showsNewestFirst_withCustomerRoomAndEmployee() throws Exception {
            int first = issueInvoice(room1, false);
            int second = issueInvoice(room2, true);

            list(token, "?keyword=Khach Hoa Don Rieng").andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.totalElements").value(2))
                    .andExpect(jsonPath("$.data.content[0].invoiceId").value(second))
                    .andExpect(jsonPath("$.data.content[1].invoiceId").value(first))
                    .andExpect(jsonPath("$.data.content[0].customerName").value("Khach Hoa Don Rieng"))
                    .andExpect(jsonPath("$.data.content[0].roomCode").value("HD102"))
                    .andExpect(jsonPath("$.data.content[0].employeeName").value("Le Tan Hoa Don"))
                    .andExpect(jsonPath("$.data.content[0].invoiceStatus").value("UNPAID"))
                    .andExpect(jsonPath("$.data.content[0].totalAmount").value(140000));
        }

            /**
         * Test Case: IT-F10-002 (list_filtersByStatusKeywordAndDateRange_andPaginates) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản list_filtersByStatusKeywordAndDateRange_andPaginates theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-002: list_filtersByStatusKeywordAndDateRange_andPaginates")
        void list_filtersByStatusKeywordAndDateRange_andPaginates() throws Exception {
            int paid = issueInvoice(room1, false);
            int unpaid = issueInvoice(room2, false);
            send(post("/api/invoices/" + paid + "/pay"), token, Map.of("paymentMethod", "CARD")).andExpect(status().isOk());

            list(token, "?keyword=HD-CCCD&status=PAID").andExpect(jsonPath("$.data.totalElements").value(0));
            list(token, "?keyword=0987000777&status=PAID").andExpect(jsonPath("$.data.totalElements").value(1))
                    .andExpect(jsonPath("$.data.content[0].invoiceId").value(paid))
                    .andExpect(jsonPath("$.data.content[0].invoiceStatus").value("PAID"));
            list(token, "?keyword=0987000777&status=UNPAID").andExpect(jsonPath("$.data.totalElements").value(1))
                    .andExpect(jsonPath("$.data.content[0].invoiceId").value(unpaid));
            // tìm theo mã phòng và mã hóa đơn (không phân biệt hoa thường)
            list(token, "?keyword=hd102").andExpect(jsonPath("$.data.totalElements").value(1));
            String code = invoiceRepository.findById(unpaid).orElseThrow().getInvoiceCode().toLowerCase();
            list(token, "?keyword=" + code).andExpect(jsonPath("$.data.content[0].invoiceId").value(unpaid));

            String today = LocalDate.now(ClockConfig.HOTEL_ZONE).toString();
            String tomorrow = LocalDate.now(ClockConfig.HOTEL_ZONE).plusDays(1).toString();
            list(token, "?keyword=0987000777&fromDate=" + today + "&toDate=" + today)
                    .andExpect(jsonPath("$.data.totalElements").value(2));
            list(token, "?keyword=0987000777&fromDate=" + tomorrow).andExpect(jsonPath("$.data.totalElements").value(0));

            list(token, "?keyword=0987000777&size=1&page=1").andExpect(jsonPath("$.data.content.length()").value(1))
                    .andExpect(jsonPath("$.data.totalPages").value(2));
        }

        // ------------------------------------------------------------------ thống kê và chi tiết

            /**
         * Test Case: IT-F10-003 (stats_countAndSumByStatus) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản stats_countAndSumByStatus theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-003: stats_countAndSumByStatus")
        void stats_countAndSumByStatus() throws Exception {
            String before = send(get("/api/invoices/stats"), token, null).andReturn().getResponse().getContentAsString();
            JsonNode b = json.readTree(before).get("data");
            int paid = issueInvoice(room1, false);   // 100000
            issueInvoice(room2, true);               // 140000
            send(post("/api/invoices/" + paid + "/pay"), token, Map.of("paymentMethod", "CASH")).andExpect(status().isOk());

            String after = send(get("/api/invoices/stats"), token, null).andReturn().getResponse().getContentAsString();
            JsonNode a = json.readTree(after).get("data");
            assertEquals(b.get("totalInvoices").asLong() + 2, a.get("totalInvoices").asLong());
            assertEquals(b.get("paidInvoices").asLong() + 1, a.get("paidInvoices").asLong());
            assertEquals(b.get("unpaidInvoices").asLong() + 1, a.get("unpaidInvoices").asLong());
            assertEquals(0, new BigDecimal("100000").compareTo(a.get("paidAmount").decimalValue().subtract(b.get("paidAmount").decimalValue())));
            assertEquals(0, new BigDecimal("140000").compareTo(a.get("unpaidAmount").decimalValue().subtract(b.get("unpaidAmount").decimalValue())));
            // Doanh thu hôm nay chỉ tính hóa đơn đã thanh toán trong ngày: hóa đơn chưa thanh toán không được cộng
            assertEquals(b.get("paidTodayInvoices").asLong() + 1, a.get("paidTodayInvoices").asLong());
            assertEquals(0, new BigDecimal("100000").compareTo(a.get("paidTodayAmount").decimalValue().subtract(b.get("paidTodayAmount").decimalValue())));
        }

            /**
         * Test Case: IT-F10-004 (detail_hasCustomerStayServicesAndAmounts) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản detail_hasCustomerStayServicesAndAmounts theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-004: detail_hasCustomerStayServicesAndAmounts")
        void detail_hasCustomerStayServicesAndAmounts() throws Exception {
            int id = issueInvoice(room1, true);
            send(get("/api/invoices/" + id), token, null).andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.invoiceCode").value(invoiceRepository.findById(id).orElseThrow().getInvoiceCode()))
                    .andExpect(jsonPath("$.data.invoiceStatus").value("UNPAID"))
                    .andExpect(jsonPath("$.data.customerName").value("Khach Hoa Don Rieng"))
                    .andExpect(jsonPath("$.data.customerCitizenId").value("HD-CCCD-1"))
                    .andExpect(jsonPath("$.data.roomCode").value("HD101"))
                    .andExpect(jsonPath("$.data.roomTypeName").value("HD-Type"))
                    .andExpect(jsonPath("$.data.pricingMethod").value("GIO"))
                    .andExpect(jsonPath("$.data.billedUnits").value(1))
                    .andExpect(jsonPath("$.data.roomAmount").value(100000))
                    .andExpect(jsonPath("$.data.services.length()").value(1))
                    .andExpect(jsonPath("$.data.services[0].serviceName").value("HD-Water"))
                    .andExpect(jsonPath("$.data.serviceAmount").value(40000))
                    .andExpect(jsonPath("$.data.totalAmount").value(140000))
                    .andExpect(jsonPath("$.data.issuedBy").value("Le Tan Hoa Don"))
                    .andExpect(jsonPath("$.data.paidBy").doesNotExist());
            send(get("/api/invoices/987654"), token, null).andExpect(status().isNotFound());
        }

        // ------------------------------------------------------------------ thanh toán

            /**
         * Test Case: IT-F10-005 (pay_marksPaidWithMethodAndCollector_andSecondPaymentIsConflict) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản pay_marksPaidWithMethodAndCollector_andSecondPaymentIsConflict theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-005: pay_marksPaidWithMethodAndCollector_andSecondPaymentIsConflict")
        void pay_marksPaidWithMethodAndCollector_andSecondPaymentIsConflict() throws Exception {
            int id = issueInvoice(room1, true);

            send(post("/api/invoices/" + id + "/pay"), token, Map.of("paymentMethod", "TRANSFER")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.invoiceStatus").value("PAID"))
                    .andExpect(jsonPath("$.data.paymentMethod").value("TRANSFER"))
                    .andExpect(jsonPath("$.data.paidBy").value("Le Tan Hoa Don"))
                    .andExpect(jsonPath("$.data.paidAt").exists())
                    .andExpect(jsonPath("$.data.totalAmount").value(140000));

            invoices stored = invoiceRepository.findById(id).orElseThrow();
            assertEquals(InvoiceStatus.PAID, stored.getInvoiceStatus());
            assertEquals(PaymentMethod.TRANSFER, stored.getPaymentMethod());
            assertEquals(receptionistEmployeeId, stored.getPaidBy().getEmployeeId());
            assertNotNull(stored.getPaidAt());
            assertTrue(!stored.getPaidAt().isBefore(stored.getIssuedAt()));

            send(post("/api/invoices/" + id + "/pay"), token, Map.of("paymentMethod", "CASH")).andExpect(status().isConflict())
                    .andExpect(jsonPath("$.message").value("Hóa đơn đã được thanh toán trước đó."));
            assertEquals(PaymentMethod.TRANSFER, invoiceRepository.findById(id).orElseThrow().getPaymentMethod());
        }

            /**
         * Test Case: IT-F10-006 (pay_requiresValidMethod_andExistingInvoice) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản pay_requiresValidMethod_andExistingInvoice theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-006: pay_requiresValidMethod_andExistingInvoice")
        void pay_requiresValidMethod_andExistingInvoice() throws Exception {
            int id = issueInvoice(room1, false);
            send(post("/api/invoices/" + id + "/pay"), token, Map.of()).andExpect(status().isBadRequest());
            send(post("/api/invoices/" + id + "/pay"), token, Map.of("paymentMethod", "BITCOIN")).andExpect(status().isBadRequest());
            send(post("/api/invoices/987654/pay"), token, Map.of("paymentMethod", "CASH")).andExpect(status().isNotFound());
            assertEquals(InvoiceStatus.UNPAID, invoiceRepository.findById(id).orElseThrow().getInvoiceStatus());
        }

        // ------------------------------------------------------------------ phân quyền

            /**
         * Test Case: IT-F10-007 (security_everyoneViews_onlyReceptionistAndManagerPay) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản security_everyoneViews_onlyReceptionistAndManagerPay theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-007: security_everyoneViews_onlyReceptionistAndManagerPay")
        void security_everyoneViews_onlyReceptionistAndManagerPay() throws Exception {
            int id = issueInvoice(room1, false);
            mvc.perform(get("/api/invoices")).andExpect(status().isUnauthorized());

            list(adminToken, "?keyword=Khach Hoa Don Rieng").andExpect(status().isOk());
            send(get("/api/invoices/stats"), adminToken, null).andExpect(status().isOk());
            send(get("/api/invoices/" + id), adminToken, null).andExpect(status().isOk());
            send(post("/api/invoices/" + id + "/pay"), adminToken, Map.of("paymentMethod", "CASH")).andExpect(status().isForbidden());
            assertEquals(InvoiceStatus.UNPAID, invoiceRepository.findById(id).orElseThrow().getInvoiceStatus());
            assertTrue(invoiceRepository.count() >= seededInvoices + 1);
        }
    }
    @Nested
    @DisplayName("Ràng buộc Schema Hóa đơn & Dịch vụ trên PostgreSQL")
    class InvoiceSchemaIntegrationTest {


        @Autowired EntityManager em;
        @Autowired EmployeeRepository employeeRepository;
        @Autowired CustomerRepository customerRepository;
        @Autowired RoomTypeRepository roomTypeRepository;
        @Autowired RoomRepository roomRepository;
        @Autowired RentalReceiptRepository rentalReceiptRepository;
        @Autowired BookingDetailRepository bookingDetailRepository;
        @Autowired ServiceCategoriesRepository serviceCategoriesRepository;
        @Autowired ServicesRepository servicesRepository;
        @Autowired ServiceUsageRepository serviceUsageRepository;
        @Autowired InvoiceRepository invoiceRepository;

        LocalDateTime now;
        employees employee;
        services service;
        rental_receipts receipt;
        booking_details detail;

        @BeforeEach
        void setUp() {
            now = LocalDateTime.now().withNano(0);

            employee = new employees();
            employee.setFullName("Nhan Vien Hoa Don");
            employee.setPosition(Role.RECEPTIONIST.name());
            employee.setSalary(BigDecimal.ZERO);
            employee.setPhone("0955000001");
            employee.setCitizenId("079500000001");
            employee.setDateOfBirth(LocalDate.of(2000, 1, 1));
            employee.setGender("Nam");
            employee.setEmail("inv@x.vn");
            employee.setIsActive(true);
            employee = employeeRepository.save(employee);

            customers customer = new customers();
            customer.setFullName("Khach Hoa Don");
            customer.setPhone("0987000333");
            customer.setCitizenId("INV-CCCD-1");
            customer.setNationality("Viet Nam");
            customer.setGender("Nam");
            customer = customerRepository.save(customer);

            room_types type = new room_types();
            type.setRoomTypeName("INV-Type");
            type.setNumberOfBeds(1);
            type.setMaximumOccupancy(2);
            type.setDailyRate(new BigDecimal("800000"));
            type.setHourlyRate(new BigDecimal("100000"));
            type = roomTypeRepository.save(type);
            rooms room = new rooms();
            room.setRoomCode("INV101");
            room.setRoomStatus(RoomStatus.AVAILABLE);
            room.setRoomTypes(type);
            room = roomRepository.save(room);

            service_categories category = new service_categories();
            category.setServiceCategoriesName("INV-Category");
            category = serviceCategoriesRepository.save(category);
            service = new services();
            service.setServiceName("INV-Water");
            service.setUnitPrice(new BigDecimal("30000"));
            service.setUnit("chai");
            service.setCategory(category);
            service = servicesRepository.save(service);

            // Lượt lưu trú đang diễn ra: dự kiến 4 giờ, thực tế nhận phòng cách đây 4 giờ
            receipt = new rental_receipts();
            receipt.setCustomer(customer);
            receipt.setEmployee(employee);
            receipt.setRentalDate(now.minusHours(6));
            detail = new booking_details();
            detail.setRoom(room);
            detail.setNumberOfGuests(1);
            detail.setCheckInAt(now.minusHours(5));
            detail.setCheckOutAt(now.minusHours(1));
            detail.setPricingMethod(PricingMethod.GIO);
            detail.setUnitPrice(new BigDecimal("100000"));
            detail.setEstimatedUnits(4);
            detail.setEstimatedAmount(new BigDecimal("400000.00"));
            detail.setActualCheckInAt(now.minusHours(4));
            detail.setActualNumberOfGuests(1);
            detail.setBookingStatus(BookingStatus.CHECKED_IN);
            receipt.addBookingDetail(detail);
            rentalReceiptRepository.saveAndFlush(receipt);
        }

        private void checkOut() {
            detail.setActualCheckOutAt(now.minusHours(2));
            detail.setBookingStatus(BookingStatus.CHECKED_OUT);
            bookingDetailRepository.saveAndFlush(detail);
        }

        private service_usages usage(int quantity, String unitPrice, String amount) {
            service_usages u = new service_usages();
            u.setBookingDetail(detail);
            u.setService(service);
            u.setQuantity(quantity);
            u.setUnitPrice(new BigDecimal(unitPrice));
            u.setAmount(new BigDecimal(amount));
            u.setUsedAt(now.minusHours(3));
            u.setRecordedBy(employee);
            return u;
        }

        /** Thực tế ở lại 2 giờ: 2 đơn vị x 100000 = 200000 */
        private invoices invoice(int units, String roomAmount, String serviceAmount, String total) {
            invoices i = new invoices();
            i.setBookingDetail(detail);
            i.setRentalReceipt(receipt);
            i.setEmployee(employee);
            i.setPricingMethod(PricingMethod.GIO);
            i.setUnitPrice(new BigDecimal("100000"));
            i.setBilledUnits(units);
            i.setRoomAmount(new BigDecimal(roomAmount));
            i.setServiceAmount(new BigDecimal(serviceAmount));
            i.setTotalAmount(new BigDecimal(total));
            i.setIssuedAt(now);
            return i;
        }

        // ------------------------------------------------------------------ hóa đơn hợp lệ

            /**
         * Test Case: IT-F10-008 (invoice_validWithServices_isSavedAsUnpaidWithGeneratedCode) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản invoice_validWithServices_isSavedAsUnpaidWithGeneratedCode theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-008: invoice_validWithServices_isSavedAsUnpaidWithGeneratedCode")
        void invoice_validWithServices_isSavedAsUnpaidWithGeneratedCode() {
            serviceUsageRepository.saveAndFlush(usage(2, "30000", "60000"));
            checkOut();

            invoices saved = invoiceRepository.saveAndFlush(invoice(2, "200000", "60000", "260000"));
            em.refresh(saved);

            assertEquals(InvoiceStatus.UNPAID, saved.getInvoiceStatus());
            assertTrue(saved.getInvoiceCode().startsWith("HD"), saved.getInvoiceCode());
            assertEquals(0, new BigDecimal("260000").compareTo(saved.getTotalAmount()));
        }

            /**
         * Test Case: IT-F10-009 (invoice_amountsAreImmutable_butPaymentStatusCanChange) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản invoice_amountsAreImmutable_butPaymentStatusCanChange theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-009: invoice_amountsAreImmutable_butPaymentStatusCanChange")
        void invoice_amountsAreImmutable_butPaymentStatusCanChange() {
            checkOut();
            invoices saved = invoiceRepository.saveAndFlush(invoice(2, "200000", "0", "200000"));

            saved.setInvoiceStatus(InvoiceStatus.PAID);
            saved.setPaidAt(now);
            saved.setPaymentMethod(com.example.hotel.Enums.PaymentMethod.CASH);
            saved.setPaidBy(employee);
            invoiceRepository.saveAndFlush(saved);
            assertEquals(InvoiceStatus.PAID, invoiceRepository.findById(saved.getInvoiceId()).orElseThrow().getInvoiceStatus());
        }

            /**
         * Test Case: IT-F10-010 (invoice_changingAmountAfterIssuing_isRejected) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản invoice_changingAmountAfterIssuing_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-010: invoice_changingAmountAfterIssuing_isRejected")
        void invoice_changingAmountAfterIssuing_isRejected() {
            checkOut();
            invoices saved = invoiceRepository.saveAndFlush(invoice(2, "200000", "0", "200000"));

            saved.setServiceAmount(new BigDecimal("10000"));
            saved.setTotalAmount(new BigDecimal("210000"));
            assertThrows(DataIntegrityViolationException.class, () -> invoiceRepository.saveAndFlush(saved));
        }

        // ------------------------------------------------------------------ hóa đơn không hợp lệ

            /**
         * Test Case: IT-F10-011 (invoice_forStayThatIsNotCheckedOut_isRejected) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản invoice_forStayThatIsNotCheckedOut_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-011: invoice_forStayThatIsNotCheckedOut_isRejected")
        void invoice_forStayThatIsNotCheckedOut_isRejected() {
            assertThrows(DataIntegrityViolationException.class,
                    () -> invoiceRepository.saveAndFlush(invoice(2, "200000", "0", "200000")));
        }

            /**
         * Test Case: IT-F10-012 (invoice_secondInvoiceForSameStay_isRejected) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản invoice_secondInvoiceForSameStay_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-012: invoice_secondInvoiceForSameStay_isRejected")
        void invoice_secondInvoiceForSameStay_isRejected() {
            checkOut();
            invoiceRepository.saveAndFlush(invoice(2, "200000", "0", "200000"));

            assertThrows(DataIntegrityViolationException.class,
                    () -> invoiceRepository.saveAndFlush(invoice(2, "200000", "0", "200000")));
        }

            /**
         * Test Case: IT-F10-013 (invoice_totalNotEqualRoomPlusService_isRejected) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản invoice_totalNotEqualRoomPlusService_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-013: invoice_totalNotEqualRoomPlusService_isRejected")
        void invoice_totalNotEqualRoomPlusService_isRejected() {
            checkOut();
            assertThrows(DataIntegrityViolationException.class,
                    () -> invoiceRepository.saveAndFlush(invoice(2, "200000", "0", "250000")));
        }

            /**
         * Test Case: IT-F10-014 (invoice_unitsNotMatchingActualStay_isRejected) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản invoice_unitsNotMatchingActualStay_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-014: invoice_unitsNotMatchingActualStay_isRejected")
        void invoice_unitsNotMatchingActualStay_isRejected() {
            checkOut();
            // ở thực tế 2 giờ nhưng ghi 4 giờ (thời gian dự kiến)
            assertThrows(DataIntegrityViolationException.class,
                    () -> invoiceRepository.saveAndFlush(invoice(4, "400000", "0", "400000")));
        }

            /**
         * Test Case: IT-F10-015 (invoice_serviceAmountNotMatchingRecordedUsages_isRejected) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản invoice_serviceAmountNotMatchingRecordedUsages_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-015: invoice_serviceAmountNotMatchingRecordedUsages_isRejected")
        void invoice_serviceAmountNotMatchingRecordedUsages_isRejected() {
            serviceUsageRepository.saveAndFlush(usage(2, "30000", "60000"));
            checkOut();
            assertThrows(DataIntegrityViolationException.class,
                    () -> invoiceRepository.saveAndFlush(invoice(2, "200000", "0", "200000")));
        }

        // ------------------------------------------------------------------ dịch vụ sử dụng

            /**
         * Test Case: IT-F10-016 (serviceUsage_forStayInProgress_isSaved) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản serviceUsage_forStayInProgress_isSaved theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-016: serviceUsage_forStayInProgress_isSaved")
        void serviceUsage_forStayInProgress_isSaved() {
            service_usages saved = serviceUsageRepository.saveAndFlush(usage(3, "30000", "90000"));
            assertEquals(3, serviceUsageRepository.findById(saved.getServiceUsageId()).orElseThrow().getQuantity());
        }

            /**
         * Test Case: IT-F10-017 (serviceUsage_forStayThatEnded_isRejected) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản serviceUsage_forStayThatEnded_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-017: serviceUsage_forStayThatEnded_isRejected")
        void serviceUsage_forStayThatEnded_isRejected() {
            checkOut();
            assertThrows(DataIntegrityViolationException.class,
                    () -> serviceUsageRepository.saveAndFlush(usage(1, "30000", "30000")));
        }

            /**
         * Test Case: IT-F10-018 (serviceUsage_withNonPositiveQuantity_isRejected) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản serviceUsage_withNonPositiveQuantity_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-018: serviceUsage_withNonPositiveQuantity_isRejected")
        void serviceUsage_withNonPositiveQuantity_isRejected() {
            assertThrows(DataIntegrityViolationException.class,
                    () -> serviceUsageRepository.saveAndFlush(usage(0, "30000", "0")));
        }

            /**
         * Test Case: IT-F10-019 (serviceUsage_amountNotEqualQuantityTimesPrice_isRejected) | Hàm: F10 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản serviceUsage_amountNotEqualQuantityTimesPrice_isRejected theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F10-019: serviceUsage_amountNotEqualQuantityTimesPrice_isRejected")
        void serviceUsage_amountNotEqualQuantityTimesPrice_isRejected() {
            assertThrows(DataIntegrityViolationException.class,
                    () -> serviceUsageRepository.saveAndFlush(usage(2, "30000", "50000")));
        }
    }
}
