(() => {
    const drawerInfo = {
        area: {
            title: "Nueva área",
            editTitle: "Editar área",
            description: "Registra una nueva área de la organización.",
            editDescription: "Actualiza los datos del área seleccionada.",
            icon: "account_tree",
            createAction: "Crear área",
            editAction: "Guardar área"
        },
        cargo: {
            title: "Nuevo cargo",
            editTitle: "Editar cargo",
            description: "Define un cargo y las áreas donde estará disponible.",
            editDescription: "Actualiza el cargo y sus áreas relacionadas.",
            icon: "badge",
            createAction: "Crear cargo",
            editAction: "Guardar cargo"
        },
        concepto: {
            title: "Nuevo concepto",
            editTitle: "Editar concepto",
            description: "Crea un concepto documental para asignarlo a cargos.",
            editDescription: "Actualiza el concepto documental.",
            icon: "description",
            createAction: "Crear concepto",
            editAction: "Guardar concepto"
        },
        herramienta: {
            title: "Nueva herramienta",
            editTitle: "Editar herramienta",
            description: "Crea una herramienta para asignarla a cargos.",
            editDescription: "Actualiza la herramienta seleccionada.",
            icon: "inventory_2",
            createAction: "Crear herramienta",
            editAction: "Guardar herramienta"
        },
        auxilioBonificacion: {
            title: "Nuevo auxilio o bonificación",
            editTitle: "Editar auxilio o bonificación",
            description: "Crea un concepto disponible para los contratos.",
            editDescription: "Actualiza el concepto seleccionado.",
            icon: "payments",
            createAction: "Crear concepto",
            editAction: "Guardar concepto"
        }
    };
    const backdrop = document.getElementById("gestion-cargos-backdrop");
    let activeDrawer = null;
    let returnFocus = null;

    const setDrawerMode = (drawer, isEditing) => {
        const info = drawerInfo[drawer.dataset.entity];
        const heading = drawer.querySelector(".catalog-drawer-heading h2");
        const description = drawer.querySelector(".catalog-drawer-heading p");
        const submit = drawer.querySelector('button[type="submit"]');
        if (!info || !heading || !description || !submit) return;
        heading.textContent = isEditing ? info.editTitle : info.title;
        description.textContent = isEditing ? info.editDescription : info.description;
        drawer.setAttribute("aria-label", heading.textContent);
        submit.lastChild.textContent = isEditing ? info.editAction : info.createAction;
        const codigo = drawer.querySelector('input[name="codigo"]');
        if (codigo && drawer.dataset.entity === "concepto") codigo.readOnly = isEditing;
    };

    const abrir = (drawer, isEditing = false) => {
        if (!drawer) return;
        if (!activeDrawer) returnFocus = document.activeElement;
        if (activeDrawer && activeDrawer !== drawer) cerrar(activeDrawer, false);
        activeDrawer = drawer;
        drawer.hidden = false;
        drawer.setAttribute("aria-hidden", "false");
        setDrawerMode(drawer, isEditing);
        document.body.classList.add("catalog-drawer-open");
        if (backdrop) backdrop.hidden = false;
        requestAnimationFrame(() => {
            drawer.querySelector('input:not([type="hidden"]):not([type="checkbox"]), button:not(.catalog-drawer-close)')?.focus();
        });
    };

    const cerrar = (drawer = activeDrawer, restoreFocus = true) => {
        if (!drawer) return;
        drawer.hidden = true;
        drawer.setAttribute("aria-hidden", "true");
        if (activeDrawer === drawer) activeDrawer = null;
        if (!activeDrawer) {
            document.body.classList.remove("catalog-drawer-open");
            if (backdrop) backdrop.hidden = true;
            if (restoreFocus && returnFocus instanceof HTMLElement && returnFocus.isConnected) {
                returnFocus.focus();
            }
            returnFocus = null;
        }
    };

    document.querySelectorAll(".catalog-drawer[data-entity]").forEach((drawer) => {
        const entity = drawer.dataset.entity;
        const info = drawerInfo[entity];
        if (!info) return;
        drawer.setAttribute("role", "dialog");
        drawer.setAttribute("aria-modal", "true");
        drawer.setAttribute("aria-hidden", "true");
        const header = document.createElement("div");
        header.className = "catalog-drawer-header";
        const icon = document.createElement("span");
        icon.className = "catalog-drawer-icon material-symbols";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = info.icon;
        const headingWrap = document.createElement("div");
        headingWrap.className = "catalog-drawer-heading";
        const title = document.createElement("h2");
        const description = document.createElement("p");
        headingWrap.append(title, description);
        const close = document.createElement("button");
        close.type = "button";
        close.className = "catalog-drawer-close";
        close.setAttribute("aria-label", "Cerrar panel");
        close.title = "Cerrar";
        const closeIcon = document.createElement("span");
        closeIcon.className = "material-symbols";
        closeIcon.setAttribute("aria-hidden", "true");
        closeIcon.textContent = "close";
        close.append(closeIcon);
        header.append(icon, headingWrap, close);
        drawer.prepend(header);
        document.body.append(drawer);
        close.addEventListener("click", () => cerrar(drawer));
        drawer.querySelectorAll("[data-gestion-cerrar]").forEach((button) => {
            button.addEventListener("click", () => cerrar(drawer));
        });
        if (drawer.dataset.edicion === "true") abrir(drawer, true);
    });

    document.querySelectorAll("[data-gestion-crear]").forEach((button) => {
        button.addEventListener("click", () => {
            const drawer = document.querySelector(
                `.catalog-drawer[data-entity="${button.dataset.gestionCrear}"]`
            );
            const form = drawer?.querySelector("form");
            if (!drawer || !form) return;
            form.reset();
            const id = form.querySelector('input[name="id"]');
            if (id) id.value = "";
            form.querySelectorAll(
                'input[name="codigo"], input[name="nombre"], input[name="descripcion"], input[name="orden"], textarea[name="descripcion"]'
            ).forEach((input) => {
                input.value = "";
            });
            const grupo = form.querySelector('select[name="grupo"]');
            if (grupo) grupo.value = "INGRESO";
            form.querySelectorAll('input[type="checkbox"][name="areaIds"]').forEach((checkbox) => {
                checkbox.checked = false;
            });
            form.querySelectorAll(
                'input[type="checkbox"][name="activo"], input[type="checkbox"][name="activa"]'
            ).forEach((checkbox) => {
                checkbox.checked = true;
            });
            const multiples = form.querySelector('input[type="checkbox"][name="permiteMultiplesVigentes"]');
            if (multiples) multiples.checked = false;
            abrir(drawer);
        });
    });

    backdrop?.addEventListener("click", () => cerrar());
    document.addEventListener("keydown", (event) => {
        if (!activeDrawer) return;
        if (event.key === "Escape") {
            event.preventDefault();
            cerrar();
        } else if (event.key === "Tab") {
            const focusable = [...activeDrawer.querySelectorAll(
                'button:not(:disabled), input:not(:disabled), select:not(:disabled), [href], [tabindex]:not([tabindex="-1"])'
            )].filter((element) => element.getClientRects().length > 0);
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }
    });

    document.querySelectorAll(".permission-management-content").forEach((section) => {
        const search = section.querySelector("[data-gestion-buscar]");
        const status = section.querySelector("[data-gestion-estado]");
        const clear = section.querySelector("[data-gestion-limpiar]");
        const rows = [...section.querySelectorAll("[data-gestion-fila]")];
        const noResults = section.querySelector("[data-gestion-sin-resultados]");
        const filter = () => {
            const query = search?.value.trim().toLocaleLowerCase("es") || "";
            const selectedStatus = status?.value || "";
            let visible = 0;
            rows.forEach((row) => {
                const matches = row.textContent.toLocaleLowerCase("es").includes(query)
                    && (!selectedStatus || row.dataset.estado === selectedStatus);
                row.hidden = !matches;
                if (matches) visible += 1;
            });
            if (noResults) noResults.hidden = rows.length === 0 || visible !== 0;
        };
        search?.addEventListener("input", filter);
        status?.addEventListener("change", filter);
        clear?.addEventListener("click", () => {
            if (search) search.value = "";
            if (status) status.value = "";
            filter();
            search?.focus();
        });
    });
})();
