package com.palmera_junior.gestion_compras.rrhh.service;

import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.palmera_junior.gestion_compras.rrhh.entity.GrupoAdjuntoEmpleado;
import com.palmera_junior.gestion_compras.rrhh.entity.Herramienta;
import com.palmera_junior.gestion_compras.rrhh.entity.TipoAdjuntoEmpleado;
import com.palmera_junior.gestion_compras.rrhh.repository.CargoRepository;
import com.palmera_junior.gestion_compras.rrhh.repository.HerramientaRepository;
import com.palmera_junior.gestion_compras.rrhh.repository.TipoAdjuntoEmpleadoRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ConfiguracionCargoService {

    private static final Set<GrupoAdjuntoEmpleado> GRUPOS_CONFIGURABLES = Set.of(
            GrupoAdjuntoEmpleado.INGRESO,
            GrupoAdjuntoEmpleado.VEHICULO,
            GrupoAdjuntoEmpleado.AFILIACIONES,
            GrupoAdjuntoEmpleado.EVALUACIONES);

    private final JdbcTemplate jdbcTemplate;
    private final CargoRepository cargoRepository;
    private final TipoAdjuntoEmpleadoRepository tipoAdjuntoRepository;
    private final HerramientaRepository herramientaRepository;

    @Transactional(readOnly = true)
    public List<TipoAdjuntoEmpleado> listarConceptosConfigurables() {
        return tipoAdjuntoRepository.findAllByActivoTrueOrderByOrdenAsc().stream()
                .filter(tipo -> GRUPOS_CONFIGURABLES.contains(tipo.getGrupo()))
                .filter(tipo -> !"3.8".equals(tipo.getCodigo()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TipoAdjuntoEmpleado> listarConceptosAdministrables() {
        return tipoAdjuntoRepository.findAll().stream()
                .filter(tipo -> GRUPOS_CONFIGURABLES.contains(tipo.getGrupo()))
                .filter(tipo -> !"3.8".equals(tipo.getCodigo()))
                .sorted(Comparator.comparingInt(TipoAdjuntoEmpleado::getOrden))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Integer> listarIdsConceptos(Integer cargoId) {
        validarCargo(cargoId);
        return jdbcTemplate.queryForList("""
                SELECT id_tipo_adjunto_empleado
                FROM rrhh.cargo_tipo_adjunto
                WHERE id_cargo = ?
                ORDER BY id_tipo_adjunto_empleado
                """, Integer.class, cargoId);
    }

    @Transactional(readOnly = true)
    public List<TipoAdjuntoEmpleado> listarConceptos(
            Integer cargoId, Set<GrupoAdjuntoEmpleado> grupos) {
        List<Integer> ids = listarIdsConceptos(cargoId);
        if (ids.isEmpty()) {
            return List.of();
        }
        return tipoAdjuntoRepository.findAllById(ids).stream()
                .filter(TipoAdjuntoEmpleado::isActivo)
                .filter(tipo -> GRUPOS_CONFIGURABLES.contains(tipo.getGrupo()))
                .filter(tipo -> !"3.8".equals(tipo.getCodigo()))
                .filter(tipo -> grupos == null || grupos.contains(tipo.getGrupo()))
                .sorted(Comparator.comparingInt(TipoAdjuntoEmpleado::getOrden))
                .toList();
    }

    @Transactional
    public void guardarConceptos(Integer cargoId, Collection<Integer> idsConceptos) {
        validarCargo(cargoId);
        List<Integer> ids = normalizarIds(idsConceptos, "concepto");
        List<TipoAdjuntoEmpleado> conceptos = tipoAdjuntoRepository.findAllById(ids);
        if (conceptos.size() != ids.size()
                || conceptos.stream().anyMatch(tipo -> !tipo.isActivo()
                        || !GRUPOS_CONFIGURABLES.contains(tipo.getGrupo())
                        || "3.8".equals(tipo.getCodigo()))) {
            throw new IllegalArgumentException(
                    "Selecciona únicamente conceptos activos que se puedan asignar a cargos");
        }
        jdbcTemplate.update("DELETE FROM rrhh.cargo_tipo_adjunto WHERE id_cargo = ?", cargoId);
        jdbcTemplate.batchUpdate("""
                INSERT INTO rrhh.cargo_tipo_adjunto
                    (id_cargo, id_tipo_adjunto_empleado)
                VALUES (?, ?)
                """, ids, ids.size(), (statement, id) -> {
                    statement.setInt(1, cargoId);
                    statement.setInt(2, id);
                });
    }

    @Transactional(readOnly = true)
    public List<Integer> listarIdsHerramientas(Integer cargoId) {
        validarCargo(cargoId);
        return jdbcTemplate.queryForList("""
                SELECT id_herramienta
                FROM rrhh.cargo_herramienta
                WHERE id_cargo = ?
                ORDER BY id_herramienta
                """, Integer.class, cargoId);
    }

    @Transactional(readOnly = true)
    public List<Herramienta> listarHerramientas(Integer cargoId) {
        List<Integer> ids = listarIdsHerramientas(cargoId);
        if (ids.isEmpty()) {
            return List.of();
        }
        return herramientaRepository.findAllById(ids).stream()
                .filter(Herramienta::isActiva)
                .sorted(Comparator.comparing(Herramienta::getNombre,
                        String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    @Transactional
    public void guardarHerramientas(Integer cargoId, Collection<Integer> idsHerramientas) {
        validarCargo(cargoId);
        List<Integer> ids = normalizarIds(idsHerramientas, "asignación");
        List<Herramienta> herramientas = herramientaRepository.findAllById(ids);
        if (herramientas.size() != ids.size()
                || herramientas.stream().anyMatch(herramienta -> !herramienta.isActiva())) {
            throw new IllegalArgumentException(
                    "Selecciona únicamente asignaciones activas");
        }
        jdbcTemplate.update("DELETE FROM rrhh.cargo_herramienta WHERE id_cargo = ?", cargoId);
        jdbcTemplate.batchUpdate("""
                INSERT INTO rrhh.cargo_herramienta (id_cargo, id_herramienta)
                VALUES (?, ?)
                """, ids, ids.size(), (statement, id) -> {
                    statement.setInt(1, cargoId);
                    statement.setInt(2, id);
                });
    }

    private void validarCargo(Integer cargoId) {
        if (cargoId == null) {
            throw new IllegalArgumentException("Selecciona un cargo");
        }
        cargoRepository.findByIdAndActivoTrue(cargoId)
                .orElseThrow(() -> new IllegalArgumentException("El cargo no está activo"));
    }

    private static List<Integer> normalizarIds(
            Collection<Integer> ids, String nombreElemento) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        if (ids.stream().anyMatch(id -> id == null || id < 1)) {
            throw new IllegalArgumentException(
                    "La selección de " + nombreElemento + " contiene un identificador inválido");
        }
        return ids.stream().distinct().toList();
    }
}
