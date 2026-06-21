function rellenarLista(id, arr) {
    const ul = document.getElementById(id); ul.innerHTML = '';
    if (arr && arr.length > 0) arr.forEach(i => ul.innerHTML += `<li style="margin-bottom:8px;">${i}</li>`);
    else ul.innerHTML = '<li class="lb-texto-muted">Sin datos</li>';
}

function vincularSelect(selId, tgtId, arr, esUsr = false) {
    const sel = document.getElementById(selId); const tgt = document.getElementById(tgtId);
    sel.innerHTML = ''; tgt.innerHTML = '';
    if (!arr || arr.length === 0) { sel.innerHTML = '<option>Sin datos</option>'; sel.disabled = true; tgt.innerHTML = esUsr ? '<tr><td colspan="2" class="lb-texto-muted">No hay credenciales</td></tr>' : '<li class="lb-texto-muted">No hay datos</li>'; return; }
    sel.disabled = false;
    arr.forEach((d, i) => sel.innerHTML += `<option value="${i}">${esUsr ? d.portal : d.categoria}</option>`);
    const act = () => {
        const item = arr[sel.value]; tgt.innerHTML = '';
        if (esUsr) tgt.innerHTML = `<tr><td style="width:50%;">${item.user}</td><td style="width:50%;">${item.pass}</td></tr>`;
        else item.items.forEach(t => tgt.innerHTML += `<li style="margin-bottom:12px;">${t}</li>`);
    };
    sel.onchange = act; act();
}

function renderAdjuntos(arr) {
    const tBody = document.getElementById('det-adjuntos-body'); tBody.innerHTML = '';
    if (!arr || arr.length === 0) { tBody.innerHTML = '<tr><td colspan="5" style="text-align:center;" class="lb-texto-muted">No hay documentos adjuntos.</td></tr>'; return; }
    arr.forEach(doc => {
        const icon = doc.tipo === 'PDF' ? '<i class="fa-solid fa-file-pdf" style="color:#d93025;"></i>' : '<i class="fa-solid fa-image" style="color:#1e8e3e;"></i>';
        tBody.innerHTML += `<tr><td>${icon} <a href="#" style="color:var(--lb-primary); text-decoration:none;">${doc.nombre}</a></td><td>${doc.tipo}</td><td>${doc.fecha}</td><td>${doc.autor}</td><td><button class="lb-btn-icon" title="Descargar"><i class="fa-solid fa-download"></i></button></td></tr>`;
    });
}

