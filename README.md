# Digitalización de los Libros Blancos - ERP Vasalto

Este repositorio contiene la aplicación web desarrollada para el Trabajo de Fin de Grado:

**Digitalización de los Libros Blancos en el ERP de Vasalto**

El objetivo del proyecto es sustituir el actual sistema de documentación en formato Word y PDF por una solución web integrada con el ERP corporativo.

---

# Arquitectura del Proyecto

* **Frontend:** HTML5, CSS3 y JavaScript nativo (Vanilla JS).
* **Backend:** API REST desarrollada en PHP nativo.
* **Base de Datos:** SQLite.
* **Servidor de desarrollo:** Servidor embebido de PHP.

---

# Estructura del Proyecto

```text
tfg-libros-blancos/
│
├── api/
│   ├── api.php
│   └── init_db.php
│
├── assets/
│   ├── css
│   └── js
│
├── database.sqlite
├── index.html
└── README.md
```

---

# Requisitos Previos

Para ejecutar la aplicación es necesario disponer de:

* Sistema operativo Windows 10/11, Linux o macOS.
* PHP 8.2 o superior.
* Extensión SQLite habilitada en PHP:

  * sqlite3
  * pdo_sqlite

Se recomienda utilizar PHP 8.4.

---

# Instalación de PHP (Windows)

1. Descargar PHP desde:

https://windows.php.net/download/

2. Descargar la versión:

```text
PHP 8.4.x Thread Safe (x64)
```

3. Descomprimir en:

```text
C:\php
```

4. Añadir la carpeta al PATH del sistema:

```text
Panel de Control
→ Sistema
→ Configuración avanzada
→ Variables de entorno
→ Path
→ Nuevo
→ C:\php
```

5. Abrir una nueva terminal y comprobar:

```bash
php -v
```

---

# Configuración de PHP

Copiar el fichero de configuración:

```bash
copy php.ini-development php.ini
```

Editar:

```ini
extension_dir = "ext"
extension=pdo_sqlite
extension=sqlite3
```

Comprobar que las extensiones están cargadas:

```bash
php -m
```

Debe aparecer:

```text
PDO
pdo_sqlite
sqlite3
```

---

# Clonar el repositorio

```bash
git clone https://github.com/usuario/tfg-libros-blancos.git
cd tfg-libros-blancos
```

---

# Inicialización de la Base de Datos

La base de datos se genera automáticamente mediante el script:

```bash
php api/init_db.php
```

Este proceso:

* elimina la base de datos anterior;
* crea el esquema relacional;
* crea las tablas;
* genera datos de prueba;
* inserta usuarios, empresas, libros y registros históricos.

Al finalizar deberá mostrarse:

```text
Base de datos Relacional generada con éxito.
```

Deberá haberse creado el archivo:

```text
database.sqlite
```

---

# Puesta en Marcha del Servidor

Situarse en la raíz del proyecto:

```bash
cd tfg-libros-blancos
```

Iniciar el servidor:

```bash
php -S localhost:8000
```

El servidor quedará disponible en:

```text
http://localhost:8000
```

---

# Acceso a la Aplicación

Abrir un navegador web y acceder a:

```text
http://localhost:8000/index.html
```

---

# Usuarios de Prueba

| Usuario          | Rol           |
| ---------------- | ------------- |
| Pablo Moros      | Responsable   |
| Mikaela González | Supervisor    |
| Pedro            | Supervisor    |
| Carmen           | Administrador |
| Ana              | Consumidor    |

---

# Posibles Incidencias

## Error: could not find driver

La extensión SQLite no está habilitada.

Comprobar:

```bash
php -m
```

Debe aparecer:

```text
pdo_sqlite
sqlite3
```

---

## Error: Failed to fetch

El servidor PHP no está iniciado.

Comprobar:

```bash
php -S localhost:8000
```

---

## Error: database.sqlite no existe

La base de datos no ha sido inicializada.

Ejecutar:

```bash
php api/init_db.php
```

---

## Error: Permission denied

Comprobar permisos de escritura sobre la carpeta del proyecto y el archivo:

```text
database.sqlite
```

---

# Finalización

Para detener el servidor:

```text
Ctrl + C
```

