package com.payrail.auth.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(@NotBlank String email, @NotBlank String password, String merchantRef) {
    public LoginRequest(String email, String password) { this(email, password, null); }
}