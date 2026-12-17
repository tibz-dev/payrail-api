package com.payrail.payment;

import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/payments/{id}/events")
public class PaymentHistoryController {
    private final JdbcTemplate jdbc;
    public PaymentHistoryController(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    public record Event(UUID id, String fromStatus, String toStatus, Instant createdAt) {}
    public record Page(List<Event> items, long total) {}
    @GetMapping
    @Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Page list(Authentication auth, @PathVariable String id,
                     @RequestParam(defaultValue="0") int offset,
                     @RequestParam(defaultValue="25") int limit) {
        if (offset < 0 || offset > 100000 || limit < 1 || limit > 100)
            throw new ApiException(ErrorCode.VALIDATION_ERROR, HttpStatus.BAD_REQUEST, "Invalid pagination");
        var ids = jdbc.query("SELECT p.id FROM payments p JOIN merchants m ON m.id=p.merchant_id WHERE p.payment_ref=? AND m.merchant_ref=?",
                (rs,n) -> rs.getObject(1, UUID.class), id, auth.getName());
        if (ids.isEmpty()) throw new ApiException(ErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND, "Payment not found");
        UUID payment = ids.get(0);
        Long total = jdbc.queryForObject("SELECT count(*) FROM payment_events WHERE payment_id=?", Long.class, payment);
        var items = jdbc.query("SELECT id,from_status,to_status,created_at FROM payment_events WHERE payment_id=? ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?",
                (rs,n) -> new Event(rs.getObject("id",UUID.class),rs.getString("from_status"),rs.getString("to_status"),rs.getTimestamp("created_at").toInstant()),payment,limit,offset);
        return new Page(items,total == null ? 0 : total);
    }
}
