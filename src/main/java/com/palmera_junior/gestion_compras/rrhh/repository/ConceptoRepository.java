package com.palmera_junior.gestion_compras.rrhh.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.palmera_junior.gestion_compras.rrhh.entity.Concepto;

public interface ConceptoRepository extends JpaRepository<Concepto, Integer> {
    List<Concepto> findAllByOrderByNombreAsc();
    List<Concepto> findAllByActivoTrueOrderByNombreAsc();
    boolean existsByNombreIgnoreCase(String nombre);
    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Integer id);
}
