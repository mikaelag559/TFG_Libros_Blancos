function filtrarLibrosSeguros(libros) {
    if(!currentUser) return libros;
    let permitidos = libros;
    
    // Todos menos admin solo ven su área base (Nómina) en esta demo
    if (currentUser.is_admin !== 1) {
        permitidos = permitidos.filter(l => l.area === 'Nómina');
    }

    // Ocultar los Pendientes a los que no tienen derecho a verlos
    permitidos = permitidos.filter(l => {
        if (l.estado === 'Pendiente') {
            return (currentUser.is_admin === 1) || (currentUser.supervisorDeIds.includes(parseInt(l.id)));
        }
        return true;
    });

    return permitidos;
}

function renderTable(datos) {
    const tbody = document.getElementById('lb-tabla-body');
    tbody.innerHTML = ''; 
    const datosPermitidos = filtrarLibrosSeguros(datos);

    if (datosPermitidos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 2rem;">No se encontraron resultados</td></tr>'; return;
    }

    const agrupados = {};
    datosPermitidos.forEach(l => { if (!agrupados[l.codigoERP]) agrupados[l.codigoERP] = []; agrupados[l.codigoERP].push(l); });

    for (const cod in agrupados) {
        const grupoLibros = agrupados[cod];
        grupoLibros.forEach((libro, index) => {
            const tr = document.createElement('tr');
            let claseEstado = 'activo';
            if(libro.estado === 'Inactivo') claseEstado = 'inactivo';
            if(libro.estado === 'Pendiente') claseEstado = 'pendiente';

            let cArea = 'bg-gris';
            if (libro.area.includes('Nómina')) cArea = 'bg-azul';
            else if (libro.area.includes('Laboral')) cArea = 'bg-naranja';
            else if (libro.area.includes('Jurídico')) cArea = 'bg-morado';
            else if (libro.area.includes('Contable')) cArea = 'bg-verde';

            const esMiLibro = (currentUser && currentUser.supervisorDeIds.includes(parseInt(libro.id)));
            const badgeMio = esMiLibro ? ' <span class="lb-badge bg-verde" style="font-size:0.6rem;">Tu libro</span>' : '';

            let html = '';
            if (index === 0) {
                html += `<td rowspan="${grupoLibros.length}" class="merged-cell"><span style="color:#666; font-size:0.85rem;">${libro.grupo}</span></td>`;
                html += `<td rowspan="${grupoLibros.length}" class="merged-cell"><strong>${libro.empresa}</strong>${badgeMio}</td>`;
                html += `<td rowspan="${grupoLibros.length}" class="merged-cell">${libro.codigoERP}</td>`;
            }
            html += `<td><span class="lb-badge ${cArea}">${libro.area}</span></td><td><span class="lb-badge ${claseEstado}">${libro.estado}</span></td><td>${libro.ultimaAct}</td><td>${libro.supervisor_nombre}</td>`;
            tr.innerHTML = html;
            tr.addEventListener('click', () => abrirDetalle(libro));
            tbody.appendChild(tr);
        });
    }
}

function aplicarFiltros() {
    if(!currentUser) return;
    const valGrp = document.getElementById('filtro-grupo').value.toLowerCase();
    const valEmp = document.getElementById('filtro-empresa').value.toLowerCase();
    const valCod = document.getElementById('filtro-codigo').value.toLowerCase();
    const valArea = document.getElementById('filtro-area').value.toLowerCase();
    const elSup = document.getElementById('filtro-supervisor');
    const valSup = elSup ? elSup.value.toLowerCase() : "";
    const valEst = document.getElementById('filtro-estado').value;
    const chkMisLibros = document.getElementById('filtro-mis-libros');
    const misLibros = chkMisLibros ? chkMisLibros.checked : false;

    const filtrados = appData.libros.filter(l => 
        l.grupo.toLowerCase().includes(valGrp) && 
        l.empresa.toLowerCase().includes(valEmp) && 
        l.codigoERP.toLowerCase().includes(valCod) && 
        (valArea === "" || l.area.toLowerCase().includes(valArea)) && 
        (valSup === "" || (l.supervisor_nombre && l.supervisor_nombre.toLowerCase().includes(valSup))) &&
        (valEst === "" || l.estado === valEst) &&
        (!misLibros || (currentUser.supervisorDeIds.includes(parseInt(l.id))))
    );
    renderTable(filtrados);
}