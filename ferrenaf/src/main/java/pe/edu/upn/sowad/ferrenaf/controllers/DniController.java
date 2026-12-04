package pe.edu.upn.sowad.ferrenaf.controllers;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.time.Duration;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

@RestController
@CrossOrigin(origins = "http://localhost:4200")
public class DniController {
    private final RestClient api;
    private final String token;
    private final boolean demo;
    private long windowStarted = System.nanoTime();
    private int attempts;

    public DniController(@Value("${ferrenaf.dni.token:}") String token,
            @Value("${ferrenaf.dni.demo:false}") boolean demo) {
        this.token = token.trim();
        this.demo = demo;
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(4));
        this.api = RestClient.builder()
                .baseUrl("https://api.apiperu.pe")
                .requestFactory(factory)
                .build();
    }

    @PostMapping("/auth/consulta-dni")
    public ResponseEntity<?> consultar(@RequestBody Consulta consulta, HttpServletRequest request) {
        // El registro de esta instalación es local. No publicar una búsqueda abierta por DNI.
        if (!esLocal(request.getRemoteAddr())) {
            return error(HttpStatus.FORBIDDEN, "La consulta de DNI está disponible solo en la demo local.");
        }
        if (!consulta.autorizado() || consulta.dni() == null || !consulta.dni().matches("[0-9]{8}")) {
            return error(HttpStatus.BAD_REQUEST, "Ingresa tu DNI de 8 dígitos y autoriza la consulta.");
        }
        if (demo) {
            return "00000000".equals(consulta.dni())
                    ? respuesta(new Datos("Persona", "Ficticia"))
                    : error(HttpStatus.NOT_FOUND, "En la demo, usa 00000000 o completa tus datos a mano.");
        }
        return consultarProveedor("dni", consulta.dni(), "DNI", data -> {
            String apellidos = Stream.of(data.apellido_paterno(), data.apellido_materno())
                    .filter(value -> value != null && !value.isBlank())
                    .map(String::trim)
                    .collect(Collectors.joining(" "));
            if (data.nombres() == null || data.nombres().isBlank() || apellidos.isBlank()) {
                return error(HttpStatus.NOT_FOUND, "La consulta no devolvió nombres y apellidos completos.");
            }
            return respuesta(new Datos(data.nombres().trim(), apellidos));
        });
    }

    @PostMapping("/auth/consulta-ruc")
    public ResponseEntity<?> consultarRuc(@RequestBody ConsultaRuc consulta, HttpServletRequest request) {
        if (!esLocal(request.getRemoteAddr())) {
            return error(HttpStatus.FORBIDDEN, "La consulta de RUC está disponible solo en la demo local.");
        }
        if (!consulta.autorizado() || consulta.ruc() == null || !consulta.ruc().matches("[0-9]{11}")) {
            return error(HttpStatus.BAD_REQUEST, "Ingresa un RUC de 11 dígitos y autoriza la consulta.");
        }
        if (demo) {
            return "00000000000".equals(consulta.ruc())
                    ? respuesta(new DatosRuc("Empresa Ficticia"))
                    : error(HttpStatus.NOT_FOUND, "En la demo, usa 00000000000 o completa la razón social a mano.");
        }
        return consultarProveedor("ruc", consulta.ruc(), "RUC", data -> {
            String razonSocial = data.nombre_o_razon_social();
            if (razonSocial == null || razonSocial.isBlank()) {
                return error(HttpStatus.NOT_FOUND, "La consulta no devolvió la razón social.");
            }
            return respuesta(new DatosRuc(razonSocial.trim()));
        });
    }

    private ResponseEntity<?> consultarProveedor(String campo, String numero, String documento,
            Function<ProveedorDatos, ResponseEntity<?>> mapear) {
        if (token.isBlank()) {
            return error(HttpStatus.SERVICE_UNAVAILABLE, "La consulta de " + documento + " aún no está habilitada.");
        }
        if (!admitirConsulta()) {
            return error(HttpStatus.TOO_MANY_REQUESTS, "Se alcanzó el límite temporal de consultas.");
        }

        try {
            var result = api.post().uri("/" + campo)
                    .contentType(MediaType.APPLICATION_JSON)
                    .headers(headers -> headers.setBearerAuth(token))
                    .body(Map.of(campo, numero))
                    .retrieve()
                    .body(ProveedorRespuesta.class);
            if (result == null || !result.success() || result.data() == null) {
                return error(HttpStatus.NOT_FOUND, "No pudimos obtener los datos del " + documento + ".");
            }
            return mapear.apply(result.data());
        } catch (RestClientResponseException e) {
            if (e.getStatusCode().value() == 429) {
                return error(HttpStatus.TOO_MANY_REQUESTS, "El proveedor alcanzó su límite de consultas.");
            }
            if (e.getStatusCode().value() == 404) {
                return error(HttpStatus.NOT_FOUND, "No pudimos obtener los datos del " + documento + ".");
            }
            return error(HttpStatus.BAD_GATEWAY, "El proveedor no pudo completar la consulta.");
        } catch (RestClientException e) {
            return error(HttpStatus.BAD_GATEWAY, "El servicio de " + documento + " no está disponible en este momento.");
        }
    }

    private static boolean esLocal(String address) {
        try {
            return InetAddress.getByName(address).isLoopbackAddress();
        } catch (UnknownHostException e) {
            return false;
        }
    }

    private synchronized boolean admitirConsulta() {
        long now = System.nanoTime();
        if (now - windowStarted >= Duration.ofMinutes(1).toNanos()) {
            windowStarted = now;
            attempts = 0;
        }
        if (attempts >= 6) {
            return false;
        }
        attempts++;
        return true;
    }

    private static <T> ResponseEntity<T> respuesta(T datos) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(datos);
    }

    private static ResponseEntity<Map<String, String>> error(HttpStatus status, String mensaje) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore()).body(Map.of("error", mensaje));
    }

    public record Consulta(String dni, boolean autorizado) {}
    public record Datos(String nombres, String apellidos) {}
    public record ConsultaRuc(String ruc, boolean autorizado) {}
    public record DatosRuc(String razonSocial) {}
    private record ProveedorRespuesta(boolean success, ProveedorDatos data) {}
    private record ProveedorDatos(String nombres, String apellido_paterno, String apellido_materno, String nombre_o_razon_social) {}
}
