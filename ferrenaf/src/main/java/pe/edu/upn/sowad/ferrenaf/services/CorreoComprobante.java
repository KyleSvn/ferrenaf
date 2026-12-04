package pe.edu.upn.sowad.ferrenaf.services;

import java.time.format.DateTimeFormatter;

import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import pe.edu.upn.sowad.ferrenaf.models.PagoCotizacionModel.Resumen;

@Service
public class CorreoComprobante {
    private final ObjectProvider<JavaMailSender> smtp;
    private final String remitente;

    public CorreoComprobante(ObjectProvider<JavaMailSender> smtp,
            @Value("${ferrenaf.correo.remitente:${spring.mail.username:}}") String remitente) {
        this.smtp = smtp;
        this.remitente = remitente;
    }

    public void enviar(Long cotizacion, Resumen pago, String correo) {
        String destino = correo == null ? "" : correo.trim();
        validarDestino(destino);
        var emisor = smtp.getIfAvailable();
        if (emisor == null || remitente.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "El pago sigue confirmado. Falta configurar el servicio de correo de Ferreñaf.");
        }
        var mensaje = new SimpleMailMessage();
        mensaje.setFrom(remitente);
        mensaje.setTo(destino);
        mensaje.setSubject("Ferreñaf | Comprobante de pago demo #" + cotizacion);
        mensaje.setText("""
                Ferreñaf
                Comprobante de pago

                Cotización: #%d
                Importe: S/ %s (%s)
                Estado: Pago confirmado
                Confirmado: %s (hora de Perú)

                Documento de demostración sin validez tributaria. No se realizó un cobro real.
                """.formatted(cotizacion, pago.monto().toPlainString(), pago.moneda(),
                        pago.fechaConfirmacion().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"))));
        try {
            emisor.send(mensaje);
        } catch (MailException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "El pago sigue confirmado. El servicio de correo no aceptó el comprobante.");
        }
    }

    private static void validarDestino(String destino) {
        try {
            if (destino.length() > 254 || !destino.matches("[^\\s@,;<>]+@[^\\s@,;<>]+\\.[^\\s@,;<>]+")) {
                throw new AddressException();
            }
            new InternetAddress(destino, true).validate();
        } catch (AddressException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ingresa un correo electrónico válido.");
        }
    }
}
