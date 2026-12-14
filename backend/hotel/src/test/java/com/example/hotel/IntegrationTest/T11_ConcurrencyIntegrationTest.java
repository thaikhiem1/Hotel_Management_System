package com.example.hotel.IntegrationTest;

import com.example.hotel.Enums.BookingStatus;
import com.example.hotel.Enums.InvoiceStatus;
import com.example.hotel.Enums.PaymentMethod;
import com.example.hotel.Enums.PricingMethod;
import com.example.hotel.Enums.Role;
import com.example.hotel.Enums.RoomStatus;
import com.example.hotel.config.ClockConfig;
import com.example.hotel.models.entities.accounts;
import com.example.hotel.models.entities.customers;
import com.example.hotel.models.entities.employees;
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
import com.example.hotel.repositorys.ServiceUsageRepository;
import com.example.hotel.repositorys.ServicesRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Kiểm thử tương tranh T11 theo Test Plan:
 * Mô phỏng 2 luồng đồng thời qua PostgreSQL thật với khóa bi quan & ràng buộc toàn vẹn (không bọc @Transactional).
 */
@SpringBootTest
@AutoConfigureMockMvc
@DisplayName("T11 - Integration Test Tương tranh & Khóa dữ liệu")
class T11_ConcurrencyIntegrationTest {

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
    @Autowired ServiceUsageRepository serviceUsageRepository;
    @Autowired InvoiceRepository invoiceRepository;
    @Autowired BookingDetailRepository bookingDetailRepository;
    @Autowired RentalReceiptRepository rentalReceiptRepository;
    @Autowired JdbcTemplate jdbc;

    String token;
    Integer staffEmpId, staffAccId, rtId, roomId, custId, catId, svcId;

    @BeforeEach
    void setUp() throws Exception {
        cleanupByPattern();
        String tag = String.valueOf(System.nanoTime() % 1_000_000L);
        String phone1 = String.format("0988%06d", Long.parseLong(tag));
        String cccd1 = "079800" + tag;
        String phone2 = String.format("0987%06d", Long.parseLong(tag));
        String cccd2 = "079811" + tag;

        employees e = new employees();
        e.setFullName("Lễ tân Tương Tranh");
        e.setPosition(Role.RECEPTIONIST.name());
        e.setSalary(BigDecimal.ZERO);
        e.setPhone(phone1);
        e.setCitizenId(cccd1);
        e.setDateOfBirth(LocalDate.of(1999, 1, 1));
        e.setGender("Nam");
        e.setEmail("conc_rt_" + tag + "@hotel.vn");
        e.setIsActive(true);
        staffEmpId = employeeRepository.saveAndFlush(e).getEmployeeId();

        accounts a = new accounts();
        a.setUsername("conc_rt_" + tag);
        a.setPasswordHash(passwordEncoder.encode("Conc@1234"));
        a.setRole(Role.RECEPTIONIST);
        a.setEmployee(e);
        a.setIsActive(true);
        staffAccId = accountRepository.saveAndFlush(a).getAccountId();

        String loginRes = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", a.getUsername(), "password", "Conc@1234"))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        token = json.readTree(loginRes).get("data").get("accessToken").asText();

        room_types rt = new room_types();
        rt.setRoomTypeName("T11 Standard " + tag);
        rt.setNumberOfBeds(1);
        rt.setMaximumOccupancy(2);
        rt.setDailyRate(new BigDecimal("600000"));
        rt.setHourlyRate(new BigDecimal("150000"));
        rtId = roomTypeRepository.saveAndFlush(rt).getRoomTypeId();

        rooms room = new rooms();
        room.setRoomCode("T11-" + tag);
        room.setRoomStatus(RoomStatus.AVAILABLE);
        room.setRoomTypes(rt);
        roomId = roomRepository.saveAndFlush(room).getRoomId();

        customers c = new customers();
        c.setFullName("Khách Tương Tranh");
        c.setPhone(phone2);
        c.setCitizenId(cccd2);
        c.setNationality("Việt Nam");
        c.setGender("Nam");
        custId = customerRepository.saveAndFlush(c).getCustomerId();

        service_categories cat = new service_categories();
        cat.setServiceCategoriesName("T11-Cat-" + tag);
        catId = serviceCategoriesRepository.saveAndFlush(cat).getServiceCategoriesId();

        services svc = new services();
        svc.setCategory(cat);
        svc.setServiceName("T11-Nước-" + tag);
        svc.setUnitPrice(new BigDecimal("20000"));
        svc.setUnit("Chai");
        svc.setStockQuantity(5);
        svc.setIsActive(true);
        svcId = servicesRepository.saveAndFlush(svc).getServiceId();
    }

