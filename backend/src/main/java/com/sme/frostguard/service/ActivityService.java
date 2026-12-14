package com.sme.frostguard.service;

import com.sme.frostguard.model.UserActivityLog;
import com.sme.frostguard.repository.UserActivityLogRepository;
import com.sme.frostguard.security.SecurityUtils;
import com.sme.frostguard.security.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.List;

/** Business/user activity audit trail (who did what and when). Records are append-only. */
@Service
public class ActivityService {
    private final UserActivityLogRepository repo;

    public ActivityService(UserActivityLogRepository repo) { this.repo = repo; }

    @Transactional
    public void log(String action, String module, String details) {
        UserPrincipal p = SecurityUtils.current();
        log(p == null ? null : p.getId(), p == null ? "system" : p.getUsername(), p == null ? "SYSTEM" : p.getRole().name(), action, module, details);
    }

    @Transactional
    public void log(Long userId, String username, String role, String action, String module, String details) {
        UserActivityLog l = new UserActivityLog();
        l.setUserId(userId);
        l.setUsername(username);
        l.setRole(role);
        l.setAction(action);
        l.setModule(module);
        l.setDetails(details != null && details.length() > 1000 ? details.substring(0, 1000) : details);
        l.setIpAddress(currentIp());
        repo.save(l);
    }

    public List<UserActivityLog> recent() { return repo.findTop500ByOrderByCreatedAtDesc(); }
    public List<UserActivityLog> forUser(Long userId) { return repo.findTop300ByUserIdOrderByCreatedAtDesc(userId); }

    private String currentIp() {
        try {
            var attrs = RequestContextHolder.getRequestAttributes();
            if (attrs instanceof ServletRequestAttributes sra) {
                HttpServletRequest r = sra.getRequest();
                String fwd = r.getHeader("X-Forwarded-For");
                return fwd != null ? fwd.split(",")[0].trim() : r.getRemoteAddr();
            }
        } catch (Exception ignored) { }
        return null;
    }
}
