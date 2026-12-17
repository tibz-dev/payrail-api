package com.payrail.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class HttpAuthorizationTest {
    @Autowired WebApplicationContext context;
    private MockMvc mvc;

    @BeforeEach void setup() {
        mvc=MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @Test void healthIsPublic() throws Exception {
        mvc.perform(get("/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"));
    }
    @Test void newReadEndpointsRequireAuthentication() throws Exception {
        for(String path: new String[]{"/api/v1/merchant/audit-logs/page","/api/v1/notifications/page","/api/v1/users/me/devices/page","/api/v1/users/me/sessions/page","/api/v1/users/me/sessions/current"})
            mvc.perform(get(path)).andExpect(status().isForbidden());
    }
    @Test void anonymousProfileDenied() throws Exception {
        mvc.perform(get("/api/v1/users/me")).andExpect(status().isForbidden());
    }

    @Test void apiKeyHeaderCannotAccessTeam() throws Exception {
        mvc.perform(get("/api/v1/merchant/users").header("X-API-Key","pk_test_invalid"))
            .andExpect(status().isForbidden());
    }

    @Test void apiKeyHeaderCannotAssignRoles() throws Exception {
        mvc.perform(post("/api/v1/merchant/roles/assign").header("X-API-Key","pk_test_invalid")
            .contentType("application/json").content("{}")).andExpect(status().isForbidden());
    }

    @Test void invalidPaymentApiKeyRejected() throws Exception {
        mvc.perform(post("/api/v1/payments").servletPath("/api/v1/payments")
            .header("X-API-Key","pk_test_invalid").contentType("application/json").content("{}"))
            .andExpect(status().isUnauthorized());
    }

    @Test void mixedPaymentCredentialsRejected() throws Exception {
        mvc.perform(post("/api/v1/payments").servletPath("/api/v1/payments")
            .header("X-API-Key","pk_test_invalid").header("Authorization","Bearer invalid")
            .contentType("application/json").content("{}")).andExpect(status().isBadRequest());
    }

    @Test void internalProviderDenied() throws Exception {
        mvc.perform(post("/internal/mock-provider/complete")).andExpect(status().isForbidden());
    }
}
