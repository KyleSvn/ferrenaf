package pe.edu.upn.sowad.ferrenaf.services;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import pe.edu.upn.sowad.ferrenaf.models.CotizacionModel;
import pe.edu.upn.sowad.ferrenaf.models.VisitaTecnicaModel;
import pe.edu.upn.sowad.ferrenaf.repositories.ICotizacionRepository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.withSettings;

class ReglasOperativasTest {
    @Test
    void calculaLosImportesConDecimalesYDescartaElTotalRecibido() {
        var servicio = new CotizacionService();
        servicio.repository = mock(ICotizacionRepository.class, withSettings().mockMaker("mock-maker-proxy"));
        when(servicio.repository.save(any(CotizacionModel.class))).thenAnswer(invocation -> invocation.getArgument(0));

        CotizacionModel cotizacion = new CotizacionModel();
        cotizacion.setCostoBaseTotal(new BigDecimal("100"));
        cotizacion.setPorcentajeMargen(new BigDecimal("10"));
        cotizacion.setPorcentajeIgv(new BigDecimal("18"));
        cotizacion.setPrecioFinal(new BigDecimal("1.00"));

        var resultado = servicio.guardar(cotizacion);
        assertEquals(new BigDecimal("10.00"), resultado.getMontoMargen());
        assertEquals(new BigDecimal("19.80"), resultado.getMontoIgv());
        assertEquals(new BigDecimal("129.80"), resultado.getPrecioFinal());
    }

    @Test
    void rechazaCostoNegativoAntesDeGuardar() {
        var cotizacion = new CotizacionModel();
        cotizacion.setCostoBaseTotal(new BigDecimal("-0.01"));

        var error = assertThrows(ResponseStatusException.class, () -> new CotizacionService().guardar(cotizacion));
        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
    }

    @Test
    void exigeAmbosCamposParaUnaVisitaProgramada() {
        var servicio = new VisitaTecnicaService();
        var visita = new VisitaTecnicaModel();
        visita.setEstado("PROGRAMADA");
        visita.setFechaProgramada(LocalDate.now().plusDays(1));

        var sinHora = assertThrows(ResponseStatusException.class, () -> servicio.guardar(visita));
        assertEquals(HttpStatus.BAD_REQUEST, sinHora.getStatusCode());

        visita.setFechaProgramada(null);
        visita.setHoraProgramada(LocalTime.NOON);
        var sinFecha = assertThrows(ResponseStatusException.class, () -> servicio.guardar(visita));
        assertEquals(HttpStatus.BAD_REQUEST, sinFecha.getStatusCode());
    }
}
