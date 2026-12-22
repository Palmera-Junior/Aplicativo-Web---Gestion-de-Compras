CREATE TABLE IF NOT EXISTS rrhh.conceptos (
    id_concepto SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    tipo VARCHAR(20) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT chk_conceptos_tipo CHECK (tipo IN ('AUXILIO', 'BONIFICACION')),
    CONSTRAINT uq_conceptos_nombre UNIQUE (nombre)
);

CREATE TABLE IF NOT EXISTS rrhh.contrato_concepto (
    id_contrato_concepto SERIAL PRIMARY KEY,
    id_contrato_empleado INTEGER NOT NULL,
    id_concepto INTEGER NOT NULL,
    valor NUMERIC(15, 2) NOT NULL,
    CONSTRAINT fk_contrato_concepto_contrato FOREIGN KEY (id_contrato_empleado)
        REFERENCES rrhh.contrato_empleado (id_contrato_empleado) ON DELETE CASCADE,
    CONSTRAINT fk_contrato_concepto_concepto FOREIGN KEY (id_concepto)
        REFERENCES rrhh.conceptos (id_concepto) ON DELETE RESTRICT,
    CONSTRAINT uq_contrato_concepto UNIQUE (id_contrato_empleado, id_concepto),
    CONSTRAINT chk_contrato_concepto_valor CHECK (valor >= 0)
);

CREATE INDEX IF NOT EXISTS idx_contrato_concepto_contrato
    ON rrhh.contrato_concepto (id_contrato_empleado);
CREATE INDEX IF NOT EXISTS idx_contrato_concepto_concepto
    ON rrhh.contrato_concepto (id_concepto);

INSERT INTO rrhh.conceptos (nombre, tipo, activo)
SELECT 'Auxilio de transporte', 'AUXILIO', TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM rrhh.conceptos
    WHERE LOWER(nombre) = LOWER('Auxilio de transporte')
);

INSERT INTO rrhh.conceptos (nombre, tipo, activo)
SELECT 'Auxilio de rodamiento', 'AUXILIO', TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM rrhh.conceptos
    WHERE LOWER(nombre) = LOWER('Auxilio de rodamiento')
);

INSERT INTO rrhh.conceptos (nombre, tipo, activo)
SELECT 'Bonificación no salarial', 'BONIFICACION', TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM rrhh.conceptos
    WHERE LOWER(nombre) = LOWER('Bonificación no salarial')
);

INSERT INTO rrhh.contrato_concepto (id_contrato_empleado, id_concepto, valor)
SELECT c.id_contrato_empleado, k.id_concepto, c.auxilio_transporte_valor
FROM rrhh.contrato_empleado c
JOIN rrhh.conceptos k ON LOWER(k.nombre) = LOWER('Auxilio de transporte')
WHERE c.auxilio_transporte_aplica
  AND c.auxilio_transporte_valor IS NOT NULL
ON CONFLICT (id_contrato_empleado, id_concepto) DO UPDATE
SET valor = EXCLUDED.valor;

INSERT INTO rrhh.contrato_concepto (id_contrato_empleado, id_concepto, valor)
SELECT c.id_contrato_empleado, k.id_concepto, c.auxilio_rodamiento_valor
FROM rrhh.contrato_empleado c
JOIN rrhh.conceptos k ON LOWER(k.nombre) = LOWER('Auxilio de rodamiento')
WHERE c.auxilio_rodamiento_aplica
  AND c.auxilio_rodamiento_valor IS NOT NULL
ON CONFLICT (id_contrato_empleado, id_concepto) DO UPDATE
SET valor = EXCLUDED.valor;

INSERT INTO rrhh.contrato_concepto (id_contrato_empleado, id_concepto, valor)
SELECT c.id_contrato_empleado, k.id_concepto, c.bonificacion_no_salarial_valor
FROM rrhh.contrato_empleado c
JOIN rrhh.conceptos k ON LOWER(k.nombre) = LOWER('Bonificación no salarial')
WHERE c.bonificacion_no_salarial_aplica
  AND c.bonificacion_no_salarial_valor IS NOT NULL
ON CONFLICT (id_contrato_empleado, id_concepto) DO UPDATE
SET valor = EXCLUDED.valor;

ALTER TABLE rrhh.contrato_empleado
    DROP COLUMN IF EXISTS auxilio_transporte_aplica,
    DROP COLUMN IF EXISTS auxilio_transporte_valor,
    DROP COLUMN IF EXISTS auxilio_rodamiento_aplica,
    DROP COLUMN IF EXISTS auxilio_rodamiento_valor,
    DROP COLUMN IF EXISTS bonificacion_no_salarial_aplica,
    DROP COLUMN IF EXISTS bonificacion_no_salarial_valor;
