package com.example.hotel.IntegrationTest;

import com.example.hotel.Enums.Role;
import com.example.hotel.models.entities.accounts;
import com.example.hotel.models.entities.employees;
import com.example.hotel.repositorys.AccountRepository;
import com.example.hotel.repositorys.EmployeeRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.time.LocalDate;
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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Bộ Integration Test F01 - Integration Test Xác thực JWT & Ma trận Phân quyền RBAC theo Test Plan (T08).
 * Tổng số ca tích hợp trong phân hệ: 11.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@DisplayName("F01 - Integration Test Xác thực JWT & Ma trận Phân quyền RBAC")
class F01_AuthRbacIntegrationTest {

    @Nested
    @DisplayName("Xác thực JWT và Đăng nhập")
    class AuthIntegrationTest {


        @Autowired MockMvc mvc;
        @Autowired ObjectMapper json;
        @Autowired AccountRepository accountRepository;
        @Autowired EmployeeRepository employeeRepository;
        @Autowired PasswordEncoder passwordEncoder;

        @Value("${app.bootstrap-admin.username}") String adminUser;
        @Value("${app.bootstrap-admin.password}") String adminPass;

        @org.junit.jupiter.api.BeforeEach
        void prepareAdmin() {
            resetAdminPassword();
        }

        /** Tài khoản admin có thể do migration seed tạo với mật khẩu khác cấu hình: đặt lại trong giao dịch test (được rollback) */
        private void resetAdminPassword() {
            accounts admin = accountRepository.findByUsername(adminUser).orElseThrow();
            admin.setPasswordHash(passwordEncoder.encode(adminPass));
            accountRepository.saveAndFlush(admin);
        }

        private String login(String username, String password) throws Exception {
            String body = json.writeValueAsString(java.util.Map.of("username", username, "password", password));
            String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString();
            JsonNode data = json.readTree(res).get("data");
            assertEquals("Bearer", data.get("tokenType").asText());
            return data.get("accessToken").asText();
        }

        private void createAccount(String username, String phone, String cccd, String email,
                Role role, boolean active) {
            employees e = new employees();
            e.setFullName("Test " + username);
            e.setPosition("Lễ tân");
            e.setSalary(BigDecimal.ZERO);
            e.setPhone(phone);
            e.setCitizenId(cccd);
            e.setDateOfBirth(LocalDate.of(2000, 1, 1));
            e.setGender("Nam");
            e.setEmail(email);
            e.setIsActive(true);
            e = employeeRepository.save(e);

            accounts a = new accounts();
            a.setUsername(username);
            a.setPasswordHash(passwordEncoder.encode("Pass@1234"));
            a.setRole(role);
            a.setEmployee(e);
            a.setIsActive(active);
            accountRepository.save(a);
        }

