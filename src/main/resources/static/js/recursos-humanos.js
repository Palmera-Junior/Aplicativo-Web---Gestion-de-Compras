        (() => {
            const formRegistro = document.getElementById("rrhh-registration-form");
            const normalizarBusqueda = (texto) => texto
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .toLowerCase()
                .trim();

            document.querySelectorAll("[data-rrhh-autocomplete]").forEach((contenedor) => {
                const buscador = contenedor.querySelector(".rrhh-autocomplete-search");
                const oculto = contenedor.querySelector('input[type="hidden"]');
                const resultados = contenedor.querySelector(".autocomplete-dropdown");
                const opciones = Array.from(resultados?.querySelectorAll(".autocomplete-item") || []);

                const cerrar = () => {
                    if (resultados) resultados.style.display = "none";
                    buscador?.setAttribute("aria-expanded", "false");
                };

                const opcionSeleccionada = opciones.find((opcion) => opcion.dataset.id === oculto?.value);
                if (opcionSeleccionada) buscador.value = opcionSeleccionada.textContent.trim();

                buscador?.addEventListener("input", () => {
                    oculto.value = "";
                    const termino = normalizarBusqueda(buscador.value);
                    if (termino.length < 3) {
                        cerrar();
                        return;
                    }

                    const coincidenciasExactas = opciones.filter((opcion) =>
                        normalizarBusqueda(opcion.textContent) === termino
                    );
                    const usarCoincidenciaExacta = coincidenciasExactas.length > 0;
                    let visibles = 0;
                    opciones.forEach((opcion) => {
                        const textoOpcion = normalizarBusqueda(opcion.textContent);
                        const coincide = usarCoincidenciaExacta
                            ? textoOpcion === termino
                            : textoOpcion.includes(termino);
                        opcion.hidden = !coincide;
                        opcion.style.display = coincide ? "block" : "none";
                        if (coincide) visibles++;
                    });

                    if (visibles) {
                        resultados.style.display = "block";
                        buscador.setAttribute("aria-expanded", "true");
                    } else {
                        cerrar();
                    }
                });

                opciones.forEach((opcion) => {
                    opcion.addEventListener("mousedown", (event) => event.preventDefault());
                    opcion.addEventListener("click", () => {
                        buscador.value = opcion.textContent.trim();
                        oculto.value = opcion.dataset.id;
                        buscador.setCustomValidity("");
                        cerrar();
                    });
                });

                buscador?.addEventListener("blur", () => window.setTimeout(cerrar, 150));
            });

            formRegistro?.addEventListener("submit", (event) => {
                const invalidos = Array.from(document.querySelectorAll("[data-rrhh-autocomplete]"))
                    .filter((contenedor) => contenedor.closest("#rrhh-registration-form"))
                    .filter((contenedor) => {
                        const oculto = contenedor.querySelector('input[type="hidden"]');
                        return !oculto?.value;
                    });
                if (!invalidos.length) return;

                event.preventDefault();
                invalidos.forEach((contenedor) => {
                    const buscador = contenedor.querySelector(".rrhh-autocomplete-search");
                    buscador?.setCustomValidity("Selecciona una opción de la lista.");
                    buscador?.reportValidity();
                    buscador?.addEventListener("input", () => buscador.setCustomValidity(""), { once: true });
                });
            });

            const filtrosRrhh = document.querySelector(".rrhh-filters");
            filtrosRrhh?.querySelectorAll("select").forEach((select) => {
                select.addEventListener("change", () => filtrosRrhh.requestSubmit());
            });
            const selectoresAreaCargo = [
                {
                    area: document.getElementById("registro-inicial-area"),
                    cargo: document.getElementById("registro-inicial-cargo")
                }
            ].filter((selector) => selector.area && selector.cargo);
            const formularioRenovacion = document.getElementById("rrhh-renew-contract-form");
            const areaRenovacionSelect = document.getElementById("renovacion-area");
            const cargoRenovacionSelect = document.getElementById("renovacion-cargo");
            const conceptosUrl = formRegistro?.dataset.catalogosUrl;
            const grillaAdjuntos = document.getElementById("rrhh-upload-grid");
            const mensajeAdjuntosVacio = document.getElementById("rrhh-no-adjuntos");
            const grupoEditableEnEtapa = (grupo) => {
                const contratacion = formRegistro?.dataset.edicionContratacion === "true";
                return contratacion
                    ? grupo === "AFILIACIONES" || grupo === "EVALUACIONES"
                    : grupo === "INGRESO" || grupo === "VEHICULO";
            };
            const urlsPrevisualizacion = new WeakMap();
            const adjuntosGuardadosPorTipo = new Map();
            formRegistro?.querySelectorAll("[data-adjunto-guardado]").forEach((adjunto) => {
                const tipoId = adjunto.dataset.tipoAdjunto;
                const adjuntos = adjuntosGuardadosPorTipo.get(tipoId) || [];
                adjuntos.push({
                    url: adjunto.dataset.url,
                    nombre: adjunto.dataset.nombre,
                    vigente: adjunto.dataset.vigente === "true"
                });
                adjuntosGuardadosPorTipo.set(tipoId, adjuntos);
            });

            const cargarOpciones = async (url) => {
                const respuesta = await fetch(url, {
                    headers: { Accept: "application/json" },
                    credentials: "same-origin"
                });
                if (!respuesta.ok) {
                    throw new Error("No fue posible cargar las opciones relacionadas.");
                }
                return respuesta.json();
            };

            const notificarCambioAdjuntos = () => {
                formRegistro?.dispatchEvent(new Event("rrhh-adjuntos-actualizados"));
            };

            const actualizarNombreArchivo = (tarjeta, input) => {
                const seleccion = tarjeta.querySelector(".rrhh-upload-selection");
                const archivos = Array.from(input?.files || []);
                if (seleccion) {
                    const tieneAdjuntoGuardado = (adjuntosGuardadosPorTipo.get(
                        tarjeta.dataset.tipoAdjunto
                    ) || []).some((adjunto) => adjunto.vigente);
                    seleccion.hidden = archivos.length === 0 && tieneAdjuntoGuardado;
                    seleccion.textContent = archivos.length === 0
                        ? tieneAdjuntoGuardado ? "" : "Ningún archivo seleccionado"
                        : archivos.length === 1
                            ? archivos[0].name
                            : `${archivos.length} archivos: ${archivos.map((archivo) => archivo.name).join(", ")}`;
                }
                const boton = tarjeta.querySelector(".rrhh-upload-button");
                if (boton) {
                    const tieneAdjuntoGuardado = (adjuntosGuardadosPorTipo.get(
                        tarjeta.dataset.tipoAdjunto
                    ) || []).some((adjunto) => adjunto.vigente);
                    const tieneArchivo = archivos.length > 0 || tieneAdjuntoGuardado;
                    boton.textContent = tieneArchivo ? "Cambiar archivo" : "Adjuntar PDF";
                    boton.dataset.cambiar = String(tieneArchivo);
                    const editable = grupoEditableEnEtapa(tarjeta.dataset.grupoAdjunto);
                    boton.disabled = !editable;
                    boton.title = editable
                        ? tieneArchivo ? "Cambiar archivo" : "Adjuntar PDF"
                        : `Solo lectura durante ${formRegistro.dataset.edicionContratacion === "true" ? "Proceso de contratación" : "Registro inicial"}`;
                    boton.setAttribute("aria-label", boton.title);
                }

                (urlsPrevisualizacion.get(tarjeta) || []).forEach((url) => URL.revokeObjectURL(url));
                const previews = tarjeta.querySelector(".rrhh-upload-previews");
                if (!previews) return;
                previews.replaceChildren();
                const urls = [];
                archivos.forEach((archivo) => {
                    const url = URL.createObjectURL(archivo);
                    urls.push(url);
                    const enlace = document.createElement("a");
                    enlace.className = "rrhh-upload-preview";
                    enlace.href = url;
                    enlace.dataset.pdfPreviewUrl = url;
                    enlace.dataset.pdfPreviewTitle = archivo.name;
                    enlace.title = `Ver ${archivo.name}`;
                    enlace.setAttribute("aria-label", `Ver ${archivo.name}`);
                    const icono = document.createElement("span");
                    icono.className = "material-symbols";
                    icono.setAttribute("aria-hidden", "true");
                    icono.textContent = "visibility";
                    enlace.append(icono);
                    previews.append(enlace);
                });
                urlsPrevisualizacion.set(tarjeta, urls);
            };

            const renderizarAdjuntosGuardados = (tarjeta) => {
                const guardados = tarjeta.querySelector(".rrhh-upload-saved");
                const acciones = tarjeta.querySelector(".rrhh-upload-actions");
                if (!guardados || !acciones) return;
                acciones.querySelectorAll(".rrhh-upload-preview").forEach((enlace) => enlace.remove());
                guardados.replaceChildren();
                (adjuntosGuardadosPorTipo.get(tarjeta.dataset.tipoAdjunto) || []).forEach((adjunto) => {
                    const enlace = document.createElement("a");
                    enlace.className = "rrhh-upload-preview";
                    enlace.href = adjunto.url;
                    enlace.dataset.pdfPreviewUrl = adjunto.url;
                    enlace.dataset.pdfPreviewTitle = adjunto.nombre;
                    enlace.title = `Ver ${adjunto.nombre}`;
                    enlace.setAttribute("aria-label", `Ver archivo guardado: ${adjunto.nombre}`);
                    const iconoVista = document.createElement("span");
                    iconoVista.className = "material-symbols";
                    iconoVista.setAttribute("aria-hidden", "true");
                    iconoVista.textContent = "visibility";
                    enlace.append(iconoVista);
                    const nombreGuardado = document.createElement("span");
                    nombreGuardado.className = "rrhh-upload-saved-name";
                    nombreGuardado.textContent =
                        `${adjunto.nombre} (${adjunto.vigente ? "vigente" : "reemplazado"})`;
                    acciones.insertBefore(enlace, acciones.querySelector(".rrhh-upload-button"));
                    guardados.append(nombreGuardado);
                });
                actualizarNombreArchivo(
                    tarjeta,
                    tarjeta.querySelector('input[type="file"]')
                );
            };

            const configurarInputAdjunto = (input) => {
                const tarjeta = input.closest("[data-tipo-adjunto]");
                const boton = tarjeta?.querySelector(".rrhh-upload-button");
                const editable = grupoEditableEnEtapa(tarjeta?.dataset.grupoAdjunto);
                input.disabled = !editable;
                boton?.addEventListener("click", (evento) => {
                    if (!editable) return;
                    evento.preventDefault();
                    evento.stopPropagation();
                    input.click();
                });
                input.addEventListener("change", () => {
                    const tarjetaActual = input.closest("[data-tipo-adjunto]");
                    if (!tarjetaActual) return;
                    actualizarNombreArchivo(tarjetaActual, input);
                    const error = document.getElementById("rrhh-upload-error");
                    if (error) error.hidden = true;
                    notificarCambioAdjuntos();
                });
            };

            const actualizarCamposAdjunto = (conceptos) => {
                if (!grillaAdjuntos || !mensajeAdjuntosVacio) return;
                grillaAdjuntos.querySelectorAll(".rrhh-upload-item-dynamic").forEach((item) => {
                    (urlsPrevisualizacion.get(item) || [])
                        .forEach((url) => URL.revokeObjectURL(url));
                    item.remove();
                });
                conceptos.forEach((concepto) => {
                    const grupo = Array.from(
                        grillaAdjuntos.querySelectorAll("[data-grupo-adjunto-target]")
                    ).find((elemento) =>
                        elemento.dataset.grupoAdjuntoTarget === concepto.grupo);
                    if (!grupo) {
                        throw new Error("El documento tiene una categoría no reconocida.");
                    }
                    const label = document.createElement("label");
                    label.className = "rrhh-upload-item rrhh-upload-item-dynamic";
                    label.dataset.tipoAdjunto = String(concepto.id);
                    label.dataset.grupoAdjunto = concepto.grupo;
                    const editable = grupoEditableEnEtapa(concepto.grupo);
                    const icono = document.createElement("span");
                    icono.className = "rrhh-upload-icon material-symbols";
                    icono.setAttribute("aria-hidden", "true");
                    icono.textContent = "description";
                    const copia = document.createElement("span");
                    copia.className = "rrhh-upload-copy";
                    const nombre = document.createElement("strong");
                    nombre.textContent = concepto.nombre;
                    const ayuda = document.createElement("small");
                    ayuda.textContent = "PDF · Máximo 10 MB";
                    copia.append(nombre, ayuda);
                    const archivo = document.createElement("input");
                    archivo.type = "file";
                    archivo.accept = "application/pdf";
                    archivo.id = `archivo-${concepto.id}`;
                    archivo.name = archivo.id;
                    archivo.disabled = !editable;
                    if (concepto.permiteMultiplesVigentes) archivo.multiple = true;
                    const previews = document.createElement("span");
                    previews.className = "rrhh-upload-previews";
                    previews.setAttribute("aria-live", "polite");
                    const guardados = document.createElement("span");
                    guardados.className = "rrhh-upload-saved";
                    const acciones = document.createElement("span");
                    acciones.className = "rrhh-upload-actions";
                    const boton = document.createElement("button");
                    boton.type = "button";
                    boton.className = "rrhh-upload-button";
                    boton.textContent = "Adjuntar PDF";
                    boton.disabled = !editable;
                    boton.title = editable ? "Adjuntar PDF" : "Documento de solo lectura en esta etapa";
                    boton.setAttribute("aria-label", boton.title);
                    acciones.append(previews);
                    acciones.append(boton);
                    const seleccion = document.createElement("span");
                    seleccion.className = "rrhh-upload-selection";
                    seleccion.setAttribute("aria-live", "polite");
                    seleccion.textContent = "Ningún archivo seleccionado";
                    label.append(icono, copia, archivo, seleccion, acciones, guardados);
                    renderizarAdjuntosGuardados(label);
                    configurarInputAdjunto(archivo);
                    grupo.append(label);
                });
                grillaAdjuntos.querySelectorAll("[data-categoria-adjunto]").forEach((categoria) => {
                    categoria.hidden = categoria.querySelectorAll("[data-tipo-adjunto]").length === 0;
                });
                mensajeAdjuntosVacio.hidden = conceptos.length > 0;
                notificarCambioAdjuntos();
            };

            const actualizarConfiguracionCombo = async (selector) => {
                if (!formRegistro || !conceptosUrl) return;
                const areaId = selector.area.value;
                const cargoId = selector.cargo.value;
                if (!areaId || !cargoId) {
                    actualizarCamposAdjunto([]);
                    return;
                }
                const url = `${conceptosUrl}/${encodeURIComponent(cargoId)}/documentos`;
                try {
                    const conceptos = await cargarOpciones(url);
                    if (selector.area.value !== areaId || selector.cargo.value !== cargoId) return;
                    actualizarCamposAdjunto(conceptos);
                } catch (error) {
                    actualizarCamposAdjunto([]);
                    window.mostrarAppToast(
                        "No se pudo cargar la configuración del cargo.",
                        "error"
                    );
                }
            };

            selectoresAreaCargo.forEach((selector) => {
                selector.area.addEventListener("change", async () => {
                    selector.cargo.replaceChildren(new Option("Selecciona un cargo", ""));
                    selector.cargo.value = "";
                    selector.cargo.disabled = !selector.area.value;
                    await actualizarConfiguracionCombo(selector);
                    if (!selector.area.value) return;
                    const areaId = selector.area.value;
                    try {
                        const cargos = await cargarOpciones(
                            `${formRegistro.dataset.cargosUrl}/${encodeURIComponent(areaId)}/cargos`
                        );
                        if (selector.area.value !== areaId) return;
                        cargos.forEach((cargo) =>
                            selector.cargo.add(new Option(cargo.nombre, cargo.id)));
                        selector.cargo.disabled = false;
                    } catch (error) {
                        window.mostrarAppToast(
                            "No se pudieron cargar los cargos del área seleccionada.",
                            "error"
                        );
                    }
                });
                selector.cargo.addEventListener("change", () =>
                    actualizarConfiguracionCombo(selector));
            });
            const pestanaAdjuntos = document.getElementById("rrhh-step-files");
            pestanaAdjuntos?.addEventListener("change", () => {
                if (!pestanaAdjuntos.checked) return;
                selectoresAreaCargo.forEach(actualizarConfiguracionCombo);
            });
            selectoresAreaCargo.forEach((selector) => {
                if (selector.area.value && selector.cargo.value) {
                    actualizarConfiguracionCombo(selector);
                }
            });
            areaRenovacionSelect?.addEventListener("change", async () => {
                if (!formularioRenovacion || !cargoRenovacionSelect) return;
                cargoRenovacionSelect.replaceChildren(new Option("Selecciona", ""));
                cargoRenovacionSelect.value = "";
                cargoRenovacionSelect.disabled = !areaRenovacionSelect.value;
                if (!areaRenovacionSelect.value) return;
                const areaId = areaRenovacionSelect.value;
                try {
                    const cargos = await cargarOpciones(
                        `${formularioRenovacion.dataset.cargosUrl}/${encodeURIComponent(areaId)}/cargos`
                    );
                    if (areaRenovacionSelect.value !== areaId) return;
                    cargos.forEach((cargo) =>
                        cargoRenovacionSelect.add(new Option(cargo.nombre, cargo.id)));
                } catch (error) {
                    window.mostrarAppToast(
                        "No se pudieron cargar los cargos del área seleccionada.",
                        "error"
                    );
                }
            });
            formRegistro?.querySelectorAll("[data-tipo-adjunto] input[type='file']")
                .forEach(configurarInputAdjunto);
            formRegistro?.querySelectorAll("[data-tipo-adjunto]").forEach(
                renderizarAdjuntosGuardados
            );
            document.querySelectorAll("dialog").forEach((dialogo) => {
                dialogo.addEventListener("cancel", (evento) => evento.preventDefault());
            });

            const hoyLocal = () => {
                const ahora = new Date();
                return `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, "0")}-${String(ahora.getDate()).padStart(2, "0")}`;
            };
            const mostrarErrorCampo = (campo, mensaje) => {
                const contenedor = campo.closest(".rrhh-form-field") || campo.parentElement;
                let ayuda = contenedor.querySelector(`[data-validacion-para="${campo.id}"]`);
                if (!ayuda) {
                    ayuda = document.createElement("small");
                    ayuda.className = "rrhh-field-feedback";
                    ayuda.dataset.validacionPara = campo.id;
                    ayuda.setAttribute("aria-live", "polite");
                    contenedor.append(ayuda);
                }
                ayuda.textContent = mensaje;
                ayuda.hidden = !mensaje;
                campo.setCustomValidity(mensaje);
                campo.setAttribute("aria-invalid", mensaje ? "true" : "false");
            };
            document.querySelectorAll("[data-solo-digitos]").forEach((campo) => {
                const validar = () => {
                    const invalido = campo.value !== "" && !/^[0-9]+$/.test(campo.value);
                    mostrarErrorCampo(campo, invalido ? "Este campo solo puede contener números." : "");
                };
                campo.addEventListener("beforeinput", (evento) => {
                    if (evento.data && !/^[0-9]+$/.test(evento.data)) {
                        evento.preventDefault();
                        mostrarErrorCampo(campo, "Este campo solo puede contener números.");
                        campo.reportValidity();
                    }
                });
                campo.addEventListener("paste", (evento) => {
                    const texto = evento.clipboardData?.getData("text") || "";
                    if (!/^[0-9]+$/.test(texto)) {
                        evento.preventDefault();
                        mostrarErrorCampo(campo, "Este campo solo puede contener números.");
                        campo.reportValidity();
                    }
                });
                campo.addEventListener("input", validar);
                campo.addEventListener("blur", () => {
                    validar();
                    if (campo.validationMessage) campo.reportValidity();
                });
                validar();
            });
            document.querySelectorAll("[data-correo-valido]").forEach((campo) => {
                const validar = () => {
                    const correo = campo.value.trim();
                    const valido = !correo || /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(correo);
                    mostrarErrorCampo(campo, valido ? "" : "Correo no válido. Usa el formato ejemplo@ejemplo.com.");
                };
                campo.addEventListener("input", validar);
                campo.addEventListener("blur", validar);
                validar();
            });
            document.querySelectorAll("[data-no-negativo]").forEach((campo) => {
                const decimales = Number(campo.dataset.decimales || 2);
                const mensajeDecimales = `Ingresa solo números y hasta ${decimales} decimales.`;
                const mostrarAyuda = (mensaje) => {
                    let ayuda = campo.closest(".rrhh-form-field")
                        ?.querySelector(`[data-validacion-para="${campo.id}"]`);
                    if (!ayuda) {
                        ayuda = document.createElement("small");
                        ayuda.className = "rrhh-field-feedback";
                        ayuda.dataset.validacionPara = campo.id;
                        ayuda.setAttribute("aria-live", "polite");
                        (campo.closest(".rrhh-form-field") || campo.parentElement).append(ayuda);
                    }
                    ayuda.textContent = mensaje;
                    ayuda.hidden = !mensaje;
                    campo.setAttribute("aria-invalid", mensaje ? "true" : "false");
                };
                const validar = () => {
                    const valor = campo.valueAsNumber;
                    const maximo = Number(campo.dataset.maximo);
                    const negativo = campo.value !== "" && Number.isFinite(valor) && valor < 0;
                    const superaMaximo = campo.value !== "" && Number.isFinite(maximo)
                        && Number.isFinite(valor) && valor > maximo;
                    const decimalesIngresados = campo.value.includes(".")
                        ? campo.value.split(".")[1]?.length || 0 : 0;
                    const excedeDecimales = decimalesIngresados > decimales;
                    const formatoInvalido = campo.dataset.numericoDecimal !== undefined
                        && (campo.validity.badInput || campo.validity.stepMismatch || excedeDecimales);
                    const mensaje = negativo
                        ? "El valor no puede ser negativo."
                        : (superaMaximo ? `El valor máximo permitido es ${maximo}.`
                            : (formatoInvalido
                                ? mensajeDecimales
                                : ""));
                    campo.setCustomValidity(mensaje);
                    mostrarAyuda(mensaje);
                };
                if (campo.dataset.numericoDecimal !== undefined) {
                    campo.addEventListener("beforeinput", (evento) => {
                        if (evento.data && !/^[0-9.]$/.test(evento.data)) {
                            evento.preventDefault();
                            campo.setCustomValidity(mensajeDecimales);
                            mostrarAyuda(campo.validationMessage);
                            campo.reportValidity();
                        } else if (evento.data === "." && campo.value.includes(".")) {
                            evento.preventDefault();
                            campo.setCustomValidity(mensajeDecimales);
                            mostrarAyuda(campo.validationMessage);
                            campo.reportValidity();
                        }
                    });
                    campo.addEventListener("paste", (evento) => {
                        const texto = evento.clipboardData?.getData("text") || "";
                        const regexDecimal = new RegExp(`^[0-9]+(?:\\.[0-9]{0,${decimales}})?$`);
                        if (!regexDecimal.test(texto)) {
                            evento.preventDefault();
                            campo.setCustomValidity(mensajeDecimales);
                            mostrarAyuda(campo.validationMessage);
                            campo.reportValidity();
                        }
                    });
                }
                campo.addEventListener("input", validar);
                campo.addEventListener("change", validar);
                campo.addEventListener("blur", () => {
                    validar();
                    if (campo.validationMessage) campo.reportValidity();
                });
                validar();
            });
            const fechaSiguiente = (fecha) => {
                if (!fecha) return "";
                const valor = new Date(`${fecha}T00:00:00Z`);
                valor.setUTCDate(valor.getUTCDate() + 1);
                return valor.toISOString().slice(0, 10);
            };
            const agregarValidacionFechas = (inicio, fin) => {
                if (!inicio || !fin) return;
                const validar = () => {
                    fin.min = fechaSiguiente(inicio.value);
                    const invalida = Boolean(inicio.value && fin.value && fin.value <= inicio.value);
                    mostrarErrorCampo(fin, invalida
                        ? "La fecha de finalización debe ser posterior a la fecha de inicio."
                        : "");
                };
                [inicio, fin].forEach((campo) => {
                    campo.addEventListener("input", validar);
                    campo.addEventListener("change", validar);
                });
                validar();
            };
            agregarValidacionFechas(
                document.getElementById("fecha-ingreso"),
                document.getElementById("fecha-fin"));
            document.querySelectorAll("[data-fecha-expedicion]").forEach((fechaExpedicion) => {
                const formulario = fechaExpedicion.closest("form");
                const fechaNacimiento = formulario?.querySelector("[data-fecha-nacimiento]");
                const actualizarFechasPersonales = () => {
                    const hoy = hoyLocal();
                    fechaExpedicion.max = hoy;
                    const referencia = fechaExpedicion.value || hoy;
                    if (fechaNacimiento) {
                        const [anio, mes, dia] = referencia.split("-").map(Number);
                        const anioLimite = anio - 18;
                        const diaLimite = Math.min(dia, new Date(anioLimite, mes, 0).getDate());
                        const limiteEdad = `${anioLimite}-${String(mes).padStart(2, "0")}-${String(diaLimite).padStart(2, "0")}`;
                        fechaNacimiento.max = limiteEdad;
                    }
                    mostrarErrorCampo(fechaExpedicion, fechaExpedicion.value > hoy
                        ? "La fecha de expedición no puede ser futura." : "");
                    if (fechaNacimiento) {
                        const fechaLimite = fechaNacimiento.max;
                        mostrarErrorCampo(fechaNacimiento, fechaNacimiento.value > hoy
                            ? "La fecha de nacimiento no puede ser futura."
                            : (fechaNacimiento.value && fechaNacimiento.value > fechaLimite
                                ? "La persona debe tener al menos 18 años en la fecha de expedición."
                                : ""));
                    }
                };
                [fechaExpedicion, fechaNacimiento].filter(Boolean).forEach((campo) => {
                    campo.addEventListener("input", actualizarFechasPersonales);
                    campo.addEventListener("change", actualizarFechasPersonales);
                });
                actualizarFechasPersonales();
            });
            document.querySelectorAll("[data-fecha-ingreso]").forEach((campo) => {
                const validar = () => {
                    const hoy = hoyLocal();
                    campo.min = hoy;
                    mostrarErrorCampo(campo, campo.value && campo.value < hoy
                        ? "La fecha de ingreso no puede ser anterior a hoy." : "");
                };
                campo.addEventListener("input", validar);
                campo.addEventListener("change", validar);
                validar();
            });
            const dialogoQr = document.getElementById("rrhh-qr-dialog");
            const abrirQrSolicitado = () => {
                if (window.location.hash === "#modal-qr" && dialogoQr && !dialogoQr.open) {
                    dialogoQr.showModal();
                }
            };
            window.addEventListener("hashchange", abrirQrSolicitado);
            dialogoQr?.addEventListener("close", () => {
                if (window.location.hash === "#modal-qr") {
                    window.history.replaceState(null, "", window.location.pathname + window.location.search);
                }
            });
            abrirQrSolicitado();
            const confirmacionQr = document.getElementById("rrhh-qr-confirm-dialog");
            document.querySelectorAll("[data-close-qr]").forEach((boton) => {
                boton.addEventListener("click", () => dialogoQr?.close());
            });
            document.querySelectorAll("[data-open-qr-confirm]").forEach((boton) => {
                boton.addEventListener("click", () => confirmacionQr?.showModal());
            });
            document.querySelectorAll("[data-close-qr-confirm]").forEach((boton) => {
                boton.addEventListener("click", () => confirmacionQr?.close());
            });
            if (window.location.hash === "#ficha-asignaciones"
                    || new URLSearchParams(window.location.search).get("pestana") === "asignaciones") {
                const panel = document.getElementById("rrhh-detail-assets");
                if (panel) panel.checked = true;
                if (window.location.hash === "#ficha-asignaciones") {
                    window.history.replaceState(null, "", window.location.pathname
                        + window.location.search + "#ficha-empleado");
                }
                document.getElementById("ficha-empleado").scrollIntoView();
            } else if (window.location.hash === "#ficha-auditoria"
                    || new URLSearchParams(window.location.search).get("pestana") === "auditoria") {
                const panel = document.getElementById("rrhh-detail-audit");
                if (panel) panel.checked = true;
                if (window.location.hash === "#ficha-auditoria") {
                    window.history.replaceState(null, "", window.location.pathname
                        + window.location.search + "#ficha-empleado");
                }
                document.getElementById("ficha-empleado").scrollIntoView();
            } else if (new URLSearchParams(window.location.search).get("pestana") === "documentos") {
                const panel = document.getElementById("rrhh-detail-documents");
                if (panel) panel.checked = true;
                document.getElementById("ficha-empleado").scrollIntoView();
            }
            document.querySelectorAll('input[type="file"][name="acta"]').forEach((input) => {
                input.addEventListener("change", () => {
                    const nombre = input.closest("form")?.querySelector("[data-acta-name]");
                    if (nombre) nombre.textContent = input.files?.[0]?.name || "Sin archivo seleccionado";
                });
            });
            document.querySelectorAll("[data-photo-input]").forEach((input) => {
                input.addEventListener("change", () => {
                    const nombre = input.parentElement.querySelector("[data-photo-name]");
                    if (nombre) {
                        nombre.textContent = input.files?.[0]?.name
                            || input.dataset.existingName
                            || "Sin fotografía cargada";
                    }
                });
            });

            const dialogoMotivo = document.getElementById("rrhh-contract-reason-dialog");
            const formularioMotivo = document.getElementById("rrhh-contract-reason-form");
            const campoMotivo = document.getElementById("rrhh-contract-reason");
            const etiquetaMotivo = document.getElementById("rrhh-contract-reason-label");
            const tituloMotivo = document.getElementById("rrhh-contract-reason-title");
            const botonConfirmarMotivo = document.getElementById("rrhh-contract-reason-submit");
            document.querySelectorAll(".rrhh-contract-action-button").forEach((boton) => {
                boton.addEventListener("click", () => {
                    if (!dialogoMotivo || !formularioMotivo || !campoMotivo) return;
                    formularioMotivo.action = boton.dataset.actionUrl;
                    tituloMotivo.textContent = boton.dataset.actionTitle;
                    etiquetaMotivo.textContent = boton.dataset.reasonLabel;
                    botonConfirmarMotivo.textContent = boton.dataset.submitLabel;
                    formularioMotivo.reset();
                    campoMotivo.setCustomValidity("");
                    dialogoMotivo.showModal();
                    campoMotivo.focus();
                });
            });
            document.querySelectorAll("[data-cerrar-motivo]").forEach((boton) => {
                boton.addEventListener("click", () => dialogoMotivo?.close());
            });
            campoMotivo?.addEventListener("input", () => {
                campoMotivo.setCustomValidity(campoMotivo.value.trim() ? "" : "El motivo es obligatorio.");
            });
            formularioMotivo?.addEventListener("submit", (evento) => {
                if (!campoMotivo.value.trim()) {
                    campoMotivo.setCustomValidity("El motivo es obligatorio.");
                    campoMotivo.reportValidity();
                    evento.preventDefault();
                } else {
                    campoMotivo.value = campoMotivo.value.trim();
                }
            });

            const dialogoVistaPdf = document.getElementById("rrhh-pdf-preview-dialog");
            const marcoVistaPdf = document.getElementById("rrhh-pdf-preview-frame");
            const tituloVistaPdf = document.getElementById("rrhh-pdf-preview-title");
            document.addEventListener("click", (evento) => {
                const enlace = evento.target.closest?.("[data-pdf-preview-url]");
                if (!enlace || !dialogoVistaPdf || !marcoVistaPdf) return;
                evento.preventDefault();
                evento.stopPropagation();
                marcoVistaPdf.src = enlace.dataset.pdfPreviewUrl;
                tituloVistaPdf.textContent = enlace.dataset.pdfPreviewTitle || "Vista previa PDF";
                if (!dialogoVistaPdf.open) dialogoVistaPdf.showModal();
            });
            dialogoVistaPdf?.addEventListener("close", () => {
                if (marcoVistaPdf) marcoVistaPdf.src = "about:blank";
            });

            document.querySelectorAll(".rrhh-document-replace-input").forEach((input) => {
                input.addEventListener("change", () => {
                    if (input.files?.length) input.form?.requestSubmit();
                });
            });
            document.querySelectorAll("form[data-confirm-message]").forEach((formulario) => {
                formulario.addEventListener("submit", (evento) => {
                    if (!window.confirm(formulario.dataset.confirmMessage)) evento.preventDefault();
                });
            });

            if (formularioRenovacion) {
                const inicio = document.getElementById("renovacion-inicio");
                const fin = document.getElementById("renovacion-fin");
                const avisoFechas = document.getElementById("rrhh-renew-date-note");
                const fechaCubiertaHasta = formularioRenovacion.dataset.cubiertoHasta;
                let inicioMinimo = "";
                if (fechaCubiertaHasta) {
                    const diaSiguiente = new Date(`${fechaCubiertaHasta}T00:00:00Z`);
                    diaSiguiente.setUTCDate(diaSiguiente.getUTCDate() + 1);
                    inicioMinimo = diaSiguiente.toISOString().slice(0, 10);
                    inicio.min = inicioMinimo;
                }
                const validarFechas = () => {
                    inicio.setCustomValidity("");
                    fin.setCustomValidity("");
                    if (inicioMinimo && inicio.value && inicio.value < inicioMinimo) {
                        inicio.setCustomValidity(`La renovación debe iniciar desde ${inicioMinimo}.`);
                    }
                    const fechaMinimaFin = inicio.value || inicioMinimo;
                    if (fechaMinimaFin) {
                        const diaPosterior = new Date(`${fechaMinimaFin}T00:00:00Z`);
                        diaPosterior.setUTCDate(diaPosterior.getUTCDate() + 1);
                        fin.min = diaPosterior.toISOString().slice(0, 10);
                    } else {
                        fin.removeAttribute("min");
                    }
                    const fechaFinInvalida = fin.value && inicio.value && fin.value <= inicio.value;
                    if (fechaFinInvalida) {
                        fin.setCustomValidity("La fecha de vencimiento debe ser posterior al inicio.");
                    }
                    let ayudaFin = fin.closest(".rrhh-form-field")
                        ?.querySelector(`[data-validacion-para="${fin.id}"]`);
                    if (!ayudaFin) {
                        ayudaFin = document.createElement("small");
                        ayudaFin.className = "rrhh-field-feedback";
                        ayudaFin.dataset.validacionPara = fin.id;
                        ayudaFin.setAttribute("aria-live", "polite");
                        fin.closest(".rrhh-form-field")?.append(ayudaFin);
                    }
                    ayudaFin.textContent = fechaFinInvalida ? fin.validationMessage : "";
                    ayudaFin.hidden = !fechaFinInvalida;
                    fin.setAttribute("aria-invalid", fechaFinInvalida ? "true" : "false");
                    const ayudaInicio = inicio.closest(".rrhh-form-field")
                        ?.querySelector(`[data-validacion-para="${inicio.id}"]`);
                    if (ayudaInicio) {
                        ayudaInicio.textContent = inicio.validationMessage;
                        ayudaInicio.hidden = !inicio.validationMessage;
                    } else if (inicio.validationMessage) {
                        const nuevaAyuda = document.createElement("small");
                        nuevaAyuda.className = "rrhh-field-feedback";
                        nuevaAyuda.dataset.validacionPara = inicio.id;
                        nuevaAyuda.setAttribute("aria-live", "polite");
                        nuevaAyuda.textContent = inicio.validationMessage;
                        inicio.closest(".rrhh-form-field")?.append(nuevaAyuda);
                    }
                    inicio.setAttribute("aria-invalid", inicio.validationMessage ? "true" : "false");
                    if (avisoFechas) {
                        avisoFechas.textContent = inicioMinimo
                            ? `El nuevo contrato podrá iniciar desde ${inicioMinimo}; el periodo actual está cubierto hasta ${fechaCubiertaHasta}.`
                            : "";
                    }
                };
                inicio.addEventListener("input", validarFechas);
                inicio.addEventListener("change", validarFechas);
                fin.addEventListener("input", validarFechas);
                fin.addEventListener("change", validarFechas);
                formularioRenovacion.addEventListener("submit", (evento) => {
                    validarFechas();
                    if (!formularioRenovacion.reportValidity()) evento.preventDefault();
                });
                validarFechas();
            }

            const inputContratoFirmado = document.getElementById("renovacion-contrato-firmado");
            inputContratoFirmado?.addEventListener("change", () => {
                const nombre = document.getElementById("renovacion-contrato-firmado-nombre");
                if (nombre) nombre.textContent = inputContratoFirmado.files?.[0]?.name
                    || "Ningún archivo seleccionado";
            });
        })();
        (() => {
            const form = document.getElementById("rrhh-registration-form");
            if (!form) return;

            const error = document.getElementById("rrhh-upload-error");
            const mensajeVacio = document.getElementById("rrhh-no-adjuntos");
            const botonCompletar = form.dataset.edicionContratacion === "true"
                ? form.querySelector("[data-completar-registro]") : null;
            const avisoCompletar = document.getElementById("rrhh-completion-hint");
            const camposContratacion = form.querySelectorAll(
                ".step-contract input, .step-contract select, .step-contract textarea"
            );
            const camposCondicionales = form.querySelectorAll("[data-valor-para]");
            const botonVerFaltantes = form.querySelector("[data-ver-faltantes]");
            const tiposAdjuntosVigentes = new Set(
                (form.dataset.adjuntosVigentes || "").split(",").filter(Boolean)
            );
            const maximoArchivo = 10 * 1024 * 1024;
            const maximoSolicitud = 50 * 1024 * 1024;
            const salarioVisible = form.querySelector("#salario");
            const salarioNumerico = form.querySelector("#salario-valor");

            if (salarioVisible && salarioNumerico) {
                const actualizarSalario = (evento) => {
                    const cursor = salarioVisible.selectionStart ?? salarioVisible.value.length;
                    const caracteresAntes = salarioVisible.value
                        .slice(0, cursor).replace(/\./g, "").length;
                    const limpio = salarioVisible.value.replace(/[^\d,]/g, "");
                    const separadorDecimal = limpio.indexOf(",");
                    const enteroOriginal = (separadorDecimal < 0
                        ? limpio : limpio.slice(0, separadorDecimal)).replace(/\D/g, "");
                    const entero = enteroOriginal.replace(/^0+(?=\d)/, "");
                    const tieneDecimal = separadorDecimal >= 0;
                    const decimal = tieneDecimal
                        ? limpio.slice(separadorDecimal + 1).replace(/\D/g, "").slice(0, 2)
                        : "";
                    const valorSinAgrupar = entero + (tieneDecimal ? `,${decimal}` : "");
                    const valorVisible = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
                        + (tieneDecimal ? `,${decimal}` : "");
                    salarioVisible.value = valorVisible;
                    salarioNumerico.value = entero
                        ? entero + (tieneDecimal && decimal ? `.${decimal}` : "")
                        : "";

                    const valido = /^\d+(?:,\d{1,2})?$/.test(valorSinAgrupar)
                        && Number(salarioNumerico.value) <= 99999999.99;
                    salarioVisible.setCustomValidity(valido
                        ? "" : "Ingresa un salario válido, máximo 99.999.999,99.");
                    salarioVisible.setAttribute("aria-invalid", String(!valido));

                    if (evento) {
                        let nuevaPosicion = 0;
                        let caracteresContados = 0;
                        while (nuevaPosicion < valorVisible.length
                                && caracteresContados < caracteresAntes) {
                            if (valorVisible[nuevaPosicion] !== ".") caracteresContados++;
                            nuevaPosicion++;
                        }
                        salarioVisible.setSelectionRange(nuevaPosicion, nuevaPosicion);
                    }
                };
                salarioVisible.addEventListener("input", actualizarSalario);
                salarioVisible.addEventListener("change", actualizarSalario);
                actualizarSalario();
            }

            const actualizarAdjuntos = () => {
                const tarjetas = form.querySelectorAll("[data-tipo-adjunto]");
                tarjetas.forEach((concepto) => {
                    concepto.hidden = false;
                });
                if (mensajeVacio) mensajeVacio.hidden = tarjetas.length > 0;
            };

            const actualizarCamposCondicionales = () => {
                form.querySelectorAll("[data-valor-para]").forEach((campo) => {
                    const checkbox = form.querySelector(
                        `[data-requiere-valor="${campo.dataset.valorPara}"]`
                    );
                    const habilitado = checkbox?.checked === true;
                    campo.disabled = !habilitado;
                    campo.required = habilitado;
                    if (!habilitado) {
                        campo.value = "";
                        campo.setCustomValidity("");
                        const ayuda = campo.closest(".rrhh-form-field")
                            ?.querySelector(`[data-validacion-para="${campo.id}"]`);
                        if (ayuda) ayuda.hidden = true;
                        campo.setAttribute("aria-invalid", "false");
                    }
                });
            };

            const obtenerDatosPendientes = () => {
                const faltantes = [];
                const etiquetas = {
                    "tipo-contrato": "Tipo de contrato",
                    "tipo-pago": "Tipo de pago",
                    "fecha-ingreso": "Fecha de ingreso",
                    "fecha-fin": "Fecha de finalización válida",
                    salario: "Salario básico",
                    "eps-busqueda": "EPS",
                    "caja-compensacion-busqueda": "Caja de compensación",
                    "entidad-bancaria": "Entidad bancaria",
                    "numero-cuenta": "Número de cuenta bancaria",
                    afp: "Fondo de pensión (AFP)",
                    eps: "EPS",
                    arl: "ARL",
                    "caja-compensacion": "Caja de compensación",
                    "tarifa-arl": "Tarifa ARL",
                    "condiciones-especiales": "Descripción de condiciones especiales"
                };
                const fechaIngreso = form.querySelector("#fecha-ingreso");
                const fechaFin = form.querySelector("#fecha-fin");
                const fechaFinInvalida = fechaIngreso.value && fechaFin.value
                    && fechaFin.value <= fechaIngreso.value;
                fechaFin.setCustomValidity(fechaFinInvalida
                    ? "La fecha de finalización debe ser posterior a la fecha de ingreso."
                    : "");

                camposContratacion.forEach((campo) => {
                    if (campo.disabled || campo.type === "hidden" || campo.type === "checkbox") return;
                    if (campo.closest(".rrhh-contract-concept-row")) return;
                    if (!campo.checkValidity()) {
                        if (campo.id === "fecha-fin" && fechaFinInvalida) return;
                        const etiqueta = etiquetas[campo.id]
                            || campo.closest(".rrhh-form-field")?.querySelector("label")
                                ?.textContent.replace("*", "").trim()
                            || campo.labels?.[0]?.textContent?.replace("*", "").trim();
                        faltantes.push(etiqueta || `Campo de contratación (${campo.id || campo.name || "sin identificar"})`);
                    }
                });

                if (fechaFinInvalida) {
                    faltantes.push("La fecha de finalización debe ser posterior a la fecha de ingreso");
                }

                form.querySelectorAll("[data-rrhh-autocomplete]").forEach((contenedor) => {
                    if (!contenedor.closest(".step-contract")) return;
                    const oculto = contenedor.querySelector('input[type="hidden"]');
                    const buscador = contenedor.querySelector(".rrhh-autocomplete-search");
                    if (!oculto?.value) {
                        faltantes.push(
                            buscador?.id === "eps-busqueda" ? "EPS"
                                : buscador?.id === "caja-compensacion-busqueda"
                                    ? "Caja de compensación"
                                    : "Selección de catálogo"
                        );
                    }
                });

                form.querySelectorAll(".rrhh-contract-concept-row").forEach((fila) => {
                    const selector = fila.querySelector(".concepto-selector")
                        || fila.querySelector(".concepto-selector-id");
                    const nombre = fila.querySelector(".concepto-nombre")?.value
                        || selector?.selectedOptions?.[0]?.text?.trim();
                    const valor = fila.querySelector(".concepto-valor");
                    const conceptoId = selector?.value;
                    if (!conceptoId) {
                        faltantes.push("Selecciona el concepto de una fila de auxilios/bonificaciones");
                    } else if (!valor?.value.trim()) {
                        faltantes.push(`Valor mensual de ${nombre || "concepto seleccionado"}`);
                    }
                });

                form.querySelectorAll(".step-files [data-tipo-adjunto]")
                    .forEach((tarjeta) => {
                        const idTipo = tarjeta.dataset.tipoAdjunto;
                        const archivo = tarjeta.querySelector('input[type="file"]');
                        const adjuntoActual = tiposAdjuntosVigentes.has(idTipo);
                        const archivosSeleccionados = Array.from(archivo?.files || []);
                        const archivosValidos = archivosSeleccionados.length > 0
                            && archivosSeleccionados.every((item) =>
                                item.name.toLowerCase().endsWith(".pdf"));
                        if (!adjuntoActual && !archivosValidos) {
                            const nombre = tarjeta.querySelector(".rrhh-upload-copy strong")
                                ?.textContent.trim();
                            faltantes.push(`Adjunta ${nombre || "el documento requerido"}`);
                        }
                    });
                return [...new Set(faltantes)];
            };

            const actualizarEstadoCompletar = () => {
                if (!botonCompletar) return;
                actualizarCamposCondicionales();
                const faltantes = obtenerDatosPendientes();
                botonCompletar.disabled = faltantes.length > 0;
                if (avisoCompletar) {
                    avisoCompletar.textContent = faltantes.length > 0
                        ? `Pendiente: ${faltantes.join("; ")}.`
                        : "La información y los adjuntos requeridos están completos.";
                    avisoCompletar.hidden = false;
                }
                return faltantes;
            };

            form.addEventListener("rrhh-adjuntos-actualizados", () => {
                actualizarAdjuntos();
                actualizarEstadoCompletar();
            });
            camposContratacion.forEach((campo) => {
                campo.addEventListener("input", actualizarEstadoCompletar);
                campo.addEventListener("change", actualizarEstadoCompletar);
            });
            camposCondicionales.forEach((campo) => {
                campo.addEventListener("input", actualizarEstadoCompletar);
                campo.addEventListener("change", actualizarEstadoCompletar);
            });
            form.querySelectorAll("[data-requiere-valor]").forEach((checkbox) => {
                checkbox.addEventListener("change", actualizarEstadoCompletar);
            });
            botonVerFaltantes?.addEventListener("click", () => {
                const faltantes = actualizarEstadoCompletar() || [];
                window.mostrarAppToast(
                    faltantes.length
                        ? `Para completar el registro falta: ${faltantes.join("; ")}.`
                        : "No hay datos pendientes. Ya puedes completar el registro.",
                    faltantes.length ? "info" : "success"
                );
            });
            actualizarAdjuntos();
            actualizarEstadoCompletar();

            form.addEventListener("submit", (event) => {
                if (event.submitter === botonCompletar) {
                    const faltantes = actualizarEstadoCompletar() || [];
                    if (faltantes.length) {
                        event.preventDefault();
                        window.mostrarAppToast(
                            `No se puede completar el registro. Falta: ${faltantes.join("; ")}.`,
                            "error"
                        );
                        return;
                    }
                }
                const seleccionados = Array.from(
                    form.querySelectorAll('input[type="file"][name^="archivo-"]')
                )
                    .flatMap((control) => Array.from(control.files));
                const excedeIndividual = seleccionados.some((archivo) => archivo.size > maximoArchivo);
                const total = seleccionados.reduce((suma, archivo) => suma + archivo.size, 0);
                if (excedeIndividual || total > maximoSolicitud) {
                    event.preventDefault();
                    error.hidden = false;
                    error.textContent = excedeIndividual
                        ? "Cada PDF debe pesar máximo 10 MB."
                        : "El total de archivos adjuntos no puede superar 50 MB. Reduce el tamaño o divide la carga.";
                    window.mostrarAppToast(error.textContent, "error");
                }
            });

            const contenedorConceptos = document.getElementById("filas-conceptos-contrato");
            const plantillaConceptos = document.getElementById("plantilla-concepto-contrato");
            const botonAgregarConcepto = document.getElementById("agregar-concepto-contrato");
            const panelCatalogoConceptos = document.getElementById("panel-catalogo-conceptos");
            const formatearMiles = (valor) =>
                String(valor || "").replace(/\D/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
            const valorNumerico = (valor) =>
                Number(String(valor || "").replace(/\./g, "").replace(",", ".")) || 0;

            const actualizarTipoConcepto = (fila) => {
                const selector = fila.querySelector(".concepto-selector");
                const tipo = fila.querySelector(".concepto-tipo");
                if (!tipo) return;
                if (selector) {
                    const opcion = selector.options[selector.selectedIndex];
                    const valorTipo = opcion?.dataset.tipo;
                    tipo.textContent = valorTipo === "AUXILIO" ? "Auxilio"
                        : valorTipo === "BONIFICACION" ? "Bonificación" : "";
                }
            };

            const actualizarTotalConceptos = () => {
                const total = Array.from(contenedorConceptos?.querySelectorAll(".rrhh-contract-concept-row") || [])
                    .reduce((suma, fila) => suma + valorNumerico(
                        fila.querySelector(".concepto-valor")?.value), 0);
                const totalElemento = document.getElementById("total-conceptos-contrato");
                if (totalElemento) totalElemento.textContent = "$" + formatearMiles(total);
            };

            const idsConceptosAsignados = () => new Set(
                Array.from(contenedorConceptos?.querySelectorAll(".rrhh-contract-concept-row") || [])
                    .map(fila => fila.querySelector(".concepto-selector")?.value
                        || fila.querySelector(".concepto-selector-id")?.value)
                    .filter(Boolean));

            const normalizarTextoConcepto = (texto) => String(texto || "")
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .toLowerCase()
                .trim();

            const filtrarCatalogoConceptos = () => {
                const busqueda = document.getElementById("buscar-concepto-contrato");
                const texto = normalizarTextoConcepto(busqueda?.value);
                panelCatalogoConceptos?.querySelectorAll(".rrhh-concept-catalog-item").forEach(item => {
                    const coincide = texto.length > 0
                        && normalizarTextoConcepto(item.dataset.nombre).includes(texto);
                    item.hidden = !coincide || item.disabled;
                });
            };

            const actualizarDisponibilidadCatalogo = () => {
                const asignados = idsConceptosAsignados();
                panelCatalogoConceptos?.querySelectorAll(".rrhh-concept-catalog-item").forEach(item => {
                    const agregado = asignados.has(item.dataset.id);
                    item.disabled = agregado;
                    item.querySelector(".rrhh-concept-catalog-add").textContent =
                        agregado ? "Agregado" : "Agregar";
                });
                filtrarCatalogoConceptos();
            };

            const actualizarNombresConceptos = () => {
                Array.from(contenedorConceptos?.querySelectorAll(".rrhh-contract-concept-row") || [])
                    .forEach((fila, indice) => {
                        const id = fila.querySelector(".concepto-selector")
                            || fila.querySelector(".concepto-selector-id");
                        const valor = fila.querySelector(".concepto-valor-real")
                            || fila.querySelector(".rrhh-input-prefix input[type='hidden']");
                        if (id) id.name = `conceptos[${indice}].conceptoId`;
                        if (valor) valor.name = `conceptos[${indice}].valor`;
                    });
                actualizarDisponibilidadCatalogo();
            };

            const agregarFilaConcepto = (item) => {
                if (!contenedorConceptos || !plantillaConceptos) return;
                const fila = plantillaConceptos.content.firstElementChild.cloneNode(true);
                const id = fila.querySelector(".concepto-selector-id");
                const nombre = fila.querySelector(".concepto-nombre");
                const tipo = fila.querySelector(".concepto-tipo");
                id.value = item.dataset.id;
                nombre.value = item.dataset.nombre;
                tipo.textContent = item.dataset.tipo === "AUXILIO" ? "Auxilio" : "Bonificación";
                contenedorConceptos.appendChild(fila);
                actualizarNombresConceptos();
                panelCatalogoConceptos.hidden = true;
                botonAgregarConcepto?.setAttribute("aria-expanded", "false");
                const busqueda = document.getElementById("buscar-concepto-contrato");
                if (busqueda) busqueda.value = "";
                filtrarCatalogoConceptos();
                fila.querySelector(".concepto-valor")?.focus();
            };

            botonAgregarConcepto?.addEventListener("click", () => {
                if (!panelCatalogoConceptos) return;
                panelCatalogoConceptos.hidden = !panelCatalogoConceptos.hidden;
                botonAgregarConcepto.setAttribute("aria-expanded",
                    String(!panelCatalogoConceptos.hidden));
                if (!panelCatalogoConceptos.hidden) {
                    const busqueda = document.getElementById("buscar-concepto-contrato");
                    if (busqueda) {
                        busqueda.value = "";
                        filtrarCatalogoConceptos();
                        busqueda.focus();
                    }
                }
            });
            panelCatalogoConceptos?.addEventListener("click", (event) => {
                const item = event.target.closest(".rrhh-concept-catalog-item");
                if (item && !item.disabled) agregarFilaConcepto(item);
            });
            document.getElementById("buscar-concepto-contrato")?.addEventListener("input", (event) => {
                filtrarCatalogoConceptos();
            });
            contenedorConceptos?.addEventListener("input", (event) => {
                if (!event.target.classList.contains("concepto-valor")) return;
                event.target.value = formatearMiles(event.target.value);
                const fila = event.target.closest(".rrhh-contract-concept-row");
                const oculto = fila?.querySelector(".concepto-valor-real")
                    || fila?.querySelector(".rrhh-input-prefix input[type='hidden']");
                if (oculto) oculto.value = String(valorNumerico(event.target.value));
                actualizarTotalConceptos();
            });
            contenedorConceptos?.addEventListener("click", (event) => {
                if (!event.target.classList.contains("rrhh-concept-remove")) return;
                event.target.closest(".rrhh-contract-concept-row")?.remove();
                actualizarNombresConceptos();
                actualizarTotalConceptos();
            });
            formRegistro?.addEventListener("submit", () => {
                contenedorConceptos?.querySelectorAll(".rrhh-contract-concept-row").forEach((fila) => {
                    const visible = fila.querySelector(".concepto-valor");
                    const oculto = fila.querySelector(".concepto-valor-real")
                        || fila.querySelector(".rrhh-input-prefix input[type='hidden']");
                    if (visible && oculto) oculto.value = String(valorNumerico(visible.value));
                });
            });
            contenedorConceptos?.querySelectorAll(".rrhh-contract-concept-row").forEach((fila) => {
                actualizarTipoConcepto(fila);
                const visible = fila.querySelector(".concepto-valor");
                const oculto = fila.querySelector(".rrhh-input-prefix input[type='hidden']");
                if (visible && oculto && oculto.value) visible.value = formatearMiles(oculto.value);
            });
            actualizarNombresConceptos();
            actualizarTotalConceptos();
            filtrarCatalogoConceptos();

            const mensajeExito = document.querySelector(".alert-success");
            const mensajeError = document.querySelector(".alerta-error");
            if (mensajeExito?.textContent.trim()) {
                window.mostrarAppToast(mensajeExito.textContent.trim(), "success");
            }
            if (mensajeError?.textContent.trim()) {
                window.mostrarAppToast(mensajeError.textContent.trim(), "error");
            }
        })();
