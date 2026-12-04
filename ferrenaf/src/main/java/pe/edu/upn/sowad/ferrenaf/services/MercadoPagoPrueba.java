package pe.edu.upn.sowad.ferrenaf.services;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import pe.edu.upn.sowad.ferrenaf.models.PagoCotizacionModel;
import pe.edu.upn.sowad.ferrenaf.models.PagoCotizacionModel.Estado;

@Service
public class MercadoPagoPrueba {
    public static final String CORREO_PRUEBA = "test_payer@example.com";
    private final RestClient api;
    private final String token;
    private final String clavePublica;

    public MercadoPagoPrueba(
            @Value("${FERRENAF_CHECKOUT_API_TOKEN_PRUEBA:}") String token,
            @Value("${FERRENAF_CHECKOUT_API_PUBLIC_KEY_PRUEBA:}") String clavePublica) {
        this.token = token.trim();
        this.clavePublica = clavePublica.trim();
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(6));
        this.api = RestClient.builder().baseUrl("https://api.mercadopago.com")
                .requestFactory(factory).defaultHeaders(h -> h.setBearerAuth(this.token)).build();
    }

    public boolean disponible() {
        return !token.isBlank() && !clavePublica.isBlank();
    }

    public String clavePublica() {
        return clavePublica;
    }

    public String crearOrden(PagoCotizacionModel pago) {
        exigirCredenciales();
        String referencia = pago.referencia();
        String anterior = pago.ordenMercadoPago();
        try {
            var orden = api.post().uri("/v1/orders")
                    .header("X-Idempotency-Key", clave(referencia + ":formulario:" + anterior))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("type", "online", "processing_mode", "manual", "capture_mode", "automatic",
                            "external_reference", referencia, "total_amount", pago.monto().toPlainString(),
                            "payer", Map.of("email", CORREO_PRUEBA)))
                    .retrieve().body(Orden.class);
            return validarOrden(pago, orden).id();
        } catch (HttpClientErrorException.Conflict e) {
            return recuperarOrden(pago);
        } catch (RestClientException e) {
            throw error("No se pudo crear la orden. Verifica que las credenciales sean del entorno demo de Checkout API con Orders.");
        }
    }

    private String recuperarOrden(PagoCotizacionModel pago) {
        try {
            Instant ahora = Instant.now();
            var busqueda = api.get().uri(builder -> builder.path("/v1/orders")
                            .queryParam("external_reference", pago.referencia())
                            .queryParam("begin_date", ahora.minus(Duration.ofDays(29)).toString())
                            .queryParam("end_date", ahora.toString()).queryParam("limit", 50).build())
                    .retrieve().body(Busqueda.class);
            if (busqueda != null && busqueda.data() != null) {
                var ids = busqueda.data().stream().filter(MercadoPagoPrueba::esPrueba)
                        .filter(o -> !o.id().equals(pago.ordenMercadoPago()) && !rechazada(o.status()))
                        .map(Orden::id).distinct().toList();
                if (ids.size() == 1) return validarOrden(pago, consultar(ids.getFirst())).id();
            }
        } catch (RestClientException e) {
            throw error("No se pudo recuperar la orden.");
        }
        throw error("No se pudo identificar una única orden.");
    }

    public Estado verificar(PagoCotizacionModel pago) {
        exigirCredenciales();
        try {
            return estado(pago, consultar(pago.ordenMercadoPago()));
        } catch (HttpClientErrorException.NotFound e) {
            return Estado.RECHAZADO;
        } catch (RestClientException e) {
            throw error("No se pudo verificar la orden.");
        }
    }

    public Estado procesar(PagoCotizacionModel pago, Tarjeta tarjeta) {
        exigirCredenciales();
        if (!valida(tarjeta)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Revisa los datos de la tarjeta ficticia.");
        }

        String id = pago.ordenMercadoPago();
        try {
            var orden = consultar(id);
            Estado estado = estado(pago, orden);
            if (estado != Estado.PENDIENTE || !"created".equals(orden.status())) return estado;

            if (orden.transactions() == null || orden.transactions().payments() == null
                    || orden.transactions().payments().isEmpty()) {
                var metodo = Map.of("id", tarjeta.metodo(), "type", tarjeta.tipo(), "token", tarjeta.token(),
                        "installments", tarjeta.cuotas());
                api.post().uri("/v1/orders/{id}/transactions", id)
                        .header("X-Idempotency-Key", clave(id + ":tarjeta"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("payments", List.of(Map.of("amount", pago.monto().toPlainString(),
                                "payment_method", metodo))))
                        .retrieve().toBodilessEntity();
            }

            api.post().uri("/v1/orders/{id}/process", id)
                    .header("X-Idempotency-Key", clave(id + ":procesar"))
                    .retrieve().toBodilessEntity();
            return estado(pago, consultar(id));
        } catch (RestClientException e) {
            // La consulta posterior permite recuperar un resultado aunque se pierda la respuesta del POST.
            Estado posterior = verificar(pago);
            if (posterior != Estado.PENDIENTE) return posterior;
            throw error("No se pudo completar el intento. Consulta el estado antes de volver a pagar.");
        }
    }

    private Orden consultar(String id) {
        if (id == null || !id.matches("ORDTST[A-Z0-9]{10,54}")) {
            throw error("Mercado Pago no devolvió una orden del entorno demo.");
        }
        return api.get().uri("/v1/orders/{id}", id).retrieve().body(Orden.class);
    }

    private static boolean valida(Tarjeta tarjeta) {
        return tarjeta != null && tarjeta.token() != null && tarjeta.token().matches("[A-Za-z0-9_-]{10,200}")
                && tarjeta.metodo() != null && tarjeta.metodo().matches("[a-z0-9_]{1,35}")
                && ("credit_card".equals(tarjeta.tipo()) || "debit_card".equals(tarjeta.tipo()))
                && tarjeta.cuotas() != null && tarjeta.cuotas() >= 1 && tarjeta.cuotas() <= 48;
    }

    private static Orden validarOrden(PagoCotizacionModel pago, Orden orden) {
        if (!esPrueba(orden) || !pago.referencia().equals(orden.external_reference())
                || !"PER".equals(orden.country_code()) || (orden.currency() != null && !pago.moneda().equals(orden.currency()))
                || orden.total_amount() == null || pago.monto().compareTo(orden.total_amount()) != 0) {
            throw error("La orden no coincide con los datos de la cotización.");
        }
        return orden;
    }

    private static boolean esPrueba(Orden orden) {
        return orden != null && orden.id() != null && orden.id().matches("ORDTST[A-Z0-9]{10,54}")
                && !Boolean.TRUE.equals(orden.live_mode());
    }

    private static boolean rechazada(String estado) {
        return Set.of("failed", "canceled", "expired").contains(Objects.toString(estado, ""));
    }

    static Estado estado(PagoCotizacionModel pago, Orden orden) {
        validarOrden(pago, orden);
        if (!orden.id().equals(pago.ordenMercadoPago())) throw error("La orden no coincide con el intento registrado.");
        if ("processed".equals(orden.status()) && "accredited".equals(orden.status_detail())
                && orden.total_paid_amount() != null && pago.monto().compareTo(orden.total_paid_amount()) == 0) {
            return Estado.PAGADO;
        }
        return rechazada(orden.status()) ? Estado.RECHAZADO : Estado.PENDIENTE;
    }

    private static String clave(String valor) {
        return UUID.nameUUIDFromBytes(valor.getBytes(StandardCharsets.UTF_8)).toString();
    }

    private void exigirCredenciales() {
        if (!disponible()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Faltan las credenciales del entorno demo de Checkout API.");
    }

    private static ResponseStatusException error(String mensaje) {
        return new ResponseStatusException(HttpStatus.BAD_GATEWAY, mensaje);
    }

    public record Tarjeta(String token, String metodo, String tipo, Integer cuotas) {}
    record Orden(String id, String external_reference, String country_code,
                 String currency, String status, String status_detail, BigDecimal total_amount,
                 BigDecimal total_paid_amount, Boolean live_mode, Transacciones transactions) {}
    private record Transacciones(List<Pago> payments) {}
    private record Pago(String id) {}
    private record Busqueda(List<Orden> data) {}
}
