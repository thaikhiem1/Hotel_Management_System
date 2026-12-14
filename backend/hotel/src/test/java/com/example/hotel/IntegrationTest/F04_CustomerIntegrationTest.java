package com.example.hotel.IntegrationTest;

import com.example.hotel.Enums.PricingMethod;
import com.example.hotel.Enums.RoomStatus;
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

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Kiểm thử tích hợp F04: Quản lý Khách hàng (/api/customers) theo Test Plan (T08).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@DisplayName("F04 - Integration Test Quản lý Khách hàng")
class F04_CustomerIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired AccountRepository accountRepository;
    @Autowired CustomerRepository customerRepository;
    @Autowired RoomTypeRepository roomTypeRepository;
    @Autowired RoomRepository roomRepository;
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
        a.setPasswordHash(passwordEncoder.encode("CusTest@123"));
        accountRepository.saveAndFlush(a);
        String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", username, "password", "CusTest@123"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(res).get("data").get("accessToken").asText();
    }

    private Map<String, Object> validBody(String name, String phone, String citizenId) {
        return Map.of(
                "fullName", name,
                "phone", phone,
                "citizenId", citizenId,
                "nationality", "Việt Nam",
                "gender", "Nam");
    }

    /**
     * Test Case: IT-CUS-001 - Phân quyền RBAC trên /api/customers (ADMIN chỉ xem; MANAGER & RECEPTIONIST thao tác ghi) | Loại: Security | Hàm: F04 (T08)
     * Tiền điều kiện: Đã đăng nhập 3 vai trò ADMIN, MANAGER, RECEPTIONIST.
     * Dữ liệu đầu vào: Gọi GET và POST /api/customers với từng vai trò.
     * Đường đi Basis Path: SecurityFilterChain (/api/customers/** GET authenticated, write OPERATION_ROLES).
     * Kết quả mong đợi: ADMIN GET = 200 nhưng POST/PUT/DELETE = 403; RECEPTIONIST & MANAGER được ghi.
     */
    @Test
    @DisplayName("IT-CUS-001: Phân quyền RBAC /api/customers (ADMIN chỉ xem 200 / ghi 403)")
    void itCus001_rbacForCustomers() throws Exception {
        mvc.perform(get("/api/customers").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mvc.perform(post("/api/customers").header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(validBody("Khách Admin", "0919000001", "079900000001"))))
                .andExpect(status().isForbidden());

        mvc.perform(post("/api/customers").header("Authorization", "Bearer " + receptionistToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(validBody("Khách Lễ Tân", "0919000002", "079900000002"))))
                .andExpect(status().isCreated());
    }

    /**
     * Test Case: IT-CUS-002 - Tạo khách hàng, kiểm tra Validation 400 và trùng SĐT/CCCD trả 409 | Loại: Normal/Abnormal | Hàm: F04 (UC-CUS-001)
     * Tiền điều kiện: Đăng nhập RECEPTIONIST.
     * Dữ liệu đầu vào: Tạo hợp lệ -> 201; gửi SĐT sai định dạng ("123") -> 400; gửi trùng SĐT hoặc CCCD -> 409.
     * Đường đi Basis Path: Controller @Valid -> P2/P3/P5 (Service + Repository).
     * Kết quả mong đợi: Dữ liệu hợp lệ được chuẩn hóa khoảng trắng và lưu DB; sai format 400; trùng lặp 409.
     */
    @Test
    @DisplayName("IT-CUS-002: Tạo mới khách hàng (201), kiểm tra @Valid (400) và trùng SĐT/CCCD (409)")
    void itCus002_createValidationAndDuplicates() throws Exception {
        mvc.perform(post("/api/customers").header("Authorization", "Bearer " + receptionistToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(validBody("  Nguyễn Thị Cúc  ", "0919000003", "079900000003"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.fullName").value("Nguyễn Thị Cúc"));

        mvc.perform(post("/api/customers").header("Authorization", "Bearer " + receptionistToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(validBody("Nguyễn Văn Lỗi", "12345", "079900000099"))))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/customers").header("Authorization", "Bearer " + receptionistToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(validBody("Khách Trùng SĐT", "0919000003", "079900000088"))))
                .andExpect(status().isConflict());

        mvc.perform(post("/api/customers").header("Authorization", "Bearer " + receptionistToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(validBody("Khách Trùng CCCD", "0919000099", "079900000003"))))
                .andExpect(status().isConflict());
    }

    /**
     * Test Case: IT-CUS-003 - Tìm kiếm & lọc khách hàng theo từ khóa, giới tính và quốc tịch | Loại: Normal | Hàm: F04 (UC-CUS-003)
     * Tiền điều kiện: Có 2 khách hàng vừa tạo với quốc tịch/giới tính khác nhau.
     * Dữ liệu đầu vào: GET /api/customers?search=0919000004&gender=Nữ&nationality=Nhật Bản.
     * Đường đi Basis Path: CustomerController.GetAll -> JPA Specification.
     * Kết quả mong đợi: Chỉ trả về bản ghi khớp cả từ khóa, giới tính và quốc tịch.
     */
    @Test
    @DisplayName("IT-CUS-003: Tra cứu và lọc kết hợp search + gender + nationality")
    void itCus003_searchAndFilterCombined() throws Exception {
        mvc.perform(post("/api/customers").header("Authorization", "Bearer " + receptionistToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "fullName", "Tanaka Yuki", "phone", "0919000004", "citizenId", "JP009988",
                                "nationality", "Nhật Bản", "gender", "Nữ"))))
                .andExpect(status().isCreated());

        String res = mvc.perform(get("/api/customers?page=0&size=16&search=0919000004&gender=Nữ&nationality=Nhật Bản")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode content = json.readTree(res).get("content");
        assertTrue(content.size() == 1 && "Tanaka Yuki".equals(content.get(0).get("fullName").asText()));
    }

    /**
     * Test Case: IT-CUS-004 - Cập nhật giữ nguyên SĐT/CCCD (200) và chặn đổi SĐT trùng khách khác (409) | Loại: Normal/Abnormal | Hàm: F04 (UC-CUS-002)
     * Tiền điều kiện: Có 2 khách hàng trong CSDL.
     * Dữ liệu đầu vào: PUT /{id} giữ nguyên SĐT đổi tên (200); PUT đổi SĐT sang số của khách hàng 1 (409).
     * Đường đi Basis Path: P2 (bỏ qua trùng nếu giữ nguyên) & P4 (409 nếu trùng khách khác).
     * Kết quả mong đợi: Giữ nguyên SĐT thành công 200; đổi trùng SĐT bị chặn 409.
     */
    @Test
    @DisplayName("IT-CUS-004: Cập nhật giữ nguyên SĐT/CCCD thành công và chặn đổi trùng khách khác")
    void itCus004_updateKeepOwnAndConflictOther() throws Exception {
        String r1 = mvc.perform(post("/api/customers").header("Authorization", "Bearer " + receptionistToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(validBody("Khách Một", "0919000010", "079900000010"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String r2 = mvc.perform(post("/api/customers").header("Authorization", "Bearer " + receptionistToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(validBody("Khách Hai", "0919000011", "079900000011"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        int id2 = json.readTree(r2).get("data").get("customerId").asInt();

        mvc.perform(put("/api/customers/" + id2).header("Authorization", "Bearer " + receptionistToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(validBody("Khách Hai Đã Sửa", "0919000011", "079900000011"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fullName").value("Khách Hai Đã Sửa"));

        mvc.perform(put("/api/customers/" + id2).header("Authorization", "Bearer " + receptionistToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(validBody("Khách Hai", "0919000010", "079900000011"))))
                .andExpect(status().isConflict());
    }

    /**
     * Test Case: IT-CUS-005 - Xóa khách hàng chưa có phiếu thuê thành công (200) | Loại: Normal | Hàm: F04 (UC-CUS-003)
     * Tiền điều kiện: Khách hàng mới chưa phát sinh phiếu thuê; thử xóa khách hàng không tồn tại trả 404.
     * Dữ liệu đầu vào: DELETE /api/customers/{id} và DELETE /api/customers/999999.
     * Đường đi Basis Path: P6 (404) & P8 (200 xóa khỏi PostgreSQL).
     * Kết quả mong đợi: Khách không tồn tại trả 404; khách chưa có giao dịch bị xóa hoàn toàn khỏi DB.
     */
    @Test
    @DisplayName("IT-CUS-005: Xóa khách hàng chưa phát sinh dữ liệu thành công (200), không thấy trả 404")
    void itCus005_deleteUnusedAndNotFound() throws Exception {
        String r = mvc.perform(post("/api/customers").header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(validBody("Khách Xóa", "0919000020", "079900000020"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        int cid = json.readTree(r).get("data").get("customerId").asInt();

        mvc.perform(delete("/api/customers/999999").header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isNotFound());

        mvc.perform(delete("/api/customers/" + cid).header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk());
        assertFalse(customerRepository.findById(cid).isPresent());
    }
}
