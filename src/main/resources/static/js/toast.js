(() => {
    let toastRoot;

    const elevarRaiz = () => {
        if (!toastRoot) return;

        toastRoot.classList.add('toast-root-visible');
        if (typeof toastRoot.showPopover !== 'function') {
            toastRoot.removeAttribute('popover');
            return;
        }

        try {
            if (toastRoot.matches(':popover-open')) toastRoot.hidePopover();
            toastRoot.showPopover();
        } catch (error) {
            // Si el popover no puede abrirse, quitarlo permite el fallback fixed.
            toastRoot.removeAttribute('popover');
        }
    };

    const obtenerRaiz = () => {
        if (toastRoot) return toastRoot;

        toastRoot = document.createElement('div');
        toastRoot.id = 'toast-root';
        if (typeof toastRoot.showPopover === 'function') {
            toastRoot.setAttribute('popover', 'manual');
        }
        toastRoot.setAttribute('role', 'status');
        toastRoot.setAttribute('aria-live', 'polite');
        document.body.appendChild(toastRoot);

        const dialogObserver = new MutationObserver((mutations) => {
            const seAbrioDialogo = mutations.some(({ target, attributeName }) =>
                attributeName === 'open' && window.HTMLDialogElement
                    && target instanceof window.HTMLDialogElement && target.open);
            if (seAbrioDialogo && toastRoot.childElementCount) elevarRaiz();
        });
        dialogObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['open'],
            subtree: true
        });

        return toastRoot;
    };

    window.mostrarAppToast = (mensaje, tipo = 'success') => {
        if (!mensaje) return;

        const root = obtenerRaiz();
        const itemsExistentes = [...root.querySelectorAll('.toast-item')];
        if (itemsExistentes.some(item => item.textContent === mensaje
                && item.classList.contains(`toast-${tipo}`))) {
            return;
        }
        const item = document.createElement('div');
        item.className = `toast-item toast-${tipo}`;
        item.textContent = mensaje;
        root.appendChild(item);
        elevarRaiz();

        window.setTimeout(() => {
            item.classList.add('toast-hide');
            window.setTimeout(() => {
                item.remove();
                if (!root.childElementCount) {
                    root.classList.remove('toast-root-visible');
                    if (typeof root.hidePopover === 'function' && root.matches(':popover-open')) {
                        root.hidePopover();
                    }
                }
            }, 400);
        }, 3000);
    };

    // Los mensajes flash deben mostrarse aunque otro script de la página falle.
    // Este bloque no depende de recursos-humanos.js ni de sus eventos.
    const mostrarMensajesFlash = () => {
        document.querySelectorAll('.alert-success, .alerta-error').forEach((mensaje) => {
            if (mensaje.dataset.toastMostrado === 'true') return;
            const texto = mensaje.textContent.trim();
            if (!texto) return;
            mensaje.dataset.toastMostrado = 'true';
            window.mostrarAppToast(
                texto,
                mensaje.classList.contains('alert-success') ? 'success' : 'error'
            );
        });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mostrarMensajesFlash, { once: true });
    } else {
        mostrarMensajesFlash();
    }
})();