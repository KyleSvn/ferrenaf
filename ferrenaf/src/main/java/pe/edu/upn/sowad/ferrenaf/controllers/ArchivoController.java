package pe.edu.upn.sowad.ferrenaf.controllers;

import java.io.IOException;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import pe.edu.upn.sowad.ferrenaf.services.AccesoRegistros;
import pe.edu.upn.sowad.ferrenaf.services.ArchivoService;

@RestController
@RequestMapping("/archivos")
@CrossOrigin(origins = "http://localhost:4200")
public class ArchivoController {

    @Autowired
    private ArchivoService service;

    @Autowired
    private AccesoRegistros acceso;

    // Recibe el archivo y devuelve la direccion con la que luego se puede abrir
    @PostMapping
    public ResponseEntity<Map<String, String>> subir(@RequestParam("archivo") MultipartFile archivo) {
        try {
            String nombre = service.guardar(archivo);
            acceso.registrarArchivo(nombre);
            return ResponseEntity.ok(Map.of("url", "/archivos/" + nombre, "nombre", nombre));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "No se pudo guardar el archivo"));
        }
    }

    // Muestra o descarga el archivo guardado
    @GetMapping("/{nombre}")
    public ResponseEntity<Resource> ver(@PathVariable String nombre) {
        if (!acceso.puedeAbrirArchivo(nombre)) {
            return ResponseEntity.notFound().build();
        }
        return service.cargar(nombre)
                .map(recurso -> ResponseEntity.ok()
                        .cacheControl(org.springframework.http.CacheControl.noStore())
                        .header("X-Content-Type-Options", "nosniff")
                        .contentType(MediaTypeFactory.getMediaType(recurso).orElse(MediaType.APPLICATION_OCTET_STREAM))
                        .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline().filename(nombre).build().toString())
                        .body(recurso))
                .orElse(ResponseEntity.notFound().build());
    }

}
