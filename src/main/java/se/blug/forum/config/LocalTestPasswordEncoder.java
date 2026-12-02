package se.blug.forum.config;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Readable passwords for the explicitly enabled local test-accounts profile. */
final class LocalTestPasswordEncoder implements PasswordEncoder {
    private final BCryptPasswordEncoder bcrypt = new BCryptPasswordEncoder();

    @Override
    public String encode(CharSequence rawPassword) {
        return rawPassword.toString();
    }

    @Override
    public boolean matches(CharSequence rawPassword, String storedPassword) {
        if (rawPassword == null || storedPassword == null) return false;
        // Existing accounts continue to work; hashes cannot be reversed.
        if (storedPassword.matches("\\$2[aby]\\$\\d{2}\\$.*")) {
            return bcrypt.matches(rawPassword, storedPassword);
        }
        return rawPassword.toString().equals(storedPassword);
    }
}