    @AfterEach
    void cleanup() {
        cleanupByPattern();
    }

    private void cleanupByPattern() {
        jdbc.update("DELETE FROM service_usages WHERE booking_detail_id IN (SELECT booking_detail_id FROM booking_details WHERE room_id IN (SELECT room_id FROM rooms WHERE room_code LIKE 'T11-%'))");
        jdbc.update("DELETE FROM invoices WHERE booking_detail_id IN (SELECT booking_detail_id FROM booking_details WHERE room_id IN (SELECT room_id FROM rooms WHERE room_code LIKE 'T11-%'))");
        jdbc.update("DELETE FROM booking_details WHERE room_id IN (SELECT room_id FROM rooms WHERE room_code LIKE 'T11-%')");
        jdbc.update("DELETE FROM rental_receipts WHERE customer_id IN (SELECT customer_id FROM customers WHERE citizen_id_passport LIKE '079811%') OR employee_id IN (SELECT employee_id FROM employees WHERE email LIKE 'conc_rt%')");
        jdbc.update("DELETE FROM services WHERE service_name LIKE 'T11-%'");
        jdbc.update("DELETE FROM service_categories WHERE category_name LIKE 'T11-%'");
        jdbc.update("DELETE FROM rooms WHERE room_code LIKE 'T11-%'");
        jdbc.update("DELETE FROM room_types WHERE room_type_name LIKE 'T11 Standard%' OR room_type_name LIKE 'T11-%'");
        jdbc.update("DELETE FROM customers WHERE citizen_id_passport LIKE '079811%'");
        jdbc.update("DELETE FROM accounts WHERE username LIKE 'conc_rt%'");
        jdbc.update("DELETE FROM employees WHERE email LIKE 'conc_rt%'");
    }

