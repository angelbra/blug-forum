package se.blug.forum.config; // configuracion de spring security

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration   // inloggning och behörigheter.
public class SecurityConfig {
    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception { //filtra pprotege solicitudes HTTP bestämmer vilka delar användare får komma åt
        http.authorizeHttpRequests(auth -> auth
                .dispatcherTypeMatchers(jakarta.servlet.DispatcherType.ERROR).permitAll() // alla besökare se listan 
                .requestMatchers("/login", "/api/auth/**", "/actuator/health", "/css/**", "/js/**").permitAll() // över forum utan att vara inloggade.
                .requestMatchers(HttpMethod.GET, "/api/forums/**", "/api/threads/**", "/api/posts/**").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN") // kan använda administrativa funktioner.
                .anyRequest().authenticated()) // användaren är inloggad för att komma åt övriga skyddade funktioner.
            .formLogin(form -> form.loginPage("/login").loginProcessingUrl("/api/auth/login") 
                .permitAll() // autentisering 
                .successHandler((request, response, authentication) -> response.setStatus(200)) // svarar servern med status
                .failureHandler((request, response, exception) -> response.sendError(401, "Invalid credentials")))
            .logout(logout -> logout.logoutUrl("/api/auth/logout")
                .logoutSuccessHandler((request, response, authentication) -> response.setStatus(204)))
            .exceptionHandling(errors -> errors
                .defaultAuthenticationEntryPointFor(
                    new org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint("/login"),
                    request -> !request.getRequestURI().substring(request.getContextPath().length()).startsWith("/api/"))
                .defaultAuthenticationEntryPointFor((request, response, exception) -> response.sendError(401),
                    request -> request.getRequestURI().substring(request.getContextPath().length()).startsWith("/api/")));
        return http.build();
    }
    @Bean
    PasswordEncoder passwordEncoder(org.springframework.core.env.Environment environment) {
        return environment.matchesProfiles("test-accounts")
            ? new LocalTestPasswordEncoder() : new BCryptPasswordEncoder();
    }
}
/* CSRF-skydd. andra webbplatser skickar oönskade förfrågningar
Código HTTP	Qué significa
200 OK	Inicio de sesión exitoso
401 Unauthorized	Credenciales incorrectas o autenticación requerida
403 Forbidden	Operación rechazada por falta de permisos o por CSRF
204 No Content	Operación completada sin contenido de respuesta */
