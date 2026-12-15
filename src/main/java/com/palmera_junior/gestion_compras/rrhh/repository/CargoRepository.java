package com.palmera_junior.gestion_compras.rrhh.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.palmera_junior.gestion_compras.rrhh.entity.Cargo;

public interface CargoRepository extends JpaRepository<Cargo, Integer> {

    java.util.Optional<Cargo> findByIdAndActivoTrue(Integer id);

    java.util.List<Cargo> findAllByActivoTrueOrderByNombreAsc();

    java.util.List<Cargo> findDistinctByAreas_IdAndActivoTrueOrderByNombreAsc(Integer areaId);

    boolean existsByIdAndAreas_Id(Integer cargoId, Integer areaId);

    boolean existsByCodigoIgnoreCase(String codigo);

    boolean existsByNombreIgnoreCase(String nombre);

    boolean existsByCodigoIgnoreCaseAndIdNot(String codigo, Integer id);

    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Integer id);
}
