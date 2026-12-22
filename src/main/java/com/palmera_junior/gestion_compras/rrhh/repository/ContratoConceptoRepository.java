package com.palmera_junior.gestion_compras.rrhh.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.palmera_junior.gestion_compras.rrhh.entity.ContratoConcepto;

public interface ContratoConceptoRepository extends JpaRepository<ContratoConcepto, Integer> {
    List<ContratoConcepto> findByContratoIdContratoEmpleadoOrderByConceptoNombreAsc(
            Integer idContratoEmpleado);
    void deleteByContratoIdContratoEmpleado(Integer idContratoEmpleado);
}
