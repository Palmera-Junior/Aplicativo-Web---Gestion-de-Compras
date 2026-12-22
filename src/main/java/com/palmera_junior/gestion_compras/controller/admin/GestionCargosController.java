package com.palmera_junior.gestion_compras.controller.admin;

import java.util.Comparator;
import java.util.List;
import java.util.Set;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import com.palmera_junior.gestion_compras.rrhh.entity.Area;
import com.palmera_junior.gestion_compras.rrhh.entity.Cargo;
import com.palmera_junior.gestion_compras.rrhh.entity.Concepto;
import com.palmera_junior.gestion_compras.rrhh.entity.GrupoAdjuntoEmpleado;
import com.palmera_junior.gestion_compras.rrhh.entity.Herramienta;
import com.palmera_junior.gestion_compras.rrhh.entity.TipoAdjuntoEmpleado;
import com.palmera_junior.gestion_compras.rrhh.repository.AreaRepository;
import com.palmera_junior.gestion_compras.rrhh.repository.CargoRepository;
import com.palmera_junior.gestion_compras.rrhh.repository.ConceptoRepository;
import com.palmera_junior.gestion_compras.rrhh.repository.HerramientaRepository;
import com.palmera_junior.gestion_compras.rrhh.repository.TipoAdjuntoEmpleadoRepository;
import com.palmera_junior.gestion_compras.rrhh.service.ConfiguracionCargoService;

import lombok.RequiredArgsConstructor;

@Controller
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('PERM_RRHH_GESTIONAR')")
public class GestionCargosController {

    private static final Set<String> VISTAS = Set.of(
            "areas", "cargos", "conceptos", "asignaciones", "auxilios-bonificaciones");
    private static final List<GrupoAdjuntoEmpleado> GRUPOS_CONCEPTOS = List.of(
            GrupoAdjuntoEmpleado.INGRESO,
            GrupoAdjuntoEmpleado.VEHICULO,
            GrupoAdjuntoEmpleado.AFILIACIONES,
            GrupoAdjuntoEmpleado.EVALUACIONES);

    private final AreaRepository areaRepository;
    private final CargoRepository cargoRepository;
    private final HerramientaRepository herramientaRepository;
    private final TipoAdjuntoEmpleadoRepository tipoAdjuntoRepository;
    private final ConceptoRepository conceptoRepository;
    private final ConfiguracionCargoService configuracionService;

