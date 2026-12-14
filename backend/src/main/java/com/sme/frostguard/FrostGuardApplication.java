package com.sme.frostguard;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class FrostGuardApplication {

    public static void main(String[] args) {
        SpringApplication.run(FrostGuardApplication.class, args);
        System.out.println("FrostGuard Project is Running ... ");
    }
}
