package com.payrail.auth;

import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import java.util.UUID;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

@Service
public class UserSessionService {
    private final JdbcTemplate jdbc;
    private final JwtTokenProvider tokens;
    public UserSessionService(JdbcTemplate jdbc,JwtTokenProvider tokens) {
        this.jdbc=jdbc; this.tokens=tokens;
    }
    @Transactional(propagation=Propagation.MANDATORY)
    public String issue(String merchantRef,UUID user,long version,UUID deviceIdentifier,String name) {
        if(deviceIdentifier==null || name==null || name.isBlank() || name.length()>160)
            throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Valid device identifier and name required");
        UUID merchant=jdbc.queryForObject("SELECT id FROM merchants WHERE merchant_ref=?",UUID.class,merchantRef);
        String hash;
        try { hash=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(deviceIdentifier.toString().getBytes(StandardCharsets.UTF_8))); }
        catch(java.security.NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
        int registered=jdbc.update("""
            INSERT INTO user_devices(merchant_id,user_id,identifier_hash,display_name) VALUES (?,?,?,?)
            ON CONFLICT(merchant_id,user_id,identifier_hash) DO NOTHING
            """,merchant,user,hash,name);
        var devices=jdbc.queryForList("""
            UPDATE user_devices SET last_seen_at=now()
            WHERE merchant_id=? AND user_id=? AND identifier_hash=? AND blocked_at IS NULL RETURNING id
            """,UUID.class,merchant,user,hash);
        if(devices.size()!=1) throw new ApiException(ErrorCode.FORBIDDEN,HttpStatus.FORBIDDEN,"Device unavailable");
        UUID session=UUID.randomUUID();
        String token=tokens.generateToken(merchantRef,user,version,session);
        jdbc.update("INSERT INTO user_sessions(id,merchant_id,user_id,device_id,credential_version,expires_at) VALUES (?,?,?,?,?,?)",
            session,merchant,user,devices.get(0),version,java.sql.Timestamp.from(tokens.getExpiry(token)));
        if(registered==1) jdbc.update("INSERT INTO user_notifications(merchant_id,user_id,event_type,title,message) VALUES (?,?,'security.new_device','New device registered','A new device was registered during sign-in to your workspace.')",merchant,user);
        return token;
    }
}