    @GetMapping("/admin/catalogos/gestion-cargos")
    public String mostrar(
            @RequestParam(required = false, defaultValue = "cargos") String vista,
            @RequestParam(required = false) Integer cargoId,
            @RequestParam(required = false) Integer editarAreaId,
            @RequestParam(required = false) Integer editarCargoId,
            @RequestParam(required = false) Integer editarConceptoId,
            @RequestParam(required = false) Integer editarHerramientaId,
            @RequestParam(required = false) Integer nuevoConceptoId,
            @RequestParam(required = false) Integer nuevaHerramientaId,
            @RequestParam(required = false) Integer editarAuxilioBonificacionId,
            Model model) {
        String vistaActiva = VISTAS.contains(vista) ? vista : "cargos";
        List<Area> areas = areaRepository.findAll().stream()
                .sorted(Comparator.comparing(Area::getNombre,
                        String.CASE_INSENSITIVE_ORDER))
                .toList();
        List<Area> areasActivas = areas.stream().filter(Area::isActivo).toList();
        List<Cargo> cargos = cargoRepository.findAll().stream()
                .sorted(Comparator.comparing(Cargo::getNombre,
                        String.CASE_INSENSITIVE_ORDER))
                .toList();
        Cargo cargoSeleccionado = cargoId == null
                ? null : cargoRepository.findByIdAndActivoTrue(cargoId).orElse(null);

        model.addAttribute("catalogoActivo", "gestion-cargos");
        model.addAttribute("vistaGestionCargos", vistaActiva);
        model.addAttribute("areas", areas);
        model.addAttribute("areasActivas", areasActivas);
        model.addAttribute("cargos", cargos);
        model.addAttribute("cargosActivos", cargoRepository.findAllByActivoTrueOrderByNombreAsc());
        model.addAttribute("areaForm", editarAreaId == null
                ? new Area()
                : areaRepository.findById(editarAreaId).orElseGet(Area::new));
        Cargo cargoForm = editarCargoId == null
                ? new Cargo()
                : cargoRepository.findById(editarCargoId).orElseGet(Cargo::new);
        model.addAttribute("cargoForm", cargoForm);
        model.addAttribute("cargoFormAreaIds", cargoForm.getAreas().stream()
                .map(Area::getId)
                .collect(java.util.stream.Collectors.toSet()));
        List<TipoAdjuntoEmpleado> conceptosCatalogo =
                configuracionService.listarConceptosAdministrables();
        model.addAttribute("conceptosCatalogo", conceptosCatalogo);
        model.addAttribute("conceptoForm", editarConceptoId == null
                ? new TipoAdjuntoEmpleado()
                : tipoAdjuntoRepository.findById(editarConceptoId)
                        .filter(GestionCargosController::esConceptoAdministrable)
                        .orElseGet(TipoAdjuntoEmpleado::new));
        model.addAttribute("gruposConcepto", GRUPOS_CONCEPTOS);
        model.addAttribute("herramientasCatalogo", herramientaRepository.findAll().stream()
                .sorted(Comparator.comparing(Herramienta::getNombre,
                        String.CASE_INSENSITIVE_ORDER))
                .toList());
        model.addAttribute("herramientaForm", editarHerramientaId == null
                ? new Herramienta()
                : herramientaRepository.findById(editarHerramientaId).orElseGet(Herramienta::new));
        model.addAttribute("cargoSeleccionado", cargoSeleccionado);
        model.addAttribute("cargoSeleccionadoId",
                cargoSeleccionado == null ? null : cargoSeleccionado.getId());
        model.addAttribute("conceptosConfigurables",
                configuracionService.listarConceptosConfigurables());
        List<Integer> conceptosSeleccionados = cargoSeleccionado == null
                ? new java.util.ArrayList<>()
                : new java.util.ArrayList<>(configuracionService.listarIdsConceptos(cargoId));
        if (nuevoConceptoId != null && cargoSeleccionado != null
                && conceptosCatalogo.stream().anyMatch(tipo ->
                        tipo.getIdTipoAdjuntoEmpleado().equals(nuevoConceptoId) && tipo.isActivo())) {
            conceptosSeleccionados.add(nuevoConceptoId);
        }
        model.addAttribute("conceptosSeleccionados", conceptosSeleccionados);
        model.addAttribute("herramientasConfigurables",
                herramientaRepository.findAllByActivaTrueOrderByNombreAsc());
        List<Integer> herramientasSeleccionadas = cargoSeleccionado == null
                ? new java.util.ArrayList<>()
                : new java.util.ArrayList<>(configuracionService.listarIdsHerramientas(cargoId));
        if (nuevaHerramientaId != null && cargoSeleccionado != null
                && herramientaRepository.findById(nuevaHerramientaId)
                        .filter(Herramienta::isActiva).isPresent()) {
            herramientasSeleccionadas.add(nuevaHerramientaId);
        }
        model.addAttribute("herramientasSeleccionadas", herramientasSeleccionadas);
        model.addAttribute("conceptosAuxiliosBonificaciones",
                conceptoRepository.findAllByOrderByNombreAsc());
        model.addAttribute("conceptoAuxilioBonificacionForm",
                editarAuxilioBonificacionId == null
                        ? new Concepto()
                        : conceptoRepository.findById(editarAuxilioBonificacionId)
                                .orElseGet(Concepto::new));
        model.addAttribute("tiposConcepto", Concepto.TipoConcepto.values());
        return "gestion-cargos";
    }