            /**
         * Test Case: IT-F01-001 (noTokenOrBadToken_returns401) | Hàm: F01 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản noTokenOrBadToken_returns401 theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F01-001: noTokenOrBadToken_returns401")
        void noTokenOrBadToken_returns401() throws Exception {
            mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.status").value(401));
            mvc.perform(get("/api/rooms").header("Authorization", "Bearer not.a.jwt"))
                    .andExpect(status().isUnauthorized());
        }

            /**
         * Test Case: IT-F01-002 (wrongPassword_returns401_withoutLeakingWhichFieldWasWrong) | Hàm: F01 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản wrongPassword_returns401_withoutLeakingWhichFieldWasWrong theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F01-002: wrongPassword_returns401_withoutLeakingWhichFieldWasWrong")
        void wrongPassword_returns401_withoutLeakingWhichFieldWasWrong() throws Exception {
            String body = json.writeValueAsString(java.util.Map.of("username", adminUser, "password", "wrong"));
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.message").value("Tên đăng nhập hoặc mật khẩu không đúng"));

            String unknown = json.writeValueAsString(java.util.Map.of("username", "no_such_user", "password", "x"));
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(unknown))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.message").value("Tên đăng nhập hoặc mật khẩu không đúng"));
        }

            /**
         * Test Case: IT-F01-003 (blankFields_returns400) | Hàm: F01 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản blankFields_returns400 theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F01-003: blankFields_returns400")
        void blankFields_returns400() throws Exception {
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"username\":\"\",\"password\":\"\"}"))
                    .andExpect(status().isBadRequest());
        }

            /**
         * Test Case: IT-F01-004 (admin_loginThenMeReturnsAccountAndEmployee) | Hàm: F01 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản admin_loginThenMeReturnsAccountAndEmployee theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F01-004: admin_loginThenMeReturnsAccountAndEmployee")
        void admin_loginThenMeReturnsAccountAndEmployee() throws Exception {
            String token = login(adminUser, adminPass);

            mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.username").value(adminUser))
                    .andExpect(jsonPath("$.data.role").value("ADMIN"))
                    .andExpect(jsonPath("$.data.employee.employeeId").isNumber())
                    .andExpect(jsonPath("$.data.employee.fullName").isNotEmpty());

            mvc.perform(get("/api/employees").header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk());
            mvc.perform(get("/api/accounts").header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk());
        }

            /**
         * Test Case: IT-F01-005 (receptionist_isIdentifiedAndRestrictedByRole) | Hàm: F01 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản receptionist_isIdentifiedAndRestrictedByRole theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F01-005: receptionist_isIdentifiedAndRestrictedByRole")
        void receptionist_isIdentifiedAndRestrictedByRole() throws Exception {
            createAccount("recep_test", "0999999991", "999999999991", "recep.test@hotel.local",
                    Role.RECEPTIONIST, true);
            String token = login("recep_test", "Pass@1234");

            mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.username").value("recep_test"))
                    .andExpect(jsonPath("$.data.role").value("RECEPTIONIST"))
                    .andExpect(jsonPath("$.data.employee.email").value("recep.test@hotel.local"));

            // Không được vào quản lý nhân viên / tài khoản
            mvc.perform(get("/api/employees").header("Authorization", "Bearer " + token))
                    .andExpect(status().isForbidden()).andExpect(jsonPath("$.status").value(403));
            mvc.perform(get("/api/accounts").header("Authorization", "Bearer " + token))
                    .andExpect(status().isForbidden());
            // Được xem nhưng không được sửa danh mục
            mvc.perform(get("/api/rooms").header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk());
            mvc.perform(post("/api/rooms").header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .andExpect(status().isForbidden());
            // Khách hàng: lễ tân được dùng
            mvc.perform(get("/api/customers").header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk());
        }

            /**
         * Test Case: IT-F01-006 (manager_canManageEmployees) | Hàm: F01 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản manager_canManageEmployees theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F01-006: manager_canManageEmployees")
        void manager_canManageEmployees() throws Exception {
            createAccount("manager_test", "0999999992", "999999999992", "manager.test@hotel.local",
                    Role.MANAGER, true);
            String token = login("manager_test", "Pass@1234");
            mvc.perform(get("/api/employees").header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk());
        }

            /**
         * Test Case: IT-F01-007 (deactivatedAccount_cannotLogin) | Hàm: F01 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản deactivatedAccount_cannotLogin theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F01-007: deactivatedAccount_cannotLogin")
        void deactivatedAccount_cannotLogin() throws Exception {
            createAccount("locked_test", "0999999993", "999999999993", "locked.test@hotel.local",
                    Role.RECEPTIONIST, false);
            String body = json.writeValueAsString(java.util.Map.of("username", "locked_test", "password", "Pass@1234"));
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isForbidden());
        }

            /**
         * Test Case: IT-F01-008 (tokenOfDeactivatedAccount_isRejectedImmediately) | Hàm: F01 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản tokenOfDeactivatedAccount_isRejectedImmediately theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F01-008: tokenOfDeactivatedAccount_isRejectedImmediately")
        void tokenOfDeactivatedAccount_isRejectedImmediately() throws Exception {
            createAccount("soon_locked", "0999999994", "999999999994", "soon.locked@hotel.local",
                    Role.RECEPTIONIST, true);
            String token = login("soon_locked", "Pass@1234");

            accounts a = accountRepository.findByUsername("soon_locked").orElseThrow();
            a.setIsActive(false);
            accountRepository.saveAndFlush(a);

            mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                    .andExpect(status().isUnauthorized());
        }
    }
    @Nested
    @DisplayName("Ma trận Phân quyền theo Vai trò")
    class RolePermissionIntegrationTest {


        @Autowired MockMvc mvc;
        @Autowired ObjectMapper json;
        @Autowired AccountRepository accountRepository;
        @Autowired PasswordEncoder passwordEncoder;

        String admin, manager, receptionist;

        @BeforeEach
        void setUp() throws Exception {
            admin = tokenOf("admin");
            manager = tokenOf("manager");
            receptionist = tokenOf("receptionist");
        }

        private String tokenOf(String username) throws Exception {
            accounts a = accountRepository.findByUsername(username).orElseThrow();
            a.setPasswordHash(passwordEncoder.encode("Role@12345"));
            accountRepository.saveAndFlush(a);
            String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of("username", username, "password", "Role@12345"))))
                    .andReturn().getResponse().getContentAsString();
            return json.readTree(res).get("data").get("accessToken").asText();
        }

        private int call(MockHttpServletRequestBuilder builder, String token) throws Exception {
            return mvc.perform(builder.header("Authorization", "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .andReturn().getResponse().getStatus();
        }

        private void forbidden(String token, MockHttpServletRequestBuilder builder) throws Exception {
            assertEquals(403, call(builder, token));
        }

        private void allowed(String token, MockHttpServletRequestBuilder builder) throws Exception {
            int status = call(builder, token);
            assertNotEquals(401, status);
            assertNotEquals(403, status);
        }

        // ------------------------------------------------------------------ ADMIN

            /**
         * Test Case: IT-F01-009 (admin_managesAccountsOnly_andViewsEverythingElse) | Hàm: F01 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản admin_managesAccountsOnly_andViewsEverythingElse theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F01-009: admin_managesAccountsOnly_andViewsEverythingElse")
        void admin_managesAccountsOnly_andViewsEverythingElse() throws Exception {
            allowed(admin, get("/api/accounts"));
            allowed(admin, post("/api/accounts"));
            allowed(admin, put("/api/accounts/1"));

            // xem được toàn bộ dữ liệu
            for (String url : new String[] { "/api/employees", "/api/rooms", "/api/roomTypes", "/api/services",
                    "/api/service-categories", "/api/customers", "/api/rental-receipts", "/api/room-map",
                    "/api/booking-details/1/services", "/api/profile" }) {
                allowed(admin, get(url));
            }

            // không thêm/sửa/xóa dữ liệu khác
            forbidden(admin, post("/api/employees"));
            forbidden(admin, put("/api/employees/1"));
            forbidden(admin, post("/api/rooms"));
            forbidden(admin, put("/api/rooms/1"));
            forbidden(admin, delete("/api/rooms/1"));
            forbidden(admin, post("/api/roomTypes"));
            forbidden(admin, post("/api/services"));
            forbidden(admin, post("/api/service-categories"));
            forbidden(admin, post("/api/customers"));
            forbidden(admin, post("/api/rental-receipts"));
            forbidden(admin, post("/api/booking-details/1/check-in"));
            forbidden(admin, post("/api/booking-details/1/check-out"));
            forbidden(admin, post("/api/booking-details/1/services"));
        }

        // ------------------------------------------------------------------ MANAGER

            /**
         * Test Case: IT-F01-010 (manager_hasFullAccessExceptAccounts) | Hàm: F01 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản manager_hasFullAccessExceptAccounts theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F01-010: manager_hasFullAccessExceptAccounts")
        void manager_hasFullAccessExceptAccounts() throws Exception {
            forbidden(manager, get("/api/accounts"));
            forbidden(manager, post("/api/accounts"));
            forbidden(manager, put("/api/accounts/1"));

            for (String url : new String[] { "/api/employees", "/api/rooms", "/api/roomTypes", "/api/services",
                    "/api/service-categories", "/api/customers", "/api/rental-receipts", "/api/room-map" }) {
                allowed(manager, get(url));
            }
            allowed(manager, post("/api/employees"));
            allowed(manager, put("/api/employees/1"));
            allowed(manager, post("/api/rooms"));
            allowed(manager, delete("/api/rooms/987654"));
            allowed(manager, post("/api/roomTypes"));
            allowed(manager, post("/api/services"));
            allowed(manager, post("/api/service-categories"));
            allowed(manager, post("/api/customers"));
            allowed(manager, post("/api/rental-receipts"));
            allowed(manager, post("/api/booking-details/1/check-in"));
            allowed(manager, post("/api/booking-details/1/check-out"));
            allowed(manager, post("/api/booking-details/1/services"));
        }

        // ------------------------------------------------------------------ RECEPTIONIST

            /**
         * Test Case: IT-F01-011 (receptionist_operatesStays_butOnlyViewsCatalogs_andHasNoStaffAccess) | Hàm: F01 (Test Plan T08)
         * Tiền điều kiện: CSDL PostgreSQL sạch (tự rollback sau test) và đã đăng nhập vai trò phù hợp.
         * Dữ liệu đầu vào: Kịch bản receptionist_operatesStays_butOnlyViewsCatalogs_andHasNoStaffAccess theo đặc tả API/Schema.
         * Đường đi Basis Path / Luồng tích hợp: Controller -> Security -> Service -> Repository/PostgreSQL.
         * Kết quả mong đợi: Khớp mã HTTP, dữ liệu phản hồi và ràng buộc dữ liệu PostgreSQL.
         */
        @Test
        @org.junit.jupiter.api.DisplayName("IT-F01-011: receptionist_operatesStays_butOnlyViewsCatalogs_andHasNoStaffAccess")
        void receptionist_operatesStays_butOnlyViewsCatalogs_andHasNoStaffAccess() throws Exception {
            forbidden(receptionist, get("/api/accounts"));
            forbidden(receptionist, post("/api/accounts"));
            forbidden(receptionist, get("/api/employees"));
            forbidden(receptionist, post("/api/employees"));
            forbidden(receptionist, put("/api/employees/1"));

            for (String url : new String[] { "/api/rooms", "/api/roomTypes", "/api/services",
                    "/api/service-categories", "/api/customers", "/api/rental-receipts", "/api/room-map",
                    "/api/booking-details/1/services", "/api/profile" }) {
                allowed(receptionist, get(url));
            }

            forbidden(receptionist, post("/api/rooms"));
            forbidden(receptionist, put("/api/rooms/1"));
            forbidden(receptionist, delete("/api/rooms/1"));
            forbidden(receptionist, post("/api/roomTypes"));
            forbidden(receptionist, post("/api/services"));
            forbidden(receptionist, post("/api/service-categories"));

            allowed(receptionist, post("/api/customers"));
            allowed(receptionist, post("/api/rental-receipts"));
            allowed(receptionist, post("/api/booking-details/1/check-in"));
            allowed(receptionist, post("/api/booking-details/1/check-out"));
            allowed(receptionist, post("/api/booking-details/1/services"));
        }
    }
}
