package com.queuewise.service;

import com.queuewise.config.JwtUtil;
import com.queuewise.dto.request.AuthRequest;
import com.queuewise.dto.response.ApiResponse.*;
import com.queuewise.exception.AppException;
import com.queuewise.model.User;
import com.queuewise.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authManager;

    @Transactional
    public AuthToken register(AuthRequest.Register req) {
        if (userRepository.existsByEmail(req.getEmail())) {
            throw new AppException("Email already registered", HttpStatus.CONFLICT);
        }

        User user = User.builder()
            .name(req.getName())
            .email(req.getEmail())
            .passwordHash(passwordEncoder.encode(req.getPassword()))
            .role(User.Role.USER)
            .build();

        userRepository.save(user);
        log.info("New user registered: {}", user.getEmail());

        return buildToken(user);
    }

    public AuthToken login(AuthRequest.Login req) {
        try {
            Authentication auth = authManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.getEmail(), req.getPassword())
            );
            UserDetails userDetails = (UserDetails) auth.getPrincipal();
            User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new AppException("User not found", HttpStatus.NOT_FOUND));
            return buildToken(user);
        } catch (BadCredentialsException e) {
            throw new AppException("Invalid email or password", HttpStatus.UNAUTHORIZED);
        }
    }

    public UserInfo getMe(String email) {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new AppException("User not found", HttpStatus.NOT_FOUND));
        return toUserInfo(user);
    }

    private AuthToken buildToken(User user) {
        org.springframework.security.core.userdetails.User principal =
            new org.springframework.security.core.userdetails.User(
                user.getEmail(), user.getPasswordHash(),
                java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority(
                    "ROLE_" + user.getRole().name()))
            );
        String token = jwtUtil.generateToken(principal);
        return AuthToken.builder()
            .token(token)
            .type("Bearer")
            .user(toUserInfo(user))
            .build();
    }

    private UserInfo toUserInfo(User u) {
        return UserInfo.builder()
            .id(u.getId()).name(u.getName())
            .email(u.getEmail()).role(u.getRole())
            .build();
    }
}