    @PostMapping("/admin/catalogos/gestion-cargos/auxilios-bonificaciones")
    public String guardarAuxilioBonificacion(
            @RequestParam(required = false) Integer id,
            @RequestParam String nombre,
            @RequestParam Concepto.TipoConcepto tipo,
            @RequestParam(defaultValue = "false") boolean activo,
            RedirectAttributes redirectAttributes) {
        try {
            String nombreNormalizado = normalizar(nombre, "nombre", 150);
            boolean duplicado = id == null
                    ? conceptoRepository.existsByNombreIgnoreCase(nombreNormalizado)
                    : conceptoRepository.existsByNombreIgnoreCaseAndIdNot(nombreNormalizado, id);
            if (duplicado) {
                throw new IllegalArgumentException("Ya existe un concepto con ese nombre");
            }
            Concepto concepto = id == null
                    ? new Concepto()
                    : conceptoRepository.findById(id).orElseThrow(
                            () -> new IllegalArgumentException("El concepto ya no existe"));
            concepto.setNombre(nombreNormalizado);
            concepto.setTipo(tipo);
            concepto.setActivo(activo);
            conceptoRepository.saveAndFlush(concepto);
            redirectAttributes.addFlashAttribute(
                    "successMessage", "Concepto guardado correctamente.");
        } catch (IllegalArgumentException | DataIntegrityViolationException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/admin/catalogos/gestion-cargos?vista=auxilios-bonificaciones";
    }

    @PostMapping("/admin/catalogos/gestion-cargos/auxilios-bonificaciones/estado")
    public String cambiarEstadoAuxilioBonificacion(
            @RequestParam Integer id,
            @RequestParam boolean activo,
            RedirectAttributes redirectAttributes) {
        conceptoRepository.findById(id).ifPresentOrElse(concepto -> {
            concepto.setActivo(activo);
            conceptoRepository.save(concepto);
        }, () -> redirectAttributes.addFlashAttribute(
                "errorMessage", "El concepto ya no existe."));
        return "redirect:/admin/catalogos/gestion-cargos?vista=auxilios-bonificaciones";
    }

    @PostMapping("/admin/catalogos/gestion-cargos/areas")
    public String guardarArea(
            @RequestParam(required = false) Integer id,
            @RequestParam String codigo,
            @RequestParam String nombre,
            @RequestParam(defaultValue = "false") boolean activo,
            RedirectAttributes redirectAttributes) {
        try {
            String codigoNormalizado = normalizar(codigo, "código", 30);
            String nombreNormalizado = normalizar(nombre, "nombre", 100);
            boolean duplicado = id == null
                    ? areaRepository.existsByCodigoIgnoreCase(codigoNormalizado)
                            || areaRepository.existsByNombreIgnoreCase(nombreNormalizado)
                    : areaRepository.existsByCodigoIgnoreCaseAndIdNot(codigoNormalizado, id)
                            || areaRepository.existsByNombreIgnoreCaseAndIdNot(nombreNormalizado, id);
            if (duplicado) {
                throw new IllegalArgumentException("Ya existe un área con ese código o nombre");
            }
            Area area = id == null
                    ? new Area()
                    : areaRepository.findById(id).orElseThrow(
                            () -> new IllegalArgumentException("El área ya no existe"));
            area.setCodigo(codigoNormalizado);
            area.setNombre(nombreNormalizado);
            area.setActivo(activo);
            areaRepository.saveAndFlush(area);
            redirectAttributes.addFlashAttribute("successMessage", "Área guardada correctamente.");
        } catch (IllegalArgumentException | DataIntegrityViolationException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/admin/catalogos/gestion-cargos?vista=areas";
    }

    @PostMapping("/admin/catalogos/gestion-cargos/cargos")
    public String guardarCargo(
            @RequestParam(required = false) Integer id,
            @RequestParam String codigo,
            @RequestParam String nombre,
            @RequestParam(required = false) List<Integer> areaIds,
            @RequestParam(defaultValue = "false") boolean activo,
            RedirectAttributes redirectAttributes) {
        try {
            String codigoNormalizado = normalizar(codigo, "código", 30);
            String nombreNormalizado = normalizar(nombre, "nombre", 100);
            boolean duplicado = id == null
                    ? cargoRepository.existsByCodigoIgnoreCase(codigoNormalizado)
                            || cargoRepository.existsByNombreIgnoreCase(nombreNormalizado)
                    : cargoRepository.existsByCodigoIgnoreCaseAndIdNot(codigoNormalizado, id)
                            || cargoRepository.existsByNombreIgnoreCaseAndIdNot(nombreNormalizado, id);
            if (duplicado) {
                throw new IllegalArgumentException("Ya existe un cargo con ese código o nombre");
            }
            List<Integer> idsAreas = areaIds == null
                    ? List.of() : areaIds.stream().distinct().toList();
            if (idsAreas.isEmpty() || idsAreas.stream().anyMatch(idArea -> idArea == null || idArea < 1)) {
                throw new IllegalArgumentException("Asigna al cargo al menos un área activa");
            }
            List<Area> areas = areaRepository.findAllById(idsAreas);
            if (areas.size() != idsAreas.size() || areas.stream().anyMatch(area -> !area.isActivo())) {
                throw new IllegalArgumentException("Una o más áreas seleccionadas no están activas");
            }
            Cargo cargo = id == null
                    ? new Cargo()
                    : cargoRepository.findById(id).orElseThrow(
                            () -> new IllegalArgumentException("El cargo ya no existe"));
            cargo.setCodigo(codigoNormalizado);
            cargo.setNombre(nombreNormalizado);
            cargo.setActivo(activo);
            cargo.setAreas(new java.util.LinkedHashSet<>(areas));
            cargoRepository.saveAndFlush(cargo);
            redirectAttributes.addFlashAttribute("successMessage", "Cargo guardado correctamente.");
        } catch (IllegalArgumentException | DataIntegrityViolationException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/admin/catalogos/gestion-cargos?vista=cargos";
    }

    @PostMapping("/admin/catalogos/gestion-cargos/conceptos")
    public String guardarConceptos(
            @RequestParam Integer cargoId,
            @RequestParam(required = false) List<Integer> conceptoIds,
            RedirectAttributes redirectAttributes) {
        try {
            configuracionService.guardarConceptos(cargoId, conceptoIds);
            redirectAttributes.addFlashAttribute(
                    "successMessage", "Conceptos guardados para el cargo seleccionado.");
        } catch (IllegalArgumentException | DataIntegrityViolationException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/admin/catalogos/gestion-cargos?vista=conceptos&cargoId=" + cargoId;
    }

    @PostMapping("/admin/catalogos/gestion-cargos/asignaciones")
    public String guardarAsignaciones(
            @RequestParam Integer cargoId,
            @RequestParam(required = false) List<Integer> herramientaIds,
            RedirectAttributes redirectAttributes) {
        try {
            configuracionService.guardarHerramientas(cargoId, herramientaIds);
            redirectAttributes.addFlashAttribute(
                    "successMessage", "Asignaciones guardadas para el cargo seleccionado.");
        } catch (IllegalArgumentException | DataIntegrityViolationException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/admin/catalogos/gestion-cargos?vista=asignaciones&cargoId=" + cargoId;
    }

    @PostMapping("/admin/catalogos/gestion-cargos/conceptos/catalogo")
    public String guardarConcepto(
            @RequestParam(required = false) Integer id,
            @RequestParam(required = false) Integer cargoId,
            @RequestParam String codigo,
            @RequestParam String descripcion,
            @RequestParam GrupoAdjuntoEmpleado grupo,
            @RequestParam short orden,
            @RequestParam(defaultValue = "false") boolean permiteMultiplesVigentes,
            @RequestParam(defaultValue = "false") boolean activo,
            RedirectAttributes redirectAttributes) {
        try {
            String codigoNormalizado = normalizar(codigo, "código", 30);
            String descripcionNormalizada = normalizar(descripcion, "descripción", 255);
            if (!GRUPOS_CONCEPTOS.contains(grupo)) {
                throw new IllegalArgumentException("Selecciona un grupo documental configurable");
            }
            if (orden < 1) {
                throw new IllegalArgumentException("El orden debe ser mayor que cero");
            }

            TipoAdjuntoEmpleado concepto;
            if (id == null) {
                if ("3.8".equals(codigoNormalizado)
                        || tipoAdjuntoRepository.existsByCodigoIgnoreCase(codigoNormalizado)) {
                    throw new IllegalArgumentException("El código del concepto ya existe o está reservado");
                }
                if (tipoAdjuntoRepository.existsByOrden(orden)) {
                    throw new IllegalArgumentException("Ya existe un concepto con ese orden");
                }
                concepto = new TipoAdjuntoEmpleado();
                concepto.setCodigo(codigoNormalizado);
            } else {
                concepto = tipoAdjuntoRepository.findById(id)
                        .filter(GestionCargosController::esConceptoAdministrable)
                        .orElseThrow(() -> new IllegalArgumentException(
                                "El concepto no existe o no se puede administrar desde esta pestaña"));
                if (tipoAdjuntoRepository.existsByOrdenAndIdTipoAdjuntoEmpleadoNot(
                        orden, concepto.getIdTipoAdjuntoEmpleado())) {
                    throw new IllegalArgumentException("Ya existe un concepto con ese orden");
                }
            }
            concepto.setDescripcion(descripcionNormalizada);
            concepto.setGrupo(grupo);
            concepto.setOrden(orden);
            concepto.setPermiteMultiplesVigentes(permiteMultiplesVigentes);
            concepto.setActivo(activo);
            TipoAdjuntoEmpleado guardado = tipoAdjuntoRepository.saveAndFlush(concepto);
            redirectAttributes.addFlashAttribute(
                    "successMessage",
                    id == null
                            ? cargoId == null
                                    ? "Concepto creado correctamente."
                                    : "Concepto creado. Está seleccionado para el cargo; guarda los conceptos para aplicarlo."
                            : "Concepto actualizado correctamente.");
            return redirigirConfiguracion("conceptos", cargoId,
                    id == null && guardado.isActivo() ? "nuevoConceptoId" : null,
                    id == null && guardado.isActivo() ? guardado.getIdTipoAdjuntoEmpleado() : null);
        } catch (IllegalArgumentException | DataIntegrityViolationException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
            return redirigirConfiguracion("conceptos", cargoId, null, null);
        }
    }

    @PostMapping("/admin/catalogos/gestion-cargos/asignaciones/catalogo")
    public String guardarHerramienta(
            @RequestParam(required = false) Integer id,
            @RequestParam(required = false) Integer cargoId,
            @RequestParam String codigo,
            @RequestParam String nombre,
            @RequestParam(required = false) String descripcion,
            @RequestParam(defaultValue = "false") boolean activa,
            RedirectAttributes redirectAttributes) {
        try {
            String codigoNormalizado = normalizar(codigo, "código", 50);
            String nombreNormalizado = normalizar(nombre, "nombre", 150);
            boolean codigoDuplicado = id == null
                    ? herramientaRepository.existsByCodigoIgnoreCase(codigoNormalizado)
                    : herramientaRepository.existsByCodigoIgnoreCaseAndIdHerramientaNot(
                            codigoNormalizado, id);
            if (codigoDuplicado) {
                throw new IllegalArgumentException("Ya existe una herramienta con ese código");
            }

            Herramienta herramienta = id == null
                    ? new Herramienta()
                    : herramientaRepository.findById(id).orElseThrow(
                            () -> new IllegalArgumentException("La herramienta ya no existe"));
            herramienta.setCodigo(codigoNormalizado);
            herramienta.setNombre(nombreNormalizado);
            herramienta.setDescripcion(descripcion == null || descripcion.isBlank()
                    ? null : descripcion.trim());
            herramienta.setActiva(activa);
            Herramienta guardada = herramientaRepository.saveAndFlush(herramienta);
            redirectAttributes.addFlashAttribute(
                    "successMessage",
                    id == null
                            ? cargoId == null
                                    ? "Herramienta creada correctamente."
                                    : "Herramienta creada. Está seleccionada para el cargo; guarda las asignaciones para aplicarla."
                            : "Herramienta actualizada correctamente.");
            return redirigirConfiguracion("asignaciones", cargoId,
                    id == null && guardada.isActiva() ? "nuevaHerramientaId" : null,
                    id == null && guardada.isActiva() ? guardada.getIdHerramienta() : null);
        } catch (IllegalArgumentException | DataIntegrityViolationException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
            return redirigirConfiguracion("asignaciones", cargoId, null, null);
        }
    }

    @PostMapping("/admin/catalogos/gestion-cargos/areas/estado")
    public String cambiarEstadoArea(
            @RequestParam Integer id,
            @RequestParam boolean activo,
            RedirectAttributes redirectAttributes) {
        areaRepository.findById(id).ifPresentOrElse(area -> {
            area.setActivo(activo);
            areaRepository.save(area);
        }, () -> redirectAttributes.addFlashAttribute(
                "errorMessage", "El área ya no existe."));
        return "redirect:/admin/catalogos/gestion-cargos?vista=areas";
    }

    @PostMapping("/admin/catalogos/gestion-cargos/cargos/estado")
    public String cambiarEstadoCargo(
            @RequestParam Integer id,
            @RequestParam boolean activo,
            RedirectAttributes redirectAttributes) {
        cargoRepository.findById(id).ifPresentOrElse(cargo -> {
            cargo.setActivo(activo);
            cargoRepository.save(cargo);
        }, () -> redirectAttributes.addFlashAttribute(
                "errorMessage", "El cargo ya no existe."));
        return "redirect:/admin/catalogos/gestion-cargos?vista=cargos";
    }

    private static String normalizar(String valor, String nombreCampo, int maximo) {
        if (valor == null || valor.isBlank()) {
            throw new IllegalArgumentException("El " + nombreCampo + " es obligatorio");
        }
        String normalizado = valor.trim();
        if (normalizado.length() > maximo) {
            throw new IllegalArgumentException(
                    "El " + nombreCampo + " no puede superar " + maximo + " caracteres");
        }
        return normalizado;
    }

    private static boolean esConceptoAdministrable(TipoAdjuntoEmpleado concepto) {
        return GRUPOS_CONCEPTOS.contains(concepto.getGrupo())
                && !"3.8".equals(concepto.getCodigo());
    }

    private static String redirigirConfiguracion(
            String vista, Integer cargoId, String parametroNuevo, Integer nuevoId) {
        StringBuilder redirect = new StringBuilder(
                "redirect:/admin/catalogos/gestion-cargos?vista=").append(vista);
        if (cargoId != null) {
            redirect.append("&cargoId=").append(cargoId);
        }
        if (parametroNuevo != null && nuevoId != null) {
            redirect.append('&').append(parametroNuevo).append('=').append(nuevoId);
        }
        return redirect.toString();
    }
}
