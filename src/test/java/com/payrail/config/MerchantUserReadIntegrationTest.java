package com.payrail.config;

import com.payrail.auth.JwtTokenProvider;
import com.payrail.auth.MerchantIdentityInitializer;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.UUID;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@Transactional
class MerchantUserReadIntegrationTest {
    @Autowired WebApplicationContext context;
    @Autowired JdbcTemplate jdbc;
    @Autowired JwtTokenProvider tokens;
    @Autowired MerchantIdentityInitializer initializer;
    MockMvc mvc;
    record Workspace(UUID id, UUID owner, String token) {}
    @BeforeEach void setup() {
        mvc=MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }
    Workspace workspace() {
        UUID owner=jdbc.queryForObject("INSERT INTO users(email,password_hash) VALUES (?,?) RETURNING id",UUID.class,UUID.randomUUID()+"@example.invalid","synthetic-hash");
        String ref="mch_"+UUID.randomUUID().toString().replace("-","");
        UUID id=jdbc.queryForObject("INSERT INTO merchants(merchant_ref,user_id,business_name,contact_name) VALUES (?,?,'Test','Test') RETURNING id",UUID.class,ref,owner);
        initializer.initialize(id,owner);
        return new Workspace(id,owner,tokens.generateToken(ref,owner,0));
    }
    @Test void listingAndDetailsAreScoped() throws Exception {
        var a=workspace(); var b=workspace();
        mvc.perform(get("/api/v1/merchant/users/page").header("Authorization","Bearer "+a.token()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1)).andExpect(jsonPath("$.items[0].userId").value(a.owner().toString()));
        mvc.perform(get("/api/v1/merchant/users/"+a.owner()).header("Authorization","Bearer "+a.token()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.user.owner").value(true)).andExpect(jsonPath("$.roles[0]").value("OWNER"));
        mvc.perform(get("/api/v1/merchant/users/"+b.owner()).header("Authorization","Bearer "+a.token())).andExpect(status().isNotFound());
    }
    @Test void filtersAndPaginationValidated() throws Exception {
        var a=workspace();
        mvc.perform(get("/api/v1/merchant/users/page").header("Authorization","Bearer "+a.token()).param("status","DISABLED")).andExpect(status().isOk()).andExpect(jsonPath("$.total").value(0));
        mvc.perform(get("/api/v1/merchant/users/page").header("Authorization","Bearer "+a.token()).param("limit","101")).andExpect(status().isBadRequest());
    }
    @Test void unauthorizedAccessDenied() throws Exception {
        mvc.perform(get("/api/v1/merchant/users/page")).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/merchant/users/page").with(user("test").roles("UNPRIVILEGED"))).andExpect(status().isForbidden());
    }
}
