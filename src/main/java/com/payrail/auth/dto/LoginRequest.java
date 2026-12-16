package com.payrail.auth.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(@NotBlank String email, @NotBlank String password, String merchantRef, java.util.UUID deviceIdentifier, String deviceName) {
    public LoginRequest(String email, String password) { this(email, password, null, null, null); }
    public LoginRequest(String email,String password,String merchantRef) { this(email,password,merchantRef,null,null); }
}