package com.sme.frostguard.service;

import com.sme.frostguard.model.SystemLog;
import com.sme.frostguard.repository.SystemLogRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.io.PrintWriter;
import java.io.StringWriter;

/** Technical log stored in system_logs, reviewed by Admin. Uses its own transaction so it survives rollbacks. */
@Service
public class SystemLogService {
    private static final Logger log = LoggerFactory.getLogger(SystemLogService.class);
    private final SystemLogRepository repo;

    public SystemLogService(SystemLogRepository repo) { this.repo = repo; }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void write(String level, String source, String message, String details) {
        try {
            SystemLog s = new SystemLog();
            s.setLevel(level);
            s.setSource(trim(source, 120));
            s.setMessage(trim(message == null ? "(no message)" : message, 1000));
            s.setDetails(details);
            repo.save(s);
        } catch (Exception e) {
            log.error("Could not write system log: {}", e.getMessage());
        }
    }

    public void info(String source, String message) { write("INFO", source, message, null); }
    public void warn(String source, String message, String details) { write("WARN", source, message, details); }

    public void error(String source, Throwable t) {
        log.error("{}: {}", source, t.toString(), t);
        StringWriter sw = new StringWriter();
        t.printStackTrace(new PrintWriter(sw));
        String trace = sw.toString();
        write("ERROR", source, t.getClass().getSimpleName() + ": " + t.getMessage(), trace.length() > 8000 ? trace.substring(0, 8000) : trace);
    }

    private static String trim(String s, int n) { return s == null ? null : (s.length() > n ? s.substring(0, n) : s); }
}
