<?php
$dbPath = __DIR__ . '/../database.sqlite';
$db = new PDO("sqlite:$dbPath");
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
header('Content-Type: application/json');

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';
$data = json_decode(file_get_contents('php://input'), true);

try {
    if ($method === 'GET' && $action === 'getInitialData') {
        
        // 1. USUARIOS
        $usuarios = $db->query("SELECT id, nombre, rol_sistema as rol_nombre, CASE WHEN rol_sistema='Administrador' THEN 1 ELSE 0 END as is_admin, CASE WHEN rol_sistema='Responsable' THEN 1 ELSE 0 END as can_create FROM app_temployee")->fetchAll(PDO::FETCH_ASSOC);
        foreach ($usuarios as &$u) {
            $u['supervisorDeIds'] = $db->query("SELECT id FROM lb_libros_empresa WHERE supervisor_id = " . $u['id'])->fetchAll(PDO::FETCH_COLUMN);
        }

        // 2. LIBROS
        $stmtLibros = $db->query("
            SELECT l.id, g.nombre_grupo as grupo, c.nombre_empresa as empresa, c.codigo_erp as codigoERP, l.area, l.estado, l.ultimaAct, l.version, u.nombre as supervisor_nombre, l.supervisor_id 
            FROM lb_libros_empresa l 
            JOIN app_customer c ON l.customer_id = c.id
            JOIN app_tcustomer g ON c.tcustomer_id = g.id
            LEFT JOIN app_temployee u ON l.supervisor_id = u.id
        ");
        $libros = $stmtLibros->fetchAll(PDO::FETCH_ASSOC);
        
        foreach ($libros as &$l) {
            $id = $l['id'];
            
            // Subconsultas para armar el objeto "detalle" que pide el Frontend
            $contactos = $db->query("SELECT c.nombre, c.email, c.telefono, cl.observaciones as obs FROM lb_contactos_libro cl JOIN contactos_outlook c ON cl.contacto_id = c.id WHERE cl.libro_id = $id")->fetchAll(PDO::FETCH_ASSOC);
            $cuentas = $db->query("SELECT descripcion FROM lb_cuenta_bancaria WHERE libro_id = $id AND uso='Seguros Sociales'")->fetchAll(PDO::FETCH_COLUMN);
            $explicaciones = $db->query("SELECT e.contenido, te.nombre_subcategoria as categoria, r.nombre_bloque FROM lb_explicacion e JOIN lb_tipo_explicacion te ON e.tipo_explicacion_id = te.id JOIN lb_relacion r ON te.relacion_id = r.id WHERE e.libro_id = $id")->fetchAll(PDO::FETCH_ASSOC);
            
            // Mapeamos explicaciones a la estructura JS (Variables, Procesos)
            $variables = [];
            foreach($explicaciones as $ex) {
                if($ex['nombre_bloque'] === 'Variables de nómina') {
                    $variables[] = ['categoria' => $ex['categoria'], 'items' => [$ex['contenido']]];
                }
            }

            $l['detalle'] = [
                'cif' => "A-MOCK-CIF", 'cnae' => "Mock CNAE", 'nominas' => 100,
                'centros' => [],
                'contactos' => $contactos,
                'observaciones' => "Datos cargados desde modelo relacional de 18 tablas.",
                'importantes' => [
                    'usuarios' => [],
                    'segurosSociales' => count($cuentas) > 0 ? $cuentas : ["Sin cuenta asignada"],
                    'impuestos' => [], 'incidencias' => [], 'peculiaridades' => []
                ],
                'nomina' => [
                    'documentacion' => [],
                    'variables' => $variables,
                    'calendarioEventos' => []
                ],
                'procesos' => ['explicados' => [], 'calculos' => []],
                'adjuntos' => []
            ];
        }

        // 3. SOLICITUDES Y LOGS (lb_logs)
        $solicitudes = $db->query("SELECT s.*, r.nombre as receptor_nombre, a.nombre as autor_nombre FROM solicitudes s JOIN app_temployee r ON s.receptor_id = r.id JOIN app_temployee a ON s.autor_id = a.id")->fetchAll(PDO::FETCH_ASSOC);
        
        $historico = $db->query("SELECT l.id, l.fecha, l.accion, l.tabla_afectada as libro, l.fila_id as area, l.campo, l.val_ant as valAnt, l.val_nue as valNue, l.comentario, a.nombre as autor_nombre FROM lb_logs l JOIN app_temployee a ON l.autor_id = a.id ORDER BY l.id DESC")->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode(['usuarios' => $usuarios, 'libros' => $libros, 'solicitudes' => $solicitudes, 'historico' => $historico]);
    } 
    
    elseif ($method === 'POST') {
        // Al guardar texto de "Seguros Sociales", en el relacional actualizamos lb_cuenta_bancaria
        if ($action === 'updateLibro') {
            $stmt = $db->prepare("UPDATE lb_libros_empresa SET estado=?, ultimaAct=? WHERE id=?");
            $stmt->execute([$data['estado'], $data['ultimaAct'], $data['id']]);
            
            if(isset($data['detalle']['importantes']['segurosSociales'][0])) {
                $ss = $data['detalle']['importantes']['segurosSociales'][0];
                $db->prepare("UPDATE lb_cuenta_bancaria SET descripcion=? WHERE libro_id=? AND uso='Seguros Sociales'")->execute([$ss, $data['id']]);
            }
            echo json_encode(['success' => true]);
        } 
        elseif ($action === 'logHistorico') {
            // Guardamos en lb_logs
            $stmt = $db->prepare("INSERT INTO lb_logs (fecha, autor_id, accion, tabla_afectada, fila_id, campo, val_ant, val_nue, comentario) VALUES (?,?,?,?,?,?,?,?,?)");
            $stmt->execute([$data['fecha'], $data['autor_id'], $data['accion'], $data['libro'], 0, $data['campo'], $data['valAnt'], $data['valNue'], $data['comentario']]);
            echo json_encode(['success' => true]);
        }
        elseif ($action === 'addSolicitud') {
            $stmt = $db->prepare("INSERT INTO solicitudes (receptor_id, libro_id, tipo, grupo, empresaNombre, codigoERP, area, campo, valorAnterior, valorNuevo, comentario, autor_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)");
            $stmt->execute([$data['receptor_id'], $data['libro_id'], $data['tipo'], $data['grupo'] ?? '-', $data['empresaNombre'], $data['codigoERP'] ?? '-', $data['area'], $data['campo'], $data['valorAnterior'], $data['valorNuevo'], $data['comentario'], $data['autor_id']]);
            echo json_encode(['success' => true]);
        }
        elseif ($action === 'delSolicitud') {
            $stmt = $db->prepare("DELETE FROM solicitudes WHERE id=?");
            $stmt->execute([$data['id']]);
            echo json_encode(['success' => true]);
        }
    }
} catch (Exception $e) {
    http_response_code(500); echo json_encode(['error' => $e->getMessage()]);
}
?>