function abrirDetalle(libro) {
    try {
        libroActual = libro;
        document.getElementById('detalle-titulo-empresa').innerHTML = `<span style="font-weight:normal; color:#666; font-size:0.9em;">[${libro.area}]</span> ${libro.empresa}`;

        const btnPublicar = document.getElementById('btn-publicar-libro');
        if (libro.estado === 'Pendiente' && checkPermisosEdicion()) btnPublicar.style.display = 'block';
        else btnPublicar.style.display = 'none';

        document.getElementById('det-cif').textContent = libro.detalle?.cif || '-'; document.getElementById('det-nombre').textContent = libro.empresa; document.getElementById('det-cnae').textContent = libro.detalle?.cnae || '-'; document.getElementById('det-rep').textContent = libro.detalle?.representante || '-'; document.getElementById('det-nominas').textContent = libro.detalle?.nominas || '-';
        const tCen = document.getElementById('det-centros-tabla'); tCen.innerHTML = '';
        if (libro.detalle?.centros && libro.detalle.centros.length > 0) libro.detalle.centros.forEach(c => { const p = c.split(' - '); tCen.innerHTML += `<tr><td class="lb-label">${p[0]}</td><td>${p[1] || ''}</td></tr>`; });
        else tCen.innerHTML = '<tr><td colspan="2">Sin centros registrados</td></tr>';

        const tCon = document.getElementById('det-contactos-body'); tCon.innerHTML = '';
        if (libro.detalle?.contactos && libro.detalle.contactos.length > 0) libro.detalle.contactos.forEach(c => tCon.innerHTML += `<tr><td>${c.nombre}</td><td><a href="mailto:${c.email}" target="_blank">${c.email}</a></td><td>${c.tel}</td><td>${c.canal}</td><td>${c.procesoAso || '-'}</td><td>${c.obs}</td></tr>`);
        else tCon.innerHTML = '<tr><td colspan="6" style="text-align:center;" class="lb-texto-muted">No hay contactos</td></tr>';

        const lObs = document.getElementById('det-obs-lista'); lObs.innerHTML = '';
        if (libro.detalle?.observaciones) libro.detalle.observaciones.split('.').filter(o => o.trim() !== '').forEach(o => lObs.innerHTML += `<li>${o.trim()}.</li>`);

        vincularSelect('det-usr-select', 'det-usr-body', [], true); rellenarLista('det-seguros-lista', []); rellenarLista('det-impuestos-lista', []); rellenarLista('det-incidencias-lista', []); vincularSelect('det-peculiaridades-select', 'det-peculiaridades-lista', []); rellenarLista('det-docs-lista', []); vincularSelect('det-variables-select', 'det-variables-lista', []); vincularSelect('det-procesos-select', 'det-procesos-lista', []); vincularSelect('det-calculos-select', 'det-calculos-lista', []);

        if (libro.detalle?.importantes) { vincularSelect('det-usr-select', 'det-usr-body', libro.detalle.importantes.usuarios, true); rellenarLista('det-seguros-lista', libro.detalle.importantes.segurosSociales); rellenarLista('det-impuestos-lista', libro.detalle.importantes.impuestos); rellenarLista('det-incidencias-lista', libro.detalle.importantes.incidencias); vincularSelect('det-peculiaridades-select', 'det-peculiaridades-lista', libro.detalle.importantes.peculiaridades); }
        if (libro.detalle?.nomina) { rellenarLista('det-docs-lista', libro.detalle.nomina.documentacion); vincularSelect('det-variables-select', 'det-variables-lista', libro.detalle.nomina.variables); }
        if (libro.detalle?.procesos) { vincularSelect('det-procesos-select', 'det-procesos-lista', libro.detalle.procesos.explicados); vincularSelect('det-calculos-select', 'det-calculos-lista', libro.detalle.procesos.calculos); }

        renderAdjuntos(libro.detalle?.adjuntos);

        const h = new Date(); const strDate = `${String(h.getDate()).padStart(2, '0')}/${String(h.getMonth() + 1).padStart(2, '0')}/${h.getFullYear()}`;
        const ver = libro.version || "1.0"; 
        const watermark = document.getElementById('pdf-watermark');
        if (watermark) {
            watermark.innerText = `VASALTO VER ${ver} - ${strDate}`;
        }
        const el = document.getElementById('print-empresa-nombre');
        if (el) {
            el.textContent = libro.empresa;
        }
        const elArea = document.getElementById('print-empresa-area');
        if (elArea) {
            elArea.textContent = libro.area;
        }
        const elFecha = document.getElementById('print-fecha');
        if (elFecha) {
            elFecha.textContent = strDate;
        }

        mostrarPestana('tab-informacion-general'); renderCalendario(); inyectarBotonesEdicion();
        const vistaListado = document.getElementById('lb-vista-listado');
        const vistaDetalle = document.getElementById('lb-vista-detalle');

        if (vistaListado) vistaListado.style.display = 'none';
        if (vistaDetalle) vistaDetalle.style.display = 'flex';
    } catch (e) { showToast("Error crítico al cargar el libro.", "error"); console.error(e); }
}

function mostrarPestana(id) {
    document.querySelectorAll('.lb-tab-content').forEach(c => { c.style.display = 'none'; c.classList.remove('active'); });
    document.querySelectorAll('.lb-tab').forEach(t => { if (t.dataset.target === id) t.classList.add('active'); else t.classList.remove('active'); });
    const sel = document.getElementById(id); sel.style.display = 'flex'; sel.classList.add('active');
}

