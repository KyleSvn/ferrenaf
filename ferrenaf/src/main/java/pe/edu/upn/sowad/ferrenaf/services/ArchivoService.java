package pe.edu.upn.sowad.ferrenaf.services;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ArchivoService {

    // Solo se aceptan estos tipos (no se permiten html, svg ni ejecutables)
    private static final Set<String> EXTENSIONES = Set.of(
            "jpg", "jpeg", "png", "gif", "webp",
            "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt");

    private final Path carpeta;

    // Los archivos se guardan en la carpeta "uploads" junto al backend (se puede cambiar con app.uploads.dir)
    public ArchivoService(@Value("${app.uploads.dir:uploads}") String directorio) throws IOException {
        this.carpeta = Paths.get(directorio).toAbsolutePath().normalize();
        Files.createDirectories(this.carpeta);
    }

    public String guardar(MultipartFile archivo) throws IOException {
        if (archivo == null || archivo.isEmpty()) {
            throw new IllegalArgumentException("El archivo está vacío");
        }
        String original = archivo.getOriginalFilename() == null ? "" : archivo.getOriginalFilename();
        int punto = original.lastIndexOf('.');
        String extension = punto >= 0 ? original.substring(punto + 1).toLowerCase() : "";
        if (!EXTENSIONES.contains(extension)) {
            throw new IllegalArgumentException("Tipo de archivo no permitido");
        }
        // Se guarda con un nombre generado para evitar repetidos y nombres peligrosos
        String nombre = UUID.randomUUID() + "." + extension;
        try (InputStream entrada = archivo.getInputStream()) {
            Files.copy(entrada, carpeta.resolve(nombre), StandardCopyOption.REPLACE_EXISTING);
        }
        return nombre;
    }

    public Optional<Resource> cargar(String nombre) {
        try {
            Path ruta = carpeta.resolve(nombre).normalize();
            if (!ruta.startsWith(carpeta) || !Files.isRegularFile(ruta)) {
                return Optional.empty();
            }
            return Optional.of(new UrlResource(ruta.toUri()));
        } catch (MalformedURLException | InvalidPathException e) {
            return Optional.empty();
        }
    }

}
