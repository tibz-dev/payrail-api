package com.payrail.config;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.dao.DataAccessException;
import java.util.Map;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;

@RestController
public class HealthController {
    private final JdbcTemplate jdbc;
    public HealthController(JdbcTemplate jdbc){this.jdbc=jdbc;}
    @Operation(summary = "Check public API status", description = "Read-only service and database connectivity check. No credentials or request body required.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Service and database connection available",
                content = @Content(mediaType = "application/json", examples = @ExampleObject(value = "{\"status\":\"UP\"}"))),
        @ApiResponse(responseCode = "503", description = "Database connectivity check unsuccessful",
                content = @Content(mediaType = "application/json", examples = @ExampleObject(value = "{\"status\":\"DOWN\"}")))
    })
    @GetMapping("/health")
    public ResponseEntity<Map<String,String>> health(){
        try {
            if(Integer.valueOf(1).equals(jdbc.queryForObject("SELECT 1",Integer.class)))
                return ResponseEntity.ok(Map.of("status","UP"));
        } catch(DataAccessException ignored) {}
        return ResponseEntity.status(503).body(Map.of("status","DOWN"));
    }
}
