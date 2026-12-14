package com.example.hotel.IntegrationTest;

import com.example.hotel.models.entities.accounts;
import com.example.hotel.repositorys.AccountRepository;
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

import java.util.Map;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Kiểm thử tích hợp F07: Quản lý Danh mục Dịch vụ (/api/service-categories) theo Test Plan (T08).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@DisplayName("F07 - Integration Test Quản lý Danh mục Dịch vụ")
class F07_ServiceCategoryIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired AccountRepository accountRepository;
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
        a.setPasswordHash(passwordEncoder.encode("CatTest@123"));
        accountRepository.saveAndFlush(a);
        String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", username, "password", "CatTest@123"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(res).get("data").get("accessToken").asText();
    }

    /**
     * Test Case: IT-CAT-001 - Phân quyền RBAC trên /api/service-categories (chỉ MANAGER thêm/sửa) | Loại: Security | Hàm: F07 (T08)
     * Tiền điều kiện: Đăng nhập 3 vai trò ADMIN, MANAGER, RECEPTIONIST.
     * Dữ liệu đầu vào: GET (ADMIN/RECEPTIONIST), POST (ADMIN/RECEPTIONIST bị chặn 403).
     * Đường đi Basis Path: SecurityConfig (/api/service-categories/**).
     * Kết quả mong đợi: Mọi vai trò đăng nhập GET = 200; ADMIN và RECEPTIONIST POST = 403.
     */
    @Test
    @DisplayName("IT-CAT-001: Phân quyền RBAC /api/service-categories (chỉ MANAGER ghi)")
    void itCat001_rbacServiceCategories() throws Exception {
        mvc.perform(get("/api/service-categories").header("Authorization", "Bearer " + receptionistToken))
                .andExpect(status().isOk());

        for (String t : new String[] { adminToken, receptionistToken }) {
            mvc.perform(post("/api/service-categories").header("Authorization", "Bearer " + t)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of("serviceCategoryName", "Danh mục Cấm"))))
                    .andExpect(status().isForbidden());
        }
    }

    /**
     * Test Case: IT-CAT-002 - Tạo danh mục mới (201) và hiển thị trong GET /api/service-categories | Loại: Normal | Hàm: F07 (UC-CAT-001)
     * Tiền điều kiện: Đăng nhập MANAGER; tên "Ẩm thực cao cấp" chưa tồn tại.
     * Dữ liệu đầu vào: POST {"serviceCategoryName": "Ẩm thực cao cấp"}, sau đó GET /api/service-categories.
     * Đường đi Basis Path: P3 -> PostgreSQL -> GET 200.
     * Kết quả mong đợi: Trả 201 Created và danh sách trả về chứa danh mục vừa tạo.
     */
    @Test
    @DisplayName("IT-CAT-002: Tạo mới danh mục dịch vụ (201) và truy vấn lại trong danh sách")
    void itCat002_createAndGetList() throws Exception {
        mvc.perform(post("/api/service-categories").header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("serviceCategoryName", "Ẩm thực cao cấp"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.serviceCategoryName").value("Ẩm thực cao cấp"));

        mvc.perform(get("/api/service-categories").header("Authorization", "Bearer " + receptionistToken))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Ẩm thực cao cấp")));
    }

    /**
     * Test Case: IT-CAT-003 - Cập nhật tên danh mục (PATCH /{id}) thành công và từ chối tên rỗng (400) | Loại: Normal/Abnormal | Hàm: F07 (UC-CAT-002)
     * Tiền điều kiện: Đã tạo danh mục "Giải trí".
     * Dữ liệu đầu vào: PATCH đổi thành "Giải trí VIP" (200); PATCH với chuỗi rỗng "" (400).
     * Đường đi Basis Path: FN-CAT-002 P5 -> @Valid 400.
     * Kết quả mong đợi: Đổi tên thành công trả 200; tên rỗng trả 400 Bad Request.
     */
    @Test
    @DisplayName("IT-CAT-003: Cập nhật tên danh mục (PATCH) thành công và từ chối tên rỗng (400)")
    void itCat003_updateNameAndRejectBlank() throws Exception {
        String created = mvc.perform(post("/api/service-categories").header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("serviceCategoryName", "Giải trí Tích hợp F07"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        int id = json.readTree(created).get("serviceCategoryId").asInt();

        mvc.perform(patch("/api/service-categories/" + id).header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("serviceCategoryName", "Giải trí VIP F07"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.serviceCategoryName").value("Giải trí VIP F07"));

        mvc.perform(patch("/api/service-categories/" + id).header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("serviceCategoryName", "   "))))
                .andExpect(status().isBadRequest());
    }

    /**
     * Test Case: IT-CAT-004 - Cập nhật danh mục trùng tên với danh mục khác bị từ chối | Loại: Abnormal | Hàm: F07 (UC-CAT-002)
     * Tiền điều kiện: Tạo 2 danh mục "Danh mục A" và "Danh mục B".
     * Dữ liệu đầu vào: PATCH danh mục B đổi sang tên "Danh mục A".
     * Đường đi Basis Path: FN-CAT-002 P3 (IllegalArgumentException -> 400).
     * Kết quả mong đợi: Trả 400 Bad Request ("Tên dịch vụ này đã tồn tại"), tên "Danh mục B" giữ nguyên.
     */
    @Test
    @DisplayName("IT-CAT-004: Đổi tên danh mục trùng tên danh mục khác bị từ chối 400")
    void itCat004_updateDuplicateNameReturns400() throws Exception {
        mvc.perform(post("/api/service-categories").header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("serviceCategoryName", "Danh mục A"))))
                .andExpect(status().isCreated());
        String bJson = mvc.perform(post("/api/service-categories").header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("serviceCategoryName", "Danh mục B"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        int idB = json.readTree(bJson).get("serviceCategoryId").asInt();

        mvc.perform(patch("/api/service-categories/" + idB).header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("serviceCategoryName", "Danh mục A"))))
                .andExpect(status().isBadRequest());
    }
}
