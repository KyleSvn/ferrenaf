package pe.edu.upn.sowad.ferrenaf.controllers;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pe.edu.upn.sowad.ferrenaf.models.PagoCotizacionModel.Estado;
import pe.edu.upn.sowad.ferrenaf.services.MercadoPagoPrueba.Tarjeta;
import pe.edu.upn.sowad.ferrenaf.services.CorreoComprobante;
import pe.edu.upn.sowad.ferrenaf.services.PagoPruebaService;
import pe.edu.upn.sowad.ferrenaf.services.PagoPruebaService.Intento;

@RestController
@RequestMapping("/cotizaciones/{id}/pago-prueba")
public class PagoPruebaController {
    private final PagoPruebaService pagos;
    private final CorreoComprobante correo;

    public PagoPruebaController(PagoPruebaService pagos, CorreoComprobante correo) {
        this.pagos = pagos;
        this.correo = correo;
    }

    @PostMapping("/iniciar")
    public ResponseEntity<Intento> iniciar(@PathVariable Long id) {
        return respuesta(pagos.iniciar(id));
    }

    @PostMapping("/simular")
    public ResponseEntity<Intento> simular(@PathVariable Long id, @RequestBody Simulacion solicitud) {
        return respuesta(pagos.simular(id, solicitud.resultado()));
    }

    @PostMapping("/procesar")
    public ResponseEntity<Intento> procesar(@PathVariable Long id, @RequestBody Tarjeta tarjeta) {
        return respuesta(pagos.procesar(id, tarjeta));
    }

    @PostMapping("/verificar")
    public ResponseEntity<Intento> verificar(@PathVariable Long id) {
        return respuesta(pagos.verificar(id));
    }

    @PostMapping("/comprobante")
    public ResponseEntity<Void> enviarComprobante(@PathVariable Long id, @RequestBody PeticionComprobante peticion) {
        correo.enviar(id, pagos.comprobante(id), peticion.correo());
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    private static ResponseEntity<Intento> respuesta(Intento intento) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(intento);
    }

    public record Simulacion(Estado resultado) {}
    public record PeticionComprobante(String correo) {}
}
