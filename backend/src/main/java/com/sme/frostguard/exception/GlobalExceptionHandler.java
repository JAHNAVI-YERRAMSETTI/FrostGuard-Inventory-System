package com.sme.frostguard.exception;

import com.sme.frostguard.service.SystemLogService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private final SystemLogService systemLogService;

    public GlobalExceptionHandler(SystemLogService systemLogService) {
        this.systemLogService = systemLogService;
    }

    private ResponseEntity<Map<String, Object>> body(HttpStatus status, String message, HttpServletRequest req, Map<String, String> fieldErrors) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("timestamp", LocalDateTime.now().toString());
        m.put("status", status.value());
        m.put("error", status.getReasonPhrase());
        m.put("message", message);
        m.put("path", req.getRequestURI());
        if (fieldErrors != null && !fieldErrors.isEmpty()) m.put("fieldErrors", fieldErrors);
        return ResponseEntity.status(status).body(m);
    }

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<Map<String, Object>> business(BusinessException e, HttpServletRequest r) {
        return body(HttpStatus.BAD_REQUEST, e.getMessage(), r, null);
    }

    @ExceptionHandler(NotFoundException.class)
    public ResponseEntity<Map<String, Object>> notFound(NotFoundException e, HttpServletRequest r) {
        return body(HttpStatus.NOT_FOUND, e.getMessage(), r, null);
    }

    @ExceptionHandler({ForbiddenException.class, AccessDeniedException.class})
    public ResponseEntity<Map<String, Object>> forbidden(RuntimeException e, HttpServletRequest r) {
        String msg = e instanceof ForbiddenException ? e.getMessage() : "You do not have permission to perform this action.";
        return body(HttpStatus.FORBIDDEN, msg, r, null);
    }

    @ExceptionHandler({BadCredentialsException.class})
    public ResponseEntity<Map<String, Object>> badCredentials(RuntimeException e, HttpServletRequest r) {
        return body(HttpStatus.UNAUTHORIZED, "Invalid username or password.", r, null);
    }

    @ExceptionHandler({DisabledException.class})
    public ResponseEntity<Map<String, Object>> disabled(RuntimeException e, HttpServletRequest r) {
        return body(HttpStatus.UNAUTHORIZED, "This account is deactivated. Please contact the administrator.", r, null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> validation(MethodArgumentNotValidException e, HttpServletRequest r) {
        Map<String, String> errors = new LinkedHashMap<>();
        e.getBindingResult().getFieldErrors().forEach(fe -> errors.putIfAbsent(fe.getField(), fe.getDefaultMessage()));
        String first = errors.isEmpty() ? "Validation failed" : errors.values().iterator().next();
        return body(HttpStatus.BAD_REQUEST, first, r, errors);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> integrity(DataIntegrityViolationException e, HttpServletRequest r) {
        systemLogService.warn("DB constraint", "Data integrity violation at " + r.getRequestURI(), String.valueOf(e.getMostSpecificCause().getMessage()));
        return body(HttpStatus.CONFLICT, "This record conflicts with existing data (duplicate value or record in use).", r, null);
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<Map<String, Object>> optimistic(OptimisticLockingFailureException e, HttpServletRequest r) {
        return body(HttpStatus.CONFLICT, "The stock was changed by another user at the same time. Please refresh and try again.", r, null);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, Object>> upload(MaxUploadSizeExceededException e, HttpServletRequest r) {
        return body(HttpStatus.BAD_REQUEST, "File is too large (max 5 MB).", r, null);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> illegal(IllegalArgumentException e, HttpServletRequest r) {
        return body(HttpStatus.BAD_REQUEST, e.getMessage(), r, null);
    }

    @ExceptionHandler(org.springframework.web.servlet.resource.NoResourceFoundException.class)
    public ResponseEntity<Map<String, Object>> noRoute(Exception ex, HttpServletRequest req) {
        return body(HttpStatus.NOT_FOUND, "No such page or API endpoint: " + req.getRequestURI(), req, null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> generic(Exception e, HttpServletRequest r) {
        systemLogService.error("API " + r.getMethod() + " " + r.getRequestURI(), e);
        return body(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred. The technical team has been notified.", r, null);
    }
}
