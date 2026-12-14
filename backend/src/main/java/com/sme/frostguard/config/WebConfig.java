package com.sme.frostguard.config;

import com.sme.frostguard.security.SecurityUtils;
import com.sme.frostguard.security.UserPrincipal;
import com.sme.frostguard.service.ActivityService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Paths;

@Configuration
public class WebConfig implements WebMvcConfigurer {
    private final String uploadDir;
    private final ActivityService activity;

    public WebConfig(@Value("${frostguard.upload-dir}") String uploadDir, ActivityService activity) {
        this.uploadDir = uploadDir;
        this.activity = activity;
    }

    /** product images uploaded by the Owner are served from /uploads/** */
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String loc = Paths.get(uploadDir).toAbsolutePath().normalize().toUri().toString();
        registry.addResourceHandler("/uploads/**").addResourceLocations(loc.endsWith("/") ? loc : loc + "/");
    }

    /** every Admin access to business data (technical support) is written to the activity log */
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public void afterCompletion(HttpServletRequest req, HttpServletResponse res, Object handler, Exception ex) {
                UserPrincipal p = SecurityUtils.current();
                String uri = req.getRequestURI();
                if (p != null && p.isAdmin() && uri.startsWith("/api/") && !uri.startsWith("/api/admin") && !uri.startsWith("/api/auth")
                        && !uri.startsWith("/api/notifications") && !uri.startsWith("/api/support") && "GET".equals(req.getMethod()) && res.getStatus() < 400) {
                    activity.log("ADMIN_SUPPORT_ACCESS", "Support Access", "Admin viewed " + uri + (req.getQueryString() == null ? "" : "?" + req.getQueryString()));
                }
            }
        }).addPathPatterns("/api/**");
    }
}