const btnUpload = document.getElementById('btn-upload-file'); const fakeInput = document.getElementById('fake-file-input');
if (btnUpload && fakeInput) {
    btnUpload.addEventListener('click', () => { if (!checkPermisosEdicion()) return showToast("No tienes permisos.", "error"); fakeInput.click(); });
    fakeInput.addEventListener('change', async (e) => {
        if (e.target.files.length > 0) {
            const file = e.target.files[0]; const ext = file.name.split('.').pop().toUpperCase(); const tipo = (ext === 'PDF') ? 'PDF' : 'Imagen';
            const h = new Date(); const d = `${String(h.getDate()).padStart(2, '0')}/${String(h.getMonth() + 1).padStart(2, '0')}/${h.getFullYear()}`;
            if (!libroActual.detalle.adjuntos) libroActual.detalle.adjuntos = [];
            libroActual.detalle.adjuntos.push({ nombre: file.name, tipo: tipo, fecha: d, autor: currentUser.nombre });

            await apiCall('updateLibro', libroActual);
            await logHistory(`Subió archivo adjunto`, libroActual.empresa, libroActual.area, "Adjuntos", "-", file.name);
            renderAdjuntos(libroActual.detalle.adjuntos); showToast(`Archivo "${file.name}" adjuntado con éxito.`, "success");
        }
    });
}

const mesesEs = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const dHoy = new Date();
let cM = dHoy.getMonth();
let cY = dHoy.getFullYear();

const selM = document.getElementById('cal-month-select');
const selY = document.getElementById('cal-year-select');

if (selM && selY) {
    mesesEs.forEach((m, i) => {
        selM.innerHTML += `<option value="${i}">${m}</option>`;
    });

    for (let y = 2020; y <= 2030; y++) {
        selY.innerHTML += `<option value="${y}">${y}</option>`;
    }

    selM.addEventListener('change', e => {
        cM = parseInt(e.target.value);
        renderCalendario();
    });

    selY.addEventListener('change', e => {
        cY = parseInt(e.target.value);
        renderCalendario();
    });
}

document.getElementById('cal-prev')?.addEventListener('click', () => {
    cM--;
    if (cM < 0) {
        cM = 11;
        cY--;
    }
    renderCalendario();
});

document.getElementById('cal-next')?.addEventListener('click', () => {
    cM++;
    if (cM > 11) {
        cM = 0;
        cY++;
    }
    renderCalendario();
});

document.getElementById('btn-cal-hoy')?.addEventListener('click', () => {
    cM = dHoy.getMonth();
    cY = dHoy.getFullYear();
    renderCalendario();
});

document.getElementById('cal-input-date')?.addEventListener('change', (e) => {
    const p = e.target.value.split('/');

    if (
        p.length === 3 &&
        !isNaN(p[0]) &&
        !isNaN(p[1]) &&
        !isNaN(p[2])
    ) {
        cM = parseInt(p[1]) - 1;
        cY = parseInt(p[2]);
        renderCalendario();
    }
});

function renderEventosHoy() {
    const lista = document.getElementById('eventos-hoy-lista'); lista.innerHTML = '';
    const strDateKey = `${String(dHoy.getDate()).padStart(2, '0')}/${String(dHoy.getMonth() + 1).padStart(2, '0')}/${dHoy.getFullYear()}`;
    if (libroActual && libroActual.detalle?.nomina?.calendarioEventos && libroActual.detalle.nomina.calendarioEventos[strDateKey]) {
        libroActual.detalle.nomina.calendarioEventos[strDateKey].split('\n').forEach(ev => { if (ev.trim()) lista.innerHTML += `<li style="margin-bottom: 5px;">${ev}</li>`; });
    } else { lista.innerHTML = '<li class="lb-texto-muted">No hay eventos para hoy.</li>'; }
}

