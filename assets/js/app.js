let appData = { usuarios: [], libros: [], solicitudes: [], historico: [] };
let currentUser = null;
let libroActual = null;

async function apiCall(action, payload = null) {
    const url = `api/api.php?action=${action}`;
    const options = payload ? { method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json' } } : {};
    try {
        const res = await fetch(url, options);
        if (!res.ok) throw new Error("Error en BD");
        return await res.json();
    } catch (e) {
        showToast("Error de conexión con la base de datos local.", "error");
        console.error(e); return null;
    }
}

async function inicializarApp() {
    appData = await apiCall('getInitialData');
    if (!appData) return;

    const select = document.getElementById('role-selector');
    select.innerHTML = '';
    appData.usuarios.forEach(u => {
        let title = `${u.nombre} (${u.rol_nombre})`;
        select.innerHTML += `<option value="${u.id}">${title}</option>`;
    });

    currentUser = appData.usuarios[0];
    actualizarInterfazRol();
    renderTable(appData.libros);
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container'); if (!container) return;
    const toast = document.createElement('div'); toast.className = `toast ${type}`;
    let icon = type === 'success' ? 'fa-check-circle' : (type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle');
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast); setTimeout(() => { toast.style.animation = 'slideInRight 0.3s ease reverse forwards'; setTimeout(() => toast.remove(), 300); }, 4000);
}

async function logHistory(accion, libro = "-", area = "-", campo = "-", valAnt = "-", valNue = "-", comentario = "-") {
    const h = new Date(); const f = `${String(h.getDate()).padStart(2, '0')}/${String(h.getMonth() + 1).padStart(2, '0')}/${h.getFullYear()} ${String(h.getHours()).padStart(2, '0')}:${String(h.getMinutes()).padStart(2, '0')}`;
    const payload = { fecha: f, autor_id: currentUser.id, accion, libro, area, campo, valAnt, valNue, comentario };
    await apiCall('logHistorico', payload);
    appData.historico.unshift({ ...payload, autor_nombre: currentUser.nombre });
}

function checkPermisosEdicion() {
    if (!currentUser) return false;
    if (currentUser.is_admin === 1) return true;
    if (libroActual && currentUser.supervisorDeIds.includes(parseInt(libroActual.id))) return true;
    return false;
}

function actualizarInterfazRol() {
    if (!currentUser) return;
    const btnVerSol = document.getElementById('btn-ver-solicitudes');
    const btnHist = document.getElementById('btn-ver-historico');
    const wArea = document.getElementById('wrap-filtro-area');
    const wMisLibros = document.getElementById('wrap-filtro-mis-libros');

    if (currentUser.is_admin === 1) {
        wArea.style.display = 'flex'; wMisLibros.style.display = 'none'; btnHist.style.display = 'block';
    } else if (currentUser.rol_nombre === 'Supervisor') {
        wArea.style.display = 'none'; wMisLibros.style.display = 'flex'; btnHist.style.display = 'none';
    } else {
        wArea.style.display = 'none'; wMisLibros.style.display = 'none'; btnHist.style.display = 'none';
    }

    const myReqs = appData.solicitudes.filter(s => parseInt(s.receptor_id) === currentUser.id || (currentUser.is_admin === 1 && parseInt(s.receptor_id) === 5));
    if (myReqs.length > 0 && (currentUser.rol_nombre === 'Supervisor' || currentUser.is_admin === 1)) {
        btnVerSol.style.display = 'block'; btnVerSol.className = 'lb-btn lb-btn-naranja'; document.getElementById('contador-solicitudes').innerText = myReqs.length;
    } else if (currentUser.rol_nombre === 'Supervisor' || currentUser.is_admin === 1) {
        btnVerSol.style.display = 'block'; btnVerSol.className = 'lb-btn lb-btn-gris'; document.getElementById('contador-solicitudes').innerText = 0;
    } else {
        btnVerSol.style.display = 'none';
    }
}

function renderBandejaSolicitudes() {
    const body = document.getElementById('lista-solicitudes-body'); body.innerHTML = '';
    const myReqs = appData.solicitudes.filter(s => parseInt(s.receptor_id) === currentUser.id || (currentUser.is_admin === 1 && parseInt(s.receptor_id) === 5));

    if (myReqs.length === 0) { body.innerHTML = '<p class="lb-texto-muted" style="text-align:center;">No hay solicitudes pendientes.</p>'; return; }

    myReqs.forEach((sol) => {
        let infoDiff = ''; let botones = '';

        if (sol.tipo === 'nueva_empresa') {
            infoDiff = `<div class="lb-cambio-diff"><div class="add"><i class="fa-solid fa-building"></i> ${sol.empresaNombre} (Grupo: ${sol.grupo} | Cod: ${sol.codigoERP})</div></div>`;
            botones = `<button class="lb-btn lb-btn-naranja btn-crear-libro-asignado" data-id="${sol.id}">Crear Libro</button>`;
        } else {
            if (sol.tipo === 'texto') infoDiff = `<div class="lb-cambio-diff"><div class="del">- ${sol.valorAnterior}</div><div class="add">+ ${sol.valorNuevo}</div></div>`;
            else if (sol.tipo === 'calendario') infoDiff = `<div class="lb-cambio-diff"><div class="del">${sol.valorAnterior}</div><div class="add">+ EVENTO (${sol.campo}): ${sol.valorNuevo}</div></div>`;

            botones = `
                <button class="lb-btn lb-btn-outline btn-rechazar-sol" data-id="${sol.id}">Rechazar</button>
                <button class="lb-btn lb-btn-naranja btn-aceptar-sol" data-id="${sol.id}">Aceptar</button>
            `;
        }

        body.innerHTML += `
        <div class="lb-solicitud-card">
            <p><strong>De:</strong> ${sol.autor_nombre}</p><p><strong>Empresa:</strong> ${sol.empresaNombre}</p><p><strong>Petición:</strong> ${sol.tipo}</p>
            ${infoDiff}<p style="color:#666; font-style:italic;">"${sol.comentario}"</p>
            <div style="text-align:right; margin-top:10px;">${botones}</div>
        </div>`;
    });

    // Rechazar
    document.querySelectorAll('.btn-rechazar-sol').forEach(b => b.addEventListener('click', async e => {
        const id = parseInt(e.target.dataset.id); const idx = appData.solicitudes.findIndex(s => parseInt(s.id) === id); const s = appData.solicitudes[idx];
        const motivo = prompt("Motivo del rechazo (opcional):");
        if (motivo !== null) {
            await apiCall('delSolicitud', { id: id });
            await logHistory(`Rechazó solicitud`, s.empresaNombre, s.area, s.campo, s.valorAnterior, s.valorNuevo, motivo || "-");
            appData.solicitudes.splice(idx, 1);
            showToast(`Solicitud rechazada.`, 'info'); renderBandejaSolicitudes(); actualizarInterfazRol();
        }
    }));

    // Aceptar Propuestas de Cambios
    document.querySelectorAll('.btn-aceptar-sol').forEach(b => b.addEventListener('click', async e => {
        const id = parseInt(e.target.dataset.id); const idx = appData.solicitudes.findIndex(s => parseInt(s.id) === id); const s = appData.solicitudes[idx];

        const lb = appData.libros.find(l => parseInt(l.id) === parseInt(s.libro_id));
        if (lb) {
            if (s.tipo === 'texto') lb.detalle.importantes.segurosSociales[0] = s.valorNuevo;
            else { if (!lb.detalle.nomina.calendarioEventos) lb.detalle.nomina.calendarioEventos = {}; lb.detalle.nomina.calendarioEventos[s.campo] = lb.detalle.nomina.calendarioEventos[s.campo] ? lb.detalle.nomina.calendarioEventos[s.campo] + '\n' + s.valorNuevo : s.valorNuevo; }
            lb.ultimaAct = `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;

            await apiCall('updateLibro', lb);
            await logHistory(`Aceptó cambio`, lb.empresa, lb.area, s.campo, s.valorAnterior, s.valorNuevo, "-");
            if (document.getElementById('lb-vista-detalle').style.display === 'flex' && libroActual && libroActual.id === lb.id) abrirDetalle(lb);
        }

        await apiCall('delSolicitud', { id: id });
        appData.solicitudes.splice(idx, 1);
        renderBandejaSolicitudes(); actualizarInterfazRol(); aplicarFiltros();
        showToast(`Cambio aprobado. Notificado a ${s.autor_nombre}.`, 'success');
    }));

    // Crear Libro desde Notificación (Flujo del Supervisor)
    document.querySelectorAll('.btn-crear-libro-asignado').forEach(b => b.addEventListener('click', async e => {
        const id = parseInt(e.target.dataset.id); const idx = appData.solicitudes.findIndex(s => parseInt(s.id) === id); const s = appData.solicitudes[idx];

        const nLibro = { grupo: s.grupo, empresa: s.empresaNombre, codigoERP: s.codigoERP, area: s.area, estado: "Pendiente", ultimaAct: "Recién creado", supervisor_id: currentUser.id, detalle: { cif: "-", cnae: "-", representante: "-", nominas: 0, centros: [], contactos: [], observaciones: "Pendiente de rellenar", importantes: null, nomina: null, procesos: null, adjuntos: [] } };
        const resC = await apiCall('createLibro', nLibro);

        await apiCall('delSolicitud', { id: id });
        await logHistory(`Creó libro asignado`, s.empresaNombre, s.area, "Nuevo", "-", "Estado: Pendiente");

        nLibro.id = resC.id; nLibro.supervisor_nombre = currentUser.nombre;
        appData.libros.push(nLibro); currentUser.supervisorDeIds.push(resC.id);
        appData.solicitudes.splice(idx, 1);

        document.getElementById('lb-modal-solicitudes').style.display = 'none';
        actualizarInterfazRol(); aplicarFiltros(); abrirDetalle(nLibro);
        showToast("Libro creado y abierto para su edición.", 'success');
    }));
}

function renderListaHistorico() {
    const fLib = document.getElementById('hist-filtro-libro').value.toLowerCase();
    const fAre = document.getElementById('hist-filtro-area').value.toLowerCase();
    const fPer = document.getElementById('hist-filtro-persona').value.toLowerCase();
    const fFec = document.getElementById('hist-filtro-fecha').value;

    const filtrados = appData.historico.filter(h =>
        h.libro.toLowerCase().includes(fLib) && h.area.toLowerCase().includes(fAre) && h.autor_nombre.toLowerCase().includes(fPer) && h.fecha.includes(fFec)
    );

    const body = document.getElementById('lista-historico-body');
    let html = '<table class="lb-historico-table"><thead><tr><th>Fecha</th><th>Autor</th><th>Acción</th><th>Libro</th><th>Área</th><th>Campo</th><th>Anterior</th><th>Nuevo</th><th>Comentario</th></tr></thead><tbody>';
    if (filtrados.length === 0) { html += '<tr><td colspan="9" style="text-align:center;">No hay registros</td></tr>'; }
    else { filtrados.forEach(h => { html += `<tr><td>${h.fecha}</td><td><strong>${h.autor_nombre}</strong></td><td>${h.accion}</td><td>${h.libro}</td><td>${h.area}</td><td>${h.campo}</td><td class="val-ant">${h.valAnt}</td><td class="val-nue">${h.valNue}</td><td style="font-style:italic;">${h.comentario}</td></tr>`; }); }
    body.innerHTML = html + '</tbody></table>';
}

document.addEventListener('DOMContentLoaded', async () => {
    await inicializarApp();

    document.getElementById('role-selector').addEventListener('change', (e) => {
        currentUser = appData.usuarios.find(u => parseInt(u.id) === parseInt(e.target.value));
        document.getElementById('filtro-mis-libros').checked = false;
        actualizarInterfazRol(); aplicarFiltros();
        document.getElementById('lb-vista-detalle').style.display = 'none'; document.getElementById('lb-vista-listado').style.display = 'flex';
        showToast("Simulando rol: " + currentUser.nombre, 'info');
    });

    ['filtro-empresa', 'filtro-codigo', 'filtro-grupo'].forEach(id => { document.getElementById(id).addEventListener('input', aplicarFiltros); });
    ['filtro-area', 'filtro-estado', 'filtro-mis-libros', 'filtro-supervisor'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', aplicarFiltros); });

    document.getElementById('btn-limpiar-filtros').addEventListener('click', () => {
        ['filtro-empresa', 'filtro-codigo', 'filtro-grupo', 'filtro-area', 'filtro-estado', 'filtro-supervisor'].forEach(id => { if (document.getElementById(id)) document.getElementById(id).value = ''; });
        document.getElementById('filtro-mis-libros').checked = false; aplicarFiltros();
    });

    document.getElementById('btn-volver').addEventListener('click', () => {
        document.getElementById('lb-vista-detalle').style.display = 'none'; document.getElementById('lb-vista-listado').style.display = 'flex';
        clearHighlights(); document.getElementById('input-busqueda-activa').value = ''; renderTable(appData.libros);
    });

    document.querySelectorAll('.lb-tab').forEach(t => t.addEventListener('click', e => {
        mostrarPestana(e.target.dataset.target); highlightText(document.getElementById('input-busqueda-activa').value);
    }));

    // ================= GENERADOR AVANZADO DE PDF =================
    const btnImprimir = document.getElementById('btn-imprimir');
    if (btnImprimir) {
        btnImprimir.addEventListener('click', () => {
            if (!libroActual) return;
            showToast("Estructurando documento PDF...", "info");

            // 1. Extraer datos clave
            const h = new Date();
            const fechaHoy = `${String(h.getDate()).padStart(2, '0')}/${String(h.getMonth() + 1).padStart(2, '0')}/${h.getFullYear()}`;
            const version = libroActual.version || "1.0";
            const det = libroActual.detalle || {};
            const supervisor = libroActual.supervisor_nombre || "No asignado";

            // 2. Construir Eventos del Calendario
            let htmlEventos = '<p>No hay eventos registrados en el calendario.</p>';
            if (det.nomina && det.nomina.calendarioEventos && Object.keys(det.nomina.calendarioEventos).length > 0) {
                htmlEventos = `<table class="pdf-tabla"><thead><tr><th style="width:20%;">Fecha</th><th>Evento(s)</th></tr></thead><tbody>`;
                for (const [fecha, evento] of Object.entries(det.nomina.calendarioEventos)) {
                    htmlEventos += `<tr><td><strong>${fecha}</strong></td><td>${evento.replace(/\n/g, '<br>')}</td></tr>`;
                }
                htmlEventos += `</tbody></table>`;
            }

            // 3. Generar la estructura HTML
            const htmlPDF = `
                <div class="pdf-watermark">VASALTO VER ${version} - ${fechaHoy}</div>

                <div class="pdf-portada">
                    <div class="pdf-logo">VASALTO</div>
                    <div class="pdf-subtitle">tech and talent</div>
                    <h1 class="pdf-title">Libro Blanco Corporativo</h1>
                    <h2 class="pdf-company">${libroActual.empresa}</h2>
                    <div class="pdf-footer">
                        <p><strong>Grupo:</strong> ${libroActual.grupo} | <strong>Código ERP:</strong> ${libroActual.codigoERP}</p>
                        <p><strong>Área:</strong> ${libroActual.area}</p>
                        <p><strong>Supervisor Responsable:</strong> ${supervisor}</p>
                        <p><strong>Versión del Documento:</strong> ${version}</p>
                        <p><strong>Fecha de exportación:</strong> ${fechaHoy}</p>
                        <p style="font-size: 9pt; color:#888; margin-top:10px;">Documento de uso interno y confidencial.</p>
                    </div>
                </div>

                <div class="salto-pagina"></div>
                <div class="pdf-indice">
                    <h2>Índice del Documento</h2>
                    <ul>
                        <li>1. Ficha de Empresa y Contactos</li>
                        <li>2. Datos Importantes y Configuración</li>
                        <li>3. Información de Nómina y Calendario</li>
                        <li>4. Explicación de Procesos y Cálculos</li>
                    </ul>
                </div>

                <div class="salto-pagina"></div>
                <div class="pdf-seccion">
                    <h2 class="pdf-h2">1. Ficha de Empresa y Contactos</h2>
                    <h3 class="pdf-h3">Información General</h3>
                    <table class="pdf-tabla">
                        <tr><td style="width: 30%; background:#f0f2f5;"><strong>CIF</strong></td><td>${det.cif || '-'}</td></tr>
                        <tr><td style="background:#f0f2f5;"><strong>Razón Social</strong></td><td>${libroActual.empresa}</td></tr>
                        <tr><td style="background:#f0f2f5;"><strong>CNAE</strong></td><td>${det.cnae || '-'}</td></tr>
                        <tr><td style="background:#f0f2f5;"><strong>Representante</strong></td><td>${det.representante || '-'}</td></tr>
                        <tr><td style="background:#f0f2f5;"><strong>Nº Nóminas aprox.</strong></td><td>${det.nominas || '-'}</td></tr>
                    </table>
                    
                    <h3 class="pdf-h3">Directorio de Contactos</h3>
                    <table class="pdf-tabla">
                        <thead><tr><th>Nombre</th><th>Email</th><th>Teléfono</th><th>Canal</th><th>Observaciones</th></tr></thead>
                        <tbody>
                            ${det.contactos && det.contactos.length > 0
                    ? det.contactos.map(c => `<tr><td>${c.nombre}</td><td><a href="mailto:${c.email}">${c.email}</a></td><td>${c.tel}</td><td>${c.canal}</td><td>${c.obs}</td></tr>`).join('')
                    : '<tr><td colspan="5">Sin contactos registrados.</td></tr>'}
                        </tbody>
                    </table>
                </div>

                <div class="salto-pagina"></div>
                <div class="pdf-seccion">
                    <h2 class="pdf-h2">2. Datos Importantes y Configuración</h2>
                    
                    <div class="evitar-corte">
                        <h3 class="pdf-h3">Pago Seguros Sociales</h3>
                        <ul class="pdf-lista">
                            ${det.importantes?.segurosSociales ? det.importantes.segurosSociales.map(i => `<li>${i}</li>`).join('') : '<li>-</li>'}
                        </ul>
                    </div>

                    <div class="evitar-corte">
                        <h3 class="pdf-h3">Peculiaridades del Cliente</h3>
                        ${det.importantes?.peculiaridades ? det.importantes.peculiaridades.map(p => `
                            <strong>${p.categoria}</strong>
                            <ul class="pdf-lista">${p.items.map(i => `<li>${i}</li>`).join('')}</ul>
                        `).join('') : '<p>-</p>'}
                    </div>
                </div>

                <div class="salto-pagina"></div>
                <div class="pdf-seccion">
                    <h2 class="pdf-h2">3. Información de Nómina y Calendario</h2>
                    
                    <div class="evitar-corte">
                        <h3 class="pdf-h3">Variables de Nómina</h3>
                        ${det.nomina?.variables ? det.nomina.variables.map(v => `
                            <strong>${v.categoria}</strong>
                            <ul class="pdf-lista">${v.items.map(i => `<li>${i}</li>`).join('')}</ul>
                        `).join('') : '<p>-</p>'}
                    </div>

                    <div class="evitar-corte">
                        <h3 class="pdf-h3">Calendario Anual de Eventos</h3>
                        ${htmlEventos}
                    </div>
                </div>

                <div class="salto-pagina"></div>
                <div class="pdf-seccion">
                    <h2 class="pdf-h2">4. Explicación de Procesos y Cálculos</h2>
                    
                    ${det.procesos?.explicados ? det.procesos.explicados.map(p => `
                        <div class="evitar-corte">
                            <h3 class="pdf-h3">${p.categoria}</h3>
                            <ul class="pdf-lista">${p.items.map(i => `<li>${i}</li>`).join('')}</ul>
                        </div>
                    `).join('') : '<p>-</p>'}
                    
                    ${det.procesos?.calculos ? det.procesos.calculos.map(c => `
                        <div class="evitar-corte">
                            <h3 class="pdf-h3">Cálculo: ${c.categoria}</h3>
                            <ul class="pdf-lista">${c.items.map(i => `<li>${i}</li>`).join('')}</ul>
                        </div>
                    `).join('') : ''}
                </div>
            `;

            // 4. Inyectar en el DOM, Imprimir y Limpiar
            const zonaImpresion = document.getElementById('zona-impresion-pdf');
            zonaImpresion.innerHTML = htmlPDF;

            // Damos un respiro al DOM para que pinte todo antes de abrir el diálogo
            setTimeout(() => {
                window.print();
                setTimeout(() => { zonaImpresion.innerHTML = ''; }, 1000);
            }, 300);
        });
    }
    document.getElementById('input-busqueda-activa').addEventListener('input', e => highlightText(e.target.value));

    // LÓGICA DE PUBLICAR LIBRO
    document.getElementById('btn-publicar-libro').addEventListener('click', () => { document.getElementById('lb-modal-publicar').style.display = 'flex'; });
    document.getElementById('btn-cerrar-publicar').addEventListener('click', () => { document.getElementById('lb-modal-publicar').style.display = 'none'; });
    document.getElementById('btn-cancelar-publicar').addEventListener('click', () => { document.getElementById('lb-modal-publicar').style.display = 'none'; });

    document.getElementById('btn-confirmar-publicar').addEventListener('click', async () => {
        if (libroActual) {
            libroActual.estado = 'Activo'; libroActual.version = "1.0";
            const h = new Date(); libroActual.ultimaAct = `${String(h.getDate()).padStart(2, '0')}/${String(h.getMonth() + 1).padStart(2, '0')}/${h.getFullYear()}`;
            await apiCall('updateLibro', libroActual);
            await logHistory(`Publicó el libro blanco`, libroActual.empresa, libroActual.area, "Estado", "Pendiente", "Activo");
            document.getElementById('lb-modal-publicar').style.display = 'none'; showToast("Libro publicado y activo.", "success");
            abrirDetalle(libroActual); aplicarFiltros();
        }
    });

    // Modales Base
    const mEv = document.getElementById('lb-modal-evento'); const cEv = () => mEv.style.display = 'none';
    document.getElementById('btn-cerrar-modal').addEventListener('click', cEv); document.getElementById('btn-cancelar-ev-prop')?.addEventListener('click', cEv); document.getElementById('btn-entendido-modal')?.addEventListener('click', cEv);

    const mSol = document.getElementById('lb-modal-solicitudes');
    document.getElementById('btn-cerrar-solicitudes').addEventListener('click', () => mSol.style.display = 'none');
    document.getElementById('btn-ver-solicitudes').addEventListener('click', () => {
        if (appData.solicitudes.filter(s => parseInt(s.receptor_id) === currentUser.id || (currentUser.is_admin === 1 && parseInt(s.receptor_id) === 5)).length > 0) {
            renderBandejaSolicitudes(); mSol.style.display = 'flex';
        }
    });

    const mHist = document.getElementById('lb-modal-historico');
    document.getElementById('btn-cerrar-historico').addEventListener('click', () => mHist.style.display = 'none');
    document.getElementById('btn-ver-historico').addEventListener('click', () => { renderListaHistorico(); mHist.style.display = 'flex'; });
    ['hist-filtro-libro', 'hist-filtro-area', 'hist-filtro-persona', 'hist-filtro-fecha'].forEach(id => { document.getElementById(id).addEventListener('input', renderListaHistorico); });

    window.addEventListener('click', e => {
        if (e.target === mEv) cEv(); if (e.target === mSol) mSol.style.display = 'none'; if (e.target === mHist) mHist.style.display = 'none';
        if (e.target.id === 'lb-modal-propuesta') document.getElementById('lb-modal-propuesta').style.display = 'none';
        if (e.target.id === 'lb-modal-publicar') document.getElementById('lb-modal-publicar').style.display = 'none';
    });
    document.getElementById('btn-cerrar-propuesta').addEventListener('click', () => document.getElementById('lb-modal-propuesta').style.display = 'none');
    document.getElementById('btn-cancelar-propuesta').addEventListener('click', () => document.getElementById('lb-modal-propuesta').style.display = 'none');
});

function highlightText(t) {
    const aT = document.querySelector('.lb-tab-content.active'); if (!aT) return;
    clearHighlights(aT); if (!t.trim()) return;
    const r = new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    function tr(n) {
        if (n.nodeType === 3) {
            const m = n.nodeValue.match(r);
            if (m) { const s = document.createElement('span'); s.innerHTML = n.nodeValue.replace(r, `<mark class="lb-highlight">$1</mark>`); while (s.firstChild) n.parentNode.insertBefore(s.firstChild, n); n.parentNode.removeChild(n); }
        } else if (n.nodeType === 1 && n.nodeName !== 'SCRIPT' && n.nodeName !== 'MARK') Array.from(n.childNodes).forEach(tr);
    }
    tr(aT);
}
function clearHighlights(c = document) { c.querySelectorAll('mark.lb-highlight').forEach(m => { const p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize(); }); }