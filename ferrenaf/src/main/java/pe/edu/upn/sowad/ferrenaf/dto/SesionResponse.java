package pe.edu.upn.sowad.ferrenaf.dto;

public class SesionResponse {

    private Long id;
    private String nombre;
    private String correo;
    private String rol;
    private String telefono;

    public SesionResponse(Long id, String nombre, String correo, String rol, String telefono) {
        this.id = id;
        this.nombre = nombre;
        this.correo = correo;
        this.rol = rol;
        this.telefono = telefono;
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public String getCorreo() {
        return correo;
    }

    public String getTelefono() {
        return telefono;
    }

    public String getRol() {
        return rol;
    }

}