function renderCalendario() {
    selM.value = cM; selY.value = cY; document.getElementById('cal-input-date').value = `${String(dHoy.getDate()).padStart(2, '0')}/${String(cM + 1).padStart(2, '0')}/${cY}`;
    const btnHoy = document.getElementById('btn-cal-hoy'); btnHoy.style.display = (cM !== dHoy.getMonth() || cY !== dHoy.getFullYear()) ? 'inline-block' : 'none';
    let fD = new Date(cY, cM, 1).getDay() - 1; if (fD === -1) fD = 6;
    const dIM = new Date(cY, cM + 1, 0).getDate(); const pMD = new Date(cY, cM, 0).getDate();
    let html = '<tr><th>L</th><th>M</th><th>X</th><th>J</th><th>V</th><th>S</th><th>D</th></tr><tr>', dC = 1, nMD = 1;
    for (let i = 0; i < 42; i++) {
        if (i % 7 === 0 && i > 0) html += '</tr><tr>';
        if (i < fD) html += `<td class="lb-muted">${pMD - fD + i + 1}</td>`;
        else if (dC <= dIM) { html += `<td><span class="cal-day" data-day="${dC}">${dC}</span></td>`; dC++; }
        else { html += `<td class="lb-muted">${nMD}</td>`; nMD++; }
    }
    document.getElementById('cal-body-table').innerHTML = html + '</tr>'; renderEventosHoy();

    if (libroActual && libroActual.detalle?.nomina) {
        if (!libroActual.detalle.nomina.calendarioEventos) libroActual.detalle.nomina.calendarioEventos = {};
        const evs = libroActual.detalle.nomina.calendarioEventos;
        document.querySelectorAll('.cal-day').forEach(s => {
            const d = s.dataset.day; const strDateKey = `${String(d).padStart(2, '0')}/${String(cM + 1).padStart(2, '0')}/${cY}`;
            if (cM === dHoy.getMonth() && cY === dHoy.getFullYear() && parseInt(d) === dHoy.getDate()) s.classList.add('active');
            const hasEvent = evs[strDateKey]; if (hasEvent) s.classList.add('lb-event-marker');

            s.addEventListener('click', () => {
                document.getElementById('modal-fecha-titulo').innerText = `${d} de ${mesesEs[cM]} de ${cY}`;
                const modoVer = document.getElementById('modo-ver-evento'); const desc = document.getElementById('modal-evento-desc');
                if (hasEvent) { modoVer.style.display = 'block'; desc.innerHTML = evs[strDateKey].replace(/\n/g, '<br><br>'); } else { modoVer.style.display = 'none'; desc.innerHTML = ''; }
                document.getElementById('add-evento-texto').value = ''; document.getElementById('add-evento-comentario').value = '';
                document.getElementById('add-evento-comentario').style.display = !checkPermisosEdicion() ? 'block' : 'none';
                document.getElementById('footer-modal-evento').innerHTML = `<button class="lb-btn lb-btn-outline" id="btn-cancelar-ev-prop">Cancelar</button> <button class="lb-btn lb-btn-naranja" id="btn-enviar-ev-prop">Guardar / Proponer</button>`;
                document.getElementById('btn-cancelar-ev-prop').addEventListener('click', () => document.getElementById('lb-modal-evento').style.display = 'none');

                document.getElementById('btn-enviar-ev-prop').addEventListener('click', async () => {
                    const txt = document.getElementById('add-evento-texto').value.trim(); const coment = document.getElementById('add-evento-comentario').value.trim();
                    if (!txt && !hasEvent) return showToast("Escribe un evento", "error");
                    if (!txt && hasEvent) { document.getElementById('lb-modal-evento').style.display = 'none'; return; }
                    document.getElementById('lb-modal-evento').style.display = 'none';

                    if (!checkPermisosEdicion()) {
                        const p = { receptor_id: libroActual.supervisor_id, libro_id: libroActual.id, tipo: 'calendario', grupo: libroActual.grupo, empresaNombre: libroActual.empresa, codigoERP: libroActual.codigoERP, area: libroActual.area, campo: strDateKey, valorAnterior: (hasEvent ? "Ya había evento" : "Sin evento"), valorNuevo: txt, comentario: coment, autor_id: currentUser.id };
                        await apiCall('addSolicitud', p);
                        await logHistory(`Propuso evento`, libroActual.empresa, libroActual.area, strDateKey, "-", txt, coment);
                        showToast("Propuesta enviada al supervisor.", "success");
                    } else {
                        libroActual.detalle.nomina.calendarioEventos[strDateKey] = hasEvent ? evs[strDateKey] + '\n' + txt : txt;
                        libroActual.ultimaAct = `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;
                        await apiCall('updateLibro', libroActual);
                        await logHistory(`Añadió evento directo`, libroActual.empresa, libroActual.area, strDateKey, (hasEvent ? "Evento previo" : "-"), txt, coment);
                        renderCalendario(); showToast("Evento añadido correctamente.", "success");
                    }
                });
                document.getElementById('lb-modal-evento').style.display = 'flex';
            });
        });
    }
}
document.getElementById('cal-prev').addEventListener('click', () => { cM--; if (cM < 0) { cM = 11; cY--; } renderCalendario(); });
document.getElementById('cal-next').addEventListener('click', () => { cM++; if (cM > 11) { cM = 0; cY++; } renderCalendario(); });
document.getElementById('btn-cal-hoy').addEventListener('click', () => { cM = dHoy.getMonth(); cY = dHoy.getFullYear(); renderCalendario(); });
document.getElementById('cal-input-date').addEventListener('change', (e) => { const p = e.target.value.split('/'); if (p.length === 3 && !isNaN(p[0]) && !isNaN(p[1]) && !isNaN(p[2])) { cM = parseInt(p[1]) - 1; cY = parseInt(p[2]); renderCalendario(); } });

function extractChangedSentence(oldTxt, newTxt) {
    if (!oldTxt) return { old: "-", new: newTxt };
    const oldLines = oldTxt.split('\n'); const newLines = newTxt.split('\n');
    let diffOld = [], diffNew = [];
    for (let i = 0; i < Math.max(oldLines.length, newLines.length); i++) {
        if (oldLines[i] !== newLines[i]) { if (oldLines[i]) diffOld.push(oldLines[i]); if (newLines[i]) diffNew.push(newLines[i]); }
    }
    return { old: diffOld.join(' | ') || '-', new: diffNew.join(' | ') || '-' };
}

function inyectarBotonesEdicion() {
    document.querySelectorAll('.lb-box-gris').forEach(caja => {
        if (caja.querySelector('.lb-btn-edit-inline')) return;
        const btn = document.createElement('button'); btn.className = 'lb-btn-edit-inline'; btn.innerHTML = '<i class="fa-solid fa-pencil"></i>';
        btn.addEventListener('click', () => habilitarEdicion(caja)); caja.appendChild(btn);
    });
}

function habilitarEdicion(caja) {
    const orig = caja.innerHTML; const txt = caja.innerText.replace('Editar/Proponer cambio', '').replace(/[\n\r]+/g, '\n').trim();
    caja.innerHTML = `<textarea class="lb-inline-editor">${txt}</textarea><div class="lb-editor-actions"><button class="lb-btn lb-btn-outline btn-can">Cancelar</button><button class="lb-btn lb-btn-naranja btn-gua">Guardar</button></div>`;

    caja.querySelector('.btn-can').addEventListener('click', () => { caja.innerHTML = orig; inyectarBotonesEdicion(); });
    caja.querySelector('.btn-gua').addEventListener('click', async () => {
        try {
            const nuevoTexto = caja.querySelector('.lb-inline-editor').value;
            const diffs = extractChangedSentence(txt, nuevoTexto);

            if (!checkPermisosEdicion()) {
                document.getElementById('lb-modal-propuesta').style.display = 'flex';
                document.getElementById('btn-enviar-propuesta').onclick = async () => {
                    const coment = document.getElementById('propuesta-comentario').value;
                    document.getElementById('lb-modal-propuesta').style.display = 'none'; caja.innerHTML = orig; inyectarBotonesEdicion();

                    const p = { receptor_id: libroActual.supervisor_id, libro_id: libroActual.id, tipo: 'texto', grupo: libroActual.grupo, empresaNombre: libroActual.empresa, codigoERP: libroActual.codigoERP, area: libroActual.area, campo: "Bloque de texto", valorAnterior: diffs.old, valorNuevo: diffs.new, comentario: coment, autor_id: currentUser.id };
                    await apiCall('addSolicitud', p);
                    await logHistory(`Propuso cambio de texto`, libroActual.empresa, libroActual.area, "Bloque", diffs.old, diffs.new, coment);
                    showToast("Propuesta enviada al supervisor con éxito.", "success");
                    document.getElementById('propuesta-comentario').value = '';
                };
            } else {
                caja.innerHTML = `<div class="lb-pill-text"><ul><li>${nuevoTexto.replace(/\n/g, '</li><li>')}</li></ul></div>`;
                inyectarBotonesEdicion();
                if (libroActual) {
                    libroActual.ultimaAct = `${String(new Date().getDate()).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`;
                    await apiCall('updateLibro', libroActual);
                    await logHistory(`Edición directa texto`, libroActual.empresa, libroActual.area, "Bloque", diffs.old, diffs.new, "-");
                    showToast("Cambio guardado en el libro blanco.", "success");
                }
            }
        } catch (e) { showToast("Error de sistema al guardar.", "error"); console.error(e); }
    });
}