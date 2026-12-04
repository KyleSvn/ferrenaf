CREATE DATABASE IF NOT EXISTS bdferrenaf CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE bdferrenaf;

SET @ferrenaf_fk_checks = @@FOREIGN_KEY_CHECKS;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `categorias_recurso` (
  `id_categoria` bigint NOT NULL AUTO_INCREMENT,
  `estado` bit(1) DEFAULT NULL,
  `nombre` varchar(100) NOT NULL,
  `eliminado` bit(1) DEFAULT NULL,
  `fecha_eliminacion` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id_categoria`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `cotizaciones` (
  `id_cotizacion` bigint NOT NULL AUTO_INCREMENT,
  `costo_base_total` decimal(12,2) DEFAULT NULL,
  `estado` varchar(30) DEFAULT NULL,
  `fecha_generacion` datetime(6) DEFAULT NULL,
  `monto_igv` decimal(12,2) DEFAULT NULL,
  `monto_margen` decimal(12,2) DEFAULT NULL,
  `porcentaje_igv` decimal(5,2) DEFAULT NULL,
  `porcentaje_margen` decimal(5,2) DEFAULT NULL,
  `precio_final` decimal(12,2) DEFAULT NULL,
  `url_pdf_generado` varchar(500) DEFAULT NULL,
  `id_admin_aprobador` bigint DEFAULT NULL,
  `id_visita` bigint DEFAULT NULL,
  `eliminado` bit(1) DEFAULT NULL,
  `fecha_eliminacion` datetime(6) DEFAULT NULL,
  `id_solicitud` bigint NOT NULL,
  `id_cliente_aprobador` bigint DEFAULT NULL,
  `fecha_aprobacion` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id_cotizacion`),
  KEY `FKf0ifadndiye7gpnlspfiaqmnx` (`id_admin_aprobador`),
  KEY `FK1tfb4vmlquenal18uc94kdi0j` (`id_visita`),
  KEY `fk_cotizacion_solicitud` (`id_solicitud`),
  KEY `fk_cotizacion_cliente_aprobador` (`id_cliente_aprobador`),
  CONSTRAINT `FK1tfb4vmlquenal18uc94kdi0j` FOREIGN KEY (`id_visita`) REFERENCES `visitas_tecnicas` (`id_visita`),
  CONSTRAINT `fk_cotizacion_cliente_aprobador` FOREIGN KEY (`id_cliente_aprobador`) REFERENCES `usuarios` (`id_usuario`),
  CONSTRAINT `fk_cotizacion_solicitud` FOREIGN KEY (`id_solicitud`) REFERENCES `solicitudes` (`id_solicitud`),
  CONSTRAINT `FKf0ifadndiye7gpnlspfiaqmnx` FOREIGN KEY (`id_admin_aprobador`) REFERENCES `usuarios` (`id_usuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `pagos` (
  `id_pago` int NOT NULL,
  `monto` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id_pago`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `pagos_cotizacion` (
  `id_cotizacion` bigint NOT NULL,
  `monto` decimal(12,2) NOT NULL,
  `moneda` char(3) NOT NULL,
  `proveedor` varchar(24) NOT NULL,
  `estado` varchar(16) NOT NULL,
  `referencia` varchar(36) NOT NULL,
  `enlace_checkout` varchar(1000) DEFAULT NULL,
  `id_pago_proveedor` varchar(60) DEFAULT NULL,
  `fecha_confirmacion` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id_cotizacion`),
  UNIQUE KEY `uk_pago_cotizacion_referencia` (`referencia`),
  UNIQUE KEY `uk_pago_cotizacion_proveedor` (`proveedor`,`id_pago_proveedor`),
  CONSTRAINT `fk_pago_cotizacion` FOREIGN KEY (`id_cotizacion`) REFERENCES `cotizaciones` (`id_cotizacion`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `recursos` (
  `id_recurso` bigint NOT NULL AUTO_INCREMENT,
  `costo_unitario_ref` decimal(12,2) DEFAULT NULL,
  `estado` bit(1) DEFAULT NULL,
  `nombre` varchar(150) NOT NULL,
  `unidad_medida` varchar(30) DEFAULT NULL,
  `id_categoria` bigint NOT NULL,
  `eliminado` bit(1) DEFAULT NULL,
  `fecha_eliminacion` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id_recurso`),
  KEY `FK9nooqhj6d7cj50vcepxg7qmd6` (`id_categoria`),
  CONSTRAINT `FK9nooqhj6d7cj50vcepxg7qmd6` FOREIGN KEY (`id_categoria`) REFERENCES `categorias_recurso` (`id_categoria`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `roles` (
  `id_rol` bigint NOT NULL AUTO_INCREMENT,
  `estado` bit(1) DEFAULT NULL,
  `nombre` varchar(50) NOT NULL,
  `eliminado` bit(1) DEFAULT NULL,
  `fecha_eliminacion` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id_rol`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `solicitudes` (
  `id_solicitud` bigint NOT NULL AUTO_INCREMENT,
  `descripcion_servicio` varchar(1000) DEFAULT NULL,
  `direccion_servicio` varchar(255) DEFAULT NULL,
  `estado` varchar(30) DEFAULT NULL,
  `fecha_registro` datetime(6) DEFAULT NULL,
  `observaciones_area` varchar(1000) DEFAULT NULL,
  `id_cliente` bigint NOT NULL,
  `eliminado` bit(1) DEFAULT NULL,
  `fecha_eliminacion` datetime(6) DEFAULT NULL,
  `latitud` double DEFAULT NULL,
  `longitud` double DEFAULT NULL,
  `telefono_contacto` varchar(20) DEFAULT NULL,
  `fecha_pago_prueba` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id_solicitud`),
  KEY `FKppvlwnie5upfpp8rbeig4ym86` (`id_cliente`),
  CONSTRAINT `FKppvlwnie5upfpp8rbeig4ym86` FOREIGN KEY (`id_cliente`) REFERENCES `usuarios` (`id_usuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `solicitudes_adjuntos` (
  `id_adjunto` bigint NOT NULL AUTO_INCREMENT,
  `tipo_archivo` varchar(50) DEFAULT NULL,
  `url_archivo` varchar(500) NOT NULL,
  `id_solicitud` bigint NOT NULL,
  `eliminado` bit(1) DEFAULT NULL,
  `fecha_eliminacion` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id_adjunto`),
  KEY `FKrsr2r310yb9prta9y3qm5ru0w` (`id_solicitud`),
  CONSTRAINT `FKrsr2r310yb9prta9y3qm5ru0w` FOREIGN KEY (`id_solicitud`) REFERENCES `solicitudes` (`id_solicitud`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `usuarios` (
  `id_usuario` bigint NOT NULL AUTO_INCREMENT,
  `apellidos` varchar(100) DEFAULT NULL,
  `correo` varchar(150) NOT NULL,
  `estado` bit(1) DEFAULT NULL,
  `nombres` varchar(100) DEFAULT NULL,
  `numero_documento` varchar(20) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `razon_social` varchar(150) DEFAULT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `tipo_documento` varchar(10) DEFAULT NULL,
  `id_rol` bigint NOT NULL,
  `eliminado` bit(1) DEFAULT NULL,
  `fecha_eliminacion` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `UKcdmw5hxlfj78uf4997i3qyyw5` (`correo`),
  UNIQUE KEY `UKph89tfqdvvq3lk8blay2gtc04` (`tipo_documento`,`numero_documento`),
  KEY `FK3kl77pehgupicftwfreqnjkll` (`id_rol`),
  CONSTRAINT `FK3kl77pehgupicftwfreqnjkll` FOREIGN KEY (`id_rol`) REFERENCES `roles` (`id_rol`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `visitas_evidencias` (
  `id_evidencia` bigint NOT NULL AUTO_INCREMENT,
  `url_foto` varchar(500) NOT NULL,
  `id_visita` bigint NOT NULL,
  `eliminado` bit(1) DEFAULT NULL,
  `fecha_eliminacion` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id_evidencia`),
  KEY `FKsa2ysk17w7hd9q0q79wu6acg2` (`id_visita`),
  CONSTRAINT `FKsa2ysk17w7hd9q0q79wu6acg2` FOREIGN KEY (`id_visita`) REFERENCES `visitas_tecnicas` (`id_visita`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `visitas_recursos` (
  `id_visita_recurso` bigint NOT NULL AUTO_INCREMENT,
  `cantidad` decimal(10,2) NOT NULL,
  `costo_unitario_aplicado` decimal(12,2) DEFAULT NULL,
  `id_recurso` bigint NOT NULL,
  `id_visita` bigint NOT NULL,
  `eliminado` bit(1) DEFAULT NULL,
  `fecha_eliminacion` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id_visita_recurso`),
  UNIQUE KEY `UK3207d4y5y64boky4g8rmoj0my` (`id_visita`,`id_recurso`),
  KEY `FKikgjposvquciudpl5th21lct3` (`id_recurso`),
  CONSTRAINT `FK48yxx7f2vgkh5gkfybot7jodc` FOREIGN KEY (`id_visita`) REFERENCES `visitas_tecnicas` (`id_visita`),
  CONSTRAINT `FKikgjposvquciudpl5th21lct3` FOREIGN KEY (`id_recurso`) REFERENCES `recursos` (`id_recurso`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `visitas_tecnicas` (
  `id_visita` bigint NOT NULL AUTO_INCREMENT,
  `estado` varchar(30) DEFAULT NULL,
  `fecha_programada` date DEFAULT NULL,
  `hora_programada` time DEFAULT NULL,
  `resultado_inspeccion` varchar(1000) DEFAULT NULL,
  `tiempo_estimado_horas` decimal(5,2) DEFAULT NULL,
  `id_solicitud` bigint NOT NULL,
  `id_tecnico` bigint NOT NULL,
  `eliminado` bit(1) DEFAULT NULL,
  `fecha_eliminacion` datetime(6) DEFAULT NULL,
  `id_cotizacion` bigint DEFAULT NULL,
  PRIMARY KEY (`id_visita`),
  KEY `FKkbwxb4v06gl3sb5a3xki22gao` (`id_solicitud`),
  KEY `FKpgkucbgnbg4k6pk5mmmrmlk6h` (`id_tecnico`),
  KEY `fk_visita_cotizacion` (`id_cotizacion`),
  CONSTRAINT `fk_visita_cotizacion` FOREIGN KEY (`id_cotizacion`) REFERENCES `cotizaciones` (`id_cotizacion`),
  CONSTRAINT `FKkbwxb4v06gl3sb5a3xki22gao` FOREIGN KEY (`id_solicitud`) REFERENCES `solicitudes` (`id_solicitud`),
  CONSTRAINT `FKpgkucbgnbg4k6pk5mmmrmlk6h` FOREIGN KEY (`id_tecnico`) REFERENCES `usuarios` (`id_usuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

SET FOREIGN_KEY_CHECKS = @ferrenaf_fk_checks;
