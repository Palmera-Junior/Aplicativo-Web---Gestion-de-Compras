package com.palmera_junior.gestion_compras.rrhh.entity;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "contrato_concepto", schema = "rrhh",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_contrato_concepto",
                columnNames = {"id_contrato_empleado", "id_concepto"}))
@Getter
@Setter
@NoArgsConstructor
public class ContratoConcepto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_contrato_concepto")
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_contrato_empleado", nullable = false)
    private ContratoEmpleado contrato;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_concepto", nullable = false)
    private Concepto concepto;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal valor;
}