    private List<Integer> runTwoConcurrent(Callable<Integer> t1, Callable<Integer> t2) throws Exception {
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch go = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Future<Integer> f1 = pool.submit(() -> {
                ready.countDown();
                go.await();
                return t1.call();
            });
            Future<Integer> f2 = pool.submit(() -> {
                ready.countDown();
                go.await();
                return t2.call();
            });
            ready.await();
            go.countDown();
            return List.of(f1.get(), f2.get());
        } finally {
            pool.shutdownNow();
        }
    }

    /**
     * Test Case: IT-CON-001 - Hai lễ tân đặt trùng một phòng cùng khoảng thời gian -> chỉ 1 thành công, 1 bị 409 | Loại: Concurrency | Hàm: T11 (F09)
     * Tiền điều kiện: Phòng "T11-101" sẵn sàng, chưa có lịch đặt trong khoảng [now+1h, now+1d].
     * Dữ liệu đầu vào: Hai luồng đồng thời POST /api/rental-receipts đặt cùng roomId trong khoảng giờ trùng nhau.
     * Đường đi Basis Path: Pessimistic Lock phòng + kiểm tra chồng lấn / ràng buộc PostgreSQL.
     * Kết quả mong đợi: Chính xác 1 request trả 201 Created, 1 request trả 409 Conflict; chỉ có 1 booking ACTIVE trong DB.
     */
    @Test
    @DisplayName("IT-CON-001: Hai luồng đặt trùng phòng đồng thời -> 1 thành công (201), 1 xung đột (409)")
    void itCon001_concurrentDoubleBookingPrevented() throws Exception {
        LocalDateTime now = LocalDateTime.now(ClockConfig.HOTEL_ZONE).withNano(0);
        String body = json.writeValueAsString(Map.of(
                "customerId", custId,
                "details", List.of(Map.of(
                        "roomId", roomId,
                        "numberOfGuests", 1,
                        "checkIn", now.plusHours(1).toString(),
                        "checkOut", now.plusDays(1).toString(),
                        "pricingMethod", PricingMethod.NGAY.name()))));

        Callable<Integer> req = () -> mvc.perform(post("/api/rental-receipts")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andReturn().getResponse().getStatus();

        List<Integer> statuses = runTwoConcurrent(req, req);
        assertEquals(1, statuses.stream().filter(s -> s == 201).count(), "Statuses: " + statuses);
        assertEquals(1, statuses.stream().filter(s -> s == 409).count(), "Statuses: " + statuses);
    }

    /**
     * Test Case: IT-CON-002 - Hai luồng ghi nhận dịch vụ trừ cùng tồn kho (stock=5, mỗi luồng lấy 4) -> chống trừ âm | Loại: Concurrency | Hàm: T11 (F08)
     * Tiền điều kiện: Phòng "T11-101" đang CHECKED_IN; dịch vụ "T11-Nước" tồn kho = 5.
     * Dữ liệu đầu vào: Hai luồng đồng thời POST /api/booking-details/{id}/services yêu cầu quantity = 4.
     * Đường đi Basis Path: findAllByIdForUpdate -> trừ tồn kho -> 1 thắng (200/201), 1 thua (400/409).
     * Kết quả mong đợi: Chính xác 1 luồng thành công làm tồn kho còn 1; luồng còn lại bị chặn (400/409); stock >= 0.
     */
    @Test
    @DisplayName("IT-CON-002: Hai luồng ghi nhận dịch vụ đồng thời trên tồn kho giới hạn -> không trừ âm")
    void itCon002_concurrentServiceStockDeductionNeverNegative() throws Exception {
        LocalDateTime now = LocalDateTime.now(ClockConfig.HOTEL_ZONE).withNano(0);
        String rcJson = mvc.perform(post("/api/rental-receipts").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "customerId", custId,
                                "details", List.of(Map.of(
                                        "roomId", roomId, "numberOfGuests", 1,
                                        "checkIn", now.minusMinutes(10).toString(),
                                        "checkOut", now.plusDays(1).toString(),
                                        "pricingMethod", PricingMethod.NGAY.name()))))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        int detailId = json.readTree(rcJson).get("data").get("details").get(0).get("bookingDetailId").asInt();

        mvc.perform(post("/api/booking-details/" + detailId + "/check-in")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("actualGuests", 1))))
                .andExpect(status().isOk());

        String usageBody = json.writeValueAsString(Map.of(
                "lines", List.of(Map.of("serviceId", svcId, "quantity", 4))));
        Callable<Integer> req = () -> mvc.perform(post("/api/booking-details/" + detailId + "/services")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(usageBody))
                .andReturn().getResponse().getStatus();

        List<Integer> statuses = runTwoConcurrent(req, req);
        assertEquals(1, statuses.stream().filter(s -> s == 200 || s == 201).count(), "Statuses: " + statuses);
        assertEquals(1, statuses.stream().filter(s -> s == 400 || s == 409).count(), "Statuses: " + statuses);
        int remainStock = servicesRepository.findById(svcId).orElseThrow().getStockQuantity();
        assertEquals(1, remainStock);
    }

    /**
     * Test Case: IT-CON-003 - Hai luồng nhận phòng đồng thời trên cùng lượt đặt phòng | Loại: Concurrency | Hàm: T11 (F09)
     * Tiền điều kiện: Có 1 lượt đặt phòng RESERVED đến giờ nhận phòng.
     * Dữ liệu đầu vào: Hai luồng đồng thời POST /api/booking-details/{id}/check-in.
     * Đường đi Basis Path: Khóa bi quan -> 1 chuyển CHECKED_IN (200), 1 bị từ chối (400/409).
     * Kết quả mong đợi: Chính xác 1 luồng thành công 200, luồng còn lại nhận 400/409; chi tiết ở trạng thái CHECKED_IN.
     */
    @Test
    @DisplayName("IT-CON-003: Hai luồng check-in đồng thời cùng chi tiết -> chỉ 1 thành công (200)")
    void itCon003_concurrentCheckInSingleSuccess() throws Exception {
        LocalDateTime now = LocalDateTime.now(ClockConfig.HOTEL_ZONE).withNano(0);
        String rcJson = mvc.perform(post("/api/rental-receipts").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "customerId", custId,
                                "details", List.of(Map.of(
                                        "roomId", roomId, "numberOfGuests", 1,
                                        "checkIn", now.minusMinutes(5).toString(),
                                        "checkOut", now.plusDays(1).toString(),
                                        "pricingMethod", PricingMethod.NGAY.name()))))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        int detailId = json.readTree(rcJson).get("data").get("details").get(0).get("bookingDetailId").asInt();

        String checkInBody = json.writeValueAsString(Map.of("actualGuests", 1));
        Callable<Integer> req = () -> mvc.perform(post("/api/booking-details/" + detailId + "/check-in")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(checkInBody))
                .andReturn().getResponse().getStatus();

        List<Integer> statuses = runTwoConcurrent(req, req);
        assertEquals(1, statuses.stream().filter(s -> s == 200).count(), "Statuses: " + statuses);
        assertEquals(1, statuses.stream().filter(s -> s == 400 || s == 409).count(), "Statuses: " + statuses);
        assertEquals(BookingStatus.CHECKED_IN, bookingDetailRepository.findById(detailId).orElseThrow().getBookingStatus());
    }

    /**
     * Test Case: IT-CON-004 - Hai luồng thanh toán đồng thời cùng 1 hóa đơn UNPAID -> chỉ 1 thành công, 1 bị 409 | Loại: Concurrency | Hàm: T11 (F10)
     * Tiền điều kiện: Đã hoàn tất check-in và check-out tạo hóa đơn UNPAID.
     * Dữ liệu đầu vào: Hai luồng đồng thời POST /api/invoices/{id}/pay (CASH và TRANSFER).
     * Đường đi Basis Path: findByIdForUpdate -> 1 PAID (200), 1 ConcurrentUpdateException (409).
     * Kết quả mong đợi: Chính xác 1 luồng trả 200 OK, luồng còn lại trả 409 Conflict; hóa đơn ở trạng thái PAID.
     */
    @Test
    @DisplayName("IT-CON-004: Hai luồng thanh toán đồng thời cùng hóa đơn UNPAID -> 1 thành công (200), 1 xung đột (409)")
    void itCon004_concurrentInvoicePaySingleSuccess() throws Exception {
        LocalDateTime now = LocalDateTime.now(ClockConfig.HOTEL_ZONE).withNano(0);
        String rcJson = mvc.perform(post("/api/rental-receipts").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "customerId", custId,
                                "details", List.of(Map.of(
                                        "roomId", roomId, "numberOfGuests", 1,
                                        "checkIn", now.minusMinutes(10).toString(),
                                        "checkOut", now.plusDays(1).toString(),
                                        "pricingMethod", PricingMethod.NGAY.name()))))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        int detailId = json.readTree(rcJson).get("data").get("details").get(0).get("bookingDetailId").asInt();

        mvc.perform(post("/api/booking-details/" + detailId + "/check-in")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("actualGuests", 1))))
                .andExpect(status().isOk());

        String outJson = mvc.perform(post("/api/booking-details/" + detailId + "/check-out")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        int invoiceId = json.readTree(outJson).get("data").get("invoiceId").asInt();

        Callable<Integer> payCash = () -> mvc.perform(post("/api/invoices/" + invoiceId + "/pay")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("paymentMethod", PaymentMethod.CASH.name()))))
                .andReturn().getResponse().getStatus();
        Callable<Integer> payTransfer = () -> mvc.perform(post("/api/invoices/" + invoiceId + "/pay")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("paymentMethod", PaymentMethod.TRANSFER.name()))))
                .andReturn().getResponse().getStatus();

        List<Integer> statuses = runTwoConcurrent(payCash, payTransfer);
        assertEquals(1, statuses.stream().filter(s -> s == 200).count(), "Statuses: " + statuses);
        assertEquals(1, statuses.stream().filter(s -> s == 409).count(), "Statuses: " + statuses);
        assertEquals(InvoiceStatus.PAID, invoiceRepository.findById(invoiceId).orElseThrow().getInvoiceStatus());
        assertTrue(invoiceRepository.findById(invoiceId).orElseThrow().getPaidAt() != null);
    }
}
