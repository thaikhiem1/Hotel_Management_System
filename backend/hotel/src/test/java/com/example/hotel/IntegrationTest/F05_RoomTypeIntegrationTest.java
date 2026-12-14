package com.example.hotel.IntegrationTest;

import com.example.hotel.Enums.PaymentMethod;
import com.example.hotel.Enums.PricingMethod;
import com.example.hotel.Enums.RoomStatus;
import com.example.hotel.config.ClockConfig;
import com.example.hotel.models.entities.accounts;
import com.example.hotel.models.entities.customers;
import com.example.hotel.models.entities.room_types;
import com.example.hotel.models.entities.rooms;
import com.example.hotel.repositorys.AccountRepository;
import com.example.hotel.repositorys.CustomerRepository;
import com.example.hotel.repositorys.RoomRepository;
import com.example.hotel.repositorys.RoomTypeRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Kiểm thử tích hợp F05: Quản lý Loại phòng (/api/roomTypes) theo Test Plan (T08 & E2E-05).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@DisplayName("F05 - Integration Test Quản lý Loại phòng & Bảo toàn Giá lịch sử")
class F05_RoomTypeIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired AccountRepository accountRepository;
    @Autowired RoomTypeRepository roomTypeRepository;
    @Autowired RoomRepository roomRepository;
    @Autowired CustomerRepository customerRepository;
    @Autowired PasswordEncoder passwordEncoder;

    String adminToken, managerToken, receptionistToken;

    @BeforeEach
    void setUp() throws Exception {
        adminToken = tokenOf("admin");
        managerToken = tokenOf("manager");
        receptionistToken = tokenOf("receptionist");
    }

    private String tokenOf(String username) throws Exception {
        accounts a = accountRepository.findByUsername(username).orElseThrow();
        a.setPasswordHash(passwordEncoder.encode("RtyTest@123"));
        accountRepository.saveAndFlush(a);
        String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", username, "password", "RtyTest@123"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(res).get("data").get("accessToken").asText();
    }

    private Map<String, Object> body(String name, int beds, int maxGuests, long daily, long hourly) {
        return Map.of(
                "roomTypeName", name,
                "numberOfBeds", beds,
                "maximumOccupancy", maxGuests,
                "dailyRate", daily,
                "hourlyRate", hourly);
    }

    /**
     * Test Case: IT-RTY-001 - Phân quyền RBAC trên /api/roomTypes (chỉ MANAGER thêm/sửa/xóa) | Loại: Security | Hàm: F05 (T08)
     * Tiền điều kiện: Đăng nhập đủ 3 vai trò ADMIN, MANAGER, RECEPTIONIST.
     * Dữ liệu đầu vào: GET /api/roomTypes (cả 3 vai trò), POST /api/roomTypes (ADMIN/RECEPTIONIST bị cấm).
     * Đường đi Basis Path: SecurityConfig (/api/roomTypes/**).
     * Kết quả mong đợi: Cả 3 vai trò GET = 200; ADMIN và RECEPTIONIST ghi bị 403 Forbidden.
     */
    @Test
    @DisplayName("IT-RTY-001: Phân quyền RBAC /api/roomTypes chỉ MANAGER được ghi")
    void itRty001_rbacRoomTypes() throws Exception {
        mvc.perform(get("/api/roomTypes").header("Authorization", "Bearer " + receptionistToken))
                .andExpect(status().isOk());

        for (String t : new String[] { adminToken, receptionistToken }) {
            mvc.perform(post("/api/roomTypes").header("Authorization", "Bearer " + t)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(body("Loại Test RBAC", 1, 2, 500000, 150000))))
                    .andExpect(status().isForbidden());
        }
    }

    /**
     * Test Case: IT-RTY-002 - Tạo loại phòng (201), chặn giá ngày < giờ (400) và trùng tên không phân biệt hoa thường (409) | Loại: Normal/Abnormal | Hàm: F05 (UC-RTY-001)
     * Tiền điều kiện: Đăng nhập MANAGER.
     * Dữ liệu đầu vào: dailyRate < hourlyRate -> 400; tên hợp lệ "Loại Tích Hợp" -> 201; "loại tích hợp" -> 409.
     * Đường đi Basis Path: P1 -> P3 -> P2 (API + PostgreSQL).
     * Kết quả mong đợi: Chặn đúng giá/tên trùng và truy vấn GET /{id} khớp DB.
     */
    @Test
    @DisplayName("IT-RTY-002: Tạo loại phòng thành công (201), chặn giá ngày < giờ (400) và trùng tên (409)")
    void itRty002_createValidationAndCaseInsensitiveDuplicate() throws Exception {
        mvc.perform(post("/api/roomTypes").header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body("Loại Giá Sai", 1, 2, 100000, 200000))))
                .andExpect(status().isBadRequest());

        String created = mvc.perform(post("/api/roomTypes").header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body("Loại Tích Hợp", 2, 4, 900000, 250000))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        int id = json.readTree(created).get("data").get("roomTypeId").asInt();

        mvc.perform(post("/api/roomTypes").header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body("loại tích hợp", 2, 4, 900000, 250000))))
                .andExpect(status().isConflict());

        mvc.perform(get("/api/roomTypes/" + id).header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.roomTypeName").value("Loại Tích Hợp"));
    }

    /**
     * Test Case: IT-RTY-003 - Cập nhật (200) và xóa loại phòng chưa dùng (200) | Loại: Normal | Hàm: F05 (UC-RTY-002/003)
     * Tiền điều kiện: Tạo mới 1 loại phòng chưa có phòng tham chiếu.
     * Dữ liệu đầu vào: PUT /{id} đổi tên và giá; sau đó DELETE /{id}.
     * Đường đi Basis Path: FN-RTY-002 P3 -> FN-RTY-003 P1 (xóa thành công).
     * Kết quả mong đợi: Cập nhật lưu đủ 5 trường, xóa thành công khỏi PostgreSQL.
     */
    @Test
    @DisplayName("IT-RTY-003: Cập nhật và xóa loại phòng chưa có phòng tham chiếu thành công")
    void itRty003_updateAndDeleteUnusedRoomType() throws Exception {
        String created = mvc.perform(post("/api/roomTypes").header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body("Loại Tạm", 1, 2, 500000, 150000))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        int id = json.readTree(created).get("data").get("roomTypeId").asInt();

        mvc.perform(put("/api/roomTypes/" + id).header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body("Loại Tạm Mới", 2, 3, 650000, 180000))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.roomTypeName").value("Loại Tạm Mới"));

        mvc.perform(delete("/api/roomTypes/" + id).header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk());
        assertFalse(roomTypeRepository.findById(id).isPresent());
    }

    /**
     * Test Case: IT-RTY-004 - Bảo toàn đơn giá lịch sử của phiếu thuê & hóa đơn khi sửa giá loại phòng | Loại: Integration/NFR-DAT | Hàm: F05 (E2E-05)
     * Tiền điều kiện: Phòng thuộc loại "Loại Lịch Sử" (dailyRate = 800.000) đã lập phiếu thuê, nhận phòng và trả phòng xuất hóa đơn.
     * Dữ liệu đầu vào: MANAGER PUT /api/roomTypes/{id} tăng dailyRate lên 1.500.000 sau khi hóa đơn đã lập.
     * Đường đi Basis Path: RentalReceipt -> CheckIn -> CheckOut -> PUT RoomType -> GET Invoice/{id}.
     * Kết quả mong đợi: Hóa đơn đã lập vẫn giữ nguyên unitPrice = 800.000 và totalAmount = 800.000 (không bị thay đổi theo giá mới).
     */
    @Test
    @DisplayName("IT-RTY-004: Đổi giá loại phòng không làm sai lệch đơn giá lịch sử trên hóa đơn đã xuất")
    void itRty004_updatingRoomTypePreservesHistoricalInvoiceUnitPrice() throws Exception {
        String rtJson = mvc.perform(post("/api/roomTypes").header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body("Loại Lịch Sử", 1, 2, 800000, 200000))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        int rtId = json.readTree(rtJson).get("data").get("roomTypeId").asInt();
        room_types rt = roomTypeRepository.findById(rtId).orElseThrow();

        rooms room = new rooms();
        room.setRoomCode("HIS101");
        room.setRoomStatus(RoomStatus.AVAILABLE);
        room.setRoomTypes(rt);
        room = roomRepository.saveAndFlush(room);

        customers c = new customers();
        c.setFullName("Khách Lịch Sử");
        c.setPhone("0919888777");
        c.setCitizenId("079988877700");
        c.setNationality("Việt Nam");
        c.setGender("Nam");
        c = customerRepository.saveAndFlush(c);

        LocalDateTime now = LocalDateTime.now(ClockConfig.HOTEL_ZONE).withNano(0);
        String rcJson = mvc.perform(post("/api/rental-receipts").header("Authorization", "Bearer " + receptionistToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "customerId", c.getCustomerId(),
                                "details", List.of(Map.of(
                                        "roomId", room.getRoomId(),
                                        "numberOfGuests", 1,
                                        "checkIn", now.minusMinutes(10).toString(),
                                        "checkOut", now.plusDays(1).toString(),
                                        "pricingMethod", PricingMethod.NGAY.name()))))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        int detailId = json.readTree(rcJson).get("data").get("details").get(0).get("bookingDetailId").asInt();

        mvc.perform(post("/api/booking-details/" + detailId + "/check-in")
                        .header("Authorization", "Bearer " + receptionistToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("actualGuests", 1))))
                .andExpect(status().isOk());

        String outJson = mvc.perform(post("/api/booking-details/" + detailId + "/check-out")
                        .header("Authorization", "Bearer " + receptionistToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        int invoiceId = json.readTree(outJson).get("data").get("invoiceId").asInt();

        // Cập nhật giá loại phòng lên 1.500.000
        mvc.perform(put("/api/roomTypes/" + rtId).header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body("Loại Lịch Sử", 1, 2, 1500000, 300000))))
                .andExpect(status().isOk());

        // Kiểm tra hóa đơn lịch sử vẫn bảo toàn 800.000
        String invJson = mvc.perform(get("/api/invoices/" + invoiceId)
                        .header("Authorization", "Bearer " + receptionistToken))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        JsonNode invData = json.readTree(invJson).get("data");
        assertEquals(0, new BigDecimal("800000").compareTo(invData.get("unitPrice").decimalValue()));
        assertEquals(0, new BigDecimal("800000").compareTo(invData.get("totalAmount").decimalValue()));
        assertTrue(roomTypeRepository.findById(rtId).isPresent());
    }
}
