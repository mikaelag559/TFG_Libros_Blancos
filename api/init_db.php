<?php
$dbPath = __DIR__ . '/../database.sqlite';
if (file_exists($dbPath)) unlink($dbPath); // Reseteo limpio

$db = new PDO("sqlite:$dbPath");
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

// ========================================================================
// 1. TABLAS PREEXISTENTES DEL ERP (app_* y contactos)
// ========================================================================
$db->exec("
    CREATE TABLE app_temployee (
        id INTEGER PRIMARY KEY, nombre TEXT, oficina TEXT, activa INTEGER, rol_sistema TEXT
    );
    CREATE TABLE app_tcustomer (
        id INTEGER PRIMARY KEY, nombre_grupo TEXT
    );
    CREATE TABLE app_customer (
        id INTEGER PRIMARY KEY, tcustomer_id INTEGER, nombre_empresa TEXT, codigo_erp TEXT, servicios_contratados TEXT, activa INTEGER, cif TEXT, cnae TEXT,
        FOREIGN KEY(tcustomer_id) REFERENCES app_tcustomer(id)
    );
    CREATE TABLE contactos_outlook (
        id INTEGER PRIMARY KEY, nombre TEXT, email TEXT, telefono TEXT, estado TEXT, tipo TEXT
    );
");

// ========================================================================
// 2. TABLAS NUEVAS (Libros Blancos: lb_*)
// ========================================================================
$db->exec("
    CREATE TABLE lb_libros_empresa (
        id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id INTEGER, area TEXT, estado TEXT, ultimaAct TEXT, version TEXT, supervisor_id INTEGER,
        FOREIGN KEY(customer_id) REFERENCES app_customer(id),
        FOREIGN KEY(supervisor_id) REFERENCES app_temployee(id)
    );
    CREATE TABLE lb_relacion (
        id INTEGER PRIMARY KEY, nombre_bloque TEXT
    );
    CREATE TABLE lb_tipo_explicacion (
        id INTEGER PRIMARY KEY, relacion_id INTEGER, nombre_subcategoria TEXT,
        FOREIGN KEY(relacion_id) REFERENCES lb_relacion(id)
    );
    CREATE TABLE lb_explicacion (
        id INTEGER PRIMARY KEY AUTOINCREMENT, libro_id INTEGER, tipo_explicacion_id INTEGER, contenido TEXT,
        FOREIGN KEY(libro_id) REFERENCES lb_libros_empresa(id),
        FOREIGN KEY(tipo_explicacion_id) REFERENCES lb_tipo_explicacion(id)
    );
    CREATE TABLE lb_centro_trabajo (
        id INTEGER PRIMARY KEY AUTOINCREMENT, libro_id INTEGER, ccc TEXT, denominacion TEXT,
        FOREIGN KEY(libro_id) REFERENCES lb_libros_empresa(id)
    );
    CREATE TABLE lb_cuenta_bancaria (
        id INTEGER PRIMARY KEY AUTOINCREMENT, libro_id INTEGER, uso TEXT, descripcion TEXT,
        FOREIGN KEY(libro_id) REFERENCES lb_libros_empresa(id)
    );
    CREATE TABLE lb_tipo_usuario (
        id INTEGER PRIMARY KEY, software TEXT
    );
    CREATE TABLE lb_usuario (
        id INTEGER PRIMARY KEY AUTOINCREMENT, libro_id INTEGER, tipo_usuario_id INTEGER, credencial_user TEXT, credencial_pass TEXT,
        FOREIGN KEY(libro_id) REFERENCES lb_libros_empresa(id),
        FOREIGN KEY(tipo_usuario_id) REFERENCES lb_tipo_usuario(id)
    );
    CREATE TABLE lb_contactos_libro (
        libro_id INTEGER, contacto_id INTEGER, observaciones TEXT,
        PRIMARY KEY (libro_id, contacto_id),
        FOREIGN KEY(libro_id) REFERENCES lb_libros_empresa(id),
        FOREIGN KEY(contacto_id) REFERENCES contactos_outlook(id)
    );
    CREATE TABLE lb_proceso (
        id INTEGER PRIMARY KEY, nombre TEXT
    );
    CREATE TABLE lb_proceso_contacto (
        proceso_id INTEGER, contacto_id INTEGER,
        PRIMARY KEY (proceso_id, contacto_id)
    );
    CREATE TABLE lb_canal (
        id INTEGER PRIMARY KEY, nombre TEXT
    );
    CREATE TABLE lb_canal_contacto (
        canal_id INTEGER, contacto_id INTEGER,
        PRIMARY KEY (canal_id, contacto_id)
    );
    CREATE TABLE lb_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT, fecha TEXT, autor_id INTEGER, accion TEXT, tabla_afectada TEXT, fila_id INTEGER, campo TEXT, val_ant TEXT, val_nue TEXT, comentario TEXT,
        FOREIGN KEY(autor_id) REFERENCES app_temployee(id)
    );
    CREATE TABLE solicitudes (
        id INTEGER PRIMARY KEY AUTOINCREMENT, receptor_id INTEGER, libro_id INTEGER, tipo TEXT, grupo TEXT,
        codigoERP TEXT, empresaNombre TEXT, area TEXT, campo TEXT, valorAnterior TEXT, valorNuevo TEXT, comentario TEXT, autor_id INTEGER,
        FOREIGN KEY(receptor_id) REFERENCES app_temployee(id), FOREIGN KEY(autor_id) REFERENCES app_temployee(id)
    );
");

// ========================================================================
// 3. POBLAR TABLAS (Populate File)
// ========================================================================

// EMPLEADOS
$db->exec("INSERT INTO app_temployee (id, nombre, oficina, activa, rol_sistema) VALUES 
    (1, 'Pablo Moros', 'Madrid', 1, 'Responsable'), (2, 'Ana', 'Barcelona', 1, 'Consumidor'), 
    (3, 'Mikaela González', 'Madrid', 1, 'Supervisor'), (4, 'Pedro', 'Madrid', 1, 'Supervisor'), 
    (5, 'Carmen', 'Madrid', 1, 'Administrador')");

// ERP GRUPOS Y EMPRESAS
$db->exec("INSERT INTO app_tcustomer (id, nombre_grupo) VALUES (1, 'Grupo WHIRLPOOL')");
$db->exec("INSERT INTO app_customer (id, tcustomer_id, nombre_empresa, codigo_erp, servicios_contratados, activa, cif, cnae) VALUES 
    (1, 1, 'WHIRLPOOL S.A.', 'A28847428', 'Nómina, Laboral', 1, 'A-MOCK-CIF', 'Mock CNAE')");

// LIBRO BLANCO PRINCIPAL
$h = date('d/m/Y');
$db->exec("INSERT INTO lb_libros_empresa (id, customer_id, area, estado, ultimaAct, version, supervisor_id) VALUES 
    (1, 1, 'Nómina', 'Activo', '$h', '1.4', 3)");

// CATEGORÍAS Y SUBCATEGORÍAS (lb_relacion y lb_tipo_explicacion)
$db->exec("INSERT INTO lb_relacion (id, nombre_bloque) VALUES (1, 'Variables de nómina'), (2, 'Cálculos')");
$db->exec("INSERT INTO lb_tipo_explicacion (id, relacion_id, nombre_subcategoria) VALUES 
    (1, 1, 'Pagas extra'), (2, 1, 'Complemento IT'), (3, 2, 'Finiquito')");

// EXPLICACIONES
$db->exec("INSERT INTO lb_explicacion (libro_id, tipo_explicacion_id, contenido) VALUES 
    (1, 1, 'La empresa cuenta con 2 pagas extras de devengo semestral.'),
    (1, 3, 'Parte proporcional: (BMP * 14) / 12.')");

// CONTACTOS OUTLOOK Y RELACIÓN
$db->exec("INSERT INTO contactos_outlook (id, nombre, email, telefono, estado, tipo) VALUES 
    (1, 'Óscar Planas', 'oplanas@whirlpool.com', '676524185', 'Activo', 'Cliente')");
$db->exec("INSERT INTO lb_contactos_libro (libro_id, contacto_id, observaciones) VALUES 
    (1, 1, 'Responsable de enviarnos las variables el día 15.')");

// CUENTAS Y USUARIOS
$db->exec("INSERT INTO lb_cuenta_bancaria (libro_id, uso, descripcion) VALUES (1, 'Seguros Sociales', 'Domiciliación bancaria en la cuenta terminada en 4432.')");
$db->exec("INSERT INTO lb_tipo_usuario (id, software) VALUES (1, 'Portal del empleado (Integhro)')");
$db->exec("INSERT INTO lb_usuario (libro_id, tipo_usuario_id, credencial_user, credencial_pass) VALUES (1, 1, 'SUPERVISOR_WHIRL', 'Vasalto1234!')");

// LOGS
$db->exec("INSERT INTO lb_logs (fecha, autor_id, tabla_afectada, fila_id, campo, val_ant, val_nue, comentario) 
    VALUES ('$h 08:00', 5, 'Sistema', 0, '-', '-', '-', 'Inicialización del esquema relacional de 18 tablas')");

echo "Base de datos Relacional (18 Tablas) generada con éxito.\n";
?>