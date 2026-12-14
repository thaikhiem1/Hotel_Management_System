package com.example.hotel.IntegrationTest;

import com.example.hotel.Enums.Role;
import com.example.hotel.models.entities.accounts;
import com.example.hotel.models.entities.employees;
import com.example.hotel.repositorys.AccountRepository;
import com.example.hotel.repositorys.EmployeeRepository;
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
import java.time.LocalDate;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Kiểm thử tích hợp F03: Quản lý Tài khoản (/api/accounts) theo Test Plan (T08).
 * Xác thực bảo mật chỉ ADMIN, tạo tài khoản băm BCrypt, gán role theo chức vụ, cập nhật đồng bộ & khóa đăng nhập.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@DisplayName("F03 - Integration Test Quản lý Tài khoản")
class F03_AccountIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired AccountRepository accountRepository;
    @Autowired EmployeeRepository employeeRepository;
    @Autowired PasswordEncoder passwordEncoder;

    String adminToken, managerToken, receptionistToken;
    employees empReceptionist, empManager;

    @BeforeEach
    void setUp() throws Exception {
        adminToken = tokenOf("admin");
        managerToken = tokenOf("manager");
        receptionistToken = tokenOf("receptionist");
        empReceptionist = createEmp("Lễ tân Mới F03", "RECEPTIONIST", "0933000001", "079300000001", "emp_rec_f03@hotel.vn");
        empManager = createEmp("Quản lý Mới F03", "MANAGER", "0933000002", "079300000002", "emp_mgr_f03@hotel.vn");
    }

    private String tokenOf(String username) throws Exception {
        accounts a = accountRepository.findByUsername(username).orElseThrow();
        a.setPasswordHash(passwordEncoder.encode("AccTest@123"));
        accountRepository.saveAndFlush(a);
        String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", username, "password", "AccTest@123"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(res).get("data").get("accessToken").asText();
    }

    private employees createEmp(String name, String position, String phone, String cccd, String email) {
        employees e = new employees();
        e.setFullName(name);
        e.setPosition(position);
        e.setSalary(new BigDecimal("7000000"));
        e.setPhone(phone);
        e.setCitizenId(cccd);
        e.setDateOfBirth(LocalDate.of(1997, 5, 10));
        e.setGender("Nam");
        e.setEmail(email);
        e.setIsActive(true);
        return employeeRepository.saveAndFlush(e);
    }

    /**
     * Test Case: IT-ACC-001 - Phân quyền RBAC trên /api/accounts chỉ cho phép ADMIN | Loại: Abnormal/Security | Hàm: F03 (T08)
     * Tiền điều kiện: Đã đăng nhập 3 vai trò ADMIN, MANAGER, RECEPTIONIST.
     * Dữ liệu đầu vào: Gọi GET và POST /api/accounts với từng token.
     * Đường đi Basis Path: API-Security -> RBAC filter (ADMIN=200, MANAGER/RECEPTIONIST=403).
     * Kết quả mong đợi: MANAGER và RECEPTIONIST nhận 403 Forbidden ở cả GET và POST; ADMIN được phép truy cập.
     */
    @Test
    @DisplayName("IT-ACC-001: Chỉ ADMIN được truy cập /api/accounts, MANAGER và RECEPTIONIST bị 403")
    void itAcc001_rbacOnlyAdmin() throws Exception {
        mvc.perform(get("/api/accounts").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        for (String forbiddenToken : new String[] { managerToken, receptionistToken }) {
            mvc.perform(get("/api/accounts").header("Authorization", "Bearer " + forbiddenToken))
                    .andExpect(status().isForbidden());
            mvc.perform(post("/api/accounts").header("Authorization", "Bearer " + forbiddenToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of("username", "u_x", "password", "Pass@123", "employeeId", empReceptionist.getEmployeeId()))))
                    .andExpect(status().isForbidden());
        }
    }

    /**
     * Test Case: IT-ACC-002 - Tạo tài khoản thành công, băm mật khẩu trong CSDL và không trả passwordHash | Loại: Normal | Hàm: F03 (UC-ACC-001)
     * Tiền điều kiện: Đăng nhập ADMIN; nhân viên empReceptionist chưa có tài khoản.
     * Dữ liệu đầu vào: username = "  it_acc_01  ", password = "  Secret@123  ", employeeId = empReceptionist.
     * Đường đi Basis Path: P4 (POST /api/accounts -> AccountService.createAccount -> PostgreSQL).
     * Kết quả mong đợi: Trả 201 Created, không lộ passwordHash, CSDL lưu hash BCrypt, role = RECEPTIONIST, đăng nhập được ngay.
     */
    @Test
    @DisplayName("IT-ACC-002: Tạo tài khoản thành công, băm BCrypt trong CSDL và đăng nhập được bằng mật khẩu mới")
    void itAcc002_createAccountAndLogin() throws Exception {
        String res = mvc.perform(post("/api/accounts")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "username", "  it_acc_01  ",
                                "password", "  Secret@123  ",
                                "employeeId", empReceptionist.getEmployeeId()))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.username").value("it_acc_01"))
                .andExpect(jsonPath("$.data.role").value("RECEPTIONIST"))
                .andExpect(jsonPath("$.data.isActive").value(true))
                .andReturn().getResponse().getContentAsString();

        assertFalse(res.contains("passwordHash"));
        accounts saved = accountRepository.findByUsername("it_acc_01").orElseThrow();
        assertTrue(passwordEncoder.matches("Secret@123", saved.getPasswordHash()));

        // Đăng nhập ngay bằng tài khoản vừa tạo
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", "it_acc_01", "password", "Secret@123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty());
    }

    /**
     * Test Case: IT-ACC-003 - Chặn tạo trùng username hoặc cấp trùng tài khoản cho cùng nhân viên | Loại: Abnormal | Hàm: F03 (UC-ACC-001)
     * Tiền điều kiện: Đã tạo tài khoản "it_acc_02" gắn với empReceptionist.
     * Dữ liệu đầu vào: Gửi POST trùng username "it_acc_02" cho empManager; sau đó gửi username mới cho empReceptionist.
     * Đường đi Basis Path: P1 (trùng username -> 409) & P3 (nhân viên đã có tài khoản -> 409).
     * Kết quả mong đợi: Đều trả về 409 Conflict và bảo toàn dữ liệu CSDL.
     */
    @Test
    @DisplayName("IT-ACC-003: Từ chối 409 khi trùng username hoặc nhân viên đã có tài khoản")
    void itAcc003_duplicateUsernameOrEmployeeReturns409() throws Exception {
        mvc.perform(post("/api/accounts").header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", "it_acc_02", "password", "Pass@123", "employeeId", empReceptionist.getEmployeeId()))))
                .andExpect(status().isCreated());

        mvc.perform(post("/api/accounts").header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", "it_acc_02", "password", "Pass@123", "employeeId", empManager.getEmployeeId()))))
                .andExpect(status().isConflict());

        mvc.perform(post("/api/accounts").header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", "it_acc_other", "password", "Pass@123", "employeeId", empReceptionist.getEmployeeId()))))
                .andExpect(status().isConflict());
    }

    /**
     * Test Case: IT-ACC-004 - Truy vấn nhân viên chưa có tài khoản và lọc danh sách tài khoản theo trạng thái | Loại: Normal | Hàm: F03 (UC-ACC-004)
     * Tiền điều kiện: Có empReceptionist chưa có tài khoản và các tài khoản đang hoạt động trong DB.
     * Dữ liệu đầu vào: GET /api/accounts/available-employees, GET /api/accounts?isActive=true&page=0&size=5.
     * Đường đi Basis Path: GET API -> AccountService -> Repository Specification.
     * Kết quả mong đợi: available-employees chứa empReceptionist; trang lọc isActive=true chỉ trả tài khoản đang bật.
     */
    @Test
    @DisplayName("IT-ACC-004: Lấy nhân viên chưa có tài khoản và lọc phân trang tài khoản theo isActive")
    void itAcc004_availableEmployeesAndFilteredList() throws Exception {
        String availBody = mvc.perform(get("/api/accounts/available-employees")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(availBody.contains("Lễ tân Mới F03"));

        String listBody = mvc.perform(get("/api/accounts?page=0&size=20&isActive=true")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content").isArray())
                .andReturn().getResponse().getContentAsString();
        JsonNode content = json.readTree(listBody).get("data").get("content");
        for (JsonNode n : content) {
            assertTrue(n.get("isActive").asBoolean());
        }
    }

    /**
     * Test Case: IT-ACC-005 - Cập nhật vai trò đồng bộ chức vụ nhân viên, cấm gán ADMIN và khóa đăng nhập ngay khi isActive=false | Loại: Normal/Abnormal | Hàm: F03 (UC-ACC-002/003)
     * Tiền điều kiện: Tạo mới tài khoản "it_acc_sync" gắn với empReceptionist.
     * Dữ liệu đầu vào: PUT đổi role -> ADMIN (400); PUT đổi role -> MANAGER & isActive = false (200).
     * Đường đi Basis Path: P8 (ADMIN -> 400) -> P10/P11 (đồng bộ DB -> 200 -> chặn login 403).
     * Kết quả mong đợi: Chức vụ nhân viên tự động cập nhật thành MANAGER, tài khoản bị khóa đăng nhập nhận 403.
     */
    @Test
    @DisplayName("IT-ACC-005: Cập nhật role đồng bộ chức vụ nhân viên, cấm gán ADMIN và khóa đăng nhập")
    void itAcc005_updateRoleSyncsEmployeeAndDeactivateBlocksLogin() throws Exception {
        String created = mvc.perform(post("/api/accounts").header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", "it_acc_sync", "password", "Pass@123", "employeeId", empReceptionist.getEmployeeId()))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        int accId = json.readTree(created).get("data").get("accountId").asInt();

        mvc.perform(put("/api/accounts/" + accId).header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("role", "ADMIN"))))
                .andExpect(status().isBadRequest());

        mvc.perform(put("/api/accounts/" + accId).header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("role", "MANAGER", "isActive", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("MANAGER"))
                .andExpect(jsonPath("$.data.isActive").value(false));

        employees updatedEmp = employeeRepository.findById(empReceptionist.getEmployeeId()).orElseThrow();
        assertEquals("MANAGER", updatedEmp.getPosition());
        assertEquals(Role.MANAGER, accountRepository.findById(accId).orElseThrow().getRole());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", "it_acc_sync", "password", "Pass@123"))))
                .andExpect(status().isForbidden());
    }
}
