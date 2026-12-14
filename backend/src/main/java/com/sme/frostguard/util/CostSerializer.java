package com.sme.frostguard.util;

import com.fasterxml.jackson.core.JsonGenerator;
import com.fasterxml.jackson.databind.JsonSerializer;
import com.fasterxml.jackson.databind.SerializerProvider;
import com.sme.frostguard.security.SecurityUtils;
import com.sme.frostguard.security.UserPrincipal;

import java.io.IOException;
import java.math.BigDecimal;

/** Hides purchase cost / loss values from Staff accounts in every JSON response. */
public class CostSerializer extends JsonSerializer<BigDecimal> {
    @Override
    public void serialize(BigDecimal value, JsonGenerator gen, SerializerProvider serializers) throws IOException {
        UserPrincipal p = SecurityUtils.current();
        if (value == null || (p != null && p.isStaff())) gen.writeNull();
        else gen.writeNumber(value);
    }
}
