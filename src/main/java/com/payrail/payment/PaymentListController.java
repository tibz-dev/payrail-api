package com.payrail.payment;

import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/v1/payments")
public class PaymentListController {
    private final JdbcTemplate jdbc;
    public PaymentListController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record Item(String paymentRef, long amountMinor, String currency, String reference,
                       String status, Instant createdAt) {}
    public record Page(List<Item> items, long total) {}

    @GetMapping
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Page list(Authentication auth,
                     @RequestParam(defaultValue = "0") int offset,
                     @RequestParam(defaultValue = "25") int limit,
                     @RequestParam(defaultValue = "") String search,
                     @RequestParam(required = false) PaymentStatus status,
                     @RequestParam(defaultValue = "newest") String sort) {
        if (offset < 0 || offset > 100000 || limit < 1 || limit > 100 || search.length() > 100
                || !Set.of("newest", "oldest").contains(sort)) {
            throw new ApiException(ErrorCode.VALIDATION_ERROR, HttpStatus.BAD_REQUEST, "Invalid payment list query");
        }
        String where = " FROM payments p JOIN merchants m ON m.id = p.merchant_id WHERE m.merchant_ref = ?";
        List<Object> args = new ArrayList<>();
        args.add(auth.getName());
        if (status != null) { where += " AND p.status = ?"; args.add(status.name()); }
        if (!search.isBlank()) {
            where += " AND (strpos(lower(p.payment_ref), lower(?)) > 0 OR strpos(lower(p.reference), lower(?)) > 0)";
            args.add(search.trim()); args.add(search.trim());
        }
        Long total = jdbc.queryForObject("SELECT count(*)" + where, Long.class, args.toArray());
        String direction = sort.equals("oldest") ? " ASC" : " DESC";
        args.add(limit); args.add(offset);
        var items = jdbc.query("SELECT p.payment_ref,p.amount_minor,p.currency,p.reference,p.status,p.created_at"
                + where + " ORDER BY p.created_at" + direction + ", p.id" + direction + " LIMIT ? OFFSET ?",
                (rs, row) -> new Item(rs.getString("payment_ref"), rs.getLong("amount_minor"),
                    rs.getString("currency"), rs.getString("reference"), rs.getString("status"),
                    rs.getTimestamp("created_at").toInstant()), args.toArray());
        return new Page(items, total == null ? 0 : total);
    }
}
