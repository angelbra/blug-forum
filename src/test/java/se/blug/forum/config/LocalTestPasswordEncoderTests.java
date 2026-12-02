package se.blug.forum.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import static org.junit.jupiter.api.Assertions.*;

class LocalTestPasswordEncoderTests {
    @Test void readablePasswordsRequireExplicitProfile() {
        MockEnvironment environment = new MockEnvironment();
        var config = new SecurityConfig();
        assertInstanceOf(BCryptPasswordEncoder.class, config.passwordEncoder(environment));
        environment.setActiveProfiles("test-accounts");
        var encoder = config.passwordEncoder(environment);
        assertEquals("test-password", encoder.encode("test-password"));
        assertTrue(encoder.matches("test-password", "test-password"));
        assertFalse(encoder.matches("wrong-password", "test-password"));
        assertFalse(encoder.matches("test-password", null));
        var existingHash = new BCryptPasswordEncoder().encode("existing-password");
        assertTrue(encoder.matches("existing-password", existingHash));
        assertFalse(encoder.matches("wrong-password", existingHash));
    }
}
