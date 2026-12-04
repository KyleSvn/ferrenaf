package pe.edu.upn.sowad.ferrenaf.controllers;

import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import pe.edu.upn.sowad.ferrenaf.config.AccesoWeb;
import org.springframework.http.CacheControl;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pe.edu.upn.sowad.ferrenaf.dto.LoginRequest;
import pe.edu.upn.sowad.ferrenaf.dto.RegistroRequest;
import pe.edu.upn.sowad.ferrenaf.dto.SesionResponse;
import pe.edu.upn.sowad.ferrenaf.services.AuthService;
import pe.edu.upn.sowad.ferrenaf.services.RegistroService;

@RestController
@RequestMapping("/auth")
@CrossOrigin(origins = "http://localhost:4200")
public class AuthController {

    @Autowired
    private AuthService authService;

    @Autowired
    private RegistroService registroService;

    @PostMapping("/login")
    public ResponseEntity<SesionResponse> login(@RequestBody LoginRequest request, HttpServletRequest http) {
        return authService.login(request.getCorreo(), request.getPassword())
                .map(sesion -> {
                    AccesoWeb.iniciarSesion(http, sesion.getId());
                    return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(sesion);
                })
                .orElse(ResponseEntity.status(HttpStatus.UNAUTHORIZED).build());
    }

    @GetMapping("/sesion")
    public ResponseEntity<SesionResponse> sesion(HttpServletRequest request) {
        return authService.sesion(AccesoWeb.actor(request).id())
                .map(perfil -> ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(perfil))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED).build());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> cerrarSesion(HttpServletRequest request) {
        AccesoWeb.cerrarSesion(request);
        return ResponseEntity.noContent().build();
    }

    // Cualquier persona puede crear su cuenta; siempre queda con el rol CLIENTE
    @PostMapping("/registro")
    public ResponseEntity<?> registrar(@RequestBody RegistroRequest request, HttpServletRequest http) {
        try {
            SesionResponse sesion = registroService.registrar(request);
            AccesoWeb.iniciarSesion(http, sesion.getId());
            return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore()).body(sesion);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", e.getMessage()));
        }
    }

}
