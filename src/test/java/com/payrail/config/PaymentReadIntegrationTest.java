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
class PaymentReadIntegrationTest {
    @Autowired WebApplicationContext context;
    @Autowired JdbcTemplate jdbc;
    @Autowired JwtTokenProvider tokens;
    @Autowired MerchantIdentityInitializer initializer;
    MockMvc mvc;
    record Workspace(UUID id, String token) {}
    @BeforeEach void setup() {
        mvc=MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }
    Workspace workspace() {
        UUID owner=jdbc.queryForObject("INSERT INTO users(email,password_hash) VALUES (?,?) RETURNING id",UUID.class,UUID.randomUUID()+"@example.invalid","synthetic-hash");
        String ref="mch_"+UUID.randomUUID().toString().replace("-","");
        UUID id=jdbc.queryForObject("INSERT INTO merchants(merchant_ref,user_id,business_name,contact_name) VALUES (?,?,'Test','Test') RETURNING id",UUID.class,ref,owner);
        initializer.initialize(id,owner);
        return new Workspace(id,tokens.generateToken(ref,owner,0));
    }
    String payment(Workspace w,String reference,String status) {
        String ref="pay_"+UUID.randomUUID().toString().replace("-","");
        UUID id=jdbc.queryForObject("INSERT INTO payments(payment_ref,merchant_id,amount_minor,reference,status,checkout_token,expires_at) VALUES (?,?,100,?,?,?,now()+interval '1 hour') RETURNING id",UUID.class,ref,w.id(),reference,status,UUID.randomUUID().toString());
        jdbc.update("INSERT INTO payment_events(payment_id,to_status) VALUES (?,?)",id,status);
        return ref;
    }
    @Test void countedPageIsMerchantScopedAndFiltered() throws Exception {
        var a=workspace(); var b=workspace();
        payment(a,"Order Alpha","SUCCESS"); payment(a,"Order Beta","PENDING"); payment(b,"Order Alpha","SUCCESS");
        mvc.perform(get("/api/v1/payments").header("Authorization","Bearer "+a.token()).param("limit","1"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(2)).andExpect(jsonPath("$.items.length()").value(1));
        mvc.perform(get("/api/v1/payments").header("Authorization","Bearer "+a.token()).param("search","ALPHA").param("status","SUCCESS"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1)).andExpect(jsonPath("$.items[0].reference").value("Order Alpha"));
        mvc.perform(get("/api/v1/payments").header("Authorization","Bearer "+a.token()).param("offset","2"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(2)).andExpect(jsonPath("$.items.length()").value(0));
    }
    @Test void historyCannotCrossMerchantBoundary() throws Exception {
        var a=workspace(); var b=workspace(); String own=payment(a,"Own","PENDING"), foreign=payment(b,"Foreign","SUCCESS");
        mvc.perform(get("/api/v1/payments/"+own+"/events").header("Authorization","Bearer "+a.token()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1)).andExpect(jsonPath("$.items[0].toStatus").value("PENDING"));
        mvc.perform(get("/api/v1/payments/"+foreign+"/events").header("Authorization","Bearer "+a.token()))
            .andExpect(status().isNotFound());
    }
    @Test void invalidPaginationRejected() throws Exception {
        var a=workspace(); String own=payment(a,"Own","PENDING");
        mvc.perform(get("/api/v1/payments").header("Authorization","Bearer "+a.token()).param("limit","101")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/payments/"+own+"/events").header("Authorization","Bearer "+a.token()).param("offset","-1")).andExpect(status().isBadRequest());
    }
    @Test void anonymousAndUnprivilegedRequestsDenied() throws Exception {
        mvc.perform(get("/api/v1/payments")).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/payments/pay_unknown/events")).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/payments").with(user("test").roles("UNPRIVILEGED"))).andExpect(status().isForbidden());
    }
}
