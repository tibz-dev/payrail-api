package com.payrail.config;

import com.payrail.apikey.ApiKeyService;
import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ApiKeyAuthFilterTests {
    private final ApiKeyService service = mock(ApiKeyService.class);
    private final ApiKeyAuthFilter filter = new ApiKeyAuthFilter(service);

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    private MockHttpServletRequest paymentRequest() {
        var request = new MockHttpServletRequest("POST", "/api/v1/payments");
        request.setServletPath("/api/v1/payments");
        return request;
    }

    @Test
    void validKeyAuthenticatesMerchant() throws Exception {
        var request = paymentRequest();
        request.addHeader("X-API-Key", "test-key");
        when(service.resolveMerchantRef("test-key")).thenReturn("mch_test");
        filter.doFilter(request, new MockHttpServletResponse(), new MockFilterChain());
        var auth = SecurityContextHolder.getContext().getAuthentication();
        assertEquals("mch_test", auth.getPrincipal());
        assertEquals("API_KEY", auth.getAuthorities().iterator().next().getAuthority());
    }

    @Test
    void invalidKeyIsRejected() throws Exception {
        var request = paymentRequest();
        request.addHeader("X-API-Key", "invalid");
        when(service.resolveMerchantRef("invalid")).thenThrow(
            new ApiException(ErrorCode.UNAUTHORIZED, HttpStatus.UNAUTHORIZED, "Invalid API key"));
        var response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        assertEquals(401, response.getStatus());
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void conflictingCredentialsAreRejected() throws Exception {
        var request = paymentRequest();
        request.addHeader("X-API-Key", "test-key");
        request.addHeader("Authorization", "Bearer token");
        var response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        assertEquals(400, response.getStatus());
        verifyNoInteractions(service);
    }

    @Test
    void merchantManagementDoesNotAcceptApiKeyAuthentication() throws Exception {
        var request = new MockHttpServletRequest("POST", "/api/v1/merchant/api-keys");
        request.setServletPath("/api/v1/merchant/api-keys");
        request.addHeader("X-API-Key", "test-key");
        filter.doFilter(request, new MockHttpServletResponse(), new MockFilterChain());
        verifyNoInteractions(service);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }
}
