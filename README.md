# Ferreñaf

Proyecto universitario de gestión de servicios técnicos. El cliente crea una solicitud, revisa , aprueba su cotización y registra un pago local. El administrador programa la visita y el técnico asignado registra recursos, evidencias y el cierre.

## Requisitos

- JDK 25 o superior.
- Node.js 24.15 o superior dentro de la serie 24, con npm.
- MySQL 8 y acceso a una base local.

## Iniciar en Windows

1. Clona el repositorio y abre su carpeta en Visual Studio Code.
2. Ejecuta [database/schema.sql](database/schema.sql) en MySQL Workbench. El archivo crea la base y las tablas.
3. En una terminal de PowerShell, configura el usuario y la contraseña de MySQL y elige una contraseña independiente para las cuentas de demostración.

   ```powershell
   $env:FERRENAF_DB_USER = Read-Host 'Usuario de MySQL'
   $env:FERRENAF_DB_PASSWORD = [Net.NetworkCredential]::new('', (Read-Host 'Contraseña de MySQL' -AsSecureString)).Password
   $env:FERRENAF_DEMO_PASSWORD = [Net.NetworkCredential]::new('', (Read-Host 'Crea una contraseña para las cuentas de demostración' -AsSecureString)).Password
   cd ferrenaf
   .\mvnw.cmd spring-boot:run
   ```

4. En otra terminal, desde la raíz del repositorio, inicia Angular.

   ```powershell
   cd ferrenaf_01
   npm ci
   npm start
   ```

5. Abre [Ferreñaf en localhost](http://localhost:4200). Spring Boot escucha en `127.0.0.1:8083`.

Al iniciar con una tabla de usuarios vacía y `FERRENAF_DEMO_PASSWORD` configurada, Spring Boot crea estas tres cuentas con la contraseña que se elijan.

| Rol | Correo |
| --- | --- |
| Administrador | `admin@ferrenaf.test` |
| Técnico | `tecnico@ferrenaf.test` |
| Cliente | `cliente@ferrenaf.test` |

## Integraciones locales

El flujo funciona con el simulador local de pagos. El autocompletado de DNI y RUC, el formulario de Mercado Pago en modo de prueba y el correo de comprobantes requieren credenciales propias. Guárdalas en variables de entorno locales.

| Integración | Variables de entorno |
| --- | --- |
| Autocompletado | `FERRENAF_DNI_TOKEN` |
| Mercado Pago | `FERRENAF_CHECKOUT_API_PUBLIC_KEY_PRUEBA`, `FERRENAF_CHECKOUT_API_TOKEN_PRUEBA` |
| Correo de comprobantes | `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `FERRENAF_CORREO_REMITENTE` |

## Comprobaciones

Ejecuta `.\mvnw.cmd test` desde `ferrenaf` y `npm run build` desde `ferrenaf_01`.
