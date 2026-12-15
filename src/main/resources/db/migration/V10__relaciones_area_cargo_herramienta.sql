CREATE TABLE IF NOT EXISTS rrhh.area_cargo (
    id_area INTEGER NOT NULL,
    id_cargo INTEGER NOT NULL,
    CONSTRAINT pk_area_cargo PRIMARY KEY (id_area, id_cargo),
    CONSTRAINT fk_area_cargo_area FOREIGN KEY (id_area)
        REFERENCES rrhh.area (id_area) ON DELETE CASCADE,
    CONSTRAINT fk_area_cargo_cargo FOREIGN KEY (id_cargo)
        REFERENCES rrhh.cargo (id_cargo) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_area_cargo_cargo
    ON rrhh.area_cargo (id_cargo, id_area);

INSERT INTO rrhh.area_cargo (id_area, id_cargo)
SELECT DISTINCT id_area, id_cargo
FROM rrhh.contrato_empleado
WHERE id_area IS NOT NULL AND id_cargo IS NOT NULL
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS rrhh.cargo_tipo_adjunto (
    id_cargo INTEGER NOT NULL,
    id_tipo_adjunto_empleado INTEGER NOT NULL,
    CONSTRAINT pk_cargo_tipo_adjunto PRIMARY KEY (id_cargo, id_tipo_adjunto_empleado),
    CONSTRAINT fk_cargo_tipo_adjunto_cargo FOREIGN KEY (id_cargo)
        REFERENCES rrhh.cargo (id_cargo) ON DELETE CASCADE,
    CONSTRAINT fk_cargo_tipo_adjunto_tipo FOREIGN KEY (id_tipo_adjunto_empleado)
        REFERENCES rrhh.tipo_adjunto_empleado (id_tipo_adjunto_empleado) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_cargo_tipo_adjunto_tipo
    ON rrhh.cargo_tipo_adjunto (id_tipo_adjunto_empleado);

CREATE TABLE IF NOT EXISTS rrhh.cargo_herramienta (
    id_cargo INTEGER NOT NULL,
    id_herramienta INTEGER NOT NULL,
    CONSTRAINT pk_cargo_herramienta PRIMARY KEY (id_cargo, id_herramienta),
    CONSTRAINT fk_cargo_herramienta_cargo FOREIGN KEY (id_cargo)
        REFERENCES rrhh.cargo (id_cargo) ON DELETE CASCADE,
    CONSTRAINT fk_cargo_herramienta_herramienta FOREIGN KEY (id_herramienta)
        REFERENCES rrhh.herramienta (id_herramienta) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_cargo_herramienta_herramienta
    ON rrhh.cargo_herramienta (id_herramienta, id_cargo);

ALTER TABLE rrhh.contrato_empleado
    ALTER COLUMN fecha_ingreso DROP NOT NULL,
    ALTER COLUMN salario_basico DROP NOT NULL;

DO $$
BEGIN
    IF to_regclass('rrhh.area_cargo_tipo_adjunto') IS NOT NULL THEN
        INSERT INTO rrhh.cargo_tipo_adjunto (id_cargo, id_tipo_adjunto_empleado)
        SELECT DISTINCT id_cargo, id_tipo_adjunto_empleado
        FROM rrhh.area_cargo_tipo_adjunto
        ON CONFLICT DO NOTHING;
    END IF;

    IF to_regclass('rrhh.area_cargo_herramienta') IS NOT NULL THEN
        INSERT INTO rrhh.cargo_herramienta (id_cargo, id_herramienta)
        SELECT DISTINCT id_cargo, id_herramienta
        FROM rrhh.area_cargo_herramienta
        ON CONFLICT DO NOTHING;
    END IF;

    IF to_regclass('rrhh.empleado_registro_area_cargo') IS NOT NULL THEN
        INSERT INTO rrhh.contrato_empleado (
            id_empleado, id_area, id_cargo, estado
        )
        SELECT seleccion.id_empleado, seleccion.id_area, seleccion.id_cargo, 'BORRADOR'
        FROM rrhh.empleado_registro_area_cargo seleccion
        JOIN core.empleado empleado
            ON empleado.id_empleado = seleccion.id_empleado
        WHERE empleado.estado IN ('REGISTRO_INICIAL', 'PROCESO_CONTRATACION')
          AND NOT EXISTS (
            SELECT 1
            FROM rrhh.contrato_empleado contrato
            WHERE contrato.id_empleado = seleccion.id_empleado
              AND contrato.estado = 'BORRADOR'
        )
        ON CONFLICT DO NOTHING;
    END IF;
END;
$$;

DROP TABLE IF EXISTS rrhh.area_cargo_tipo_adjunto;
DROP TABLE IF EXISTS rrhh.area_cargo_herramienta;
DROP TABLE IF EXISTS rrhh.empleado_registro_area_cargo;

SELECT setval(
    pg_get_serial_sequence('rrhh.area', 'id_area'),
    COALESCE((SELECT MAX(id_area) FROM rrhh.area), 1),
    EXISTS (SELECT 1 FROM rrhh.area)
);

SELECT setval(
    pg_get_serial_sequence('rrhh.cargo', 'id_cargo'),
    COALESCE((SELECT MAX(id_cargo) FROM rrhh.cargo), 1),
    EXISTS (SELECT 1 FROM rrhh.cargo)
);
