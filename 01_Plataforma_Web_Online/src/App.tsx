import React, { useState, useEffect, useRef } from 'react';

// ============================================================================
// AYUDA IA CONTEXTUAL (BOTÓN "!"): GLOSARIO DE TÉRMINOS EN INGLÉS Y COMANDOS DE FLUTTER/DART
// Detecta automáticamente en el texto de cada cuadro los términos técnicos y explica
// qué significan y para qué sirven.
// ============================================================================
const GLOSARIO_AYUDA_IA = [
  { t: 'Row', re: /\bRow\b/, r: 'fila', f: 'Acomoda elementos en horizontal.' },
  { t: 'Column', re: /\bColumn\b/, r: 'columna', f: 'Apila elementos en vertical.' },
  { t: 'Expanded', re: /\bExpanded\b/, r: 'expandido', f: 'Usa solo el espacio disponible para no desbordar.' },
  { t: 'Flexible', re: /\bFlexible\b/, r: 'flexible', f: 'Adapta el tamaño del hijo sin forzarlo.' },
  { t: 'overflow / ellipsis', re: /RenderFlex|overflowed|ellipsis/i, r: 'desbordamiento / recorte', f: 'Corta el texto largo con "..." si no cabe.' },
  { t: 'Scaffold', re: /\bScaffold\b/, r: 'estructura base', f: 'Arma el lienzo de la pantalla (barra y cuerpo).' },
  { t: 'AppBar', re: /\bAppBar\b/, r: 'barra superior', f: 'Encabezado superior de la pantalla.' },
  { t: 'MaterialApp', re: /\bMaterialApp\b/, r: 'app Material', f: 'Configura el tema y la pantalla inicial.' },
  { t: 'Container', re: /\bContainer\b/, r: 'contenedor', f: 'Caja para dar tamaño, margen o color.' },
  { t: 'BoxDecoration', re: /BoxDecoration/, r: 'decoración', f: 'Da bordes y color a un Container.' },
  { t: 'Padding / SizedBox', re: /\bPadding\b|EdgeInsets|SizedBox/, r: 'relleno / espacio', f: 'Agrega margen o separación fija.' },
  { t: 'Center / Alignment', re: /\bCenter\(|mainAxisAlignment|crossAxisAlignment/, r: 'centrar / alinear', f: 'Alinea los elementos en pantalla.' },
  { t: 'const', re: /\bconst\b/, r: 'constante', f: 'Evita redibujar widgets fijos.' },
  { t: 'final', re: /\bfinal\b/, r: 'valor fijo', f: 'Variable que solo se asigna una vez.' },
  { t: '@override', re: /@override/, r: 'sobrescribir', f: 'Personaliza un método heredado de Flutter.' },
  { t: 'StatelessWidget', re: /StatelessWidget/, r: 'widget sin estado', f: 'Vista fija cuyos datos no cambian.' },
  { t: 'StatefulWidget', re: /StatefulWidget|extends State</, r: 'widget con estado', f: 'Vista interactiva cuyos datos cambian.' },
  { t: 'setState()', re: /setState/, r: 'actualizar estado', f: 'Redibuja la pantalla cuando cambia un dato.' },
  { t: 'initState()', re: /initState/, r: 'estado inicial', f: 'Prepara datos una sola vez al abrir la vista.' },
  { t: 'dispose()', re: /dispose/, r: 'desechar', f: 'Libera memoria al cerrar la pantalla.' },
  { t: 'build()', re: /\bbuild\(|Widget build|BuildContext/, r: 'construir', f: 'Dibuja los widgets en pantalla.' },
  { t: 'TextEditingController', re: /TextEditingController/, r: 'controlador de texto', f: 'Lee lo escrito en un TextField.' },
  { t: 'TextField', re: /TextField|TextFormField/, r: 'campo de texto', f: 'Caja para escribir con el teclado.' },
  { t: 'ListView.builder', re: /ListView|itemBuilder|itemCount/, r: 'lista dinámica', f: 'Crea listas con scroll ahorrando memoria.' },
  { t: 'async / await / Future', re: /\b(async|await|Future|FutureBuilder)\b/, r: 'espera asíncrona', f: 'Espera datos sin congelar la app.' },
  { t: 'mounted', re: /mounted/, r: 'montado', f: 'Comprueba que la pantalla sigue abierta.' },
  { t: 'Navigator / SnackBar', re: /Navigator|SnackBar|ScaffoldMessenger/, r: 'navegador / aviso', f: 'Cambia de pantalla o muestra un aviso corto.' },
  { t: 'Operador (!)', re: /\(!\)|[\w\]\)']!(?!=)/, r: 'no nulo forzado', f: 'Riesgoso: cierra la app si el dato llega null.' },
  { t: '?? / Null Safety', re: /\?\?|String\?|Null Safety/i, r: 'respaldo nulo', f: 'Usa un valor por defecto seguro si algo es null.' },
  { t: 'sqflite / whereArgs', re: /sqflite|SQLite|rawQuery|db\.query|whereArgs/i, r: 'consulta segura', f: 'Filtra datos locales sin riesgo de inyección SQL.' },
  { t: 'Text / Icon', re: /\bText\(|\bIcon\(|\bIcons\./, r: 'texto / ícono', f: 'Muestra letras o íconos en pantalla.' },
  { t: 'Prompt / Mock / JSON', re: /\b(prompts?|mock|JSON)\b/i, r: 'instrucción / datos', f: 'Guía a la IA o simula datos de prueba.' },
  { t: 'pub.dev / Slopsquatting', re: /pub\.dev|pubspec|slopsquatting|alucinad/i, r: 'paquetes oficiales', f: 'Verifica librerías reales antes de instalarlas.' },
  { t: 'Leaderboard / Quests', re: /\b(Leaderboard|Quests?)\b/i, r: 'tabla / misiones', f: 'Ranking de puntos y retos diarios.' },
  { t: 'Chat / IDE', re: /\b(Chat|IDE)\b|VS Code|Android Studio/i, r: 'foro / editor', f: 'Sala estudiantil o entorno para programar.' },
  { t: 'Flutter / Widget', re: /\b(Flutter|Dart|Widgets?)\b/i, r: 'componentes UI', f: 'Piezas visuales creadas con lenguaje Dart.' }
];

const CACHE_AYUDA_IA = new Map();

const buscarAyudaIA = (texto) => {
  const contenido = String(texto || '');
  return GLOSARIO_AYUDA_IA.filter((e) => e.re.test(contenido)).slice(0, 3);
};

// Botón pequeño "!" con explicación básica y breve conectada a la API de IA
function BotonAyudaIA({ texto, id }) {
  const [abierto, setAbierto] = useState(false);
  const [terminosIA, setTerminosIA] = useState(null);
  const contRef = useRef(null);
  const entradasLocales = buscarAyudaIA(texto);

  useEffect(() => {
    if (!abierto) return undefined;
    const cerrar = (ev) => {
      if (contRef.current && !contRef.current.contains(ev.target)) setAbierto(false);
    };
    document.addEventListener('mousedown', cerrar);
    return () => document.removeEventListener('mousedown', cerrar);
  }, [abierto]);

  const consultarFuncionAyudaAPI = async () => {
    const claveCache = String(texto || '').slice(0, 260);
    if (CACHE_AYUDA_IA.has(claveCache)) {
      setTerminosIA(CACHE_AYUDA_IA.get(claveCache));
      return;
    }
    try {
      const resp = await fetch(
        'https://sqdsjmhyajuvllgpsucr.supabase.co/functions/v1/compaprende-agente-ia',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tipo: 'ayuda', texto: String(texto || '').slice(0, 900) })
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        if (data?.ok && Array.isArray(data.terminos) && data.terminos.length > 0) {
          const breves = data.terminos.slice(0, 3).map((item) => ({
            t: item.termino,
            r: item.significado,
            f: item.funcion
          }));
          CACHE_AYUDA_IA.set(claveCache, breves);
          setTerminosIA(breves);
        }
      }
    } catch (err) {
      console.error('Error ayuda IA:', err);
    }
  };

  if (entradasLocales.length === 0) return null;

  const mostrar = terminosIA || entradasLocales;

  return (
    <div
      ref={contRef}
      style={{ position: 'absolute', top: '8px', right: '8px', zIndex: abierto ? 85 : 6 }}
    >
      <button
        id={id}
        type="button"
        title="Ayuda rápida (!)"
        aria-label="Ayuda básica"
        onClick={() => {
          const sig = !abierto;
          setAbierto(sig);
          if (sig) consultarFuncionAyudaAPI();
        }}
        style={{
          width: '22px',
          height: '22px',
          borderRadius: '50%',
          border: '1.5px solid #90CAF9',
          backgroundColor: abierto ? '#1E88E5' : '#002855',
          color: '#FFFFFF',
          fontWeight: 900,
          fontSize: '0.78rem',
          lineHeight: 1,
          cursor: 'pointer',
          padding: 0,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        !
      </button>
      {abierto && (
        <div
          style={{
            position: 'absolute',
            top: '28px',
            right: 0,
            width: 'min(265px, 78vw)',
            backgroundColor: '#002855',
            color: '#FFFFFF',
            border: '1.5px solid #90CAF9',
            borderRadius: '8px',
            padding: '0.55rem 0.7rem',
            boxShadow: '0 8px 20px rgba(0, 15, 40, 0.5)',
            textAlign: 'left'
          }}
        >
          {mostrar.map((e, idx) => (
            <div
              key={e.t}
              style={{
                borderTop: idx === 0 ? 'none' : '1px solid rgba(144, 202, 249, 0.25)',
                padding: idx === 0 ? '0 0 0.35rem 0' : '0.35rem 0',
                fontSize: '0.76rem',
                lineHeight: 1.35,
                color: '#FFFFFF'
              }}
            >
              <strong style={{ color: '#90CAF9' }}>{e.t}</strong>{' '}
              <span style={{ color: '#E1EFFE' }}>({e.r}):</span> {e.f}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// DATOS: EJEMPLOS DE PROGRAMACIÓN III (FLUTTER BÁSICO E INTERMEDIO)
// ============================================================================
const EJEMPLOS_PROGRAMACION_III = [
  {
    id: 'ej-01',
    unidad: 'FLUTTER BÁSICO: FILAS, COLUMNAS Y EXPANDED',
    titulo: '1. Evitar el desbordamiento visual (RenderFlex overflow) en un Row',
    contexto:
      'En programación básica con Flutter, cuando le pides a una IA colocar un icono y un texto largo dentro de un Row, suele olvidar envolver el Text en un widget Expanded, provocando la franja amarilla y negra de error en pantalla.',
    codigoRiesgosoIA: `Row(
  children: [
    const Text('Materia: '),
    // ERROR BÁSICO DE IA: Si el texto es largo, desborda la pantalla a la derecha
    Text(nombreCompletoDeLaMateria),
  ],
)`,
    codigoEticoAuditado: `Row(
  children: [
    const Text('Materia: '),
    // SOLUCIÓN FLUTTER BÁSICO: Expanded adapta el texto al espacio disponible
    Expanded(
      child: Text(
        nombreCompletoDeLaMateria,
        overflow: TextOverflow.ellipsis,
      ),
    ),
  ],
)`,
    preguntaGuia: '¿Qué widget básico de Flutter permite que un Text dentro de un Row tome únicamente el espacio restante sin desbordar la pantalla?',
    opcionesGuia: [
      {
        id: 'a',
        texto: 'El widget Expanded (o Flexible), que ajusta el hijo al ancho disponible del Row.',
        esCorrecta: true,
        retroalimentacion: 'Correcto. Expanded distribuye el espacio restante del Row y evita el error RenderFlex overflowed.'
      },
      {
        id: 'b',
        texto: 'Colocar tres widgets Row anidados sin límite de ancho.',
        esCorrecta: false,
        retroalimentacion: 'Incorrecto. Anidar Rows sin restricciones mantiene el mismo problema de desbordamiento.'
      }
    ],
    bloquesDesordenados: [
      { id: 'b1', etiqueta: 'BLOQUE A', fragmento: 'Crear el widget contenedor Row(children: [...]).' },
      { id: 'b_trampa', etiqueta: 'TRAMPA IA', fragmento: '[RIESGO_IA] Colocar el Text(nombreCompletoDeLaMateria) suelto sin límite de ancho.' },
      { id: 'b2', etiqueta: 'BLOQUE B', fragmento: 'Envolver el texto dinámico dentro de un widget Expanded.' },
      { id: 'b3', etiqueta: 'BLOQUE C', fragmento: 'Configurar overflow: TextOverflow.ellipsis en el Text hijo.' }
    ],
    ordenCorrecto: ['b1', 'b2', 'b3'],
    corridaEnFrio: [
      { paso: '1', entrada: 'Ancho de pantalla = 360px', estado: 'Row mide 360px', salida: 'El texto fijo "Materia: " ocupa 70px.' },
      { paso: '2', entrada: 'Cálculo de Expanded', estado: 'Espacio restante = 290px', salida: 'Expanded asigna máximo 290px al Text.' },
      { paso: '3', entrada: 'Renderizado en UI', estado: 'Sin desbordamiento', salida: 'El texto se ajusta limpiamente en una línea.' }
    ]
  },
  {
    id: 'ej-02',
    unidad: 'FLUTTER BÁSICO: STATEFULWIDGET Y SETSTATE',
    titulo: '2. Uso correcto de setState() e initState() sin bloquear build()',
    contexto:
      'Al dar los primeros pasos con estados en Flutter, un error típico del código generado por IA es llamar a setState() directamente dentro de build(), causando que la pantalla se reconstruya en un bucle infinito.',
    codigoRiesgosoIA: `class VistaContador extends StatefulWidget {
  @override
  State<VistaContador> createState() => _VistaContadorState();
}

class _VistaContadorState extends State<VistaContador> {
  int contador = 0;

  @override
  Widget build(BuildContext context) {
    // ERROR DE IA: Llamar a setState() dentro de build() congela la app
    setState(() {
      contador = 10;
    });
    return Text('Valor: $contador');
  }
}`,
    codigoEticoAuditado: `class VistaContador extends StatefulWidget {
  const VistaContador({super.key});
  @override
  State<VistaContador> createState() => _VistaContadorState();
}

class _VistaContadorState extends State<VistaContador> {
  int _contador = 0;

  @override
  void initState() {
    super.initState();
    _contador = 10; // Valor inicial asignado una sola vez
  }

  @override
  Widget build(BuildContext context) {
    return Text('Valor: $_contador');
  }
}`,
    preguntaGuia: '¿Dónde debe asignarse el valor inicial de una variable de estado en un StatefulWidget?',
    opcionesGuia: [
      {
        id: 'a',
        texto: 'Al declarar la variable o dentro del método initState(), que se ejecuta una única vez.',
        esCorrecta: true,
        retroalimentacion: 'Correcto. initState() se ejecuta antes del primer build() y evita reconstrucciones infinitas.'
      },
      {
        id: 'b',
        texto: 'Llamando a setState() en la primera línea del método build().',
        esCorrecta: false,
        retroalimentacion: 'Incorrecto. Llamar a setState() dentro de build() vuelve a disparar build() infinitamente.'
      }
    ],
    bloquesDesordenados: [
      { id: 'b2', etiqueta: 'BLOQUE B', fragmento: 'Sobrescribir @override void initState() y asignar _contador = 10.' },
      { id: 'b_trampa', etiqueta: 'TRAMPA IA', fragmento: '[RIESGO_IA] Ejecutar setState() directamente dentro del método build().' },
      { id: 'b1', etiqueta: 'BLOQUE A', fragmento: 'Declarar la variable int _contador = 0; dentro de la clase State.' },
      { id: 'b3', etiqueta: 'BLOQUE C', fragmento: 'Retornar el widget Text("Valor: $_contador") dentro de build().' }
    ],
    ordenCorrecto: ['b1', 'b2', 'b3'],
    corridaEnFrio: [
      { paso: '1', entrada: 'Creación del StatefulWidget', estado: '_contador = 0', salida: 'Se inicializa la memoria del estado.' },
      { paso: '2', entrada: 'Llamada a initState()', estado: '_contador = 10', salida: 'Se configura el valor inicial una sola vez.' },
      { paso: '3', entrada: 'Ejecución de build()', estado: 'UI estable', salida: 'Muestra "Valor: 10" en pantalla.' }
    ]
  },
  {
    id: 'ej-03',
    unidad: 'FLUTTER BÁSICO / INTERMEDIO: DART NULL SAFETY',
    titulo: '3. Uso del operador (??) frente al abuso del operador nulo forzado (!)',
    contexto:
      'Para quitar rápido los avisos del compilador en Dart, las IAs suelen agregar el signo de exclamación (!). Si el dato de un usuario es null, la aplicación falla con pantalla roja.',
    codigoRiesgosoIA: `Widget mostrarAlumno(Map<String, dynamic> datos) {
  // RIESGO DE IA: Si 'seccion' viene null, el operador ! cierra la app
  final String seccion = datos['seccion']!;
  return Text('Sección: $seccion');
}`,
    codigoEticoAuditado: `Widget mostrarAlumno(Map<String, dynamic> datos) {
  // SOLUCIÓN SEGURA: Valor por defecto con el operador ??
  final String seccion = (datos['seccion'] as String?) ?? 'Por asignar';
  return Text('Sección: $seccion');
}`,
    preguntaGuia: '¿Qué operador de Dart permite mostrar un texto de respaldo cuando una variable puede ser null?',
    opcionesGuia: [
      {
        id: 'a',
        texto: 'El operador de coalescencia nula (??) acompañado de un tipo anulable (String?).',
        esCorrecta: true,
        retroalimentacion: 'Exacto. Si el valor a la izquierda es null, Dart utiliza automáticamente el valor de respaldo a la derecha.'
      },
      {
        id: 'b',
        texto: 'El operador (!) colocado al final de la variable.',
        esCorrecta: false,
        retroalimentacion: 'Incorrecto. El operador (!) lanza un error de ejecución si el dato llega vacío o nulo.'
      }
    ],
    bloquesDesordenados: [
      { id: 'b1', etiqueta: 'BLOQUE A', fragmento: 'Recibir el mapa Map<String, dynamic> datos en la función.' },
      { id: 'b_trampa', etiqueta: 'TRAMPA IA', fragmento: '[RIESGO_IA] Forzar la lectura con datos["seccion"]! sin validar.' },
      { id: 'b2', etiqueta: 'BLOQUE B', fragmento: 'Leer el campo como tipo anulable (datos["seccion"] as String?).' },
      { id: 'b3', etiqueta: 'BLOQUE C', fragmento: 'Aplicar el respaldo ?? "Por asignar" y mostrarlo en el widget Text.' }
    ],
    ordenCorrecto: ['b1', 'b2', 'b3'],
    corridaEnFrio: [
      { paso: '1', entrada: 'datos = {"seccion": null}', estado: 'Lectura del mapa', salida: 'El campo "seccion" se detecta como null.' },
      { paso: '2', entrada: 'Evaluación de ??', estado: 'null ?? "Por asignar"', salida: 'La variable toma el texto "Por asignar".' },
      { paso: '3', entrada: 'Retorno del Text', estado: 'Widget seguro', salida: 'Muestra "Sección: Por asignar" sin errores.' }
    ]
  },
  {
    id: 'ej-04',
    unidad: 'FLUTTER INTERMEDIO: FORMULARIOS Y CONTROLADORES',
    titulo: '4. Captura de texto con TextEditingController y limpieza en dispose()',
    contexto:
      'En programación intermedia con Flutter usamos TextEditingController para leer lo que el estudiante escribe en un TextField. La IA suele olvidar liberarlo en dispose(), dejando memoria ocupada al cambiar de pantalla.',
    codigoRiesgosoIA: `class _LoginVistaState extends State<LoginVista> {
  final correoCtrl = TextEditingController();
  // FALTA dispose(): el controlador queda activo en memoria RAM
  @override
  Widget build(BuildContext context) {
    return TextField(controller: correoCtrl);
  }
}`,
    codigoEticoAuditado: `class _LoginVistaState extends State<LoginVista> {
  final _correoCtrl = TextEditingController();

  @override
  void dispose() {
    _correoCtrl.dispose(); // Libera el controlador al salir de la pantalla
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return TextField(controller: _correoCtrl);
  }
}`,
    preguntaGuia: '¿Qué método del ciclo de vida de un StatefulWidget debe usarse para cerrar un TextEditingController?',
    opcionesGuia: [
      {
        id: 'a',
        texto: 'El método dispose(), llamando a _correoCtrl.dispose() antes de super.dispose().',
        esCorrecta: true,
        retroalimentacion: 'Correcto. Así liberas la memoria del controlador cuando el usuario cierra esa pantalla.'
      },
      {
        id: 'b',
        texto: 'El método build(), creando un controlador nuevo en cada redibujado.',
        esCorrecta: false,
        retroalimentacion: 'Incorrecto. Crear el controlador en build() borra el texto que el usuario va escribiendo.'
      }
    ],
    bloquesDesordenados: [
      { id: 'b1', etiqueta: 'BLOQUE A', fragmento: 'Declarar final _correoCtrl = TextEditingController(); en la clase State.' },
      { id: 'b2', etiqueta: 'BLOQUE B', fragmento: 'Asignar controller: _correoCtrl dentro del widget TextField.' },
      { id: 'b_trampa', etiqueta: 'TRAMPA IA', fragmento: '[RIESGO_IA] Omitir el método dispose() al finalizar la clase State.' },
      { id: 'b3', etiqueta: 'BLOQUE C', fragmento: 'Sobrescribir @override void dispose() invocando _correoCtrl.dispose().' }
    ],
    ordenCorrecto: ['b1', 'b2', 'b3'],
    corridaEnFrio: [
      { paso: '1', entrada: 'Apertura de pantalla', estado: '_correoCtrl en RAM', salida: 'El TextField captura el correo escrito.' },
      { paso: '2', entrada: 'Usuario sale de la vista', estado: 'Se dispara dispose()', salida: 'Se ejecuta _correoCtrl.dispose().' },
      { paso: '3', entrada: 'Destrucción del widget', estado: 'Memoria limpia', salida: 'La app mantiene un rendimiento óptimo.' }
    ]
  },
  {
    id: 'ej-05',
    unidad: 'FLUTTER INTERMEDIO: LISTAS Y BASE DE DATOS LOCAL BÁSICA',
    titulo: '5. Consulta básica segura en sqflite mostrada en un ListView.builder',
    contexto:
      'Al conectar una lista intermedia de Flutter con una tabla local en sqflite, la IA suele concatenar variables con "$" en SQL en lugar de usar parámetros seguros con whereArgs.',
    codigoRiesgosoIA: `Future<List<Map<String, dynamic>>> buscarAlumno(String cedula) async {
  // RIESGO DE IA: Concatenar la variable directamente en el texto SQL
  return await db.rawQuery(
    "SELECT * FROM alumnos WHERE cedula = '$cedula'"
  );
}`,
    codigoEticoAuditado: `Future<List<Map<String, dynamic>>> buscarAlumno(String cedula) async {
  // PRÁCTICA INTERMEDIA SEGURA: Uso de ? y whereArgs
  return await db.query(
    'alumnos',
    where: 'cedula = ?',
    whereArgs: [cedula.trim()],
  );
}`,
    preguntaGuia: '¿Cómo se filtra un registro de forma básica y segura en sqflite desde Flutter?',
    opcionesGuia: [
      {
        id: 'a',
        texto: 'Usando db.query() con el marcador "?" en where y pasando el valor en la lista whereArgs.',
        esCorrecta: true,
        retroalimentacion: 'Correcto. whereArgs separa el dato ingresado por el usuario de la instrucción SQL.'
      },
      {
        id: 'b',
        texto: 'Uniendo la variable con el signo $ dentro de las comillas de rawQuery.',
        esCorrecta: false,
        retroalimentacion: 'Incorrecto. La concatenación directa falla si el texto incluye comillas y es vulnerable a inyección SQL.'
      }
    ],
    bloquesDesordenados: [
      { id: 'b1', etiqueta: 'BLOQUE A', fragmento: 'Limpiar espacios del texto ingresado con cedula.trim().' },
      { id: 'b_trampa', etiqueta: 'TRAMPA IA', fragmento: '[RIESGO_IA] Concatenar rawQuery("SELECT * FROM alumnos WHERE cedula = \'$cedula\'").' },
      { id: 'b2', etiqueta: 'BLOQUE B', fragmento: 'Ejecutar await db.query("alumnos", where: "cedula = ?", whereArgs: [cedula.trim()]).' },
      { id: 'b3', etiqueta: 'BLOQUE C', fragmento: 'Mostrar la lista resultante en pantalla mediante un ListView.builder.' }
    ],
    ordenCorrecto: ['b1', 'b2', 'b3'],
    corridaEnFrio: [
      { paso: '1', entrada: 'cedula = "V-29500100"', estado: 'Texto limpio', salida: 'Se prepara la consulta hacia la tabla alumnos.' },
      { paso: '2', entrada: 'where: "cedula = ?"', estado: 'whereArgs: ["V-29500100"]', salida: 'SQLite filtra el registro de forma segura.' },
      { paso: '3', entrada: 'ListView.builder', estado: '1 ítem renderizado', salida: 'Se muestra el ListTile con el nombre del estudiante.' }
    ]
  }
];

// Banco de rotación IA cada 24h para Ejemplos (Nivel Básico e Intermedio de Flutter)
const POOL_NUEVOS_EJEMPLOS_IA = [
  {
    unidad: 'FLUTTER INTERMEDIO (ROTACIÓN IA 24H): LISTVIEW.BUILDER',
    titulo: 'Nuevo Caso IA: ListView.builder frente a Column con .map() para listas',
    contexto:
      'El Agente IA actualizó este ejemplo intermedio: para mostrar una lista de elementos en Flutter, la IA suele poner un Column con .map().toList(), lo que desborda la pantalla cuando hay más de 15 elementos.',
    codigoRiesgosoIA: `// ERROR DE IA: Column no tiene scroll por defecto y desborda la pantalla
Column(
  children: tareas.map((t) => ListTile(title: Text(t))).toList(),
)`,
    codigoEticoAuditado: `// SOLUCIÓN INTERMEDIA: ListView.builder permite scroll y recicla memoria
ListView.builder(
  itemCount: tareas.length,
  itemBuilder: (context, index) {
    return ListTile(
      title: Text(tareas[index]),
    );
  },
)`,
    preguntaGuia: '¿Por qué debe usarse ListView.builder en lugar de un Column cuando mostramos listas dinámicas en Flutter?',
    opcionesGuia: [
      {
        id: 'a',
        texto: 'Porque habilita el desplazamiento (scroll) automático y construye solo los ítems visibles en pantalla.',
        esCorrecta: true,
        retroalimentacion: 'Exacto. ListView.builder evita el desbordamiento vertical y ahorra memoria RAM.'
      },
      {
        id: 'b',
        texto: 'Porque Column solo acepta widgets de tipo Icon.',
        esCorrecta: false,
        retroalimentacion: 'Incorrecto. Column acepta cualquier widget, pero no tiene desplazamiento ni reciclaje de elementos.'
      }
    ],
    bloquesDesordenados: [
      { id: 'b1', etiqueta: 'BLOQUE A', fragmento: 'Colocar el widget ListView.builder indicando itemCount: tareas.length.' },
      { id: 'b_trampa', etiqueta: 'TRAMPA IA', fragmento: '[RIESGO_IA] Meter todos los elementos de golpe dentro de un Column.' },
      { id: 'b2', etiqueta: 'BLOQUE B', fragmento: 'Definir la función itemBuilder: (context, index).' },
      { id: 'b3', etiqueta: 'BLOQUE C', fragmento: 'Retornar un ListTile con Text(tareas[index]) para cada posición.' }
    ],
    ordenCorrecto: ['b1', 'b2', 'b3'],
    corridaEnFrio: [
      { paso: '1', entrada: 'Lista con 40 tareas', estado: 'itemCount = 40', salida: 'ListView calcula la barra de desplazamiento.' },
      { paso: '2', entrada: 'Dibujado inicial', estado: 'Índices 0 al 7 en pantalla', salida: 'Solo crea los 8 ListTile visibles.' },
      { paso: '3', entrada: 'Usuario hace scroll', estado: '60 FPS constantes', salida: 'Se muestran las demás tareas sin error de espacio.' }
    ]
  },
  {
    unidad: 'FLUTTER INTERMEDIO (ROTACIÓN IA 24H): NAVEGACIÓN Y MOUNTED',
    titulo: 'Nuevo Caso IA: Navegación segura con Navigator.pop tras guardar datos',
    contexto:
      'En programación intermedia de Flutter, al guardar un formulario con await y regresar a la pantalla anterior con Navigator.pop(context), la IA suele omitir la verificación if (!mounted) return;.',
    codigoRiesgosoIA: `Future<void> guardarNota() async {
  await Future.delayed(const Duration(seconds: 1));
  // RIESGO IA: Usar context después de un await sin comprobar mounted
  Navigator.of(context).pop();
}`,
    codigoEticoAuditado: `Future<void> guardarNota() async {
  await Future.delayed(const Duration(seconds: 1));
  if (!mounted) return; // Verifica que la pantalla sigue activa
  Navigator.of(context).pop();
}`,
    preguntaGuia: '¿Para qué sirve colocar "if (!mounted) return;" justo después de una línea con await en Flutter?',
    opcionesGuia: [
      {
        id: 'a',
        texto: 'Para confirmar que el widget sigue en pantalla antes de usar su BuildContext para navegar o mostrar alertas.',
        esCorrecta: true,
        retroalimentacion: 'Correcto. Así evitas errores si el usuario presionó el botón atrás mientras se guardaban los datos.'
      },
      {
        id: 'b',
        texto: 'Para reiniciar todos los campos de texto del formulario a vacío.',
        esCorrecta: false,
        retroalimentacion: 'Incorrecto. mounted únicamente verifica si el State permanece montado en el árbol de widgets.'
      }
    ],
    bloquesDesordenados: [
      { id: 'b1', etiqueta: 'BLOQUE A', fragmento: 'Esperar el guardado asíncrono con await Future.delayed(...).' },
      { id: 'b2', etiqueta: 'BLOQUE B', fragmento: 'Validar inmediatamente: if (!mounted) return;' },
      { id: 'b_trampa', etiqueta: 'TRAMPA IA', fragmento: '[RIESGO_IA] Llamar a Navigator.of(context).pop() sin comprobar si la vista sigue activa.' },
      { id: 'b3', etiqueta: 'BLOQUE C', fragmento: 'Cerrar la pantalla de forma segura con Navigator.of(context).pop().' }
    ],
    ordenCorrecto: ['b1', 'b2', 'b3'],
    corridaEnFrio: [
      { paso: '1', entrada: 'Clic en botón Guardar', estado: 'Ejecutando await', salida: 'Espera 1 segundo mientras procesa el dato.' },
      { paso: '2', entrada: 'Chequeo if (!mounted)', estado: 'mounted == true', salida: 'Se confirma que la pantalla sigue abierta.' },
      { paso: '3', entrada: 'Navigator.of(context).pop()', estado: 'Retorno limpio', salida: 'Vuelve al menú anterior sin advertencias.' }
    ]
  }
];

// ============================================================================
// QUESTS INCREMENTALES: SEMANA 1 = FLUTTER BÁSICO (150 PTS C/U — 3 OPCIONES A/B/C CON RESPUESTA ALEATORIA)
// ============================================================================
const QUESTS_PROGRAMACION_III = [
  {
    id: 'q-s1-01',
    semanaIncremental: 1,
    nivel: 'SEMANA 1 (FLUTTER BÁSICO) — DISEÑO CON ROW Y EXPANDED',
    puntos: 150,
    titulo: 'Misión Básica 01: El texto que se sale de la pantalla en un Row generado por IA',
    escenario:
      'En la primera semana de Flutter básico, la IA colocó una etiqueta y una descripción larga dentro de un Row. Al probarlo aparece la franja amarilla y negra "RenderFlex overflowed by 64 pixels on the right".',
    codigoInspeccion: `Row(
  children: [
    const Text('Nota: '),
    Text(descripcionLargaDeLaActividad), // Se desborda a la derecha
  ],
)`,
    pista: 'En Flutter básico, un Text dentro de un Row necesita que le indiquen que ocupe solo el ancho restante.',
    pregunta: '¿Qué widget básico soluciona este desbordamiento dentro del Row?',
    opciones: [
      { id: 'a', texto: 'Cambiar el widget Text por otro widget Row vacío sin hijos.', correcta: false },
      { id: 'b', texto: 'Envolver el Text(descripcionLargaDeLaActividad) dentro de un widget Expanded.', correcta: true },
      { id: 'c', texto: 'Agregar el operador (!) al final de la variable descripcionLargaDeLaActividad.', correcta: false }
    ],
    explicacion: '¡Correcto (+150 PTS)! Expanded obliga al widget Text a adaptarse al ancho disponible dentro del Row.'
  },
  {
    id: 'q-s1-02',
    semanaIncremental: 1,
    nivel: 'SEMANA 1 (FLUTTER BÁSICO) — DART NULL SAFETY INICIAL (?? vs !)',
    puntos: 150,
    titulo: 'Misión Básica 02: Pantalla roja por abuso del operador (!) en Dart básico',
    escenario:
      'Al mostrar el teléfono opcional de un alumno desde un Map básico, la IA puso el signo (!). Cuando un alumno no tiene teléfono registrado, la aplicación se cierra.',
    codigoInspeccion: `final String telefono = alumnoMapa['telefono']!; // Falla si es null`,
    pista: 'En Dart básico, el operador ?? permite definir un texto por defecto cuando el dato es null.',
    pregunta: '¿Cómo reemplazas el operador (!) de forma básica y segura?',
    opciones: [
      { id: 'a', texto: "final String telefono = alumnoMapa['telefono']!!;", correcta: false },
      { id: 'b', texto: 'final int telefono = true;', correcta: false },
      { id: 'c', texto: "final String telefono = (alumnoMapa['telefono'] as String?) ?? 'Sin teléfono';", correcta: true }
    ],
    explicacion: '¡Exacto (+150 PTS)! Con el operador ?? asignas un valor por defecto limpio si el dato viene nulo.'
  },
  {
    id: 'q-s1-03',
    semanaIncremental: 1,
    nivel: 'SEMANA 1 (FLUTTER BÁSICO) — WIDGETS ESTÁTICOS Y CONST',
    puntos: 150,
    titulo: 'Misión Básica 03: Optimización de widgets fijos en un encabezado con const',
    escenario:
      'Al generar un encabezado fijo en Flutter básico, la IA omitió el modificador const en los widgets Text e Icon estáticos, provocando reconstrucciones innecesarias.',
    codigoInspeccion: `Column(
  children: [
    Text('Universidad de Margarita'), // Widget estático sin const
    Icon(Icons.school),
  ],
)`,
    pista: 'En Flutter básico, los widgets cuyos parámetros no cambian en tiempo de ejecución deben declararse como constantes en tiempo de compilación.',
    pregunta: '¿Qué palabra clave optimiza estos widgets fijos en Flutter?',
    opciones: [
      { id: 'a', texto: 'Agregar el modificador const antes de Text e Icon (o de la lista si todos son constantes).', correcta: true },
      { id: 'b', texto: 'Envolver cada Text estático en un StatefulWidget separado.', correcta: false },
      { id: 'c', texto: 'Borrar el widget Column y dejar los Text fuera del método build().', correcta: false }
    ],
    explicacion: '¡Correcto (+150 PTS)! El uso de const permite que Flutter reutilice la misma instancia en memoria sin redibujarla.'
  },
  {
    id: 'q-s1-04',
    semanaIncremental: 1,
    nivel: 'SEMANA 1 (FLUTTER BÁSICO) — ESTRUCTURA BASE CON SCAFFOLD Y APPBAR',
    puntos: 150,
    titulo: 'Misión Básica 04: Texto con doble subrayado amarillo por omitir Scaffold',
    escenario:
      'Un estudiante pidió a la IA su primera pantalla en Flutter. La IA colocó un widget Text directo en home de MaterialApp sin Scaffold, viéndose con fondo negro y líneas amarillas debajo.',
    codigoInspeccion: `MaterialApp(
  home: Text('Bienvenido a CompAprende UNIMAR'), // Falta el lienzo Material
)`,
    pista: 'En Flutter básico, toda pantalla de Material Design necesita el widget contenedor que provee appBar y body.',
    pregunta: '¿Qué widget básico proporciona la estructura visual estándar de una página en Flutter?',
    opciones: [
      { id: 'a', texto: 'Colocar diez widgets Text seguidos sin ningún contenedor padre.', correcta: false },
      { id: 'b', texto: 'Envolver la vista en un widget Scaffold(appBar: AppBar(...), body: Center(child: Text(...))).', correcta: true },
      { id: 'c', texto: 'Eliminar MaterialApp y retornar null en el método build().', correcta: false }
    ],
    explicacion: '¡Muy bien (+150 PTS)! Scaffold provee el lienzo Material Design estándar, tema tipográfico y barra superior AppBar.'
  }
];

// Banco incremental por semanas (Semana 1 = Básico, Semana 2 = Estado/Formularios, Semana 3 = Listas/Async, Semana 4 = BD/sqflite)
const POOL_NUEVAS_QUESTS_IA = [
  {
    semanaIncremental: 1,
    nivel: 'SEMANA 1 (FLUTTER BÁSICO) — ESPACIADO CON SIZEDBOX Y PADDING',
    puntos: 150,
    titulo: 'Misión Básica: Separación limpia de elementos dentro de un Column',
    escenario:
      'Para separar dos textos verticalmente en un Column básico, la IA colocó varios Text("") vacíos en vez de usar un widget de separación con altura definida.',
    codigoInspeccion: `Column(
  children: [
    const Text('Título Principal'),
    const Text(''), const Text(''), // Mala práctica de espaciado
    const Text('Subtítulo de la práctica'),
  ],
)`,
    pista: 'En Flutter básico existe un widget ligero cuya función es definir un alto (height) o ancho (width) fijo.',
    pregunta: '¿Qué widget básico es el estándar en Flutter para dejar un espacio vertical fijo?',
    opciones: [
      { id: 'a', texto: 'Insertar veinte widgets Text vacíos dentro del Column.', correcta: false },
      { id: 'b', texto: 'Anidar cinco MaterialApp distintos dentro de la misma columna.', correcta: false },
      { id: 'c', texto: 'Usar const SizedBox(height: 12) (o envolver el widget en un Padding con EdgeInsets).', correcta: true }
    ],
    explicacion: '¡Correcto (+150 PTS)! SizedBox(height: ...) y Padding son la forma limpia y eficiente de definir márgenes en Flutter básico.'
  },
  {
    semanaIncremental: 1,
    nivel: 'SEMANA 1 (FLUTTER BÁSICO) — ALINEACIÓN EN COLUMN Y ROW',
    puntos: 150,
    titulo: 'Misión Básica: Centrar widgets hijos en el eje principal de un Column',
    escenario:
      'En una portada básica, el estudiante pidió centrar verticalmente dos textos en un Column, pero la IA inventó la propiedad CSS "justifyContent" que no existe en Flutter.',
    codigoInspeccion: `Column(
  justifyContent: 'center', // ERROR DE IA: propiedad inexistente en Flutter
  children: const [Text('CompAprende'), Text('UNIMAR')],
)`,
    pista: 'En Flutter básico, el eje principal de un Column o Row se configura con mainAxisAlignment.',
    pregunta: '¿Qué propiedad real de Column centra sus hijos verticalmente?',
    opciones: [
      { id: 'a', texto: 'Escribir style: "display: flex" dentro del Column.', correcta: false },
      { id: 'b', texto: 'Configurar mainAxisAlignment: MainAxisAlignment.center en el widget Column.', correcta: true },
      { id: 'c', texto: 'Pasar un número negativo en la lista children del Column.', correcta: false }
    ],
    explicacion: '¡Exacto (+150 PTS)! En Flutter básico se utiliza mainAxisAlignment: MainAxisAlignment.center.'
  },
  {
    semanaIncremental: 1,
    nivel: 'SEMANA 1 (FLUTTER BÁSICO) — INTERPOLACIÓN DE VARIABLES EN DART',
    puntos: 150,
    titulo: 'Misión Básica: Mostrar una variable entera int dentro de un widget Text',
    escenario:
      'Al mostrar el puntaje en un Text básico, la IA pasó la variable int directamente sin convertirla a String, generando un error de compilación en Dart.',
    codigoInspeccion: `final int puntos = 150;
// ERROR DE TIPOS EN DART: Text recibe un String, no un int
return Text(puntos);`,
    pista: 'En Dart básico puedes interpolar variables dentro de comillas con el símbolo $.',
    pregunta: '¿Cómo se muestra correctamente el entero puntos dentro del widget Text?',
    opciones: [
      { id: 'a', texto: "Usar interpolación de cadenas: Text('Puntos: $puntos') o Text(puntos.toString()).", correcta: true },
      { id: 'b', texto: 'Forzar el entero con el signo de exclamación: Text(puntos!).', correcta: false },
      { id: 'c', texto: 'Declarar el widget Text como una variable booleana.', correcta: false }
    ],
    explicacion: '¡Correcto (+150 PTS)! En Dart básico, "$puntos" o puntos.toString() convierte el entero en un String válido.'
  },
  {
    semanaIncremental: 1,
    nivel: 'SEMANA 1 (FLUTTER BÁSICO) — CONTAINER Y BOXDECORATION',
    puntos: 150,
    titulo: 'Misión Básica: Conflicto entre color directo y BoxDecoration en Container',
    escenario:
      'Para redondear bordes en un Container básico, la IA puso color afuera y decoration adentro al mismo tiempo, causando un error de aserción en Flutter.',
    codigoInspeccion: `Container(
  color: Colors.blue, // Error: no usar color fuera si existe decoration
  decoration: BoxDecoration(borderRadius: BorderRadius.circular(8)),
  child: const Text('Tarjeta Básica'),
)`,
    pista: 'Cuando un Container define decoration: BoxDecoration(...), el color debe ir adentro del BoxDecoration.',
    pregunta: '¿Cómo se corrige este error básico de Container en Flutter?',
    opciones: [
      { id: 'a', texto: 'Duplicar la propiedad color: Colors.blue fuera del BoxDecoration.', correcta: false },
      { id: 'b', texto: 'Eliminar la propiedad child del Container.', correcta: false },
      { id: 'c', texto: 'Mover la propiedad color: Colors.blue hacia adentro de BoxDecoration(...).', correcta: true }
    ],
    explicacion: '¡Muy bien (+150 PTS)! En Flutter básico, cuando usas BoxDecoration, el color siempre se declara dentro de BoxDecoration.'
  },
  {
    semanaIncremental: 2,
    nivel: 'SEMANA 2 (FLUTTER BÁSICO-INTERMEDIO) — STATEFULWIDGET Y SETSTATE',
    puntos: 150,
    titulo: 'Misión Semana 2: Reconstrucción infinita dentro de build() sugerida por IA',
    escenario:
      'Un estudiante pidió a la IA inicializar un contador en 1 al abrir la pantalla, pero la IA colocó setState() directamente dentro del método build(), bloqueando la aplicación.',
    codigoInspeccion: `@override
Widget build(BuildContext context) {
  setState(() {
    contador = 1; // Error: dispara build() sin parar
  });
  return Text('Intentos: $contador');
}`,
    pista: 'Recuerda qué método del StatefulWidget se ejecuta una sola vez antes de dibujar la interfaz.',
    pregunta: '¿Cómo debe corregirse este código en un StatefulWidget?',
    opciones: [
      { id: 'a', texto: 'Llamar a setState() dos veces seguidas dentro de build().', correcta: false },
      { id: 'b', texto: 'Quitar el setState() de build() e inicializar la variable en su declaración o en initState().', correcta: true },
      { id: 'c', texto: 'Eliminar el método build() de la clase State.', correcta: false }
    ],
    explicacion: '¡Muy bien (+150 PTS)! El método build() solo debe retornar widgets, nunca modificar el estado con setState().'
  },
  {
    semanaIncremental: 2,
    nivel: 'SEMANA 2 (FLUTTER BÁSICO-INTERMEDIO) — FORMULARIOS Y CONTROLADORES',
    puntos: 150,
    titulo: 'Misión Semana 2: Limpieza de TextEditingController omitida por la IA',
    escenario:
      'En un ejercicio de formulario con TextField, la IA creó un TextEditingController para leer el nombre del alumno, pero no liberó el controlador al salir de la vista.',
    codigoInspeccion: `class _FormularioAlumnoState extends State<FormularioAlumno> {
  final nombreCtrl = TextEditingController();
  // Falta liberar el controlador cuando el widget se destruye
}`,
    pista: 'Todo controlador debe cerrarse en el método de destrucción del State.',
    pregunta: '¿Qué método debes sobrescribir en _FormularioAlumnoState?',
    opciones: [
      { id: 'a', texto: '@override void initState() { super.dispose(); }', correcta: false },
      { id: 'b', texto: 'Instanciar un nuevo TextEditingController dentro de build().', correcta: false },
      { id: 'c', texto: '@override void dispose() { nombreCtrl.dispose(); super.dispose(); }', correcta: true }
    ],
    explicacion: '¡Excelente (+150 PTS)! Liberar el TextEditingController en dispose() evita fugas de memoria en la aplicación.'
  },
  {
    semanaIncremental: 3,
    nivel: 'SEMANA 3 (FLUTTER INTERMEDIO) — LISTVIEW.BUILDER',
    puntos: 150,
    titulo: 'Misión Semana 3: Lista larga generada dentro de un Column sin scroll',
    escenario:
      'Un estudiante pidió a la IA mostrar 80 materias en pantalla. La IA usó un Column con .map().toList() y la pantalla falló por falta de desplazamiento vertical.',
    codigoInspeccion: `Column(
  children: listaMaterias.map((m) => ListTile(title: Text(m))).toList(),
)`,
    pista: 'Para listas dinámicas o largas en Flutter se utiliza el constructor con scroll que recicla elementos.',
    pregunta: '¿Qué widget de Flutter debe usarse en lugar de Column para esta lista?',
    opciones: [
      { id: 'a', texto: 'Encerrar el Column dentro de un widget Icon.', correcta: false },
      { id: 'b', texto: 'Usar ListView.builder con itemCount y itemBuilder.', correcta: true },
      { id: 'c', texto: 'Repetir manualmente 80 widgets Text sin scroll.', correcta: false }
    ],
    explicacion: '¡Correcto (+150 PTS)! ListView.builder habilita el scroll automáticamente y construye solo los elementos visibles.'
  },
  {
    semanaIncremental: 3,
    nivel: 'SEMANA 3 (FLUTTER INTERMEDIO) — NAVEGACIÓN Y ASINCRONÍA',
    puntos: 150,
    titulo: 'Misión Semana 3: Uso de BuildContext tras un await sin verificar mounted',
    escenario:
      'Al guardar un formulario con await y mostrar un SnackBar de éxito, el código generado por IA marca la advertencia "Do not use BuildContext across async gaps".',
    codigoInspeccion: `Future<void> enviarFormulario() async {
  await guardarEnBaseDatosLocal();
  ScaffoldMessenger.of(context).showSnackBar(
    const SnackBar(content: Text('Guardado')),
  );
}`,
    pista: 'Antes de usar context después de un await, debes verificar que el State sigue montado en pantalla.',
    pregunta: '¿Qué validación de una línea debes agregar justo después del await?',
    opciones: [
      { id: 'a', texto: 'if (!mounted) return;', correcta: true },
      { id: 'b', texto: 'context = null;', correcta: false },
      { id: 'c', texto: 'setState(() => build(context));', correcta: false }
    ],
    explicacion: '¡Excelente (+150 PTS)! Verificar if (!mounted) return; asegura que la pantalla sigue activa antes de mostrar el SnackBar.'
  },
  {
    semanaIncremental: 4,
    nivel: 'SEMANA 4 (FLUTTER Y BASES DE DATOS) — CONSULTAS PARAMETRIZADAS',
    puntos: 150,
    titulo: 'Misión Semana 4: Filtro seguro en sqflite frente a código concatenado por IA',
    escenario:
      'Para filtrar las notas de un estudiante en una tabla local SQLite, la IA concatenó la variable directamente con "$" dentro de rawQuery.',
    codigoInspeccion: `await db.rawQuery("SELECT * FROM notas WHERE cedula = '$cedulaInput'");`,
    pista: 'En sqflite se utiliza el signo "?" junto con la propiedad whereArgs.',
    pregunta: '¿Cuál es la consulta parametrizada correcta en Flutter?',
    opciones: [
      { id: 'a', texto: "await db.rawQuery('SELECT * FROM notas WHERE cedula = ' + cedulaInput);", correcta: false },
      { id: 'b', texto: 'Guardar la consulta sin filtro en un widget Text.', correcta: false },
      { id: 'c', texto: "await db.query('notas', where: 'cedula = ?', whereArgs: [cedulaInput]);", correcta: true }
    ],
    explicacion: '¡Correcto (+150 PTS)! Usar where con "?" y whereArgs protege la consulta local contra errores de comillas e inyección SQL.'
  }
];

// ============================================================================
// COMPONENTES DE IDENTIDAD VISUAL OFICIAL: LOGO Y EMBLEMA CODETHICS + ENGRANAJE
// ============================================================================
function LogoCodethicsBanner({ height = 46, sinMarco = false }) {
  if (sinMarco) {
    return (
      <img
        src="/logo-codethics.png"
        alt="Codethics — Programa con IA y criterio propio"
        style={{
          height: `${height}px`,
          width: 'auto',
          maxWidth: '100%',
          objectFit: 'contain',
          display: 'block'
        }}
      />
    );
  }
  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        padding: '6px 14px',
        borderRadius: '10px',
        border: '2px solid #90CAF9',
        boxShadow: '0 4px 12px rgba(0, 15, 40, 0.28)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }}
    >
      <img
        src="/logo-codethics.png"
        alt="Codethics — Programa con IA y criterio propio"
        style={{
          height: `${height}px`,
          width: 'auto',
          maxWidth: '72vw',
          objectFit: 'contain',
          display: 'block'
        }}
      />
    </div>
  );
}

function LogoUnimarOficial({ size = 50 }) {
  return (
    <img
      src="/favicon-codethics.png"
      alt="Emblema Codethics"
      width={size}
      height={size}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '12px',
        border: '2px solid #90CAF9',
        objectFit: 'contain',
        backgroundColor: '#FFFFFF',
        flexShrink: 0,
        boxShadow: '0 3px 8px rgba(0, 15, 40, 0.35)'
      }}
    />
  );
}

function IconoEngranajeSVG({ size = 18, color = '#FFFFFF' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

// ============================================================================
// TOUR GUIADO BASADO EN JSON Y LEADERBOARD BASE DE ESTUDIANTES
// ============================================================================
const PASOS_TOUR_JSON = [
  {
    paso: 1,
    seccion: 'principal',
    focoEngranaje: false,
    titulo: '1. Página Principal, Leaderboard y Auditor Flutter',
    funcion:
      'Aquí encuentras la Leaderboard con el top de estudiantes con más puntos, el auditor rápido de código Dart/Flutter y la lista de verificación ética antes de entregar tus prácticas.'
  },
  {
    paso: 2,
    seccion: 'ejemplos',
    focoEngranaje: false,
    titulo: '2. Ejemplos de Programación Básica e Intermedia en Flutter (IA 24h)',
    funcion:
      'Aprende a resolver errores frecuentes que comete la IA en Row/Expanded, StatefulWidget, Null Safety, TextEditingController y sqflite armando bloques y revisando la corrida en frío.'
  },
  {
    paso: 3,
    seccion: 'noticias',
    focoEngranaje: false,
    titulo: '3. Temas de Interés / Noticias (Agente IA 24h — Máximo 10 Artículos)',
    funcion:
      'Consulta boletines sobre Flutter e Inteligencia Artificial como herramienta de programación. El agente busca novedades cada 24 horas manteniendo un límite estricto de 10 artículos.'
  },
  {
    paso: 4,
    seccion: 'quests',
    focoEngranaje: false,
    titulo: '4. Quests de Programación Básica e Intermedia (IA 24h)',
    funcion:
      'Resuelve misiones prácticas de auditoría en Flutter renovadas cada 24 horas para sumar puntos éticos y escalar posiciones en la Leaderboard.'
  },
  {
    paso: 5,
    seccion: 'foro',
    focoEngranaje: false,
    titulo: '5. Foro Chat Estudiantil por Temáticas',
    funcion:
      'Comparte experiencias con la IA usando la barra lateral desplegable, agrega comentarios con código opcional, responde a tus compañeros y administra notas verificadas.'
  },
  {
    paso: 6,
    seccion: 'principal',
    focoEngranaje: true,
    titulo: '6. Rueda de Ajustes (Modo Noche, Repetir Tour y Cerrar Sesión)',
    funcion:
      'En el botón del engranaje a la izquierda de las pestañas puedes activar el Modo Noche, repetir este tour cuando lo necesites o cerrar tu sesión.'
  }
];

const LEADERBOARD_ESTUDIANTES_BASE = [
  {
    id: 'est-1',
    nombre: 'Mariana Gómez',
    cedula: 'V-29.412.880',
    aportes: '4 Quests + 4 Ejemplos IA',
    puntos: 680,
    esUsuarioActual: false
  },
  {
    id: 'est-2',
    nombre: 'Carlos Mendoza',
    cedula: 'V-28.910.340',
    aportes: '4 Quests + 2 Ejemplos IA',
    puntos: 580,
    esUsuarioActual: false
  },
  {
    id: 'est-3',
    nombre: 'Valentina Salazar',
    cedula: 'V-30.105.410',
    aportes: '3 Quests + 2 Ejemplos IA',
    puntos: 460,
    esUsuarioActual: false
  },
  {
    id: 'est-4',
    nombre: 'Luis Rodríguez',
    cedula: 'V-29.772.190',
    aportes: '2 Quests + 2 Ejemplos IA',
    puntos: 320,
    esUsuarioActual: false
  },
  {
    id: 'est-5',
    nombre: 'Gabriel Narváez',
    cedula: 'V-30.440.915',
    aportes: '1 Quest + 1 Ejemplo IA',
    puntos: 150,
    esUsuarioActual: false
  }
];

// ============================================================================
// 10 ARTÍCULOS INICIALES DE FLUTTER + IA (LÍMITE MÁXIMO DE 10 ARTÍCULOS)
// ============================================================================
const ARTICULOS_INICIALES_FLUTTER_IA = [
  {
    id: 'art-01',
    fecha: 'Ciclo Activo 24h',
    origen: 'Agente IA 24h',
    categoria: 'Flutter + Asistentes IA',
    titulo: 'Cómo usar Gemini en Android Studio y VS Code para aprender Flutter sin copiar a ciegas',
    resumen:
      'Los asistentes integrados en el IDE permiten explicar errores de compilación de Dart 3 y sugerir refactorizaciones de widgets, siempre que el estudiante solicite primero la explicación lógica.',
    recomendacion:
      'Pide al asistente que te explique por qué ocurre un error de restricciones antes de aceptar el cambio automático.'
  },
  {
    id: 'art-02',
    fecha: 'Ciclo Activo 24h',
    origen: 'Agente IA 24h',
    categoria: 'Flutter Básico + Null Safety',
    titulo: 'Por qué las IAs abusan del operador (!) en Dart y cómo reemplazarlo por (??)',
    resumen:
      'Muchos modelos entrenados con código antiguo silencian el compilador de Dart agregando el signo de exclamación (!), provocando cierres inesperados cuando un dato llega nulo.',
    recomendacion:
      'Sustituye siempre el operador (!) por tipos anulables (String?) combinados con el operador de respaldo (??).'
  },
  {
    id: 'art-03',
    fecha: 'Ciclo Activo 24h',
    origen: 'Agente IA 24h',
    categoria: 'Flutter Básico + Layouts',
    titulo: 'Solución al clásico error RenderFlex overflowed en filas (Row) y columnas (Column)',
    resumen:
      'Al generar interfaces básicas con IA, es común que los textos largos dentro de un Row se salgan de la pantalla por no estar envueltos en un widget Expanded o Flexible.',
    recomendacion:
      'Envuelve todo widget Text dinámico dentro de un Row con Expanded y añade overflow: TextOverflow.ellipsis.'
  },
  {
    id: 'art-04',
    fecha: 'Ciclo Activo 24h',
    origen: 'Agente IA 24h',
    categoria: 'Flutter Básico + Ciclo de Vida',
    titulo: 'Diferencia entre initState() y build() al inicializar datos asistidos por IA',
    resumen:
      'Llamar a setState() o disparar consultas directamente dentro del método build() provoca que Flutter reconstruya la pantalla en un bucle infinito.',
    recomendacion:
      'Coloca toda carga inicial de datos una única vez dentro de @override void initState().'
  },
  {
    id: 'art-05',
    fecha: 'Ciclo Activo 24h',
    origen: 'Agente IA 24h',
    categoria: 'Flutter Intermedio + Formularios',
    titulo: 'Gestión de memoria con TextEditingController y el método dispose() en Flutter',
    resumen:
      'Cuando pides un formulario de inicio de sesión o registro a una IA, suele omitir el cierre de los controladores de texto, dejando memoria ocupada al cambiar de vista.',
    recomendacion:
      'Por cada TextEditingController creado en tu State, invoca controlador.dispose() dentro de @override void dispose().'
  },
  {
    id: 'art-06',
    fecha: 'Ciclo Activo 24h',
    origen: 'Agente IA 24h',
    categoria: 'Flutter Intermedio + Listas',
    titulo: 'Rendimiento en listas: cuándo usar ListView.builder frente a Column con .map()',
    resumen:
      'Las IAs suelen generar listas cortas dentro de un Column, pero cuando el estudiante carga decenas de registros la aplicación pierde fluidez y desborda la pantalla.',
    recomendacion:
      'Utiliza siempre ListView.builder con itemCount e itemBuilder para construir solo los ítems visibles en pantalla.'
  },
  {
    id: 'art-07',
    fecha: 'Ciclo Activo 24h',
    origen: 'Agente IA 24h',
    categoria: 'Flutter Intermedio + Asincronía',
    titulo: 'Uso seguro de BuildContext después de un await mediante la propiedad mounted',
    resumen:
      'Desde Flutter 3+, navegar con Navigator o mostrar un SnackBar tras una operación asíncrona requiere comprobar que el widget sigue montado en el árbol de elementos.',
    recomendacion:
      'Escribe "if (!mounted) return;" inmediatamente después de cualquier línea con await antes de usar context.'
  },
  {
    id: 'art-08',
    fecha: 'Ciclo Activo 24h',
    origen: 'Agente IA 24h',
    categoria: 'Flutter + Base de Datos Básica',
    titulo: 'Consultas locales seguras en sqflite usando marcadores (?) y whereArgs',
    resumen:
      'En ejercicios introductorios de persistencia local con SQLite en Flutter, concatenar variables con "$" en rawQuery expone la aplicación a fallos por comillas e inyección SQL.',
    recomendacion:
      'Usa db.query("tabla", where: "cedula = ?", whereArgs: [valor]) para parametrizar tus filtros.'
  },
  {
    id: 'art-09',
    fecha: 'Ciclo Activo 24h',
    origen: 'Agente IA 24h',
    categoria: 'Seguridad en pub.dev',
    titulo: 'Cómo detectar paquetes de Flutter alucinados o inventados por chatbots',
    resumen:
      'A veces los modelos de IA sugieren agregar en pubspec.yaml librerías con nombres convincentes que en realidad no existen o están abandonadas sin soporte para Dart 3.',
    recomendacion:
      'Antes de ejecutar flutter pub get, verifica el paquete directamente en pub.dev revisando su compatibilidad y autor.'
  },
  {
    id: 'art-10',
    fecha: 'Ciclo Activo 24h',
    origen: 'Agente IA 24h',
    categoria: 'Metodología de Prompts',
    titulo: 'Generación de datos de prueba (Mock Data) en Dart con ayuda de IA',
    resumen:
      'Una de las formas más útiles y éticas de aprovechar la IA en Programación III es pedirle listas de mapas JSON ficticios para probar tus interfaces antes de conectar la base de datos.',
    recomendacion:
      'Pide a la IA que genere una lista List<Map<String, dynamic>> con 10 registros de prueba tipados para tu ListView.'
  }
];

// Banco de rotación automática cada 24h (incluye Noticias Buenas de avances en entornos de programación y Noticias Malas de riesgos/fallos de la IA)
const POOL_NUEVOS_ARTICULOS_IA = [
  {
    categoria: 'Noticia Buena — Avance IA en Entornos de Programación',
    titulo: 'Avance Positivo (24h): Asistentes IA en VS Code y Android Studio ahora explican el árbol de widgets en tiempo real',
    resumen:
      'Las nuevas extensiones de IA integradas en los entornos de desarrollo permiten visualizar cómo se distribuyen las restricciones de tamaño en Flutter antes de compilar, acelerando el aprendizaje práctico sin reemplazar el razonamiento del programador.',
    recomendacion:
      'Usa el asistente del IDE para inspeccionar el árbol de widgets y comprender por qué ocurre cada cambio de diseño.'
  },
  {
    categoria: 'Noticia Mala — Riesgo IA en Entornos de Programación',
    titulo: 'Alerta de Seguridad (24h): Aumentan fallos en apps estudiantiles por copiar código de IA con fugas de memoria y sin dispose()',
    resumen:
      'Reportes recientes en entornos de programación muestran que el autocompletado ciego de IA genera controladores huérfanos, llamadas a setState() en ciclos infinitos y consultas SQLite vulnerables cuando el desarrollador no audita el código sugerido.',
    recomendacion:
      'Nunca aceptes autocompletado masivo sin revisar manualmente el método dispose(), mounted y los parámetros whereArgs.'
  },
  {
    categoria: 'Noticia Buena — Avance IA + Flutter / Gemini API',
    titulo: 'Avance Positivo (24h): Generación asistida de pruebas unitarias y Mock Data tipado en Dart 3',
    resumen:
      'El uso de Gemini en entornos de programación permite automatizar la creación de baterías de datos JSON simulados y casos borde para validar formularios y listas ListView.builder en segundos.',
    recomendacion:
      'Pide a la IA que genere casos de prueba con valores nulos y textos largos para verificar la resistencia de tu interfaz.'
  },
  {
    categoria: 'Noticia Mala — Alerta de Paquetes Alucinados por IA',
    titulo: 'Alerta Crítica (24h): Modelos de IA sugieren librerías inexistentes o inseguras (Slopsquatting) en proyectos móviles',
    resumen:
      'Investigadores de ciberseguridad advierten que atacantes registran nombres de paquetes que las IAs suelen inventar al responder dudas de programación, comprometiendo el entorno de desarrollo de quienes instalan dependencias sin verificar.',
    recomendacion:
      'Comprueba siempre la puntuación, autor oficial y compatibilidad con Dart 3 en pub.dev antes de agregar cualquier paquete.'
  },
  {
    categoria: 'Noticia Buena — Avance en Depuración Asistida',
    titulo: 'Avance Positivo (24h): Explicación socrática de trazas de error en FutureBuilder y StreamBuilder',
    resumen:
      'Los nuevos modos de tutoría en asistentes de código guían al estudiante para instanciar el Future dentro de initState() en lugar de build(), evitando peticiones duplicadas al abrir el teclado.',
    recomendacion:
      'Configura tu asistente de programación para que explique la causa raíz del error antes de proponer el código corregido.'
  },
  {
    categoria: 'Noticia Mala — Riesgo de Dependencia Cognitiva',
    titulo: 'Informe Académico (24h): La delegación total del código a la IA reduce la capacidad de resolver problemas en exámenes prácticos',
    resumen:
      'Estudios recientes en facultades de ingeniería revelan que los programadores que copian soluciones completas de IA sin hacer corrida en frío presentan dificultades graves para depurar errores básicos de lógica y estado.',
    recomendacion:
      'Diseña primero la estructura lógica de tus widgets por tu cuenta y utiliza la IA únicamente como copiloto de consulta.'
  }
];

// ============================================================================
// TEMÁTICAS Y MENSAJES INICIALES DEL FORO CHAT (SIN ETIQUETAS EN COMENTARIOS)
// ============================================================================
const TEMATICAS_FORO = [
  {
    id: 'estructura_prompts',
    numero: '01',
    titulo: 'Estructura de Prompts',
    descripcion: 'Cómo redactar consultas claras paso a paso para Flutter y bases de datos.'
  },
  {
    id: 'ia_tareas_especificas',
    numero: '02',
    titulo: 'IA para Tareas Específicas',
    descripcion: 'Uso de IA para generar datos de prueba, modelos Dart y entender errores de consola.'
  },
  {
    id: 'errores_ia',
    numero: '03',
    titulo: 'Errores que Cometen las IAs',
    descripcion: 'Casos donde la IA falla con el operador !, setState en build o paquetes inexistentes.'
  },
  {
    id: 'forma_usarlas',
    numero: '04',
    titulo: 'Forma Correcta de Usarlas',
    descripcion: 'Consejos para aprender de verdad y auditar cada sugerencia antes de entregar.'
  }
];

const MENSAJES_INICIALES_FORO = {
  estructura_prompts: [
    {
      id: 'm-101',
      autor: 'Carlos Mendoza',
      rol: 'Estudiante de Programación III',
      hora: '10:15 AM',
      esPropio: false,
      mensaje:
        'Compañeros, cuando le pidan un widget a la IA, especifiquen que use Dart 3 con Null Safety y que no use el operador (!). Así el código sale mucho más limpio.',
      codigo: `// Ejemplo de prompt que me funcionó:
"Actúa como tutor de Flutter. Explícame paso a paso cómo validar un Form con GlobalKey<FormState> sin usar el operador (!) y liberando los TextEditingController en dispose()."`,
      notaAdministrada: 'Verificado por el grupo: También conviene pedirle que separe el modelo de datos del StatefulWidget.',
      respuestas: [
        {
          id: 'r-101',
          autor: 'Mariana Gómez',
          hora: '10:22 AM',
          texto: 'Totalmente de acuerdo. Yo además le agrego esta plantilla para que me valide el mounted tras un await:',
          codigo: `if (!mounted) return;
ScaffoldMessenger.of(context).showSnackBar(
  const SnackBar(content: Text('Operación completada')),
);`
        }
      ]
    }
  ],
  ia_tareas_especificas: [
    {
      id: 'm-201',
      autor: 'Luis Rodríguez',
      rol: 'Estudiante de Programación III',
      hora: '11:05 AM',
      esPropio: false,
      mensaje:
        'Para probar mis ListView.builder sin tardar media hora inventando datos, le pido a la IA que me genere una lista de mapas JSON ficticios de estudiantes.',
      codigo: `final List<Map<String, dynamic>> alumnosMock = [
  {'cedula': 'V-28100200', 'nombre': 'Ana Pérez', 'promedio': 18.4},
  {'cedula': 'V-29300400', 'nombre': 'José Rivas', 'promedio': 16.9},
];`,
      notaAdministrada: '',
      respuestas: []
    }
  ],
  errores_ia: [
    {
      id: 'm-301',
      autor: 'Valentina Salazar',
      rol: 'Estudiante de Programación III',
      hora: '01:40 PM',
      esPropio: false,
      mensaje:
        'Cuidado cuando pidan ayuda con bases de datos locales (sqflite). La IA casi siempre concatena las variables con $ dentro del texto SQL en vez de usar whereArgs.',
      codigo: `// Corrige siempre esto:
// MAL: db.rawQuery("SELECT * FROM notas WHERE id = '$id'");
// BIEN:
await db.query('notas', where: 'id = ?', whereArgs: [id]);`,
      notaAdministrada: 'Importante para la evaluación práctica de base de datos en Flutter.',
      respuestas: []
    }
  ],
  forma_usarlas: [
    {
      id: 'm-401',
      autor: 'Gabriel Narváez',
      rol: 'Estudiante de Programación III',
      hora: '03:10 PM',
      esPropio: false,
      mensaje:
        'Mi consejo es usar la IA cuando te sale el error de "RenderFlex overflowed by X pixels". Pegas el error y le pides que te explique por qué falla el espacio del Row o Column.',
      codigo: `// Solución típica cuando un texto largo desborda un Row:
Row(
  children: [
    Expanded(
      child: Text(textoLargo, overflow: TextOverflow.ellipsis),
    ),
  ],
)`,
      notaAdministrada: '',
      respuestas: []
    }
  ]
};

// ============================================================================
// CONFIGURACIÓN Y CLIENTE REST V1 DE SUPABASE Y GEMINI API (CICLO 24H)
// ============================================================================
const SUPABASE_REST_URL = 'https://sqdsjmhyajuvllgpsucr.supabase.co/rest/v1';
const SUPABASE_ANON_KEY = 'sb_publishable_JRDU0JxNoRIwmUGwpIXVVw_90sbCh2v';
const SUPABASE_EDGE_AGENTE_IA_URL =
  'https://sqdsjmhyajuvllgpsucr.supabase.co/functions/v1/compaprende-agente-ia';

// Clave opcional de Gemini API por entorno (.env) — Interactions API oficial (gemini-4-hydrogen)
const GEMINI_API_KEY_ENV =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_GEMINI_API_KEY) ||
  '';
const GEMINI_MODEL_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/interactions';

const obtenerHeadersSupabase = (prefer = 'return=representation') => ({
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
  Prefer: prefer
});

// ============================================================================
// PLAN CURRICULAR INCREMENTAL POR SEMANA (SEMANA 1 = FLUTTER BÁSICO)
// ============================================================================
const FECHA_INICIO_CURSO_INCREMENTAL_MS = new Date('2026-11-18T08:00:00-04:00').getTime();

const calcularPlanIncrementalSemana = (fechaRef = new Date()) => {
  const diffDias = Math.max(
    0,
    Math.floor((fechaRef.getTime() - FECHA_INICIO_CURSO_INCREMENTAL_MS) / 86400000)
  );
  const diaCurso = diffDias + 1;
  const semana = Math.min(4, Math.floor(diffDias / 7) + 1);

  const planes = {
    1: {
      semana: 1,
      diaCurso,
      etiquetaNivel: 'SEMANA 1 — NIVEL BÁSICO DE FLUTTER',
      tituloSemana: 'Semana 1: Fundamentos Básicos de Flutter y Dart',
      resumenSemana:
        'StatelessWidget, Scaffold, AppBar, Row, Column, Expanded, const, Container, Padding y Null Safety básico (?? vs !).'
    },
    2: {
      semana: 2,
      diaCurso,
      etiquetaNivel: 'SEMANA 2 — NIVEL BÁSICO-INTERMEDIO',
      tituloSemana: 'Semana 2: StatefulWidget, Ciclo de Vida y Formularios Básicos',
      resumenSemana:
        'StatefulWidget, diferencia entre initState() y build(), setState(), TextField, TextEditingController y dispose().'
    },
    3: {
      semana: 3,
      diaCurso,
      etiquetaNivel: 'SEMANA 3 — NIVEL INTERMEDIO',
      tituloSemana: 'Semana 3: Listas Dinámicas (ListView.builder) y Asincronía',
      resumenSemana:
        'ListView.builder frente a Column, Future, async/await, FutureBuilder y validación if (!mounted) return;.'
    },
    4: {
      semana: 4,
      diaCurso,
      etiquetaNivel: 'SEMANA 4 — NIVEL INTERMEDIO-AVANZADO (BASES DE DATOS)',
      tituloSemana: 'Semana 4: Persistencia de Datos, sqflite y Consultas Seguras',
      resumenSemana:
        'Consultas parametrizadas con where: "campo = ?" y whereArgs, prevención de inyección SQL y arquitectura limpia.'
    }
  };

  return planes[semana] || planes[1];
};

// ============================================================================
// NORMALIZADOR Y MEZCLADOR DE 3 OPCIONES (A, B, C) CON RESPUESTA ALEATORIA
// ============================================================================
const PERMUTACIONES_OPCIONES_3 = [
  [1, 2, 0, 1], // B, C, A, B
  [2, 0, 1, 2], // C, A, B, C
  [1, 0, 2, 1], // B, A, C, B
  [2, 1, 0, 2], // C, B, A, C
  [0, 2, 1, 2], // A, C, B, C
  [1, 2, 1, 0]  // B, C, B, A
];

const mezclarOpcionesQuest3 = (opcionesRaw, posicionCorrectaDestino = 1) => {
  const limpia = Array.isArray(opcionesRaw) ? opcionesRaw.filter((o) => o && o.texto) : [];
  let opcionCorrecta = limpia.find((o) => Boolean(o.correcta));
  const incorrectas = limpia.filter((o) => !o.correcta);

  if (!opcionCorrecta) {
    opcionCorrecta = {
      texto: 'Aplicar la estructura de widgets y validación recomendada en Flutter básico.',
      correcta: true
    };
  }
  if (incorrectas.length < 1) {
    incorrectas.push({
      texto: 'Forzar la variable con el operador (!) e ignorar las restricciones del widget padre.',
      correcta: false
    });
  }
  if (incorrectas.length < 2) {
    incorrectas.push({
      texto: 'Colocar los widgets sueltos fuera del método build() sin ningún contenedor.',
      correcta: false
    });
  }

  const pos = ((posicionCorrectaDestino % 3) + 3) % 3;
  const resultado = [
    { texto: '', correcta: false },
    { texto: '', correcta: false },
    { texto: '', correcta: false }
  ];

  resultado[pos] = { texto: String(opcionCorrecta.texto), correcta: true };
  let idxInc = 0;
  for (let i = 0; i < 3; i++) {
    if (i !== pos) {
      resultado[i] = {
        texto: String(incorrectas[idxInc]?.texto || 'Opción incorrecta'),
        correcta: false
      };
      idxInc++;
    }
  }

  const letras = ['a', 'b', 'c'];
  return resultado.map((item, idx) => ({
    id: letras[idx],
    texto: item.texto,
    correcta: item.correcta
  }));
};

const normalizarListaQuests3Opciones = (listaQuests, semilla = 0) => {
  if (!Array.isArray(listaQuests) || listaQuests.length === 0) return QUESTS_PROGRAMACION_III;

  // Verificar si ya tienen 3 opciones y al menos una respuesta correcta distinta de 'a'
  const todasTienen3 = listaQuests.every(
    (q) => Array.isArray(q.opciones) && q.opciones.length === 3
  );
  const todasSonA = listaQuests.every(
    (q) => q.opciones?.find((o) => o.correcta)?.id === 'a'
  );

  if (todasTienen3 && !todasSonA && semilla === 0) {
    return listaQuests.map((q) => ({ ...q, puntos: 150 }));
  }

  const perm =
    PERMUTACIONES_OPCIONES_3[
      Math.abs(semilla || calcularCicloDiario8AM().semillaDia8AM) %
        PERMUTACIONES_OPCIONES_3.length
    ];

  return listaQuests.map((q, idx) => ({
    ...q,
    puntos: 150,
    opciones: mezclarOpcionesQuest3(q.opciones, perm[idx % perm.length])
  }));
};

// ============================================================================
// CÁLCULO EXACTO DEL CICLO DIARIO DE 24 HORAS CON REINICIO A LAS 08:00 AM
// ============================================================================
const calcularCicloDiario8AM = () => {
  const ahora = new Date();
  const hoy8AM = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate(),
    8,
    0,
    0,
    0
  );

  let inicioCiclo8AM;
  let proxima8AM;

  if (ahora.getTime() >= hoy8AM.getTime()) {
    inicioCiclo8AM = hoy8AM;
    proxima8AM = new Date(
      ahora.getFullYear(),
      ahora.getMonth(),
      ahora.getDate() + 1,
      8,
      0,
      0,
      0
    );
  } else {
    inicioCiclo8AM = new Date(
      ahora.getFullYear(),
      ahora.getMonth(),
      ahora.getDate() - 1,
      8,
      0,
      0,
      0
    );
    proxima8AM = hoy8AM;
  }

  const yyyy = inicioCiclo8AM.getFullYear();
  const mm = String(inicioCiclo8AM.getMonth() + 1).padStart(2, '0');
  const dd = String(inicioCiclo8AM.getDate()).padStart(2, '0');
  const cicloId8AM = `${yyyy}-${mm}-${dd}_08:00AM`;

  const segundosHasta8AM = Math.max(
    1,
    Math.floor((proxima8AM.getTime() - ahora.getTime()) / 1000)
  );
  const semillaDia8AM = Math.floor(inicioCiclo8AM.getTime() / 86400000);

  return {
    cicloId8AM,
    segundosHasta8AM,
    semillaDia8AM
  };
};

// ============================================================================
// UTILIDADES DE RACHA DIARIA (ZONA HORARIA VENEZUELA) Y QUESTS SINCRONIZADAS
// ============================================================================
const obtenerFechaCaracasYYYYMMDD = (offsetDias = 0) => {
  const fecha = new Date(Date.now() + offsetDias * 86400000);
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(fecha);
  const y = partes.find((p) => p.type === 'year')?.value || '2026';
  const m = partes.find((p) => p.type === 'month')?.value || '01';
  const d = partes.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
};

// Normalizadores estrictos de Cédula y Correo para impedir duplicados bajo cualquier formato
const extraerDigitosCedula = (valor) => String(valor || '').replace(/\D/g, '');

const formatearCedulaEstandar = (valor) => {
  const limpio = String(valor || '').trim().toUpperCase();
  const prefijoMatch = limpio.match(/^[VEJ]/);
  const prefijo = prefijoMatch ? prefijoMatch[0] : 'V';
  const digitos = extraerDigitosCedula(limpio);
  if (!digitos) return limpio;
  const conPuntos = digitos.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${prefijo}-${conPuntos}`;
};

// Configuración declarativa exclusivamente en JSON para coreografiar las animaciones entre pestañas (dirección, curva y escalonado)
const TRANSICIONES_APARTADOS_JSON = {
  principal: {
    id: 'principal',
    orden: 0,
    duracionMs: 320,
    desplazamientoX: 20,
    desplazamientoY: 6,
    curvaEasing: 'cubic-bezier(0.2, 0, 0, 1)',
    colorBarra: '#1967D2'
  },
  ejemplos: {
    id: 'ejemplos',
    orden: 1,
    duracionMs: 340,
    desplazamientoX: 24,
    desplazamientoY: 8,
    curvaEasing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    colorBarra: '#185ABC'
  },
  noticias: {
    id: 'noticias',
    orden: 2,
    duracionMs: 320,
    desplazamientoX: 20,
    desplazamientoY: 6,
    curvaEasing: 'cubic-bezier(0.2, 0, 0, 1)',
    colorBarra: '#1967D2'
  },
  quests: {
    id: 'quests',
    orden: 3,
    duracionMs: 340,
    desplazamientoX: 24,
    desplazamientoY: 8,
    curvaEasing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    colorBarra: '#1E8E3E'
  },
  foro: {
    id: 'foro',
    orden: 4,
    duracionMs: 320,
    desplazamientoX: 20,
    desplazamientoY: 6,
    curvaEasing: 'cubic-bezier(0.2, 0, 0, 1)',
    colorBarra: '#1967D2'
  },
  admin_bd: {
    id: 'admin_bd',
    orden: 5,
    duracionMs: 340,
    desplazamientoX: 22,
    desplazamientoY: 6,
    curvaEasing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    colorBarra: '#E37400'
  }
};

// Respeta exactamente el orden de preguntas y opciones (A/B/C) guardado en Supabase para que TODOS los estudiantes vean exactamente lo mismo
const respetarQuestsExactasGuardadas = (listaQuests, semillaFallback = 0) => {
  if (!Array.isArray(listaQuests) || listaQuests.length === 0) return QUESTS_PROGRAMACION_III;
  const todasTienen3OpcionesValidas = listaQuests.every(
    (q) =>
      Array.isArray(q.opciones) &&
      q.opciones.length === 3 &&
      q.opciones.some((o) => Boolean(o.correcta))
  );
  if (todasTienen3OpcionesValidas) {
    return listaQuests.map((q) => ({ ...q, puntos: 150 }));
  }
  return normalizarListaQuests3Opciones(listaQuests, semillaFallback);
};

// ============================================================================
// PANEL ADMINISTRADOR DE BASE DE DATOS COMPLETO (SOLO ROL 'admin')
// Permite consultar, crear, editar cualquier campo/JSON y eliminar registros en vivo
// ============================================================================
const TABLAS_ADMIN_BD = [
  {
    nombre: 'compaprende_usuarios',
    etiqueta: 'Usuarios, Roles y Rachas',
    pk: 'id',
    pkAutogenerada: true,
    orden: 'id.asc',
    plantillaNueva: () => ({
      nombre: '',
      cedula: 'V-',
      correo: '',
      clave: '',
      rol: 'usuario',
      materia: 'Programación III (Flutter y BD Básica)',
      puntos: 0,
      racha_dias: 1,
      mejor_racha: 1,
      ultima_fecha_racha: obtenerFechaCaracasYYYYMMDD(0),
      aportes: '0 Quests + 0 Ejemplos IA',
      quests_resueltas: {},
      ejemplos_resueltos: {}
    })
  },
  {
    nombre: 'compaprende_avisos',
    etiqueta: 'Avisos del Docente (Inicio)',
    pk: 'id',
    pkAutogenerada: true,
    orden: 'id.desc',
    plantillaNueva: () => ({
      titulo: '',
      contenido: '',
      importancia: 'informativo',
      autor_nombre: 'Administrador',
      autor_correo: 'admin@unimar.edu.ve',
      activo: true
    })
  },
  {
    nombre: 'compaprende_tematicas_foro',
    etiqueta: 'Temáticas del Foro Chat',
    pk: 'id',
    pkAutogenerada: false,
    orden: 'orden.asc',
    plantillaNueva: () => ({
      id: `tematica_${Date.now()}`,
      numero: '05',
      titulo: '',
      descripcion: '',
      creado_por: 'Administrador',
      orden: 5
    })
  },
  {
    nombre: 'compaprende_foro',
    etiqueta: 'Mensajes Foro y Ciclo IA',
    pk: 'id',
    pkAutogenerada: false,
    orden: 'created_at.desc',
    plantillaNueva: () => ({
      id: `m-${Date.now()}`,
      tematica: 'estructura_prompts',
      autor: 'Administrador',
      autor_correo: 'admin@unimar.edu.ve',
      rol: 'Administrador Codethics',
      hora: 'Ahora',
      mensaje: '',
      codigo: '',
      nota_administrada: '',
      respuestas: []
    })
  },
  {
    nombre: 'compaprende_respuestas',
    etiqueta: 'Respuestas del Foro',
    pk: 'id',
    pkAutogenerada: false,
    orden: 'created_at.desc',
    plantillaNueva: () => ({
      id: `r-${Date.now()}`,
      comentario_id: '',
      tematica: 'estructura_prompts',
      autor: 'Administrador',
      texto: '',
      codigo: '',
      hora: 'Ahora'
    })
  },
  {
    nombre: 'compaprende_quests',
    etiqueta: 'Tabla de Quests',
    pk: 'id',
    pkAutogenerada: false,
    orden: 'orden.asc',
    plantillaNueva: () => ({
      id: `quest-custom-${Date.now()}`,
      orden: 1,
      nivel: 'SEMANA 1 — FLUTTER BÁSICO',
      titulo: '',
      escenario: '',
      pregunta: '',
      pista: '',
      explicacion: '',
      puntos: 150,
      contenido: {}
    })
  },
  {
    nombre: 'compaprende_ejemplos',
    etiqueta: 'Tabla de Ejemplos',
    pk: 'id',
    pkAutogenerada: false,
    orden: 'orden.asc',
    plantillaNueva: () => ({
      id: `ej-custom-${Date.now()}`,
      orden: 1,
      unidad: 'FLUTTER BÁSICO',
      titulo: '',
      contexto: '',
      contenido: {}
    })
  },
  {
    nombre: 'compaprende_noticias',
    etiqueta: 'Tabla de Noticias',
    pk: 'id',
    pkAutogenerada: false,
    orden: 'id.asc',
    plantillaNueva: () => ({
      id: `noticia-custom-${Date.now()}`,
      categoria: 'Flutter + IA',
      titulo: '',
      resumen: '',
      recomendacion: '',
      origen: 'UNIMAR',
      fecha_hora: ''
    })
  }
];

function PanelAdminBaseDatos({ tema, onSincronizarGlobal }) {
  const [tablaSeleccionada, setTablaSeleccionada] = useState(TABLAS_ADMIN_BD[0]);
  const [filasBD, setFilasBD] = useState([]);
  const [cargandoTabla, setCargandoTabla] = useState(false);
  const [busquedaAdmin, setBusquedaAdmin] = useState('');
  const [avisoAdmin, setAvisoAdmin] = useState({ tipo: '', texto: '' });
  const [modoEditor, setModoEditor] = useState(null); // 'editar' | 'crear' | null
  const [borradorFila, setBorradorFila] = useState({});
  const [textosJsonBorrador, setTextosJsonBorrador] = useState({});
  const [pkOriginalEdicion, setPkOriginalEdicion] = useState(null);
  const [idConfirmarBorrado, setIdConfirmarBorrado] = useState(null);
  const [guardandoCambioBD, setGuardandoCambioBD] = useState(false);

  const cargarTablaActual = async (metaTabla = tablaSeleccionada) => {
    setCargandoTabla(true);
    try {
      const resp = await fetch(
        `${SUPABASE_REST_URL}/${metaTabla.nombre}?select=*&order=${metaTabla.orden}`,
        {
          method: 'GET',
          headers: obtenerHeadersSupabase()
        }
      );
      if (!resp.ok) throw new Error(await resp.text());
      const data = await resp.json();
      setFilasBD(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error cargando tabla en panel admin:', err);
      setAvisoAdmin({
        tipo: 'error',
        texto: `Error al consultar ${metaTabla.nombre}: ${err.message}`
      });
    } finally {
      setCargandoTabla(false);
    }
  };

  useEffect(() => {
    setModoEditor(null);
    setIdConfirmarBorrado(null);
    setAvisoAdmin({ tipo: '', texto: '' });
    cargarTablaActual(tablaSeleccionada);
  }, [tablaSeleccionada]);

  const abrirEditorFila = (fila, modo = 'editar') => {
    const copia = { ...fila };
    const mapaJson = {};
    Object.keys(copia).forEach((col) => {
      if (copia[col] !== null && typeof copia[col] === 'object') {
        mapaJson[col] = JSON.stringify(copia[col], null, 2);
      }
    });
    setBorradorFila(copia);
    setTextosJsonBorrador(mapaJson);
    setPkOriginalEdicion(fila[tablaSeleccionada.pk]);
    setModoEditor(modo);
    setAvisoAdmin({ tipo: '', texto: '' });
  };

  const guardarRegistroAdminBD = async (e) => {
    e.preventDefault();
    setGuardandoCambioBD(true);
    setAvisoAdmin({ tipo: '', texto: '' });
    try {
      const payload = { ...borradorFila };
      for (const col of Object.keys(textosJsonBorrador)) {
        try {
          payload[col] = JSON.parse(textosJsonBorrador[col] || '{}');
        } catch {
          throw new Error(`El campo JSON "${col}" no tiene un formato JSON válido.`);
        }
      }
      delete payload.created_at;
      delete payload.actualizado_en;

      if (modoEditor === 'crear') {
        if (tablaSeleccionada.pkAutogenerada) {
          delete payload[tablaSeleccionada.pk];
        }
        const resp = await fetch(`${SUPABASE_REST_URL}/${tablaSeleccionada.nombre}`, {
          method: 'POST',
          headers: obtenerHeadersSupabase('return=representation'),
          body: JSON.stringify(payload)
        });
        if (!resp.ok) throw new Error(await resp.text());
        setAvisoAdmin({
          tipo: 'ok',
          texto: `Registro creado correctamente en ${tablaSeleccionada.nombre}.`
        });
      } else {
        const resp = await fetch(
          `${SUPABASE_REST_URL}/${tablaSeleccionada.nombre}?${tablaSeleccionada.pk}=eq.${encodeURIComponent(
            pkOriginalEdicion
          )}`,
          {
            method: 'PATCH',
            headers: obtenerHeadersSupabase('return=representation'),
            body: JSON.stringify(payload)
          }
        );
        if (!resp.ok) throw new Error(await resp.text());
        setAvisoAdmin({
          tipo: 'ok',
          texto: `Registro actualizado correctamente en ${tablaSeleccionada.nombre}.`
        });
      }

      setModoEditor(null);
      await cargarTablaActual(tablaSeleccionada);
      if (onSincronizarGlobal) onSincronizarGlobal();
    } catch (err) {
      setAvisoAdmin({ tipo: 'error', texto: `No se pudo guardar: ${err.message}` });
    } finally {
      setGuardandoCambioBD(false);
    }
  };

  const eliminarRegistroAdminBD = async (valorPk) => {
    setGuardandoCambioBD(true);
    try {
      const resp = await fetch(
        `${SUPABASE_REST_URL}/${tablaSeleccionada.nombre}?${tablaSeleccionada.pk}=eq.${encodeURIComponent(
          valorPk
        )}`,
        {
          method: 'DELETE',
          headers: obtenerHeadersSupabase('return=minimal')
        }
      );
      if (!resp.ok) throw new Error(await resp.text());
      setIdConfirmarBorrado(null);
      setAvisoAdmin({
        tipo: 'ok',
        texto: `Registro eliminado de ${tablaSeleccionada.nombre}.`
      });
      await cargarTablaActual(tablaSeleccionada);
      if (onSincronizarGlobal) onSincronizarGlobal();
    } catch (err) {
      setAvisoAdmin({ tipo: 'error', texto: `Error al eliminar: ${err.message}` });
    } finally {
      setGuardandoCambioBD(false);
    }
  };

  const filasFiltradas = filasBD.filter((f) =>
    JSON.stringify(f).toLowerCase().includes(busquedaAdmin.toLowerCase())
  );
  const columnasVisibles =
    filasBD.length > 0
      ? Object.keys(filasBD[0]).slice(0, 7)
      : Object.keys(tablaSeleccionada.plantillaNueva()).slice(0, 7);

  return (
    <div>
      <div
        style={{
          backgroundColor: '#002855',
          color: '#FFFFFF',
          border: '2px solid #1E88E5',
          borderRadius: '10px',
          padding: '1.2rem 1.35rem',
          marginBottom: '1.1rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.85rem'
        }}
      >
        <div>
          <span
            style={{
              backgroundColor: '#1E88E5',
              padding: '0.2rem 0.65rem',
              borderRadius: '4px',
              fontSize: '0.72rem',
              fontWeight: '800'
            }}
          >
            MODO ADMINISTRADOR TOTAL — ACCESO DIRECTO A POSTGRESQL
          </span>
          <h2 style={{ color: '#FFFFFF', fontSize: '1.25rem', fontWeight: '900', margin: '0.3rem 0 0.15rem 0' }}>
            Gestor Completo de Base de Datos Codethics
          </h2>
          <p style={{ color: '#E1EFFE', fontSize: '0.83rem', margin: 0 }}>
            Inspecciona, inserta, modifica cualquier campo (roles, contraseñas, puntos, rachas, avisos, temáticas o JSON) y elimina registros en tiempo real.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => abrirEditorFila(tablaSeleccionada.plantillaNueva(), 'crear')}
            style={{
              padding: '0.55rem 0.95rem',
              backgroundColor: '#FFFFFF',
              color: '#002855',
              border: 'none',
              borderRadius: '6px',
              fontWeight: '900',
              fontSize: '0.76rem',
              cursor: 'pointer'
            }}
          >
            + INSERTAR REGISTRO EN {tablaSeleccionada.nombre.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => cargarTablaActual(tablaSeleccionada)}
            style={{
              padding: '0.55rem 0.95rem',
              backgroundColor: '#1E88E5',
              color: '#FFFFFF',
              border: '1px solid #90CAF9',
              borderRadius: '6px',
              fontWeight: '800',
              fontSize: '0.76rem',
              cursor: 'pointer'
            }}
          >
            {cargandoTabla ? 'RECARGANDO...' : 'RECARGAR TABLA'}
          </button>
        </div>
      </div>

      {/* Selector de las 8 tablas de la Base de Datos */}
      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {TABLAS_ADMIN_BD.map((tb) => {
          const activa = tablaSeleccionada.nombre === tb.nombre;
          return (
            <button
              key={tb.nombre}
              type="button"
              onClick={() => setTablaSeleccionada(tb)}
              style={{
                padding: '0.5rem 0.85rem',
                borderRadius: '6px',
                border: '1px solid #0056B3',
                backgroundColor: activa ? '#002855' : tema.tarjeta,
                color: activa ? '#FFFFFF' : tema.textoPrincipal,
                fontWeight: '800',
                fontSize: '0.75rem',
                cursor: 'pointer'
              }}
            >
              {tb.etiqueta} ({tb.nombre})
            </button>
          );
        })}
      </div>

      {avisoAdmin.texto && (
        <div
          style={{
            backgroundColor: avisoAdmin.tipo === 'error' ? '#4A0E17' : '#002855',
            color: '#FFFFFF',
            border: `1.5px solid ${avisoAdmin.tipo === 'error' ? '#FF8A80' : '#90CAF9'}`,
            borderRadius: '8px',
            padding: '0.7rem 1rem',
            marginBottom: '1rem',
            fontSize: '0.82rem',
            fontWeight: '800'
          }}
        >
          {avisoAdmin.texto}
        </div>
      )}

      {/* Formulario de Creación o Edición Completa de Registro */}
      {modoEditor && (
        <form
          onSubmit={guardarRegistroAdminBD}
          style={{
            backgroundColor: tema.tarjeta,
            border: '2px solid #0056B3',
            borderRadius: '10px',
            padding: '1.2rem',
            marginBottom: '1.2rem'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '900', color: tema.textoPrincipal }}>
              {modoEditor === 'crear'
                ? `Crear Nuevo Registro en ${tablaSeleccionada.nombre}`
                : `Editando Registro [${tablaSeleccionada.pk} = ${pkOriginalEdicion}] en ${tablaSeleccionada.nombre}`}
            </h3>
            <button
              type="button"
              onClick={() => setModoEditor(null)}
              style={{
                padding: '0.35rem 0.75rem',
                backgroundColor: '#E1EFFE',
                color: '#002855',
                border: '1px solid #0056B3',
                borderRadius: '5px',
                fontWeight: '800',
                fontSize: '0.74rem',
                cursor: 'pointer'
              }}
            >
              CANCELAR
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '0.8rem' }}>
            {Object.keys(borradorFila)
              .filter((col) => col !== 'created_at' && col !== 'actualizado_en')
              .map((col) => {
                const esPkAuto = modoEditor === 'crear' && tablaSeleccionada.pkAutogenerada && col === tablaSeleccionada.pk;
                if (esPkAuto) return null;
                const esObjetoJson = Object.prototype.hasOwnProperty.call(textosJsonBorrador, col);
                const valActual = borradorFila[col];

                return (
                  <div
                    key={col}
                    style={{
                      gridColumn:
                        esObjetoJson || String(valActual || '').length > 90 ? '1 / -1' : 'auto'
                    }}
                  >
                    <label
                      style={{
                        display: 'block',
                        fontSize: '0.75rem',
                        fontWeight: '800',
                        color: tema.textoPrincipal,
                        marginBottom: '0.25rem'
                      }}
                    >
                      {col} {col === tablaSeleccionada.pk ? '(Clave Primaria)' : ''}
                    </label>

                    {tablaSeleccionada.nombre === 'compaprende_usuarios' && col === 'rol' ? (
                      <select
                        value={valActual || 'usuario'}
                        onChange={(e) => setBorradorFila({ ...borradorFila, [col]: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '0.55rem',
                          borderRadius: '6px',
                          border: '1px solid #0056B3',
                          backgroundColor: '#FFFFFF',
                          color: '#002855',
                          fontWeight: '800'
                        }}
                      >
                        <option value="usuario">usuario (Estudiante)</option>
                        <option value="docente">docente (Profesor)</option>
                        <option value="admin">admin (Administrador Total)</option>
                      </select>
                    ) : tablaSeleccionada.nombre === 'compaprende_avisos' && col === 'importancia' ? (
                      <select
                        value={valActual || 'informativo'}
                        onChange={(e) => setBorradorFila({ ...borradorFila, [col]: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '0.55rem',
                          borderRadius: '6px',
                          border: '1px solid #0056B3',
                          backgroundColor: '#FFFFFF',
                          color: '#002855',
                          fontWeight: '800'
                        }}
                      >
                        <option value="informativo">informativo</option>
                        <option value="importante">importante</option>
                        <option value="evaluacion">evaluacion</option>
                      </select>
                    ) : typeof valActual === 'boolean' ? (
                      <select
                        value={valActual ? 'true' : 'false'}
                        onChange={(e) =>
                          setBorradorFila({ ...borradorFila, [col]: e.target.value === 'true' })
                        }
                        style={{
                          width: '100%',
                          padding: '0.55rem',
                          borderRadius: '6px',
                          border: '1px solid #0056B3',
                          backgroundColor: '#FFFFFF',
                          color: '#002855',
                          fontWeight: '800'
                        }}
                      >
                        <option value="true">true (Activo)</option>
                        <option value="false">false (Inactivo)</option>
                      </select>
                    ) : esObjetoJson ? (
                      <textarea
                        rows={5}
                        value={textosJsonBorrador[col] || ''}
                        onChange={(e) =>
                          setTextosJsonBorrador({ ...textosJsonBorrador, [col]: e.target.value })
                        }
                        style={{
                          width: '100%',
                          fontFamily: 'Consolas, monospace',
                          fontSize: '0.76rem',
                          padding: '0.55rem',
                          borderRadius: '6px',
                          border: '1px solid #0056B3',
                          backgroundColor: '#001B3A',
                          color: '#FFFFFF'
                        }}
                      />
                    ) : typeof valActual === 'number' ? (
                      <input
                        type="number"
                        value={valActual}
                        onChange={(e) =>
                          setBorradorFila({ ...borradorFila, [col]: Number(e.target.value) || 0 })
                        }
                        style={{
                          width: '100%',
                          padding: '0.55rem',
                          borderRadius: '6px',
                          border: '1px solid #0056B3',
                          backgroundColor: '#FFFFFF',
                          color: '#002855'
                        }}
                      />
                    ) : String(valActual || '').length > 90 ? (
                      <textarea
                        rows={3}
                        value={valActual ?? ''}
                        onChange={(e) => setBorradorFila({ ...borradorFila, [col]: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '0.55rem',
                          borderRadius: '6px',
                          border: '1px solid #0056B3',
                          backgroundColor: '#FFFFFF',
                          color: '#002855'
                        }}
                      />
                    ) : (
                      <input
                        type="text"
                        value={valActual ?? ''}
                        readOnly={modoEditor === 'editar' && col === tablaSeleccionada.pk}
                        onChange={(e) => setBorradorFila({ ...borradorFila, [col]: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '0.55rem',
                          borderRadius: '6px',
                          border: '1px solid #0056B3',
                          backgroundColor:
                            modoEditor === 'editar' && col === tablaSeleccionada.pk
                              ? '#E1EFFE'
                              : '#FFFFFF',
                          color: '#002855'
                        }}
                      />
                    )}
                  </div>
                );
              })}
          </div>

          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.6rem' }}>
            <button
              type="submit"
              disabled={guardandoCambioBD}
              style={{
                padding: '0.6rem 1.2rem',
                backgroundColor: '#002855',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '6px',
                fontWeight: '900',
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
            >
              {guardandoCambioBD ? 'GUARDANDO EN BASE DE DATOS...' : 'GUARDAR CAMBIOS EN BASE DE DATOS'}
            </button>
          </div>
        </form>
      )}

      {/* Buscador y Tabla de Registros */}
      <div
        style={{
          backgroundColor: tema.tarjeta,
          border: `1px solid ${tema.borde}`,
          borderRadius: '10px',
          padding: '1.1rem'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.6rem',
            marginBottom: '0.85rem'
          }}
        >
          <input
            type="text"
            value={busquedaAdmin}
            onChange={(e) => setBusquedaAdmin(e.target.value)}
            placeholder={`Buscar en ${tablaSeleccionada.nombre} (nombre, correo, rol, id, texto)...`}
            style={{
              flex: 1,
              minWidth: '240px',
              padding: '0.55rem 0.85rem',
              borderRadius: '6px',
              border: '1px solid #0056B3',
              backgroundColor: '#FFFFFF',
              color: '#002855'
            }}
          />
          <span style={{ fontSize: '0.78rem', fontWeight: '800', color: tema.textoSecundario }}>
            {filasFiltradas.length} registro(s) en {tablaSeleccionada.nombre}
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#002855', color: '#FFFFFF' }}>
                {columnasVisibles.map((c) => (
                  <th key={c} style={{ padding: '0.55rem 0.65rem', textAlign: 'left', color: '#FFFFFF' }}>
                    {c}
                  </th>
                ))}
                <th style={{ padding: '0.55rem 0.65rem', textAlign: 'right', color: '#FFFFFF' }}>
                  Acciones Admin
                </th>
              </tr>
            </thead>
            <tbody>
              {filasFiltradas.map((fila, idx) => {
                const pkVal = fila[tablaSeleccionada.pk];
                return (
                  <tr
                    key={String(pkVal ?? idx)}
                    style={{
                      backgroundColor: idx % 2 === 0 ? tema.tarjetaSecundaria : tema.tarjeta,
                      color: tema.textoPrincipal,
                      borderBottom: `1px solid ${tema.borde}`
                    }}
                  >
                    {columnasVisibles.map((c) => {
                      const v = fila[c];
                      const textoCelda =
                        v === null || v === undefined
                          ? '—'
                          : typeof v === 'object'
                          ? JSON.stringify(v).slice(0, 55) + (JSON.stringify(v).length > 55 ? '…' : '')
                          : String(v).slice(0, 65) + (String(v).length > 65 ? '…' : '');
                      return (
                        <td key={c} style={{ padding: '0.55rem 0.65rem', fontWeight: c === 'rol' ? '900' : '600' }}>
                          {textoCelda}
                        </td>
                      );
                    })}
                    <td style={{ padding: '0.55rem 0.65rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => abrirEditorFila(fila, 'editar')}
                        style={{
                          padding: '0.32rem 0.65rem',
                          backgroundColor: '#0056B3',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '4px',
                          fontWeight: '800',
                          fontSize: '0.72rem',
                          cursor: 'pointer',
                          marginRight: '0.35rem'
                        }}
                      >
                        EDITAR
                      </button>
                      {idConfirmarBorrado === pkVal ? (
                        <>
                          <button
                            type="button"
                            onClick={() => eliminarRegistroAdminBD(pkVal)}
                            style={{
                              padding: '0.32rem 0.65rem',
                              backgroundColor: '#B71C1C',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '4px',
                              fontWeight: '900',
                              fontSize: '0.72rem',
                              cursor: 'pointer',
                              marginRight: '0.25rem'
                            }}
                          >
                            CONFIRMAR
                          </button>
                          <button
                            type="button"
                            onClick={() => setIdConfirmarBorrado(null)}
                            style={{
                              padding: '0.32rem 0.5rem',
                              backgroundColor: '#E1EFFE',
                              color: '#002855',
                              border: '1px solid #0056B3',
                              borderRadius: '4px',
                              fontWeight: '800',
                              fontSize: '0.72rem',
                              cursor: 'pointer'
                            }}
                          >
                            NO
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIdConfirmarBorrado(pkVal)}
                          style={{
                            padding: '0.32rem 0.65rem',
                            backgroundColor: '#002855',
                            color: '#FFFFFF',
                            border: '1px solid #90CAF9',
                            borderRadius: '4px',
                            fontWeight: '800',
                            fontSize: '0.72rem',
                            cursor: 'pointer'
                          }}
                        >
                          ELIMINAR
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// COMPONENTE PRINCIPAL DE LA PLATAFORMA CODETHICS
// ============================================================================
export default function App() {
  // 1. Estado de usuarios registrados (sincronizado con Supabase)
  const [usuarios, setUsuarios] = useState([]);

  // 2. Estado de sesión activa (verificada contra Supabase)
  const [usuarioActivo, setUsuarioActivo] = useState(() => {
    try {
      const sesion = localStorage.getItem('sesion_compaprende_p3');
      return sesion ? JSON.parse(sesion) : null;
    } catch {
      return null;
    }
  });
  const usuarioActivoRef = useRef(usuarioActivo);
  useEffect(() => {
    usuarioActivoRef.current = usuarioActivo;
  }, [usuarioActivo]);

  // Estado de conexión y operaciones con Supabase
  const [cargandoAuth, setCargandoAuth] = useState(false);
  const [estadoSincronizacionBD, setEstadoSincronizacionBD] = useState('Conectando con Supabase...');

  // 3. Estado del formulario de acceso ('login' | 'registro')
  const [vistaAcceso, setVistaAcceso] = useState('login');
  const [nombre, setNombre] = useState('');
  const [cedula, setCedula] = useState('');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [confirmarClave, setConfirmarClave] = useState('');
  const [alertaAcceso, setAlertaAcceso] = useState({ tipo: '', texto: '' });

  // 4. Navegación interna y Ajustes (Engranaje)
  const [seccionActiva, setSeccionActiva] = useState('principal');
  const [modoNoche, setModoNoche] = useState(false);
  const [menuEngranajeAbierto, setMenuEngranajeAbierto] = useState(false);

  // 5. Referencia e instancia activa del Tour Dinámico con Driver.js
  const [tourActivo, setTourActivo] = useState(false);
  const [indicePasoTour, setIndicePasoTour] = useState(0);
  const driverTourRef = useRef(null);

  // 6. Estado Página Principal: Auditor Flutter en vivo y Checklist
  const [codigoAuditor, setCodigoAuditor] = useState(
    `class _MiVistaState extends State<MiVista> {\n  final ctrl = TextEditingController();\n  @override\n  Widget build(BuildContext context) {\n    final dato = mapa['nombre']!;\n    setState(() {});\n    return Text(dato);\n  }\n}`
  );
  const [hallazgosAuditor, setHallazgosAuditor] = useState([]);
  const [checksEticos, setChecksEticos] = useState({
    c1: true,
    c2: false,
    c3: false,
    c4: false,
    c5: false
  });

  // 7. Estado Ejemplos + Agente IA 24h para Ejemplos
  const [ejemplosActivos, setEjemplosActivos] = useState(EJEMPLOS_PROGRAMACION_III);
  const [indicePoolEjemplosIA, setIndicePoolEjemplosIA] = useState(0);
  const [actualizandoEjemploIA, setActualizandoEjemploIA] = useState(false);
  const [ejemplosResueltosIds, setEjemplosResueltosIds] = useState(() => {
    try {
      const sesion = localStorage.getItem('sesion_compaprende_p3');
      const u = sesion ? JSON.parse(sesion) : null;
      return u?.ejemplos_resueltos && typeof u.ejemplos_resueltos === 'object'
        ? u.ejemplos_resueltos
        : {};
    } catch {
      return {};
    }
  });
  const [indiceEjemplo, setIndiceEjemplo] = useState(0);
  const [opcionGuiaElegida, setOpcionGuiaElegida] = useState(null);
  const [bloquesSeleccionados, setBloquesSeleccionados] = useState([]);
  const [mensajeValidacionBloques, setMensajeValidacionBloques] = useState(null);
  const [pasoCorridaActual, setPasoCorridaActual] = useState(0);

  // 8. Estado Noticias + Agente Verificador IA 24h (Máximo 10 artículos reales verificados con fuente oficial)
  const [articulosNoticias, setArticulosNoticias] = useState(() => {
    try {
      const guardados = localStorage.getItem('compaprende_noticias_gemini_24h');
      const parsed = guardados ? JSON.parse(guardados) : null;
      if (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed.every((a) => a && typeof a.urlFuente === 'string' && a.urlFuente.startsWith('https://'))
      ) {
        return parsed.slice(0, 10);
      }
      localStorage.removeItem('compaprende_noticias_gemini_24h');
      return ARTICULOS_INICIALES_FLUTTER_IA.slice(0, 10);
    } catch {
      return ARTICULOS_INICIALES_FLUTTER_IA.slice(0, 10);
    }
  });
  const [indicePoolIA, setIndicePoolIA] = useState(0);
  const [segundosRestantes24h, setSegundosRestantes24h] = useState(
    () => calcularCicloDiario8AM().segundosHasta8AM
  );
  const [buscandoNoticiaIA, setBuscandoNoticiaIA] = useState(false);
  const [filtroNoticia, setFiltroNoticia] = useState('');
  const [temaPromptUsuario, setTemaPromptUsuario] = useState('validar un formulario con TextEditingController y dispose()');
  const [promptCopiado, setPromptCopiado] = useState(false);

  // 9. Estado Quests + Agente Gemini IA 24h para Quests (150 PTS cada una, 3 opciones A/B/C aleatorias)
  const [planIncrementalActual] = useState(() => calcularPlanIncrementalSemana());
  const [questsActivas, setQuestsActivas] = useState(() => {
    try {
      const guardadas = localStorage.getItem('compaprende_quests_gemini_24h');
      const parsed = guardadas ? JSON.parse(guardadas) : null;
      if (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed.every((q) => q && typeof q.urlVerificacion === 'string')
      ) {
        return normalizarListaQuests3Opciones(parsed);
      }
      localStorage.removeItem('compaprende_quests_gemini_24h');
      return normalizarListaQuests3Opciones(QUESTS_PROGRAMACION_III);
    } catch {
      return normalizarListaQuests3Opciones(QUESTS_PROGRAMACION_III);
    }
  });
  const [indicePoolQuestsIA, setIndicePoolQuestsIA] = useState(0);
  const [actualizandoQuestIA, setActualizandoQuestIA] = useState(false);
  const [respuestasQuests, setRespuestasQuests] = useState(() => {
    try {
      const sesion = localStorage.getItem('sesion_compaprende_p3');
      const u = sesion ? JSON.parse(sesion) : null;
      return u?.quests_resueltas && typeof u.quests_resueltas === 'object'
        ? u.quests_resueltas
        : {};
    } catch {
      return {};
    }
  });
  const [pistasAbiertas, setPistasAbiertas] = useState({});
  const [puntosHistoricosQuests, setPuntosHistoricosQuests] = useState(() => {
    try {
      const sesion = localStorage.getItem('sesion_compaprende_p3');
      const u = sesion ? JSON.parse(sesion) : null;
      if (!u) return 0;
      const ejObj =
        u.ejemplos_resueltos && typeof u.ejemplos_resueltos === 'object'
          ? u.ejemplos_resueltos
          : {};
      const ptsEj = Object.keys(ejObj).length * 50;
      return Math.max(0, (Number(u.puntos) || 0) - ptsEj);
    } catch {
      return 0;
    }
  });

  // Estado de conexión a la API de Google Gemini (24h)
  const [geminiApiKey, setGeminiApiKey] = useState(() => {
    try {
      return localStorage.getItem('compaprende_gemini_api_key') || GEMINI_API_KEY_ENV || '';
    } catch {
      return GEMINI_API_KEY_ENV || '';
    }
  });
  const [inputGeminiKey, setInputGeminiKey] = useState(() => {
    try {
      return localStorage.getItem('compaprende_gemini_api_key') || GEMINI_API_KEY_ENV || '';
    } catch {
      return GEMINI_API_KEY_ENV || '';
    }
  });
  const [estadoGeminiIA, setEstadoGeminiIA] = useState('Motor Gemini 24h Activo');

  // 10. Estado Foro Chat con panel de temáticas dinámicas desplegable (creación, edición y eliminación por Docente)
  const [tematicasForo, setTematicasForo] = useState(TEMATICAS_FORO);
  const [sidebarForoAbierta, setSidebarForoAbierta] = useState(true);
  const [tematicaForoActiva, setTematicaForoActiva] = useState('estructura_prompts');
  const [mensajesForo, setMensajesForo] = useState(MENSAJES_INICIALES_FORO);
  const [mostrarFormTematica, setMostrarFormTematica] = useState(false);
  const [idTematicaEditando, setIdTematicaEditando] = useState(null);
  const [tituloNuevaTematica, setTituloNuevaTematica] = useState('');
  const [descNuevaTematica, setDescNuevaTematica] = useState('');
  const [guardandoTematica, setGuardandoTematica] = useState(false);
  const [idTematicaConfirmarQuitar, setIdTematicaConfirmarQuitar] = useState(null);

  // 11. Estado Avisos del Docente en Página de Inicio (crear, editar y quitar) + Transiciones JSON/Driver.js
  const [avisosInicio, setAvisosInicio] = useState([]);
  const [mostrarFormAviso, setMostrarFormAviso] = useState(false);
  const [idAvisoEditando, setIdAvisoEditando] = useState(null);
  const [idAvisoConfirmarQuitar, setIdAvisoConfirmarQuitar] = useState(null);
  const [tituloNuevoAviso, setTituloNuevoAviso] = useState('');
  const [contenidoNuevoAviso, setContenidoNuevoAviso] = useState('');
  const [importanciaNuevoAviso, setImportanciaNuevoAviso] = useState('informativo');
  const [guardandoAviso, setGuardandoAviso] = useState(false);
  const [refrescandoTodoIA, setRefrescandoTodoIA] = useState(false);
  const [avisoRefrescoDocente, setAvisoRefrescoDocente] = useState('');
  const ultimaFirmaGlobalRef = useRef('');

  // Estado de animación al cambiar entre apartados (basado exclusivamente en TRANSICIONES_APARTADOS_JSON)
  const [claveAnimacionSeccion, setClaveAnimacionSeccion] = useState(0);
  const [direccionAnimacionJSON, setDireccionAnimacionJSON] = useState('derecha');
  const [infoTransicionActiva, setInfoTransicionActiva] = useState(null);
  const timerTransicionRef = useRef(null);

  // Estados de selección previa (anti-trampa) para exigir clic en «Responder» antes de evaluar y bloquear
  const [seleccionBorradorQuests, setSeleccionBorradorQuests] = useState({});
  const [seleccionBorradorGuia, setSeleccionBorradorGuia] = useState(null);
  const [guiasConfirmadasPorEjemplo, setGuiasConfirmadasPorEjemplo] = useState({});

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', modoNoche ? 'dark' : 'light');
    }
  }, [modoNoche]);

  // Permisos derivados del rol del usuario autenticado ('usuario' | 'docente' | 'admin')
  const rolUsuarioActual = String(usuarioActivo?.rol || 'usuario').toLowerCase();
  const esDocenteOAdmin = rolUsuarioActual === 'docente' || rolUsuarioActual === 'admin';
  const esAdmin = rolUsuarioActual === 'admin';

  // Barra inferior de chat rápido
  const [textoChatInferior, setTextoChatInferior] = useState('');
  const [mostrarCodigoInferior, setMostrarCodigoInferior] = useState(false);
  const [codigoChatInferior, setCodigoChatInferior] = useState('');

  // Estado para responder a un comentario específico (con código opcional)
  const [idComentarioRespondiendo, setIdComentarioRespondiendo] = useState(null);
  const [textoRespuesta, setTextoRespuesta] = useState('');
  const [mostrarCodigoRespuesta, setMostrarCodigoRespuesta] = useState(false);
  const [codigoRespuesta, setCodigoRespuesta] = useState('');

  // Estado para administrar/actualizar la nota colaborativa de un comentario
  const [idComentarioAdministrando, setIdComentarioAdministrando] = useState(null);
  const [textoAdministrarNota, setTextoAdministrarNota] = useState('');

  // Estado del Easter Egg oculto en el año 2026 (18 clics seguidos)
  const [clics2026, setClics2026] = useState(0);
  const timerEasterEggRef = useRef(null);

  // ==========================================================================
  // SISTEMA DE RACHAS DIARIAS SINCRONIZADO CON LA BASE DE DATOS
  // Mide los días consecutivos en los que el usuario ingresa a la plataforma
  // ==========================================================================
  const sincronizarRachaUsuarioEnBD = async (usuarioDB) => {
    if (!usuarioDB || !usuarioDB.correo) return usuarioDB;
    const hoy = obtenerFechaCaracasYYYYMMDD(0);
    const ayer = obtenerFechaCaracasYYYYMMDD(-1);
    const ultimaFecha = String(usuarioDB.ultima_fecha_racha || '').trim();
    const rachaPrevia = Math.max(1, Number(usuarioDB.racha_dias) || 1);
    const mejorPrevio = Math.max(rachaPrevia, Number(usuarioDB.mejor_racha) || 1);

    let nuevaRacha = rachaPrevia;
    let nuevoMejor = mejorPrevio;
    let requiereGuardar = false;

    if (ultimaFecha === hoy) {
      if (!usuarioDB.racha_dias || Number(usuarioDB.racha_dias) < 1) {
        nuevaRacha = 1;
        requiereGuardar = true;
      }
    } else if (ultimaFecha === ayer) {
      nuevaRacha = rachaPrevia + 1;
      nuevoMejor = Math.max(mejorPrevio, nuevaRacha);
      requiereGuardar = true;
    } else {
      nuevaRacha = 1;
      nuevoMejor = Math.max(Number(usuarioDB.mejor_racha) || 1, 1);
      requiereGuardar = true;
    }

    const usuarioConRacha = {
      ...usuarioDB,
      rol: usuarioDB.rol || 'usuario',
      racha_dias: nuevaRacha,
      mejor_racha: nuevoMejor,
      ultima_fecha_racha: hoy
    };

    if (requiereGuardar) {
      try {
        const filtro = usuarioDB.id
          ? `id=eq.${encodeURIComponent(usuarioDB.id)}`
          : `correo=ilike.${encodeURIComponent(usuarioDB.correo.trim())}`;
        await fetch(`${SUPABASE_REST_URL}/compaprende_usuarios?${filtro}`, {
          method: 'PATCH',
          headers: obtenerHeadersSupabase('return=minimal'),
          body: JSON.stringify({
            racha_dias: nuevaRacha,
            mejor_racha: nuevoMejor,
            ultima_fecha_racha: hoy
          })
        });
      } catch (err) {
        console.error('Error actualizando racha diaria:', err);
      }
    }

    return usuarioConRacha;
  };

  // ==========================================================================
  // FUNCIONES DE SINCRONIZACIÓN Y GUARDADO AUTOMÁTICO EN BASE DE DATOS
  // ==========================================================================
  const cargarUsuariosDesdeSupabase = async () => {
    try {
      const resp = await fetch(
        `${SUPABASE_REST_URL}/compaprende_usuarios?select=*&order=puntos.desc`,
        {
          method: 'GET',
          headers: obtenerHeadersSupabase()
        }
      );
      if (!resp.ok) throw new Error('Error al consultar compaprende_usuarios');
      const data = await resp.json();
      if (Array.isArray(data)) {
        setUsuarios(data);
        setEstadoSincronizacionBD('Sincronizado');
      }
      return data;
    } catch (err) {
      console.error('Error cargando usuarios desde Supabase:', err);
      return null;
    }
  };

  const cargarAvisosDesdeSupabase = async () => {
    try {
      const resp = await fetch(
        `${SUPABASE_REST_URL}/compaprende_avisos?activo=eq.true&select=*&order=created_at.desc`,
        {
          method: 'GET',
          headers: obtenerHeadersSupabase()
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data)) {
          setAvisosInicio(data);
        }
      }
    } catch (err) {
      console.error('Error cargando avisos del docente:', err);
    }
  };

  const cargarTematicasDesdeSupabase = async () => {
    try {
      const resp = await fetch(
        `${SUPABASE_REST_URL}/compaprende_tematicas_foro?select=*&order=orden.asc`,
        {
          method: 'GET',
          headers: obtenerHeadersSupabase()
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data) && data.length > 0) {
          setTematicasForo(data);
        }
      }
    } catch (err) {
      console.error('Error cargando temáticas del foro:', err);
    }
  };

  // Cambia de apartado ejecutando la coreografía direccional declarada en TRANSICIONES_APARTADOS_JSON
  const cambiarSeccionConTransicion = (nuevaSeccion) => {
    if (nuevaSeccion === seccionActiva) return;
    const cfgActual =
      TRANSICIONES_APARTADOS_JSON[seccionActiva] || TRANSICIONES_APARTADOS_JSON.principal;
    const cfgDestino =
      TRANSICIONES_APARTADOS_JSON[nuevaSeccion] || TRANSICIONES_APARTADOS_JSON.principal;

    setDireccionAnimacionJSON(
      cfgDestino.orden >= cfgActual.orden ? 'derecha' : 'izquierda'
    );
    setSeccionActiva(nuevaSeccion);
    setClaveAnimacionSeccion((prev) => prev + 1);
    setInfoTransicionActiva(cfgDestino);

    if (timerTransicionRef.current) clearTimeout(timerTransicionRef.current);
    timerTransicionRef.current = setTimeout(() => {
      setInfoTransicionActiva(null);
    }, 520);
  };

  const iniciarEdicionAvisoDocente = (aviso) => {
    if (!esDocenteOAdmin) return;
    setIdAvisoEditando(aviso.id);
    setTituloNuevoAviso(aviso.titulo || '');
    setContenidoNuevoAviso(aviso.contenido || '');
    setImportanciaNuevoAviso(aviso.importancia || 'informativo');
    setMostrarFormAviso(true);
  };

  const cancelarFormularioAvisoDocente = () => {
    setIdAvisoEditando(null);
    setTituloNuevoAviso('');
    setContenidoNuevoAviso('');
    setImportanciaNuevoAviso('informativo');
    setMostrarFormAviso(false);
  };

  const publicarAvisoDocente = async (e) => {
    e.preventDefault();
    if (!esDocenteOAdmin) return;
    if (!tituloNuevoAviso.trim() || !contenidoNuevoAviso.trim()) return;
    setGuardandoAviso(true);
    try {
      if (idAvisoEditando !== null) {
        const resp = await fetch(
          `${SUPABASE_REST_URL}/compaprende_avisos?id=eq.${encodeURIComponent(idAvisoEditando)}`,
          {
            method: 'PATCH',
            headers: obtenerHeadersSupabase('return=representation'),
            body: JSON.stringify({
              titulo: tituloNuevoAviso.trim(),
              contenido: contenidoNuevoAviso.trim(),
              importancia: importanciaNuevoAviso,
              autor_nombre: usuarioActivo?.nombre || 'Docente'
            })
          }
        );
        if (resp.ok) {
          cancelarFormularioAvisoDocente();
          await cargarAvisosDesdeSupabase();
        }
      } else {
        const resp = await fetch(`${SUPABASE_REST_URL}/compaprende_avisos`, {
          method: 'POST',
          headers: obtenerHeadersSupabase('return=representation'),
          body: JSON.stringify({
            titulo: tituloNuevoAviso.trim(),
            contenido: contenidoNuevoAviso.trim(),
            importancia: importanciaNuevoAviso,
            autor_nombre: usuarioActivo?.nombre || 'Docente',
            autor_correo: usuarioActivo?.correo || '',
            activo: true
          })
        });
        if (resp.ok) {
          cancelarFormularioAvisoDocente();
          await cargarAvisosDesdeSupabase();
        }
      }
    } catch (err) {
      console.error('Error guardando aviso docente:', err);
    } finally {
      setGuardandoAviso(false);
    }
  };

  const eliminarAvisoDocente = async (idAviso) => {
    if (!esDocenteOAdmin) return;
    try {
      await fetch(`${SUPABASE_REST_URL}/compaprende_avisos?id=eq.${encodeURIComponent(idAviso)}`, {
        method: 'DELETE',
        headers: obtenerHeadersSupabase('return=minimal')
      });
      setIdAvisoConfirmarQuitar(null);
      if (idAvisoEditando === idAviso) cancelarFormularioAvisoDocente();
      setAvisosInicio((prev) => prev.filter((a) => a.id !== idAviso));
    } catch (err) {
      console.error('Error eliminando aviso docente:', err);
    }
  };

  const iniciarEdicionTematicaForo = (tematica) => {
    if (!esDocenteOAdmin) return;
    setSidebarForoAbierta(true);
    setIdTematicaEditando(tematica.id);
    setTituloNuevaTematica(tematica.titulo || '');
    setDescNuevaTematica(tematica.descripcion || '');
    setMostrarFormTematica(true);
  };

  const cancelarFormularioTematicaForo = () => {
    setIdTematicaEditando(null);
    setTituloNuevaTematica('');
    setDescNuevaTematica('');
    setMostrarFormTematica(false);
  };

  const crearTematicaForoDocente = async (e) => {
    e.preventDefault();
    if (!esDocenteOAdmin) return;
    if (!tituloNuevaTematica.trim()) return;
    setGuardandoTematica(true);
    try {
      if (idTematicaEditando) {
        const resp = await fetch(
          `${SUPABASE_REST_URL}/compaprende_tematicas_foro?id=eq.${encodeURIComponent(
            idTematicaEditando
          )}`,
          {
            method: 'PATCH',
            headers: obtenerHeadersSupabase('return=representation'),
            body: JSON.stringify({
              titulo: tituloNuevaTematica.trim(),
              descripcion:
                descNuevaTematica.trim() ||
                'Sala temática administrada por el docente de la cátedra.'
            })
          }
        );
        if (resp.ok) {
          cancelarFormularioTematicaForo();
          await cargarTematicasDesdeSupabase();
        }
      } else {
        const siguienteOrden =
          tematicasForo.reduce((max, t) => Math.max(max, Number(t.orden) || 0), 0) + 1;
        const nuevoNumero = String(tematicasForo.length + 1).padStart(2, '0');
        const nuevoId = `tematica_${Date.now()}`;
        const payloadTematica = {
          id: nuevoId,
          numero: nuevoNumero,
          titulo: tituloNuevaTematica.trim(),
          descripcion:
            descNuevaTematica.trim() ||
            'Sala temática agregada por el docente para discusión de los estudiantes.',
          creado_por: usuarioActivo?.nombre || 'Docente',
          orden: siguienteOrden
        };
        const resp = await fetch(`${SUPABASE_REST_URL}/compaprende_tematicas_foro`, {
          method: 'POST',
          headers: obtenerHeadersSupabase('return=representation'),
          body: JSON.stringify(payloadTematica)
        });
        if (resp.ok) {
          cancelarFormularioTematicaForo();
          await cargarTematicasDesdeSupabase();
          setTematicaForoActiva(nuevoId);
        }
      }
    } catch (err) {
      console.error('Error guardando temática del foro:', err);
    } finally {
      setGuardandoTematica(false);
    }
  };

  const eliminarTematicaForoDocente = async (idTematica) => {
    if (!esDocenteOAdmin) return;
    try {
      await fetch(
        `${SUPABASE_REST_URL}/compaprende_tematicas_foro?id=eq.${encodeURIComponent(idTematica)}`,
        {
          method: 'DELETE',
          headers: obtenerHeadersSupabase('return=minimal')
        }
      );
      setIdTematicaConfirmarQuitar(null);
      if (idTematicaEditando === idTematica) cancelarFormularioTematicaForo();
      const restantes = tematicasForo.filter((t) => t.id !== idTematica);
      setTematicasForo(restantes);
      if (tematicaForoActiva === idTematica && restantes.length > 0) {
        setTematicaForoActiva(restantes[0].id);
      }
    } catch (err) {
      console.error('Error eliminando temática del foro:', err);
    }
  };

  const cargarForoDesdeSupabase = async (correoActual = '') => {
    try {
      const resp = await fetch(
        `${SUPABASE_REST_URL}/compaprende_foro?select=*&order=created_at.asc`,
        {
          method: 'GET',
          headers: obtenerHeadersSupabase()
        }
      );
      if (!resp.ok) throw new Error('Error al consultar compaprende_foro');
      const filas = await resp.json();
      if (Array.isArray(filas) && filas.length > 0) {
        const agrupado = {
          estructura_prompts: [],
          ia_tareas_especificas: [],
          errores_ia: [],
          forma_usarlas: []
        };
        const noticiasDesdeTabla = [];
        let aplicoNoticiasDesdeMaestro = false;

        filas.forEach((f) => {
          // 1. El registro maestro sistema_ciclo_diario_8am es la ÚNICA fuente global para que TODOS los estudiantes vean las mismas Quests, Noticias y Ejemplos
          if (f.id === 'sistema_ciclo_diario_8am' || f.tematica === '__sistema_ciclo_8am__') {
            const estadoGuardado = Array.isArray(f.respuestas) ? f.respuestas[0] : null;
            if (estadoGuardado) {
              const firmaRemota = String(
                estadoGuardado.versionGlobal ||
                  f.nota_administrada ||
                  estadoGuardado.actualizadoEn ||
                  estadoGuardado.cicloId ||
                  ''
              );
              const cambioDetectado =
                !ultimaFirmaGlobalRef.current || ultimaFirmaGlobalRef.current !== firmaRemota;

              if (
                Array.isArray(estadoGuardado.articulosNoticias) &&
                estadoGuardado.articulosNoticias.length > 0
              ) {
                aplicoNoticiasDesdeMaestro = true;
                if (cambioDetectado) {
                  setArticulosNoticias(estadoGuardado.articulosNoticias.slice(0, 10));
                }
              }
              if (
                Array.isArray(estadoGuardado.questsActivas) &&
                estadoGuardado.questsActivas.length > 0 &&
                cambioDetectado
              ) {
                setQuestsActivas(respetarQuestsExactasGuardadas(estadoGuardado.questsActivas));
              }
              if (
                Array.isArray(estadoGuardado.ejemplosActivos) &&
                estadoGuardado.ejemplosActivos.length > 0 &&
                cambioDetectado
              ) {
                setEjemplosActivos(estadoGuardado.ejemplosActivos);
              }
              if (firmaRemota) {
                ultimaFirmaGlobalRef.current = firmaRemota;
              }
            }
            return;
          }

          // 2. Filas de Noticias individuales (solo respaldo si el registro maestro aún no tiene artículos)
          if (f.tematica === 'noticias_24h') {
            const metaResp = Array.isArray(f.respuestas) && f.respuestas[0] ? f.respuestas[0] : {};
            const urlDetectada =
              metaResp.urlFuente ||
              (typeof f.hora === 'string' && f.hora.startsWith('https://') ? f.hora : '');
            noticiasDesdeTabla.push({
              id: f.id,
              fecha: f.hora || 'Ciclo 08:00 AM',
              origen: metaResp.origen || f.autor || 'Fuente Oficial Verificada',
              urlFuente: urlDetectada,
              verificado: Boolean(metaResp.verificado || urlDetectada),
              categoria: f.rol || 'Fuente Oficial Verificada',
              titulo: f.mensaje || 'Noticia Técnica Verificada',
              resumen: f.codigo || '',
              recomendacion: f.nota_administrada || ''
            });
            return;
          }

          // 3. Mensajes y respuestas de TODAS las temáticas del Foro Chat (incluyendo las nuevas creadas por el Docente)
          const claveTematica = f.tematica || 'estructura_prompts';
          if (!agrupado[claveTematica]) {
            agrupado[claveTematica] = [];
          }
          agrupado[claveTematica].push({
            id: f.id,
            autor: f.autor,
            autorCorreo: f.autor_correo || '',
            rol: f.rol || 'Estudiante de Programación III',
            hora: f.hora || 'Ahora',
            esPropio: Boolean(
              correoActual &&
                f.autor_correo &&
                f.autor_correo.toLowerCase() === correoActual.toLowerCase()
            ),
            mensaje: f.mensaje,
            codigo: f.codigo || '',
            notaAdministrada: f.nota_administrada || '',
            respuestas: Array.isArray(f.respuestas) ? f.respuestas : []
          });
        });

        if (!aplicoNoticiasDesdeMaestro && noticiasDesdeTabla.length > 0) {
          noticiasDesdeTabla.sort((a, b) => String(a.id).localeCompare(String(b.id)));
          setArticulosNoticias(noticiasDesdeTabla.slice(0, 10));
        }
        setMensajesForo(agrupado);
      }
    } catch (err) {
      console.error('Error cargando foro desde Supabase:', err);
    }
  };

  // Guarda en la base de datos el estado maestro global (Noticias + Quests de 150 PTS + Ejemplos) para que TODOS los estudiantes tengan exactamente las mismas
  const guardarEstadoCiclo24hEnSupabase = async (
    cicloId,
    noticiasGuardar,
    questsGuardar,
    ejemplosGuardar,
    versionGlobal = Date.now()
  ) => {
    try {
      const listaNoticias10 = (noticiasGuardar || articulosNoticias).slice(0, 10);
      const questsFijadas = respetarQuestsExactasGuardadas(
        questsGuardar || questsActivas,
        versionGlobal
      );
      const ejemplosFijados = ejemplosGuardar || ejemplosActivos;
      const marcaTiempo = new Date().toISOString();

      const filasNoticiasIndividuales = listaNoticias10.map((art, index) => ({
        id: `noticia-activa-${String(index + 1).padStart(2, '0')}`,
        tematica: 'noticias_24h',
        autor: art.origen || 'Fuente Oficial Verificada',
        autor_correo: 'verificador@codethics.unimar.edu.ve',
        rol: art.categoria || 'Fuente Oficial Verificada',
        hora: art.urlFuente || art.fecha || `Ciclo 08:00 AM (${cicloId})`,
        mensaje: art.titulo || 'Noticia Técnica Verificada',
        codigo: art.resumen || '',
        nota_administrada: art.recomendacion || '',
        respuestas: [
          {
            urlFuente: art.urlFuente || '',
            verificado: Boolean(art.verificado || art.urlFuente),
            origen: art.origen || ''
          }
        ]
      }));

      const payloadSistema = {
        id: 'sistema_ciclo_diario_8am',
        tematica: '__sistema_ciclo_8am__',
        autor: usuarioActivo?.nombre || 'Agente Gemini 24h (Reinicio 08:00 AM)',
        autor_correo: usuarioActivo?.correo || 'sistema@codethics.unimar.edu.ve',
        rol: 'Sincronizador Global Codethics',
        hora: cicloId,
        mensaje:
          'Estado global sincronizado de Noticias, Quests (150 PTS) y Ejemplos para todos los estudiantes.',
        codigo: '',
        nota_administrada: String(versionGlobal),
        respuestas: [
          {
            cicloId,
            versionGlobal: String(versionGlobal),
            actualizadoEn: marcaTiempo,
            articulosNoticias: listaNoticias10,
            questsActivas: questsFijadas,
            ejemplosActivos: ejemplosFijados
          }
        ]
      };

      await fetch(`${SUPABASE_REST_URL}/compaprende_foro?on_conflict=id`, {
        method: 'POST',
        headers: obtenerHeadersSupabase('resolution=merge-duplicates,return=minimal'),
        body: JSON.stringify([payloadSistema, ...filasNoticiasIndividuales])
      });

      ultimaFirmaGlobalRef.current = String(versionGlobal);
    } catch (err) {
      console.error('Error guardando ciclo global en Supabase:', err);
    }
  };

  // Verifica en la BD si el ciclo de las 8:00 AM de hoy ya existe; si existe, aplica exactamente los mismos datos a todos los estudiantes
  const sincronizarCiclo8AMConSupabase = async () => {
    const { cicloId8AM, segundosHasta8AM, semillaDia8AM } = calcularCicloDiario8AM();
    setSegundosRestantes24h(segundosHasta8AM);

    try {
      const resp = await fetch(
        `${SUPABASE_REST_URL}/compaprende_foro?id=eq.sistema_ciclo_diario_8am&select=*`,
        {
          method: 'GET',
          headers: obtenerHeadersSupabase()
        }
      );
      if (resp.ok) {
        const filas = await resp.json();
        const filaSistema = Array.isArray(filas) && filas[0] ? filas[0] : null;
        const datosCiclo =
          filaSistema && Array.isArray(filaSistema.respuestas)
            ? filaSistema.respuestas[0]
            : null;

        if (
          datosCiclo &&
          datosCiclo.cicloId === cicloId8AM &&
          Array.isArray(datosCiclo.articulosNoticias) &&
          datosCiclo.articulosNoticias.some((a) => a && a.urlFuente)
        ) {
          const firmaActual = String(
            datosCiclo.versionGlobal ||
              filaSistema?.nota_administrada ||
              datosCiclo.actualizadoEn ||
              cicloId8AM
          );
          ultimaFirmaGlobalRef.current = firmaActual;
          setArticulosNoticias(datosCiclo.articulosNoticias.slice(0, 10));
          if (Array.isArray(datosCiclo.questsActivas) && datosCiclo.questsActivas.length > 0) {
            setQuestsActivas(respetarQuestsExactasGuardadas(datosCiclo.questsActivas));
          }
          if (Array.isArray(datosCiclo.ejemplosActivos) && datosCiclo.ejemplosActivos.length > 0) {
            setEjemplosActivos(datosCiclo.ejemplosActivos);
          }
          setEstadoGeminiIA(`Fuentes oficiales verificadas activas (${cicloId8AM})`);
          return;
        }
      }

      // Si es un nuevo día después de las 8:00 AM y aún no existe en la BD, generarlo y guardarlo para todos
      await ejecutarRotacionCompleta8AMEnSupabase(cicloId8AM, semillaDia8AM);
    } catch (err) {
      console.error('Error sincronizando ciclo 8:00 AM con Supabase:', err);
    }
  };

  // Carga inicial, sincronización de avisos, temáticas, racha diaria y estado global 8:00 AM
  useEffect(() => {
    const inicializarDatosSupabase = async () => {
      const [listaUsuariosDB] = await Promise.all([
        cargarUsuariosDesdeSupabase(),
        cargarAvisosDesdeSupabase(),
        cargarTematicasDesdeSupabase()
      ]);
      const correoSesion = usuarioActivo?.correo?.trim()?.toLowerCase() || '';
      await cargarForoDesdeSupabase(correoSesion);
      await sincronizarCiclo8AMConSupabase();

      if (usuarioActivo && Array.isArray(listaUsuariosDB)) {
        const usuarioVerificado = listaUsuariosDB.find(
          (u) => u.correo?.toLowerCase() === correoSesion
        );
        if (!usuarioVerificado) {
          localStorage.removeItem('sesion_compaprende_p3');
          setRespuestasQuests({});
          setEjemplosResueltosIds({});
          setPuntosHistoricosQuests(0);
          setUsuarioActivo(null);
          setAlertaAcceso({
            tipo: 'error',
            texto:
              'Acceso denegado: Su cuenta no figura registrada en la base de datos. Regístrese para poder ingresar.'
          });
        } else {
          const usuarioConRachaActualizada = await sincronizarRachaUsuarioEnBD(usuarioVerificado);
          const qGuardadas =
            usuarioConRachaActualizada.quests_resueltas &&
            typeof usuarioConRachaActualizada.quests_resueltas === 'object'
              ? usuarioConRachaActualizada.quests_resueltas
              : {};
          const ejGuardados =
            usuarioConRachaActualizada.ejemplos_resueltos &&
            typeof usuarioConRachaActualizada.ejemplos_resueltos === 'object'
              ? usuarioConRachaActualizada.ejemplos_resueltos
              : {};
          const ptsEj = Object.keys(ejGuardados).length * 50;
          const ptsQ = Math.max(0, (Number(usuarioConRachaActualizada.puntos) || 0) - ptsEj);
          setRespuestasQuests(qGuardadas);
          setEjemplosResueltosIds(ejGuardados);
          setPuntosHistoricosQuests(ptsQ);
          setUsuarioActivo(usuarioConRachaActualizada);
          cargarUsuariosDesdeSupabase();
        }
      }
    };
    inicializarDatosSupabase();

    // Sincronización periódica cada 12s para que todos los estudiantes reciban al instante avisos, temáticas, foro y cualquier refresco IA del docente
    const intervaloSyncBD = setInterval(async () => {
      const actual = usuarioActivoRef.current;
      const correoActual = actual?.correo?.trim()?.toLowerCase() || '';
      if (actual && actual.ultima_fecha_racha !== obtenerFechaCaracasYYYYMMDD(0)) {
        const actualizadoRacha = await sincronizarRachaUsuarioEnBD(actual);
        setUsuarioActivo(actualizadoRacha);
      }
      cargarForoDesdeSupabase(correoActual);
      cargarUsuariosDesdeSupabase();
      cargarAvisosDesdeSupabase();
      cargarTematicasDesdeSupabase();
    }, 12000);
    return () => clearInterval(intervaloSyncBD);
  }, []);

  // ==========================================================================
  // TOUR INTERACTIVO Y DINÁMICO CON DRIVER.JS (SPOTLIGHT + CAMBIO DE SECCIÓN)
  // ==========================================================================
  const asegurarDriverJSCargado = () =>
    new Promise((resolve) => {
      if (typeof window !== 'undefined' && window.driver?.js?.driver) {
        resolve(window.driver.js.driver);
        return;
      }
      if (!document.getElementById('driver-js-css-cdn')) {
        const link = document.createElement('link');
        link.id = 'driver-js-css-cdn';
        link.rel = 'stylesheet';
        link.href = 'https://cdn.jsdelivr.net/npm/driver.js@1.3.1/dist/driver.css';
        document.head.appendChild(link);
      }
      const scriptExistente = document.getElementById('driver-js-script-cdn');
      if (scriptExistente) {
        scriptExistente.addEventListener('load', () => resolve(window.driver?.js?.driver));
        return;
      }
      const script = document.createElement('script');
      script.id = 'driver-js-script-cdn';
      script.src = 'https://cdn.jsdelivr.net/npm/driver.js@1.3.1/dist/driver.js.iife.js';
      script.onload = () => resolve(window.driver?.js?.driver);
      script.onerror = () => resolve(null);
      document.head.appendChild(script);
    });

  const iniciarTourDriverJS = async () => {
    const createDriver = await asegurarDriverJSCargado();
    if (!createDriver) return;

    if (driverTourRef.current) {
      try {
        driverTourRef.current.destroy();
      } catch (e) {
        console.error(e);
      }
    }

    const definicionPasos = [
      {
        seccion: 'principal',
        focoEngranaje: false,
        element: '#tour-bienvenida',
        popover: {
          title: '1. Bienvenido(a) a Codethics UNIMAR',
          description:
            'Codethics («Programa con IA y criterio propio») te guía en el uso ético de la Inteligencia Artificial aplicada a Programación III (Flutter, Dart y Bases de Datos).',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        seccion: 'principal',
        focoEngranaje: false,
        element: '#tour-header-perfil',
        popover: {
          title: '2. Perfil Académico, Rol y Racha Diaria',
          description:
            'Aquí visualizas tu nombre, rol activo, tu Puntaje Ético acumulado (PTS) y tu Racha Diaria de días seguidos conectándote a Codethics.',
          side: 'bottom',
          align: 'end'
        }
      },
      {
        seccion: 'principal',
        focoEngranaje: false,
        element: '#tour-accesos-rapidos',
        popover: {
          title: '3. Módulos de Aprendizaje',
          description:
            'Desde estas tarjetas (o desde la barra superior) puedes saltar directamente a Ejemplos en Flutter, Noticias IA 24h, Quests de 150 PTS y el Foro Chat.',
          side: 'top',
          align: 'center'
        }
      },
      {
        seccion: 'principal',
        focoEngranaje: false,
        element: '#tour-leaderboard',
        popover: {
          title: '4. Leaderboard en Tiempo Real',
          description:
            'Compite sanamente con tus compañeros de Programación III. Cada Ejemplo resuelto suma +50 PTS y cada Quest correcta suma +150 PTS en Supabase.',
          side: 'top',
          align: 'center'
        }
      },
      {
        seccion: 'principal',
        focoEngranaje: false,
        element: '#tour-auditor-checklist',
        popover: {
          title: '5. Auditor Dart en Vivo y Checklist Ético',
          description:
            'Pega fragmentos sugeridos por IA para detectar malas prácticas (como usar !, llamar setState en build o olvidar dispose) y marca tu lista de verificación antes de entregar.',
          side: 'top',
          align: 'center'
        }
      },
      {
        seccion: 'ejemplos',
        focoEngranaje: false,
        element: '#tour-seccion-ejemplos',
        popover: {
          title: '6. Ejemplos Interactivos y Corrida en Frío',
          description:
            'Compara código riesgoso generado por IA contra código Flutter auditado, responde la pregunta guía, ordena los bloques lógicos (+50 PTS) y ejecuta la corrida en frío paso a paso.',
          side: 'top',
          align: 'center'
        }
      },
      {
        seccion: 'ejemplos',
        focoEngranaje: false,
        element: '#tour-boton-ayuda',
        popover: {
          title: '7. Botón de Ayuda « ! » (Ejemplos y Quests)',
          description:
            'En los apartados de Ejemplos y Quests verás este botón « ! » en la esquina superior derecha de los cuadros. Púlsalo para ver una explicación corta y básica de los comandos de Flutter.',
          side: 'left',
          align: 'start'
        }
      },
      {
        seccion: 'noticias',
        focoEngranaje: false,
        element: '#tour-seccion-noticias',
        popover: {
          title: '8. Temas de Interés y Noticias IA (08:00 AM)',
          description:
            'Cada día a las 08:00 AM se actualizan las noticias buenas y malas sobre la IA usada en entornos de programación (máximo 10 artículos sincronizados en Supabase).',
          side: 'top',
          align: 'center'
        }
      },
      {
        seccion: 'quests',
        focoEngranaje: false,
        element: '#tour-seccion-quests',
        popover: {
          title: '9. Quests Diarias de 150 Puntos',
          description:
            'Resuelve misiones de IA aplicada a Flutter a nivel básico y medio. Se renuevan todos los días a las 08:00 AM para todos los usuarios y cada acierto suma +150 PTS a tu cuenta.',
          side: 'top',
          align: 'center'
        }
      },
      {
        seccion: 'foro',
        focoEngranaje: false,
        element: '#tour-seccion-foro',
        popover: {
          title: '10. Foro Chat Estudiantil Sincronizado',
          description:
            'Participa en las 4 temáticas sobre IA en Flutter, adjunta código Dart, responde a tus compañeros y administra notas colaborativas guardadas directamente en Supabase.',
          side: 'top',
          align: 'center'
        }
      },
      {
        seccion: 'principal',
        focoEngranaje: true,
        element: '#tour-btn-engranaje',
        popover: {
          title: '11. Menú de Ajustes (Engranaje)',
          description:
            'Aquí puedes alternar entre Modo Claro y Modo Noche, repetir este tour interactivo con Driver.js cuando quieras o cerrar tu sesión de forma segura.',
          side: 'bottom',
          align: 'start'
        }
      }
    ];

    setSeccionActiva('principal');
    setMenuEngranajeAbierto(false);
    setTourActivo(true);

    let driverInstance = null;

    const irAPasoConSeccion = (indiceDestino) => {
      if (indiceDestino < 0 || indiceDestino >= definicionPasos.length) {
        if (driverInstance) driverInstance.destroy();
        return;
      }
      const pasoTarget = definicionPasos[indiceDestino];
      setSeccionActiva(pasoTarget.seccion);
      setMenuEngranajeAbierto(Boolean(pasoTarget.focoEngranaje));
      setIndicePasoTour(indiceDestino);
      setTimeout(() => {
        if (driverInstance) {
          driverInstance.drive(indiceDestino);
        }
      }, 110);
    };

    driverInstance = createDriver({
      showProgress: true,
      animate: true,
      smoothScroll: true,
      allowClose: true,
      overlayColor: 'rgba(2, 16, 36, 0.78)',
      stagePadding: 8,
      stageRadius: 10,
      popoverClass: 'compaprende-driver-popover',
      nextBtnText: 'Siguiente →',
      prevBtnText: '← Anterior',
      doneBtnText: '¡Finalizar Tour!',
      progressText: 'Paso {{current}} de {{total}}',
      onNextClick: () => {
        const idxActual = driverInstance.getActiveIndex() ?? 0;
        if (idxActual + 1 < definicionPasos.length) {
          irAPasoConSeccion(idxActual + 1);
        } else {
          driverInstance.destroy();
        }
      },
      onPrevClick: () => {
        const idxActual = driverInstance.getActiveIndex() ?? 0;
        if (idxActual - 1 >= 0) {
          irAPasoConSeccion(idxActual - 1);
        }
      },
      onDestroyed: () => {
        setTourActivo(false);
        setMenuEngranajeAbierto(false);
      },
      steps: definicionPasos
    });

    driverTourRef.current = driverInstance;
    setTimeout(() => {
      driverInstance.drive(0);
    }, 120);
  };

  useEffect(() => {
    try {
      if (usuarioActivo) {
        localStorage.setItem('sesion_compaprende_p3', JSON.stringify(usuarioActivo));
        const yaVioTour = localStorage.getItem('tour_visto_compaprende_driver_p3');
        if (!yaVioTour) {
          localStorage.setItem('tour_visto_compaprende_driver_p3', 'si');
          setTimeout(() => {
            iniciarTourDriverJS();
          }, 350);
        }
      } else {
        localStorage.removeItem('sesion_compaprende_p3');
      }
    } catch (e) {
      console.error(e);
    }
  }, [usuarioActivo]);

  // Función que guarda automáticamente el progreso de puntos, quests y ejemplos en Supabase
  const guardarProgresoUsuarioEnSupabase = async (
    nuevosPuntosTotales,
    nuevosAportesTexto,
    nuevasQuestsMap,
    nuevosEjemplosMap
  ) => {
    const usuarioTarget = usuarioActivoRef.current || usuarioActivo;
    if (!usuarioTarget || !usuarioTarget.correo) return;
    try {
      setEstadoSincronizacionBD('Guardando progreso en Supabase...');
      const filtroUsuario = usuarioTarget.id
        ? `id=eq.${encodeURIComponent(usuarioTarget.id)}`
        : `correo=ilike.${encodeURIComponent(usuarioTarget.correo.trim())}`;
      const payloadProgreso = {
        puntos: nuevosPuntosTotales,
        aportes: nuevosAportesTexto,
        quests_resueltas: nuevasQuestsMap,
        ejemplos_resueltos: nuevosEjemplosMap
      };

      const resp = await fetch(
        `${SUPABASE_REST_URL}/compaprende_usuarios?${filtroUsuario}`,
        {
          method: 'PATCH',
          headers: obtenerHeadersSupabase('return=representation'),
          body: JSON.stringify(payloadProgreso)
        }
      );

      if (!resp.ok) {
        const detalleErr = await resp.text();
        throw new Error(detalleErr || `HTTP ${resp.status}`);
      }

      const actualizado = await resp.json();
      const filaActualizada = Array.isArray(actualizado) ? actualizado[0] : null;
      const correoComparar = usuarioTarget.correo.trim().toLowerCase();

      setUsuarioActivo((prev) =>
        prev
          ? {
              ...prev,
              ...(filaActualizada || {}),
              ...payloadProgreso
            }
          : prev
      );

      setUsuarios((prev) =>
        prev.map((u) =>
          (usuarioTarget.id && u.id === usuarioTarget.id) ||
          u.correo?.trim()?.toLowerCase() === correoComparar
            ? filaActualizada || {
                ...u,
                ...payloadProgreso
              }
            : u
        )
      );

      setEstadoSincronizacionBD('Progreso guardado en Supabase');
      cargarUsuariosDesdeSupabase();
    } catch (err) {
      console.error('Error guardando progreso en Supabase:', err);
      setEstadoSincronizacionBD('Error al guardar progreso en Supabase');
    }
  };

  // Guardar llave de Gemini API cuando el usuario la configure
  const guardarClaveGeminiAPI = (nuevaClave) => {
    const limpia = (nuevaClave || '').trim();
    setGeminiApiKey(limpia);
    setInputGeminiKey(limpia);
    try {
      if (limpia) {
        localStorage.setItem('compaprende_gemini_api_key', limpia);
        setEstadoGeminiIA('Gemini API Conectada (Ciclo 08:00 AM en vivo)');
      } else {
        localStorage.removeItem('compaprende_gemini_api_key');
        setEstadoGeminiIA('Modo Respaldo Gemini 08:00 AM Activo');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Persistencia local complementaria a Supabase
  useEffect(() => {
    try {
      localStorage.setItem('compaprende_noticias_gemini_24h', JSON.stringify(articulosNoticias));
    } catch (e) {
      console.error(e);
    }
  }, [articulosNoticias]);

  useEffect(() => {
    try {
      localStorage.setItem('compaprende_quests_gemini_24h', JSON.stringify(questsActivas));
    } catch (e) {
      console.error(e);
    }
  }, [questsActivas]);

  // Reloj sincronizado con las 08:00 AM todos los días (misma hora para todos los usuarios)
  useEffect(() => {
    const intervalo = setInterval(() => {
      const { cicloId8AM, segundosHasta8AM, semillaDia8AM } = calcularCicloDiario8AM();
      setSegundosRestantes24h(segundosHasta8AM);
      // Cuando el reloj cruza exactamente las 08:00:00 AM, sincroniza/dispara la renovación global en Supabase
      if (segundosHasta8AM >= 86399) {
        ejecutarRotacionCompleta8AMEnSupabase(cicloId8AM, semillaDia8AM);
      }
    }, 1000);
    return () => clearInterval(intervalo);
  }, []);

  // Obtiene las Quests acordes a la semana incremental actual (Semana 1 = solo Flutter Básico)
  const obtenerPoolQuestsIncremental = (semanaActiva = planIncrementalActual.semana) => {
    const todas = [...QUESTS_PROGRAMACION_III, ...POOL_NUEVAS_QUESTS_IA];
    if (semanaActiva === 1) {
      return todas.filter((q) => (q.semanaIncremental || 1) === 1);
    }
    return todas.filter((q) => (q.semanaIncremental || 1) <= semanaActiva);
  };

  // Rotación integral de las 08:00 AM que invoca el Agente Verificador y fija el mismo estado global para todos los estudiantes
  const ejecutarRotacionCompleta8AMEnSupabase = async (cicloId8AM, semillaDia = 0) => {
    try {
      const respEdge = await fetch(SUPABASE_EDGE_AGENTE_IA_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'todo',
          semilla: semillaDia,
          guardarEnBD: true
        })
      });
      if (respEdge.ok) {
        const dataEdge = await respEdge.json();
        if (dataEdge?.ok) {
          const listaNoticiasOficial = Array.isArray(dataEdge.articulosNoticias)
            ? dataEdge.articulosNoticias.slice(0, 10)
            : Array.isArray(dataEdge.noticias)
            ? dataEdge.noticias.slice(0, 10)
            : articulosNoticias;
          const questsActualizadas =
            Array.isArray(dataEdge.quests) && dataEdge.quests.length > 0
              ? normalizarListaQuests3Opciones(dataEdge.quests, semillaDia || 1)
              : questsActivas;
          const ejemplosActualizados =
            Array.isArray(dataEdge.ejemplos) && dataEdge.ejemplos.length > 0
              ? dataEdge.ejemplos
              : ejemplosActivos;
          setArticulosNoticias(listaNoticiasOficial);
          setQuestsActivas(questsActualizadas);
          setEjemplosActivos(ejemplosActualizados);
          await guardarEstadoCiclo24hEnSupabase(
            cicloId8AM,
            listaNoticiasOficial,
            questsActualizadas,
            ejemplosActualizados,
            semillaDia || Date.now()
          );
          setEstadoGeminiIA(
            `Fuentes oficiales verificadas 08:00 AM (${planIncrementalActual.etiquetaNivel})`
          );
          return;
        }
      }
    } catch (err) {
      console.error('Error invocando Edge Function 08:00 AM:', err);
    }
  };

  // ==========================================================================
  // BOTÓN EXCLUSIVO DEL DOCENTE / ADMIN: REFRESCAR CON IA PARA TODOS LOS ESTUDIANTES
  // Actualiza simultáneamente Quests, Noticias y Ejemplos para toda la sección
  // ==========================================================================
  const ejecutarRefrescoGlobalDocenteIA = async () => {
    if (!esDocenteOAdmin) return;
    setRefrescandoTodoIA(true);
    setBuscandoNoticiaIA(true);
    setActualizandoQuestIA(true);
    setActualizandoEjemploIA(true);
    setAvisoRefrescoDocente('');
    setEstadoGeminiIA('Actualizando Quests, Noticias y Ejemplos con IA para todos los estudiantes...');

    const { cicloId8AM, segundosHasta8AM } = calcularCicloDiario8AM();
    const nuevaSemillaGlobal = Date.now();

    try {
      const respEdge = await fetch(SUPABASE_EDGE_AGENTE_IA_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'todo',
          semilla: nuevaSemillaGlobal,
          guardarEnBD: true
        })
      });

      if (respEdge.ok) {
        const dataEdge = await respEdge.json();
        if (dataEdge?.ok) {
          const nuevasNoticias10 = Array.isArray(dataEdge.articulosNoticias)
            ? dataEdge.articulosNoticias.slice(0, 10)
            : Array.isArray(dataEdge.noticias)
            ? dataEdge.noticias.slice(0, 10)
            : articulosNoticias;
          const nuevasQuestsFijas =
            Array.isArray(dataEdge.quests) && dataEdge.quests.length > 0
              ? normalizarListaQuests3Opciones(dataEdge.quests, nuevaSemillaGlobal)
              : questsActivas;
          const nuevosEjemplosFijos =
            Array.isArray(dataEdge.ejemplos) && dataEdge.ejemplos.length > 0
              ? dataEdge.ejemplos
              : ejemplosActivos;

          setArticulosNoticias(nuevasNoticias10);
          setQuestsActivas(nuevasQuestsFijas);
          setEjemplosActivos(nuevosEjemplosFijos);
          setIndiceEjemplo(0);
          setOpcionGuiaElegida(null);
          setBloquesSeleccionados([]);
          setMensajeValidacionBloques(null);
          setPasoCorridaActual(0);
          setSegundosRestantes24h(segundosHasta8AM);

          await guardarEstadoCiclo24hEnSupabase(
            cicloId8AM,
            nuevasNoticias10,
            nuevasQuestsFijas,
            nuevosEjemplosFijos,
            nuevaSemillaGlobal
          );

          setEstadoGeminiIA('Quests, Noticias y Ejemplos sincronizados para todos los estudiantes');
          setAvisoRefrescoDocente(
            '¡Actualización completada! Todos los estudiantes ven ahora exactamente las mismas Quests, Noticias y Ejemplos.'
          );
        }
      }
    } catch (err) {
      console.error('Error en refresco global docente IA:', err);
      setAvisoRefrescoDocente('Ocurrió un error temporal al refrescar el contenido con IA.');
    } finally {
      setRefrescandoTodoIA(false);
      setBuscandoNoticiaIA(false);
      setActualizandoQuestIA(false);
      setActualizandoEjemploIA(false);
    }
  };

  // ==========================================================================
  // 1. AGENTE VERIFICADOR 24H (08:00 AM) PARA NOTICIAS REALES EN SUPABASE
  // ==========================================================================
  const ejecutarActualizacionAgenteIA = async () => {
    setBuscandoNoticiaIA(true);
    setEstadoGeminiIA(
      'Consultando fuentes oficiales en vivo (Flutter, Dart, Google Devs y GitHub Advisories)...'
    );
    const { segundosHasta8AM } = calcularCicloDiario8AM();

    try {
      const respEdge = await fetch(SUPABASE_EDGE_AGENTE_IA_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'noticias',
          semilla: Date.now() + indicePoolIA * 31 + 5,
          guardarEnBD: true
        })
      });
      if (respEdge.ok) {
        const dataEdge = await respEdge.json();
        const listaRecibida = Array.isArray(dataEdge?.articulosNoticias)
          ? dataEdge.articulosNoticias
          : Array.isArray(dataEdge?.noticias)
          ? [...dataEdge.noticias, ...articulosNoticias]
          : [];
        if (dataEdge?.ok && listaRecibida.length > 0) {
          setArticulosNoticias(listaRecibida.slice(0, 10));
          setIndicePoolIA((prev) => prev + 2);
          setSegundosRestantes24h(segundosHasta8AM);
          setEstadoGeminiIA('Noticias oficiales verificadas actualizadas en Supabase');
          setBuscandoNoticiaIA(false);
          return;
        }
      }
    } catch (err) {
      console.error('Error consultando Edge Function IA para noticias verificadas:', err);
      setEstadoGeminiIA('Error temporal de red al consultar fuentes oficiales');
    }
    setBuscandoNoticiaIA(false);
  };

  // ==========================================================================
  // 2. AGENTE VERIFICADOR 24H PARA CASOS PRÁCTICOS / EJEMPLOS DE FLUTTER
  // ==========================================================================
  const ejecutarRotacionEjemploIA24h = async () => {
    setActualizandoEjemploIA(true);
    setEstadoGeminiIA('Generando nuevo caso práctico verificado en docs.flutter.dev / dart.dev...');
    const { segundosHasta8AM } = calcularCicloDiario8AM();

    try {
      const casoActualRef = ejemplosActivos[indiceEjemplo] || ejemplosActivos[0];
      const respEdge = await fetch(SUPABASE_EDGE_AGENTE_IA_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'ejemplos',
          semilla: Date.now() + indicePoolEjemplosIA * 19 + 3,
          guardarEnBD: true,
          titulosExcluidos: [casoActualRef?.codigoBase, casoActualRef?.titulo].filter(Boolean)
        })
      });
      if (respEdge.ok) {
        const dataEdge = await respEdge.json();
        if (dataEdge?.ok && Array.isArray(dataEdge.ejemplos) && dataEdge.ejemplos.length > 0) {
          setEjemplosActivos(dataEdge.ejemplos);
          setIndicePoolEjemplosIA((prev) => prev + 1);
          setIndiceEjemplo(0);
          setOpcionGuiaElegida(null);
          setBloquesSeleccionados([]);
          setMensajeValidacionBloques(null);
          setPasoCorridaActual(0);
          setSegundosRestantes24h(segundosHasta8AM);
          setEstadoGeminiIA('Nuevo caso práctico verificado cargado en CASO 01');
          setActualizandoEjemploIA(false);
          return;
        }
      }
    } catch (err) {
      console.error('Error consultando Edge Function para Casos Prácticos:', err);
    }
    setActualizandoEjemploIA(false);
  };

  // ==========================================================================
  // 3. AGENTE VERIFICADOR 24H PARA QUESTS (150 PTS C/U, SIN REPETIR, 3 OPCIONES ALEATORIAS)
  // ==========================================================================
  const ejecutarRotacionQuestIA24h = async () => {
    setActualizandoQuestIA(true);
    setEstadoGeminiIA(
      `Cargando 4 Quests nuevas verificadas (${planIncrementalActual.etiquetaNivel}, respuestas A/B/C aleatorias)...`
    );
    const { segundosHasta8AM } = calcularCicloDiario8AM();
    const nuevaSemilla = Date.now() + indicePoolQuestsIA * 29 + 11;

    try {
      const respEdge = await fetch(SUPABASE_EDGE_AGENTE_IA_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'quests',
          semilla: nuevaSemilla,
          guardarEnBD: true
        })
      });
      if (respEdge.ok) {
        const dataEdge = await respEdge.json();
        if (dataEdge?.ok && Array.isArray(dataEdge.quests) && dataEdge.quests.length > 0) {
          setQuestsActivas(normalizarListaQuests3Opciones(dataEdge.quests));
          setIndicePoolQuestsIA((prev) => prev + 1);
          setSegundosRestantes24h(segundosHasta8AM);
          setEstadoGeminiIA(
            `4 Quests nuevas verificadas en docs oficiales (${planIncrementalActual.etiquetaNivel})`
          );
          setActualizandoQuestIA(false);
          return;
        }
      }
    } catch (err) {
      console.error('Error consultando Edge Function IA para Quests:', err);
    }
    setActualizandoQuestIA(false);
  };

  const formatearReloj24h = (totalSeg) => {
    const h = String(Math.floor(totalSeg / 3600)).padStart(2, '0');
    const m = String(Math.floor((totalSeg % 3600) / 60)).padStart(2, '0');
    const s = String(totalSeg % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  // Manejador del Easter Egg (18 clics seguidos en 2026)
  const manejarClicEasterEgg2026 = () => {
    if (timerEasterEggRef.current) clearTimeout(timerEasterEggRef.current);
    const nuevoConteo = clics2026 + 1;
    if (nuevoConteo >= 18) {
      setClics2026(0);
      window.open('https://www.youtube.com/watch?v=vHSNZK4Je-Y', '_blank', 'noopener,noreferrer');
    } else {
      setClics2026(nuevoConteo);
      timerEasterEggRef.current = setTimeout(() => setClics2026(0), 2500);
    }
  };

  // Navegación del Tour Animado Simple
  const irPasoTour = (nuevoIndice) => {
    if (nuevoIndice < 0 || nuevoIndice >= PASOS_TOUR_JSON.length) {
      setTourActivo(false);
      setMenuEngranajeAbierto(false);
      return;
    }
    const pasoObj = PASOS_TOUR_JSON[nuevoIndice];
    setIndicePasoTour(nuevoIndice);
    setSeccionActiva(pasoObj.seccion);
    setMenuEngranajeAbierto(Boolean(pasoObj.focoEngranaje));
  };

  // ==========================================================================
  // REGISTRO E INICIO DE SESIÓN CON VALIDACIÓN ESTRICTA DE CORREO Y CÉDULA ÚNICOS
  // ==========================================================================
  const manejarRegistro = async (e) => {
    e.preventDefault();
    setAlertaAcceso({ tipo: '', texto: '' });

    const nombreLimpio = nombre.trim();
    const cedulaEntrada = cedula.trim().toUpperCase();
    const digitosCedula = extraerDigitosCedula(cedulaEntrada);
    const cedulaFormateada = formatearCedulaEstandar(cedulaEntrada);
    const correoLimpio = correo.trim().toLowerCase();

    // 1. Validaciones de campos obligatorios y formato
    if (!nombreLimpio || !cedulaEntrada || !correoLimpio || !clave || !confirmarClave) {
      setAlertaAcceso({
        tipo: 'error',
        texto: 'Todos los campos son obligatorios para completar el registro.'
      });
      return;
    }
    if (nombreLimpio.length < 3) {
      setAlertaAcceso({
        tipo: 'error',
        texto: 'Ingrese su nombre y apellido válidos (mínimo 3 caracteres).'
      });
      return;
    }
    const regexCedula = /^[VEJ]-?\d{1,3}(\.?\d{3}){1,2}$|^[VEJ]?-?\d{6,9}$/i;
    if (!regexCedula.test(cedulaEntrada) || digitosCedula.length < 6 || digitosCedula.length > 9) {
      setAlertaAcceso({
        tipo: 'error',
        texto: 'Formato de cédula inválido. Ingrese entre 6 y 9 dígitos (ej. V-29.412.880).'
      });
      return;
    }
    const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regexCorreo.test(correoLimpio)) {
      setAlertaAcceso({
        tipo: 'error',
        texto: 'Ingrese una dirección de correo electrónico válida.'
      });
      return;
    }
    if (clave.length < 6) {
      setAlertaAcceso({
        tipo: 'error',
        texto: 'La contraseña debe tener al menos 6 caracteres.'
      });
      return;
    }
    if (clave !== confirmarClave) {
      setAlertaAcceso({
        tipo: 'error',
        texto: 'Las contraseñas ingresadas no coinciden.'
      });
      return;
    }

    setCargandoAuth(true);
    try {
      // 2. Consultar todos los correos y cédulas en vivo para impedir duplicados incluso con distinto formato (V-29.000.000 vs 29000000)
      const respExiste = await fetch(
        `${SUPABASE_REST_URL}/compaprende_usuarios?select=id,correo,cedula`,
        {
          method: 'GET',
          headers: obtenerHeadersSupabase()
        }
      );

      if (!respExiste.ok) {
        throw new Error('No se pudo verificar la disponibilidad en la base de datos.');
      }

      const existentes = await respExiste.json();
      if (Array.isArray(existentes) && existentes.length > 0) {
        const correoDuplicado = existentes.some(
          (u) => String(u.correo || '').trim().toLowerCase() === correoLimpio
        );
        const cedulaDuplicada = existentes.some(
          (u) => extraerDigitosCedula(u.cedula) === digitosCedula
        );

        if (correoDuplicado && cedulaDuplicada) {
          setAlertaAcceso({
            tipo: 'error',
            texto:
              'Registro rechazado: Tanto el correo electrónico como la cédula ingresada ya pertenecen a cuentas existentes. Inicie sesión.'
          });
          setCargandoAuth(false);
          return;
        }
        if (correoDuplicado) {
          setAlertaAcceso({
            tipo: 'error',
            texto:
              'Registro rechazado: No puedes crear 2 cuentas con el mismo correo electrónico. Este correo ya se encuentra registrado.'
          });
          setCargandoAuth(false);
          return;
        }
        if (cedulaDuplicada) {
          setAlertaAcceso({
            tipo: 'error',
            texto:
              'Registro rechazado: No pueden existir 2 cuentas con la misma cédula asignada. Esta cédula de identidad ya está registrada.'
          });
          setCargandoAuth(false);
          return;
        }
      }

      // 3. Insertar automáticamente como rol 'usuario' (estudiante) e iniciar su racha diaria en 1
      const hoyRegistro = obtenerFechaCaracasYYYYMMDD(0);
      const payloadNuevoUsuario = {
        nombre: nombreLimpio,
        cedula: cedulaFormateada,
        correo: correoLimpio,
        clave,
        rol: 'usuario',
        materia: 'Programación III (Flutter y BD Básica)',
        puntos: 0,
        racha_dias: 1,
        mejor_racha: 1,
        ultima_fecha_racha: hoyRegistro,
        aportes: '0 Quests + 0 Ejemplos IA',
        quests_resueltas: {},
        ejemplos_resueltos: {}
      };

      const respInsert = await fetch(`${SUPABASE_REST_URL}/compaprende_usuarios`, {
        method: 'POST',
        headers: obtenerHeadersSupabase('return=representation'),
        body: JSON.stringify(payloadNuevoUsuario)
      });

      if (!respInsert.ok) {
        const detalleError = await respInsert.text();
        if (/correo/i.test(detalleError)) {
          setAlertaAcceso({
            tipo: 'error',
            texto:
              'Registro rechazado: Este correo electrónico ya está asignado a otra cuenta en la base de datos.'
          });
          setCargandoAuth(false);
          return;
        }
        if (/cedula/i.test(detalleError)) {
          setAlertaAcceso({
            tipo: 'error',
            texto:
              'Registro rechazado: Esta cédula de identidad ya está asignada a otra cuenta en la base de datos.'
          });
          setCargandoAuth(false);
          return;
        }
        throw new Error(detalleError || 'No fue posible guardar el registro.');
      }

      const insertado = await respInsert.json();
      const nuevoUsuarioDB =
        Array.isArray(insertado) && insertado[0]
          ? insertado[0]
          : { id: Date.now(), ...payloadNuevoUsuario };

      setUsuarios((prev) => [...prev, nuevoUsuarioDB]);
      setVistaAcceso('login');
      setNombre('');
      setCedula('');
      setClave('');
      setConfirmarClave('');
      setAlertaAcceso({
        tipo: 'exito',
        texto:
          '¡Cuenta creada exitosamente con rol de Estudiante! Ingrese ahora su correo y contraseña para iniciar sesión.'
      });
    } catch (err) {
      console.error('Error en registro:', err);
      setAlertaAcceso({
        tipo: 'error',
        texto: 'Error al verificar o guardar el registro. Revise su conexión e intente nuevamente.'
      });
    } finally {
      setCargandoAuth(false);
    }
  };

  const manejarLogin = async (e) => {
    e.preventDefault();
    setAlertaAcceso({ tipo: '', texto: '' });

    const correoLimpio = correo.trim().toLowerCase();
    if (!correoLimpio || !clave) {
      setAlertaAcceso({
        tipo: 'error',
        texto: 'Debe ingresar su correo electrónico y su contraseña.'
      });
      return;
    }

    const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regexCorreo.test(correoLimpio)) {
      setAlertaAcceso({
        tipo: 'error',
        texto: 'El formato del correo electrónico ingresado no es válido.'
      });
      return;
    }

    setCargandoAuth(true);
    try {
      // Consulta en tiempo real a Supabase para verificar si el usuario está registrado
      const resp = await fetch(
        `${SUPABASE_REST_URL}/compaprende_usuarios?correo=ilike.${encodeURIComponent(
          correoLimpio
        )}&select=*`,
        {
          method: 'GET',
          headers: obtenerHeadersSupabase()
        }
      );

      if (!resp.ok) {
        throw new Error('Error al consultar las credenciales en Supabase.');
      }

      const resultados = await resp.json();

      // Validación estricta: Si NO se encuentra registrado en la base de datos, NO permite entrar
      if (!Array.isArray(resultados) || resultados.length === 0) {
        setAlertaAcceso({
          tipo: 'error',
          texto: `Acceso denegado: El correo "${correoLimpio}" NO se encuentra registrado en la base de datos. Regístrese primero en la pestaña "2. REGISTRARSE" para poder entrar.`
        });
        setCargandoAuth(false);
        return;
      }

      const usuarioDB = resultados[0];

      // Validación estricta de contraseña contra la base de datos
      if (usuarioDB.clave !== clave) {
        setAlertaAcceso({
          tipo: 'error',
          texto: 'Contraseña incorrecta. Verifique sus credenciales e intente nuevamente.'
        });
        setCargandoAuth(false);
        return;
      }

      // Sincronizar racha diaria en la base de datos y restaurar el progreso del usuario
      const usuarioConRacha = await sincronizarRachaUsuarioEnBD(usuarioDB);
      const qGuardadas =
        usuarioConRacha.quests_resueltas && typeof usuarioConRacha.quests_resueltas === 'object'
          ? usuarioConRacha.quests_resueltas
          : {};
      const ejGuardados =
        usuarioConRacha.ejemplos_resueltos && typeof usuarioConRacha.ejemplos_resueltos === 'object'
          ? usuarioConRacha.ejemplos_resueltos
          : {};
      const ptsEj = Object.keys(ejGuardados).length * 50;
      const ptsQ = Math.max(0, (Number(usuarioConRacha.puntos) || 0) - ptsEj);

      setRespuestasQuests(qGuardadas);
      setEjemplosResueltosIds(ejGuardados);
      setPuntosHistoricosQuests(ptsQ);
      setUsuarioActivo(usuarioConRacha);
      setClave('');
      await Promise.all([
        cargarUsuariosDesdeSupabase(),
        cargarForoDesdeSupabase(usuarioConRacha.correo),
        cargarAvisosDesdeSupabase(),
        cargarTematicasDesdeSupabase()
      ]);
    } catch (err) {
      console.error('Error en login Supabase:', err);
      setAlertaAcceso({
        tipo: 'error',
        texto: 'No fue posible verificar su cuenta con la base de datos Supabase. Intente nuevamente.'
      });
    } finally {
      setCargandoAuth(false);
    }
  };

  // Auditor en vivo de código Flutter / Dart
  const ejecutarAuditoriaFlutter = () => {
    const lista = [];
    if (/[\w\]\)']\s*!(?!=)/.test(codigoAuditor)) {
      lista.push({
        regla: 'Abuso del operador nulo forzado (!)',
        detalle:
          'Se detectó el operador (!). Si el valor llega null en ejecución, Flutter lanzará "Null check operator used on a null value". Usa ?? o variables String?.'
      });
    }
    if (/Widget\s+build[\s\S]*setState\s*\(/.test(codigoAuditor)) {
      lista.push({
        regla: 'Llamada a setState() dentro de build()',
        detalle:
          'Invocar setState() dentro del método build() provoca un ciclo infinito de reconstrucción de pantalla. Mueve la inicialización a initState().'
      });
    }
    if (codigoAuditor.includes('TextEditingController') && !codigoAuditor.includes('dispose(')) {
      lista.push({
        regla: 'TextEditingController sin método dispose()',
        detalle:
          'Instanciaste un controlador de texto pero no sobrescribiste @override void dispose() para liberar la memoria RAM.'
      });
    }
    if (codigoAuditor.includes('rawQuery') && codigoAuditor.includes('$')) {
      lista.push({
        regla: 'Consulta SQL concatenada en sqflite',
        detalle:
          'Evita interpolar variables con $ dentro de rawQuery. Utiliza db.query() con "where: \'campo = ?\'" y "whereArgs".'
      });
    }
    if (lista.length === 0) {
      lista.push({
        regla: 'Sin vulnerabilidades críticas detectadas',
        detalle: 'El fragmento cumple con las pautas básicas de Null Safety, ciclo de vida y consultas parametrizadas.'
      });
    }
    setHallazgosAuditor(lista);
  };

  // Funciones del Foro Chat (con guardado automático en Supabase)
  const publicarMensajeForo = async (texto, codigo, limpiarCampos) => {
    if (!texto.trim()) return;
    const horaActual = new Date().toLocaleTimeString('es-VE', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const etiquetaRolForo =
      rolUsuarioActual === 'docente'
        ? 'Docente de Programación III'
        : rolUsuarioActual === 'admin'
        ? 'Administrador Codethics'
        : 'Estudiante de Programación III';
    const nuevoMensaje = {
      id: 'm-' + Date.now(),
      autor: usuarioActivo ? usuarioActivo.nombre : 'Estudiante',
      autorCorreo: usuarioActivo ? usuarioActivo.correo : '',
      rol: etiquetaRolForo,
      hora: horaActual,
      esPropio: true,
      mensaje: texto.trim(),
      codigo: codigo.trim(),
      notaAdministrada: '',
      respuestas: []
    };

    setMensajesForo((prev) => ({
      ...prev,
      [tematicaForoActiva]: [...(prev[tematicaForoActiva] || []), nuevoMensaje]
    }));
    limpiarCampos();

    // Guardado automático en la tabla compaprende_foro de Supabase
    try {
      setEstadoSincronizacionBD('Guardando comentario en Supabase...');
      await fetch(`${SUPABASE_REST_URL}/compaprende_foro`, {
        method: 'POST',
        headers: obtenerHeadersSupabase('return=representation'),
        body: JSON.stringify({
          id: nuevoMensaje.id,
          tematica: tematicaForoActiva,
          autor: nuevoMensaje.autor,
          autor_correo: nuevoMensaje.autorCorreo,
          rol: nuevoMensaje.rol,
          hora: nuevoMensaje.hora,
          mensaje: nuevoMensaje.mensaje,
          codigo: nuevoMensaje.codigo,
          nota_administrada: '',
          respuestas: []
        })
      });
      await cargarForoDesdeSupabase(usuarioActivo?.correo || '');
      setEstadoSincronizacionBD('Comentario guardado en Supabase');
    } catch (err) {
      console.error('Error guardando mensaje en Supabase:', err);
      setEstadoSincronizacionBD('Error al guardar comentario');
    }
  };

  const enviarRespuestaForo = async (idMensaje) => {
    if (!textoRespuesta.trim()) return;
    const horaActual = new Date().toLocaleTimeString('es-VE', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const nuevaResp = {
      id: 'r-' + Date.now(),
      autor: usuarioActivo ? usuarioActivo.nombre : 'Estudiante',
      hora: horaActual,
      texto: textoRespuesta.trim(),
      codigo: mostrarCodigoRespuesta ? codigoRespuesta.trim() : ''
    };

    const mensajeActual = (mensajesForo[tematicaForoActiva] || []).find(
      (m) => m.id === idMensaje
    );
    const nuevasRespuestas = [...(mensajeActual?.respuestas || []), nuevaResp];

    setMensajesForo((prev) => ({
      ...prev,
      [tematicaForoActiva]: prev[tematicaForoActiva].map((m) =>
        m.id === idMensaje ? { ...m, respuestas: nuevasRespuestas } : m
      )
    }));
    setIdComentarioRespondiendo(null);
    setTextoRespuesta('');
    setCodigoRespuesta('');
    setMostrarCodigoRespuesta(false);

    // Guardado automático de la respuesta en Supabase
    try {
      setEstadoSincronizacionBD('Guardando respuesta en Supabase...');
      await fetch(
        `${SUPABASE_REST_URL}/compaprende_foro?id=eq.${encodeURIComponent(idMensaje)}`,
        {
          method: 'PATCH',
          headers: obtenerHeadersSupabase('return=representation'),
          body: JSON.stringify({ respuestas: nuevasRespuestas })
        }
      );
      await cargarForoDesdeSupabase(usuarioActivo?.correo || '');
      setEstadoSincronizacionBD('Respuesta guardada en Supabase');
    } catch (err) {
      console.error('Error guardando respuesta en Supabase:', err);
      setEstadoSincronizacionBD('Error al guardar respuesta');
    }
  };

  const guardarNotaAdministrada = async (idMensaje) => {
    const notaLimpia = textoAdministrarNota.trim();
    setMensajesForo((prev) => ({
      ...prev,
      [tematicaForoActiva]: prev[tematicaForoActiva].map((m) =>
        m.id === idMensaje ? { ...m, notaAdministrada: notaLimpia } : m
      )
    }));
    setIdComentarioAdministrando(null);
    setTextoAdministrarNota('');

    // Guardado automático de la nota administrada en Supabase
    try {
      setEstadoSincronizacionBD('Actualizando nota en Supabase...');
      await fetch(
        `${SUPABASE_REST_URL}/compaprende_foro?id=eq.${encodeURIComponent(idMensaje)}`,
        {
          method: 'PATCH',
          headers: obtenerHeadersSupabase('return=representation'),
          body: JSON.stringify({ nota_administrada: notaLimpia })
        }
      );
      await cargarForoDesdeSupabase(usuarioActivo?.correo || '');
      setEstadoSincronizacionBD('Nota guardada en Supabase');
    } catch (err) {
      console.error('Error guardando nota administrada en Supabase:', err);
      setEstadoSincronizacionBD('Error al guardar nota');
    }
  };

  // Cálculo de puntos éticos (Quests + Ejemplos resueltos por bloques)
  const puntosEjemplos = Object.keys(ejemplosResueltosIds).length * 50;
  const puntosQuests = puntosHistoricosQuests + puntosEjemplos;

  // Construcción dinámica de la Leaderboard sincronizada con Supabase ordenando de mayor a menor puntaje
  const cantidadQuestsCorrectasVisibles = Object.entries(respuestasQuests).filter(([idQ, resp]) => {
    const todasLasQuests = [...QUESTS_PROGRAMACION_III, ...questsActivas];
    const q = todasLasQuests.find((item) => item.id === idQ);
    const op = q?.opciones.find((o) => o.id === resp);
    return Boolean(op?.correcta);
  }).length;
  const cantidadQuestsCorrectas = Math.max(
    cantidadQuestsCorrectasVisibles,
    Math.round(puntosHistoricosQuests / 150)
  );

  const aportesUsuarioActual = `${cantidadQuestsCorrectas} Quests + ${
    Object.keys(ejemplosResueltosIds).length
  } Ejemplos IA`;

  const baseRankingUsuarios =
    usuarios.length > 0 ? usuarios : LEADERBOARD_ESTUDIANTES_BASE;

  const rachaDiasActual = Math.max(1, Number(usuarioActivo?.racha_dias) || 1);
  const mejorRachaActual = Math.max(rachaDiasActual, Number(usuarioActivo?.mejor_racha) || 1);

  const listaLeaderboardOrdenada = [
    ...baseRankingUsuarios
      .filter(
        (u) =>
          (!u.rol || String(u.rol).toLowerCase() === 'usuario') &&
          (!usuarioActivo ||
            (u.correo?.toLowerCase() !== usuarioActivo.correo?.toLowerCase() &&
              u.cedula !== usuarioActivo.cedula))
      )
      .map((u) => ({
        id: u.id || u.correo || u.cedula,
        nombre: u.nombre,
        cedula: u.cedula,
        racha: Math.max(1, Number(u.racha_dias) || 1),
        aportes: u.aportes || '0 Quests + 0 Ejemplos IA',
        puntos: Number(u.puntos) || 0,
        esUsuarioActual: false
      })),
    ...(usuarioActivo && rolUsuarioActual === 'usuario'
      ? [
          {
            id: usuarioActivo.id || 'usuario-activo',
            nombre: usuarioActivo.nombre,
            cedula: usuarioActivo.cedula,
            racha: rachaDiasActual,
            aportes: aportesUsuarioActual,
            puntos: puntosQuests,
            esUsuarioActual: true
          }
        ]
      : [])
  ].sort((a, b) => b.puntos - a.puntos);

  // Paleta limpia estilo Google Classroom (Modo Claro y Modo Oscuro)
  const tema = {
    fondoPagina: modoNoche ? '#202124' : '#F8F9FA',
    fondoBarra: modoNoche ? '#292A2D' : '#FFFFFF',
    tarjeta: modoNoche ? '#292A2D' : '#FFFFFF',
    tarjetaSecundaria: modoNoche ? '#35363A' : '#F8F9FA',
    textoPrincipal: modoNoche ? '#E8EAED' : '#202124',
    textoSecundario: modoNoche ? '#9AA0A6' : '#5F6368',
    borde: modoNoche ? '#3C4043' : '#DADCE0',
    azulClassroom: modoNoche ? '#8AB4F8' : '#1967D2',
    azulBoton: '#1967D2',
    azulSuave: modoNoche ? 'rgba(138, 180, 248, 0.16)' : '#E8F0FE',
    azulOscuro: '#174EA6',
    azulMedio: '#1967D2',
    azulClaro: '#E8F0FE'
  };

  // Validación reactiva en tiempo real para impedir correos o cédulas duplicadas durante el registro
  const digitosCedulaEnVivo = extraerDigitosCedula(cedula);
  const usuarioDuplicadoCedulaEnVivo =
    digitosCedulaEnVivo.length >= 6
      ? usuarios.find((u) => extraerDigitosCedula(u.cedula) === digitosCedulaEnVivo)
      : null;
  const cedulaYaRegistradaEnVivo = Boolean(usuarioDuplicadoCedulaEnVivo);

  const correoLimpioEnVivo = correo.trim().toLowerCase();
  const formatoCorreoValidoEnVivo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpioEnVivo);
  const usuarioDuplicadoCorreoEnVivo =
    correoLimpioEnVivo.length >= 4
      ? usuarios.find((u) => String(u.correo || '').trim().toLowerCase() === correoLimpioEnVivo)
      : null;
  const correoYaRegistradoEnVivo = Boolean(usuarioDuplicadoCorreoEnVivo);
  const clavesNoCoincidenEnVivo = confirmarClave.length > 0 && clave !== confirmarClave;
  const bloqueoFormularioRegistro =
    cargandoAuth ||
    cedulaYaRegistradaEnVivo ||
    correoYaRegistradoEnVivo ||
    clavesNoCoincidenEnVivo;

  // ==========================================================================
  // VISTA 1: ACCESO ESTILO GOOGLE CLASSROOM (BULMA 1.0 + VALIDACIÓN ÚNICA)
  // ==========================================================================
  if (!usuarioActivo) {
    return (
      <div
        data-theme="light"
        style={{
          minHeight: '100vh',
          backgroundColor: '#F8F9FA',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          color: '#202124'
        }}
      >
        <style>{`
          .gc-auth-box .label {
            color: #3C4043 !important;
            font-size: 0.82rem !important;
            font-weight: 600 !important;
            margin-bottom: 0.3rem !important;
          }
          .gc-auth-box .input {
            background-color: #FFFFFF !important;
            color: #202124 !important;
            border: 1px solid #DADCE0;
            border-radius: 6px;
            font-weight: 500;
            box-shadow: none !important;
            height: 2.65rem;
          }
          .gc-auth-box .input::placeholder {
            color: #80868B !important;
          }
          .gc-auth-box .input:focus {
            border-color: #1967D2 !important;
            box-shadow: 0 0 0 2px rgba(25, 103, 210, 0.2) !important;
          }
          .gc-auth-box .input.is-danger {
            border-color: #D93025 !important;
            background-color: #FCE8E6 !important;
          }
          .gc-auth-box .input.is-success {
            border-color: #1E8E3E !important;
          }
        `}</style>

        {/* Barra superior minimalista estilo Google Classroom */}
        <header
          style={{
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid #DADCE0',
            padding: '0.75rem 1.5rem'
          }}
        >
          <div
            style={{
              maxWidth: '1120px',
              margin: '0 auto',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <LogoCodethicsBanner height={36} sinMarco />
              <span style={{ width: '1px', height: '24px', backgroundColor: '#DADCE0' }} />
              <span style={{ color: '#5F6368', fontSize: '0.95rem', fontWeight: 500 }}>
                Programación III · UNIMAR
              </span>
            </div>
            <LogoUnimarOficial size={38} />
          </div>
        </header>

        {/* Tarjeta central limpia tipo Google / Classroom */}
        <main style={{ padding: '2.2rem 1rem', flex: 1, display: 'flex', alignItems: 'center' }}>
          <div
            className="gc-card gc-auth-box gc-anim-derecha"
            style={{
              maxWidth: '460px',
              width: '100%',
              margin: '0 auto',
              backgroundColor: '#FFFFFF',
              border: '1px solid #DADCE0',
              borderRadius: '12px',
              padding: '2.1rem 2.2rem'
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: '1.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.85rem' }}>
                <LogoCodethicsBanner height={48} sinMarco />
              </div>
              <h1 style={{ color: '#202124', fontSize: '1.38rem', fontWeight: 600, margin: '0 0 0.3rem 0' }}>
                {vistaAcceso === 'login' ? 'Iniciar sesión' : 'Crear cuenta de estudiante'}
              </h1>
              <p style={{ color: '#5F6368', fontSize: '0.88rem', margin: 0 }}>
                Ir al aula de Programación III (Flutter y Bases de Datos)
              </p>
            </div>

            {/* Selector limpio de pestaña estilo Google */}
            <div
              style={{
                display: 'flex',
                borderBottom: '1px solid #DADCE0',
                marginBottom: '1.35rem'
              }}
            >
              {[
                { id: 'login', label: 'Iniciar sesión' },
                { id: 'registro', label: 'Registrarse' }
              ].map((t) => {
                const activo = vistaAcceso === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setVistaAcceso(t.id);
                      setAlertaAcceso({ tipo: '', texto: '' });
                    }}
                    style={{
                      flex: 1,
                      background: 'transparent',
                      border: 'none',
                      borderBottom: activo ? '3px solid #1967D2' : '3px solid transparent',
                      color: activo ? '#1967D2' : '#5F6368',
                      fontWeight: 600,
                      fontSize: '0.88rem',
                      padding: '0.65rem 0.5rem',
                      cursor: 'pointer'
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {alertaAcceso.texto && (
              <div
                className={`notification ${
                  alertaAcceso.tipo === 'error' ? 'is-danger is-light' : 'is-info is-light'
                }`}
                style={{
                  padding: '0.75rem 0.95rem',
                  marginBottom: '1.1rem',
                  fontSize: '0.84rem',
                  fontWeight: 500,
                  borderRadius: '8px'
                }}
              >
                {alertaAcceso.texto}
              </div>
            )}

            {vistaAcceso === 'login' ? (
              <form onSubmit={manejarLogin}>
                <div className="field">
                  <label className="label">Correo electrónico</label>
                  <div className="control">
                    <input
                      className="input"
                      type="email"
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                      placeholder="estudiante@unimar.edu.ve"
                      required
                    />
                  </div>
                </div>

                <div className="field" style={{ marginBottom: '1.4rem' }}>
                  <label className="label">Contraseña</label>
                  <div className="control">
                    <input
                      className="input"
                      type="password"
                      value={clave}
                      onChange={(e) => setClave(e.target.value)}
                      placeholder="Ingresa tu contraseña"
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                  <button
                    type="button"
                    className="button is-ghost"
                    onClick={() => {
                      setVistaAcceso('registro');
                      setAlertaAcceso({ tipo: '', texto: '' });
                    }}
                    style={{ color: '#1967D2', fontWeight: 600, paddingLeft: 0, textDecoration: 'none', fontSize: '0.86rem' }}
                  >
                    Crear cuenta
                  </button>
                  <button
                    type="submit"
                    disabled={cargandoAuth}
                    className={`button is-link ${cargandoAuth ? 'is-loading' : ''}`}
                    style={{
                      backgroundColor: '#1967D2',
                      fontWeight: 600,
                      borderRadius: '6px',
                      padding: '0 1.4rem',
                      height: '2.5rem'
                    }}
                  >
                    Siguiente
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={manejarRegistro}>
                <div className="field">
                  <label className="label">Nombre y apellido</label>
                  <div className="control">
                    <input
                      className="input"
                      type="text"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      placeholder="Ej. Fernando Beltrán"
                      required
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="label">Cédula de identidad</label>
                  <div className="control">
                    <input
                      className={`input ${
                        cedulaYaRegistradaEnVivo
                          ? 'is-danger'
                          : digitosCedulaEnVivo.length >= 6
                          ? 'is-success'
                          : ''
                      }`}
                      type="text"
                      value={cedula}
                      onChange={(e) => setCedula(e.target.value)}
                      placeholder="Ej. V-29.000.000"
                      required
                    />
                  </div>
                  {cedulaYaRegistradaEnVivo ? (
                    <p className="help is-danger" style={{ fontWeight: 600 }}>
                      Ya existe una cuenta con la cédula {formatearCedulaEstandar(cedula)}. No se permiten cédulas duplicadas.
                    </p>
                  ) : digitosCedulaEnVivo.length >= 6 ? (
                    <p className="help is-success" style={{ fontWeight: 500 }}>
                      Cédula disponible ({formatearCedulaEstandar(cedula)}).
                    </p>
                  ) : null}
                </div>

                <div className="field">
                  <label className="label">Correo electrónico</label>
                  <div className="control">
                    <input
                      className={`input ${
                        correoYaRegistradoEnVivo
                          ? 'is-danger'
                          : formatoCorreoValidoEnVivo
                          ? 'is-success'
                          : ''
                      }`}
                      type="email"
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                      placeholder="estudiante@unimar.edu.ve"
                      required
                    />
                  </div>
                  {correoYaRegistradoEnVivo ? (
                    <p className="help is-danger" style={{ fontWeight: 600 }}>
                      Este correo ya está asociado a otra cuenta registrada.
                    </p>
                  ) : formatoCorreoValidoEnVivo ? (
                    <p className="help is-success" style={{ fontWeight: 500 }}>
                      Correo disponible.
                    </p>
                  ) : null}
                </div>

                <div className="columns is-mobile" style={{ marginBottom: '0.15rem' }}>
                  <div className="column" style={{ paddingBottom: '0.35rem' }}>
                    <div className="field">
                      <label className="label">Contraseña</label>
                      <div className="control">
                        <input
                          className="input"
                          type="password"
                          value={clave}
                          onChange={(e) => setClave(e.target.value)}
                          placeholder="Mín. 6 caracteres"
                          required
                        />
                      </div>
                    </div>
                  </div>
                  <div className="column" style={{ paddingBottom: '0.35rem' }}>
                    <div className="field">
                      <label className="label">Confirmación</label>
                      <div className="control">
                        <input
                          className={`input ${clavesNoCoincidenEnVivo ? 'is-danger' : ''}`}
                          type="password"
                          value={confirmarClave}
                          onChange={(e) => setConfirmarClave(e.target.value)}
                          placeholder="Repite la clave"
                          required
                        />
                      </div>
                    </div>
                  </div>
                </div>
                {clavesNoCoincidenEnVivo && (
                  <p className="help is-danger" style={{ fontWeight: 600, marginBottom: '0.6rem' }}>
                    Las contraseñas no coinciden.
                  </p>
                )}

                <p style={{ fontSize: '0.78rem', color: '#5F6368', margin: '0.2rem 0 1rem 0' }}>
                  Se te inscribirá automáticamente como estudiante en <strong>Programación III</strong>.
                </p>

                <button
                  type="submit"
                  disabled={bloqueoFormularioRegistro}
                  className={`button is-link is-fullwidth ${cargandoAuth ? 'is-loading' : ''}`}
                  style={{
                    backgroundColor: bloqueoFormularioRegistro ? '#9AA0A6' : '#1967D2',
                    fontWeight: 600,
                    borderRadius: '6px',
                    height: '2.55rem'
                  }}
                >
                  {cedulaYaRegistradaEnVivo || correoYaRegistradoEnVivo
                    ? 'Corrige los datos duplicados'
                    : 'Unirse a la clase'}
                </button>
              </form>
            )}
          </div>
        </main>

        <footer
          style={{
            backgroundColor: '#FFFFFF',
            color: '#5F6368',
            padding: '0.85rem 1rem',
            textAlign: 'center',
            fontSize: '0.78rem',
            borderTop: '1px solid #DADCE0'
          }}
        >
          Codethics · Universidad de Margarita (UNIMAR) · Ingeniería de Sistemas ·{' '}
          <span
            onClick={manejarClicEasterEgg2026}
            style={{ cursor: 'pointer', fontWeight: 600, userSelect: 'none' }}
          >
            2026
          </span>
        </footer>
      </div>
    );
  }

  // Datos del ejemplo actual y del paso del tour actual
  const ejemploActual =
    ejemplosActivos[indiceEjemplo] || ejemplosActivos[0] || EJEMPLOS_PROGRAMACION_III[0];
  const pasoTourActual = PASOS_TOUR_JSON[indicePasoTour] || PASOS_TOUR_JSON[0];

  const totalChecksMarcados = Object.values(checksEticos).filter(Boolean).length;
  const configTransicionActual =
    TRANSICIONES_APARTADOS_JSON[seccionActiva] || TRANSICIONES_APARTADOS_JSON.principal;
  const inicialUsuario = String(usuarioActivo?.nombre || 'U').trim().charAt(0).toUpperCase();

  // ==========================================================================
  // VISTA 2: AULA ESTILO GOOGLE CLASSROOM (BULMA 1.0 + ANIMACIONES JSON)
  // ==========================================================================
  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: tema.fondoPagina,
        color: tema.textoPrincipal,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}
    >
      <style>{`
        .driver-popover.compaprende-driver-popover {
          background: #FFFFFF;
          color: #202124;
          border: 1px solid #DADCE0;
          border-radius: 10px;
          padding: 18px 20px;
          max-width: 390px;
          box-shadow: 0 8px 28px rgba(60, 64, 67, 0.28);
        }
        .driver-popover.compaprende-driver-popover .driver-popover-title {
          color: #202124;
          font-size: 1.02rem;
          font-weight: 600;
          margin-bottom: 6px;
        }
        .driver-popover.compaprende-driver-popover .driver-popover-description {
          color: #5F6368;
          font-size: 0.87rem;
          line-height: 1.5;
          margin-bottom: 12px;
        }
        .driver-popover.compaprende-driver-popover .driver-popover-progress-text {
          color: #5F6368;
          font-size: 0.76rem;
          font-weight: 600;
        }
        .driver-popover.compaprende-driver-popover .driver-popover-prev-btn {
          background-color: #FFFFFF !important;
          color: #1967D2 !important;
          border: 1px solid #DADCE0 !important;
          border-radius: 6px !important;
          padding: 6px 12px !important;
          font-size: 0.78rem !important;
          font-weight: 600 !important;
          text-shadow: none !important;
        }
        .driver-popover.compaprende-driver-popover .driver-popover-next-btn {
          background-color: #1967D2 !important;
          color: #FFFFFF !important;
          border: none !important;
          border-radius: 6px !important;
          padding: 6px 14px !important;
          font-size: 0.78rem !important;
          font-weight: 600 !important;
          text-shadow: none !important;
        }
        .driver-popover.compaprende-driver-popover .driver-popover-close-btn {
          color: #5F6368 !important;
          background: transparent !important;
          border: none !important;
        }
        strong, b {
          color: inherit !important;
        }
        .gc-surface {
          background-color: ${tema.tarjeta} !important;
          border: 1px solid ${tema.borde} !important;
          color: ${tema.textoPrincipal} !important;
          border-radius: 8px !important;
          box-shadow: none !important;
        }
        .gc-tab-btn {
          position: relative;
          background: transparent;
          border: none;
          height: 62px;
          padding: 0 1.15rem;
          font-size: 0.88rem;
          font-weight: 600;
          cursor: pointer;
          color: ${tema.textoSecundario};
          transition: color 0.16s ease, background-color 0.16s ease;
          white-space: nowrap;
        }
        .gc-tab-btn:hover {
          background-color: ${modoNoche ? 'rgba(255,255,255,0.04)' : '#F8F9FA'};
          color: ${tema.textoPrincipal};
        }
        .gc-tab-btn.is-active {
          color: ${tema.azulClassroom};
        }
        .gc-tab-btn.is-active::after {
          content: '';
          position: absolute;
          left: 10px;
          right: 10px;
          bottom: 0;
          height: 3.5px;
          border-radius: 4px 4px 0 0;
          background-color: ${tema.azulClassroom};
        }
      `}</style>

      {/* BARRA SUPERIOR UNIFICADA ESTILO GOOGLE CLASSROOM */}
      <header
        style={{
          backgroundColor: tema.fondoBarra,
          borderBottom: `1px solid ${tema.borde}`,
          position: 'sticky',
          top: 0,
          zIndex: 45
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '0 1.25rem',
            minHeight: '62px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}
        >
          {/* Izquierda: Ajustes + Logo Codethics + Nombre de la clase */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div id="tour-btn-engranaje" style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setMenuEngranajeAbierto(!menuEngranajeAbierto)}
                title="Ajustes y sesión"
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: menuEngranajeAbierto ? tema.azulSuave : 'transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <IconoEngranajeSVG size={20} color={tema.textoSecundario} />
              </button>

              {/* Menú limpio estilo Google Classroom (sin selector de animación extra) */}
              {menuEngranajeAbierto && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    width: '250px',
                    backgroundColor: tema.tarjeta,
                    border: `1px solid ${tema.borde}`,
                    borderRadius: '8px',
                    padding: '0.55rem',
                    boxShadow: '0 6px 20px rgba(60, 64, 67, 0.22)',
                    zIndex: 99
                  }}
                >
                  <p
                    style={{
                      color: tema.textoSecundario,
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      padding: '0.35rem 0.6rem',
                      margin: 0
                    }}
                  >
                    Opciones del aula
                  </p>
                  <button
                    type="button"
                    onClick={() => setModoNoche(!modoNoche)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '0.55rem 0.7rem',
                      backgroundColor: 'transparent',
                      color: tema.textoPrincipal,
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '0.84rem',
                      fontWeight: 500,
                      cursor: 'pointer'
                    }}
                  >
                    {modoNoche ? '☀️ Cambiar a tema claro' : '🌙 Cambiar a tema oscuro'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuEngranajeAbierto(false);
                      iniciarTourDriverJS();
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '0.55rem 0.7rem',
                      backgroundColor: 'transparent',
                      color: tema.textoPrincipal,
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '0.84rem',
                      fontWeight: 500,
                      cursor: 'pointer'
                    }}
                  >
                    🧭 Recorrido guiado del aula
                  </button>
                  <hr style={{ margin: '0.35rem 0', backgroundColor: tema.borde }} />
                  <button
                    type="button"
                    onClick={() => {
                      if (driverTourRef.current) {
                        try {
                          driverTourRef.current.destroy();
                        } catch (e) {
                          console.error(e);
                        }
                      }
                      setMenuEngranajeAbierto(false);
                      setTourActivo(false);
                      setSeccionActiva('principal');
                      setRespuestasQuests({});
                      setSeleccionBorradorQuests({});
                      setSeleccionBorradorGuia(null);
                      setGuiasConfirmadasPorEjemplo({});
                      setEjemplosResueltosIds({});
                      setPuntosHistoricosQuests(0);
                      setOpcionGuiaElegida(null);
                      setBloquesSeleccionados([]);
                      setMensajeValidacionBloques(null);
                      setUsuarioActivo(null);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '0.55rem 0.7rem',
                      backgroundColor: 'transparent',
                      color: '#D93025',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>

            <div
              onClick={() => cambiarSeccionConTransicion('principal')}
              style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', cursor: 'pointer' }}
            >
              {modoNoche ? (
                <div style={{ backgroundColor: '#FFFFFF', padding: '3px 8px', borderRadius: '6px' }}>
                  <LogoCodethicsBanner height={28} sinMarco />
                </div>
              ) : (
                <LogoCodethicsBanner height={34} sinMarco />
              )}
              <span style={{ width: '1px', height: '24px', backgroundColor: tema.borde }} />
              <div>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: tema.textoPrincipal, lineHeight: 1.15 }}>
                  Programación III
                </div>
                <div style={{ fontSize: '0.74rem', color: tema.textoSecundario }}>
                  Ingeniería de Sistemas · UNIMAR
                </div>
              </div>
            </div>
          </div>

          {/* Centro: Pestañas horizontales estilo Google Classroom (Tablón / Trabajo de clase) */}
          <nav
            aria-label="Secciones de la clase"
            style={{
              display: 'flex',
              alignItems: 'center',
              overflowX: 'auto'
            }}
          >
            {[
              { id: 'principal', texto: 'Tablón' },
              { id: 'ejemplos', texto: 'Ejemplos' },
              { id: 'noticias', texto: 'Noticias' },
              { id: 'quests', texto: 'Quests' },
              { id: 'foro', texto: 'Foro' },
              ...(esAdmin ? [{ id: 'admin_bd', texto: 'Base de datos' }] : [])
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => cambiarSeccionConTransicion(tab.id)}
                className={`gc-tab-btn ${seccionActiva === tab.id ? 'is-active' : ''}`}
              >
                {tab.texto}
              </button>
            ))}
          </nav>

          {/* Derecha: Racha diaria, puntos y avatar circular del usuario */}
          <div
            id="tour-header-perfil"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem'
            }}
          >
            <div
              title={`Racha actual: ${rachaDiasActual} días seguidos · Récord: ${mejorRachaActual} días`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.28rem 0.65rem',
                borderRadius: '999px',
                backgroundColor: tema.azulSuave,
                color: tema.azulClassroom,
                fontSize: '0.78rem',
                fontWeight: 600
              }}
            >
              <span>🔥 {rachaDiasActual}d</span>
              <span style={{ opacity: 0.75, fontSize: '0.72rem' }}>· máx {mejorRachaActual}d</span>
            </div>

            {rolUsuarioActual === 'usuario' && (
              <span
                style={{
                  padding: '0.28rem 0.65rem',
                  borderRadius: '999px',
                  border: `1px solid ${tema.borde}`,
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: tema.textoPrincipal
                }}
              >
                {puntosQuests} pts
              </span>
            )}

            {rolUsuarioActual !== 'usuario' && (
              <span
                style={{
                  padding: '0.24rem 0.6rem',
                  borderRadius: '6px',
                  backgroundColor: rolUsuarioActual === 'admin' ? '#FEF7E0' : '#E8F0FE',
                  color: rolUsuarioActual === 'admin' ? '#B06000' : '#1967D2',
                  fontSize: '0.74rem',
                  fontWeight: 700
                }}
              >
                {rolUsuarioActual === 'admin' ? 'Admin' : 'Docente'}
              </span>
            )}

            <div
              title={`${usuarioActivo.nombre} (${usuarioActivo.cedula})`}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                backgroundColor: '#1967D2',
                color: '#FFFFFF',
                fontWeight: 600,
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              {inicialUsuario}
            </div>
          </div>
        </div>

        {/* Línea de barrido estilo Google Classroom al cambiar de pestaña */}
        {infoTransicionActiva && (
          <div
            className="gc-barra-transicion-top"
            style={{ '--gc-color-barra': infoTransicionActiva.colorBarra }}
          />
        )}
      </header>

      {/* CONTENEDOR CENTRAL ESTILO GOOGLE CLASSROOM (ANCHO DE LECTURA 1060px) */}
      <main
        style={{
          maxWidth: seccionActiva === 'admin_bd' ? '1220px' : '1060px',
          width: '100%',
          margin: '0 auto',
          padding: '1.5rem 1rem 2.2rem',
          flex: 1
        }}
      >
        <div
          key={`${seccionActiva}-${claveAnimacionSeccion}`}
          className={`gc-vista-escalonada ${
            direccionAnimacionJSON === 'derecha' ? 'gc-anim-derecha' : 'gc-anim-izquierda'
          }`}
          style={{
            '--gc-duracion': `${configTransicionActual.duracionMs}ms`,
            '--gc-offset-x': `${configTransicionActual.desplazamientoX}px`,
            '--gc-offset-y': `${configTransicionActual.desplazamientoY}px`,
            '--gc-curva': configTransicionActual.curvaEasing
          }}
        >
        {/* ==================================================================
            APARTADO 1: TABLÓN DE LA CLASE (ESTRUCTURA GOOGLE CLASSROOM)
            ================================================================== */}
        {seccionActiva === 'principal' && (
          <div>
            {/* Banner Superior del Curso al Estilo Google Classroom */}
            <div
              id="tour-bienvenida"
              style={{
                position: 'relative',
                borderRadius: '12px',
                overflow: 'hidden',
                minHeight: '196px',
                background: 'linear-gradient(135deg, #1967D2 0%, #174EA6 100%)',
                padding: '1.5rem 1.75rem',
                marginBottom: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                color: '#FFFFFF'
              }}
            >
              {/* Ilustración geométrica sutil tipo Classroom en el fondo derecho */}
              <svg
                width="260"
                height="196"
                viewBox="0 0 260 196"
                fill="none"
                style={{ position: 'absolute', right: 0, bottom: 0, opacity: 0.16, pointerEvents: 'none' }}
              >
                <circle cx="210" cy="40" r="78" stroke="#FFFFFF" strokeWidth="16" />
                <rect x="85" y="92" width="140" height="86" rx="12" stroke="#FFFFFF" strokeWidth="10" />
                <path d="M122 126L106 138L122 150M166 126L182 138L166 150M150 120L138 156" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
              </svg>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', position: 'relative' }}>
                <span
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.18)',
                    padding: '0.22rem 0.7rem',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 600
                  }}
                >
                  Universidad de Margarita · Ingeniería de Sistemas
                </span>
                <LogoUnimarOficial size={42} />
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  position: 'relative',
                  marginTop: '1.8rem'
                }}
              >
                <div>
                  <h1 style={{ fontSize: '1.68rem', fontWeight: 600, margin: '0 0 0.2rem 0', color: '#FFFFFF' }}>
                    Programación III — Flutter y Bases de Datos
                  </h1>
                  <p style={{ fontSize: '0.94rem', margin: 0, color: 'rgba(255,255,255,0.92)', fontWeight: 400 }}>
                    Codethics · Programa con IA y criterio propio
                  </p>
                </div>

                {esDocenteOAdmin && (
                  <button
                    type="button"
                    disabled={refrescandoTodoIA}
                    onClick={ejecutarRefrescoGlobalDocenteIA}
                    className={`button is-light is-small ${refrescandoTodoIA ? 'is-loading' : ''}`}
                    style={{
                      backgroundColor: '#FFFFFF',
                      color: '#1967D2',
                      fontWeight: 600,
                      borderRadius: '6px',
                      border: 'none'
                    }}
                  >
                    Refrescar con IA para todos los estudiantes
                  </button>
                )}
              </div>
            </div>

            {avisoRefrescoDocente && esDocenteOAdmin && (
              <div
                className="notification is-info is-light"
                style={{
                  padding: '0.75rem 1rem',
                  marginBottom: '1.2rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  borderRadius: '8px'
                }}
              >
                {avisoRefrescoDocente}
              </div>
            )}

            {/* Estructura de 2 Columnas propia de Google Classroom: Barra lateral izquierda + Tablón principal */}
            <div className="columns is-variable is-4">
              {/* COLUMNA IZQUIERDA (Resumen del alumno + Accesos de Trabajo de clase) */}
              <div className="column is-3-desktop">
                <div className="gc-surface" style={{ padding: '1.1rem 1.15rem', marginBottom: '1rem' }}>
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 600, color: tema.textoPrincipal, margin: '0 0 0.8rem 0' }}>
                    Tu resumen en la clase
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.83rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: tema.textoSecundario }}>Racha diaria</span>
                      <strong style={{ color: tema.textoPrincipal }}>🔥 {rachaDiasActual} {rachaDiasActual === 1 ? 'día' : 'días'}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: tema.textoSecundario }}>Mejor racha</span>
                      <strong style={{ color: tema.textoPrincipal }}>{mejorRachaActual} días</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: tema.textoSecundario }}>Puntaje ético</span>
                      <strong style={{ color: tema.azulClassroom }}>{puntosQuests} pts</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: tema.textoSecundario }}>Quests superadas</span>
                      <strong style={{ color: tema.textoPrincipal }}>{cantidadQuestsCorrectas}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: tema.textoSecundario }}>Ejemplos resueltos</span>
                      <strong style={{ color: tema.textoPrincipal }}>{Object.keys(ejemplosResueltosIds).length} / 5</strong>
                    </div>
                    <hr style={{ margin: '0.2rem 0', backgroundColor: tema.borde }} />
                    <div style={{ fontSize: '0.76rem', color: tema.textoSecundario }}>
                      Próxima rotación (08:00 AM):{' '}
                      <strong style={{ color: tema.textoPrincipal }}>{formatearReloj24h(segundosRestantes24h)}</strong>
                    </div>
                  </div>
                </div>

                {/* Módulos de Trabajo de clase */}
                <div id="tour-accesos-rapidos" className="gc-surface" style={{ padding: '1rem 1.1rem' }}>
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 600, color: tema.textoPrincipal, margin: '0 0 0.7rem 0' }}>
                    Trabajo de clase
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {[
                      { id: 'ejemplos', nombre: 'Ejemplos prácticos', meta: '+50 pts' },
                      { id: 'quests', nombre: 'Quests diarias', meta: '+150 pts' },
                      { id: 'noticias', nombre: 'Noticias verificadas', meta: `${articulosNoticias.slice(0, 10).length} notas` },
                      { id: 'foro', nombre: 'Foro de la clase', meta: `${tematicasForo.length} temas` }
                    ].map((mod) => (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => cambiarSeccionConTransicion(mod.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                          padding: '0.55rem 0.6rem',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: 'transparent',
                          color: tema.textoPrincipal,
                          cursor: 'pointer',
                          textAlign: 'left',
                          fontSize: '0.83rem',
                          fontWeight: 500
                        }}
                      >
                        <span>{mod.nombre}</span>
                        <span style={{ fontSize: '0.74rem', color: tema.azulClassroom, fontWeight: 600 }}>
                          {mod.meta}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* COLUMNA DERECHA PRINCIPAL DEL TABLÓN */}
              <div className="column is-9-desktop">
                {/* 1. Compositor estilo Google Classroom ("Anuncia algo a tu clase") exclusivo para Docente/Admin */}
                {esDocenteOAdmin && (
                  <div className="gc-surface gc-card-interactive" style={{ padding: '1rem 1.25rem', marginBottom: '1rem' }}>
                    {!mostrarFormAviso ? (
                      <div
                        onClick={() => {
                          setIdAvisoEditando(null);
                          setTituloNuevoAviso('');
                          setContenidoNuevoAviso('');
                          setImportanciaNuevoAviso('informativo');
                          setMostrarFormAviso(true);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.85rem',
                          cursor: 'pointer'
                        }}
                      >
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '50%',
                            backgroundColor: '#1967D2',
                            color: '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 600,
                            flexShrink: 0
                          }}
                        >
                          {inicialUsuario}
                        </div>
                        <span style={{ color: tema.textoSecundario, fontSize: '0.9rem' }}>
                          Anuncia algo a tu clase...
                        </span>
                      </div>
                    ) : (
                      <form onSubmit={publicarAvisoDocente}>
                        <p style={{ fontSize: '0.85rem', fontWeight: 600, color: tema.azulClassroom, marginBottom: '0.65rem' }}>
                          {idAvisoEditando !== null ? 'Editar anuncio de la clase' : 'Publicar anuncio para todos los estudiantes'}
                        </p>
                        <div className="columns is-variable is-2" style={{ marginBottom: '0.35rem' }}>
                          <div className="column is-8-tablet">
                            <input
                              className="input is-small"
                              type="text"
                              value={tituloNuevoAviso}
                              onChange={(e) => setTituloNuevoAviso(e.target.value)}
                              placeholder="Título del anuncio (ej. Evaluación práctica de StatefulWidget)"
                              style={{ height: '2.35rem' }}
                              required
                            />
                          </div>
                          <div className="column is-4-tablet">
                            <div className="select is-small is-fullwidth">
                              <select
                                value={importanciaNuevoAviso}
                                onChange={(e) => setImportanciaNuevoAviso(e.target.value)}
                                style={{ height: '2.35rem' }}
                              >
                                <option value="informativo">Informativo</option>
                                <option value="importante">Importante</option>
                                <option value="evaluacion">Fecha de evaluación</option>
                              </select>
                            </div>
                          </div>
                        </div>
                        <div className="field" style={{ marginBottom: '0.75rem' }}>
                          <textarea
                            className="textarea is-small"
                            rows={3}
                            value={contenidoNuevoAviso}
                            onChange={(e) => setContenidoNuevoAviso(e.target.value)}
                            placeholder="Comparte indicaciones, recordatorios o fechas con tu sección..."
                            required
                          />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                          <button
                            type="button"
                            className="button is-white is-small"
                            onClick={cancelarFormularioAvisoDocente}
                            style={{ color: tema.textoSecundario, fontWeight: 600 }}
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            disabled={guardandoAviso}
                            className={`button is-link is-small ${guardandoAviso ? 'is-loading' : ''}`}
                            style={{ backgroundColor: '#1967D2', fontWeight: 600, borderRadius: '6px' }}
                          >
                            {idAvisoEditando !== null ? 'Guardar cambios' : 'Publicar'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {/* Publicaciones de Avisos del Docente en el Tablón (visibles para todos los estudiantes) */}
                {avisosInicio.map((av) => {
                  const imp = String(av.importancia || 'informativo').toLowerCase();
                  const confirmandoQuitar = idAvisoConfirmarQuitar === av.id;
                  const inicialAutor = String(av.autor_nombre || 'D').trim().charAt(0).toUpperCase();
                  return (
                    <article
                      key={av.id}
                      className="gc-surface"
                      style={{
                        padding: '1.15rem 1.3rem',
                        marginBottom: '1rem',
                        borderLeft:
                          imp === 'evaluacion'
                            ? '4px solid #D93025'
                            : imp === 'importante'
                            ? '4px solid #F9AB00'
                            : '4px solid #1967D2'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.65rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '50%',
                              backgroundColor: '#1967D2',
                              color: '#FFFFFF',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 600,
                              flexShrink: 0
                            }}
                          >
                            {inicialAutor}
                          </div>
                          <div>
                            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: tema.textoPrincipal }}>
                              Prof. {av.autor_nombre || 'Docente'}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: tema.textoSecundario }}>
                              Anuncio de la cátedra ·{' '}
                              <span
                                style={{
                                  fontWeight: 600,
                                  color:
                                    imp === 'evaluacion'
                                      ? '#D93025'
                                      : imp === 'importante'
                                      ? '#B06000'
                                      : tema.azulClassroom
                                }}
                              >
                                {imp === 'evaluacion' ? 'Evaluación' : imp === 'importante' ? 'Importante' : 'Informativo'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {esDocenteOAdmin && (
                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="button is-small is-white"
                              onClick={() => iniciarEdicionAvisoDocente(av)}
                              style={{ border: `1px solid ${tema.borde}`, color: tema.textoPrincipal, fontWeight: 600 }}
                            >
                              Editar
                            </button>
                            {confirmandoQuitar ? (
                              <>
                                <button
                                  type="button"
                                  className="button is-small is-danger"
                                  onClick={() => eliminarAvisoDocente(av.id)}
                                  style={{ fontWeight: 600 }}
                                >
                                  Confirmar
                                </button>
                                <button
                                  type="button"
                                  className="button is-small is-white"
                                  onClick={() => setIdAvisoConfirmarQuitar(null)}
                                >
                                  Cancelar
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="button is-small is-white"
                                onClick={() => setIdAvisoConfirmarQuitar(av.id)}
                                style={{ border: `1px solid ${tema.borde}`, color: '#D93025', fontWeight: 600 }}
                              >
                                Quitar
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <h4 style={{ fontSize: '0.98rem', fontWeight: 600, color: tema.textoPrincipal, margin: '0 0 0.3rem 0' }}>
                        {av.titulo}
                      </h4>
                      <p style={{ fontSize: '0.88rem', color: tema.textoPrincipal, margin: 0, lineHeight: 1.55, whiteSpace: 'pre-line' }}>
                        {av.contenido}
                      </p>
                    </article>
                  );
                })}

                {/* 2. Leaderboard al estilo limpio de Calificaciones / Personas de Classroom */}
                <div id="tour-leaderboard" className="gc-surface" style={{ padding: '1.25rem 1.35rem', marginBottom: '1rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.75rem',
                      paddingBottom: '0.85rem',
                      marginBottom: '0.65rem',
                      borderBottom: `1px solid ${tema.borde}`
                    }}
                  >
                    <div>
                      <h3 style={{ fontSize: '1.08rem', fontWeight: 600, color: tema.azulClassroom, margin: 0 }}>
                        Tabla de posiciones de la sección
                      </h3>
                      <p style={{ fontSize: '0.8rem', color: tema.textoSecundario, margin: '0.15rem 0 0 0' }}>
                        +50 pts por ejemplo validado · +150 pts por quest respondida correctamente
                      </p>
                    </div>
                    <span
                      style={{
                        backgroundColor: tema.azulSuave,
                        color: tema.azulClassroom,
                        padding: '0.32rem 0.75rem',
                        borderRadius: '999px',
                        fontSize: '0.8rem',
                        fontWeight: 600
                      }}
                    >
                      Tu puntaje: {puntosQuests} pts
                    </span>
                  </div>

                  <div className="table-container" style={{ marginBottom: 0 }}>
                    <table
                      className="table is-fullwidth is-hoverable"
                      style={{ backgroundColor: 'transparent', fontSize: '0.84rem', marginBottom: 0 }}
                    >
                      <thead>
                        <tr style={{ borderBottom: `1px solid ${tema.borde}` }}>
                          <th style={{ color: tema.textoSecundario, fontWeight: 600, border: 'none' }}>#</th>
                          <th style={{ color: tema.textoSecundario, fontWeight: 600, border: 'none' }}>Estudiante</th>
                          <th style={{ color: tema.textoSecundario, fontWeight: 600, border: 'none' }}>Cédula</th>
                          <th style={{ color: tema.textoSecundario, fontWeight: 600, border: 'none' }}>Racha</th>
                          <th style={{ color: tema.textoSecundario, fontWeight: 600, border: 'none' }}>Progreso</th>
                          <th style={{ color: tema.textoSecundario, fontWeight: 600, border: 'none', textAlign: 'right' }}>Puntos</th>
                        </tr>
                      </thead>
                      <tbody>
                        {listaLeaderboardOrdenada.map((est, index) => (
                          <tr
                            key={est.id}
                            style={{
                              backgroundColor: est.esUsuarioActual ? tema.azulSuave : 'transparent',
                              color: tema.textoPrincipal,
                              fontWeight: est.esUsuarioActual ? 600 : 400
                            }}
                          >
                            <td style={{ borderColor: tema.borde, verticalAlign: 'middle' }}>
                              {index === 0 ? '🥇 1' : index === 1 ? '🥈 2' : index === 2 ? '🥉 3' : index + 1}
                            </td>
                            <td style={{ borderColor: tema.borde, verticalAlign: 'middle' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                <span
                                  style={{
                                    width: '28px',
                                    height: '28px',
                                    borderRadius: '50%',
                                    backgroundColor: est.esUsuarioActual ? '#1967D2' : '#5F6368',
                                    color: '#FFFFFF',
                                    fontSize: '0.75rem',
                                    fontWeight: 600,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0
                                  }}
                                >
                                  {String(est.nombre || 'E').trim().charAt(0).toUpperCase()}
                                </span>
                                <span>
                                  {est.nombre} {est.esUsuarioActual ? '(Tú)' : ''}
                                </span>
                              </div>
                            </td>
                            <td style={{ borderColor: tema.borde, verticalAlign: 'middle', color: tema.textoSecundario }}>
                              {est.cedula}
                            </td>
                            <td style={{ borderColor: tema.borde, verticalAlign: 'middle' }}>
                              🔥 {est.racha || 1}d
                            </td>
                            <td style={{ borderColor: tema.borde, verticalAlign: 'middle', color: tema.textoSecundario }}>
                              {est.aportes}
                            </td>
                            <td style={{ borderColor: tema.borde, verticalAlign: 'middle', textAlign: 'right', fontWeight: 600, color: tema.azulClassroom }}>
                              {est.puntos} pts
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 3. Auditor Dart + Lista de verificación pre-entrega */}
                <div id="tour-auditor-checklist" className="columns is-variable is-3">
                  <div className="column is-6-desktop" style={{ display: 'flex' }}>
                    <div className="gc-surface" style={{ width: '100%', padding: '1.2rem 1.25rem' }}>
                      <h3 style={{ fontSize: '0.98rem', fontWeight: 600, color: tema.textoPrincipal, margin: '0 0 0.3rem 0' }}>
                        Auditor rápido de código Flutter / Dart
                      </h3>
                      <p style={{ fontSize: '0.81rem', color: tema.textoSecundario, margin: '0 0 0.75rem 0' }}>
                        Revisa si un fragmento abusa del operador (!), llama a setState en build() o concatena SQL.
                      </p>
                      <textarea
                        rows={5}
                        value={codigoAuditor}
                        onChange={(e) => setCodigoAuditor(e.target.value)}
                        className="codethics-code-block"
                        style={{
                          width: '100%',
                          fontSize: '0.79rem',
                          padding: '0.65rem',
                          marginBottom: '0.65rem'
                        }}
                      />
                      <button
                        type="button"
                        onClick={ejecutarAuditoriaFlutter}
                        className="button is-link is-small"
                        style={{ backgroundColor: '#1967D2', fontWeight: 600, borderRadius: '6px' }}
                      >
                        Revisar código
                      </button>

                      {hallazgosAuditor.length > 0 && (
                        <div style={{ marginTop: '0.8rem' }}>
                          {hallazgosAuditor.map((h, i) => (
                            <div
                              key={i}
                              style={{
                                backgroundColor: tema.tarjetaSecundaria,
                                borderLeft: '3px solid #1967D2',
                                padding: '0.6rem 0.75rem',
                                borderRadius: '6px',
                                marginBottom: '0.45rem'
                              }}
                            >
                              <p style={{ fontWeight: 600, fontSize: '0.81rem', margin: '0 0 0.15rem 0', color: tema.textoPrincipal }}>
                                {h.regla}
                              </p>
                              <p style={{ fontSize: '0.77rem', margin: 0, color: tema.textoSecundario }}>{h.detalle}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="column is-6-desktop" style={{ display: 'flex' }}>
                    <div className="gc-surface" style={{ width: '100%', padding: '1.2rem 1.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                        <h3 style={{ fontSize: '0.98rem', fontWeight: 600, color: tema.textoPrincipal, margin: 0 }}>
                          Verificación antes de entregar
                        </h3>
                        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: tema.azulClassroom }}>
                          {totalChecksMarcados}/5
                        </span>
                      </div>
                      <progress
                        className={`progress is-small ${totalChecksMarcados === 5 ? 'is-success' : 'is-link'}`}
                        value={totalChecksMarcados}
                        max={5}
                        style={{ marginBottom: '0.75rem', height: '6px' }}
                      />
                      {[
                        { k: 'c1', t: 'Comprendo y puedo explicar cada widget y método de mi entrega.' },
                        { k: 'c2', t: 'Reemplacé los operadores (!) riesgosos por tipos anulables y ??.' },
                        { k: 'c3', t: 'Liberé todos los TextEditingController dentro de dispose().' },
                        { k: 'c4', t: 'Verifiqué if (!mounted) return; después de cada await.' },
                        { k: 'c5', t: 'Usé consultas con "?" y whereArgs en base de datos.' }
                      ].map((item) => (
                        <label
                          key={item.k}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '0.6rem',
                            padding: '0.45rem 0.5rem',
                            marginBottom: '0.3rem',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '0.81rem',
                            color: tema.textoPrincipal
                          }}
                        >
                          <input
                            type="checkbox"
                            style={{ marginTop: '0.2rem' }}
                            checked={checksEticos[item.k]}
                            onChange={() => setChecksEticos({ ...checksEticos, [item.k]: !checksEticos[item.k] })}
                          />
                          <span>{item.t}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
            APARTADO 2: EJEMPLOS PRÁCTICOS (ESTILO CLASSROOM + BOTÓN RESPONDER)
            ================================================================== */}
        {seccionActiva === 'ejemplos' && (
          <div id="tour-seccion-ejemplos">
            {/* Encabezado limpio estilo Google Classroom con botón blanco para el Docente */}
            <div
              style={{
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #1967D2 0%, #174EA6 100%)',
                color: '#FFFFFF',
                padding: '1.35rem 1.6rem',
                marginBottom: '1.15rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem'
              }}
            >
              <div>
                <span style={{ fontSize: '0.78rem', opacity: 0.9, fontWeight: 500 }}>
                  Trabajo de clase · +50 pts por práctica validada
                </span>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 600, margin: '0.2rem 0 0.15rem 0', color: '#FFFFFF' }}>
                  Ejemplos prácticos de Flutter y Bases de Datos
                </h2>
                <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.86rem', margin: 0 }}>
                  Compara el código sugerido por IA frente al código auditado, responde la pregunta guía y ordena los bloques.
                </p>
              </div>

              <div style={{ textAlign: 'right' }}>
                <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.76rem', fontWeight: 500, margin: '0 0 0.4rem 0' }}>
                  Próximo ciclo (08:00 AM): {formatearReloj24h(segundosRestantes24h)}
                </p>
                {esDocenteOAdmin && (
                  <button
                    type="button"
                    disabled={refrescandoTodoIA}
                    onClick={ejecutarRefrescoGlobalDocenteIA}
                    className={`button is-light is-small ${refrescandoTodoIA ? 'is-loading' : ''}`}
                    style={{
                      backgroundColor: '#FFFFFF',
                      color: '#1967D2',
                      fontWeight: 600,
                      borderRadius: '6px',
                      border: 'none'
                    }}
                  >
                    Refrescar con IA para todos los estudiantes
                  </button>
                )}
              </div>
            </div>

            {/* Selector estilo píldoras Classroom de los 5 casos */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.1rem' }}>
              {ejemplosActivos.map((ej, idx) => {
                const seleccionado = indiceEjemplo === idx;
                const resuelto = Boolean(ejemplosResueltosIds[ej.id]);
                return (
                  <button
                    key={ej.id}
                    type="button"
                    onClick={() => {
                      setIndiceEjemplo(idx);
                      setOpcionGuiaElegida(null);
                      setSeleccionBorradorGuia(null);
                      setBloquesSeleccionados([]);
                      setMensajeValidacionBloques(null);
                      setPasoCorridaActual(0);
                    }}
                    style={{
                      padding: '0.45rem 0.95rem',
                      borderRadius: '999px',
                      border: seleccionado ? '1px solid #1967D2' : `1px solid ${tema.borde}`,
                      backgroundColor: seleccionado ? tema.azulSuave : tema.tarjeta,
                      color: seleccionado ? tema.azulClassroom : tema.textoSecundario,
                      fontWeight: 600,
                      fontSize: '0.82rem',
                      cursor: 'pointer'
                    }}
                  >
                    Práctica {idx + 1} {resuelto ? '· ✓ 50 pts' : ''}
                  </button>
                );
              })}
            </div>

            <div className="gc-surface" style={{ position: 'relative', padding: '1.4rem 1.5rem' }}>
              <BotonAyudaIA
                id="tour-boton-ayuda"
                texto={[
                  ejemploActual.unidad,
                  ejemploActual.titulo,
                  ejemploActual.contexto,
                  ejemploActual.codigoRiesgosoIA,
                  ejemploActual.codigoEticoAuditado,
                  ejemploActual.preguntaGuia
                ].join(' ')}
              />
              <p style={{ color: tema.azulClassroom, fontSize: '0.78rem', fontWeight: 600, margin: 0, paddingRight: '2.2rem' }}>
                {ejemploActual.unidad}
              </p>
              <h2 style={{ color: tema.textoPrincipal, fontSize: '1.25rem', fontWeight: 600, margin: '0.2rem 0 0.45rem 0' }}>
                {ejemploActual.titulo}
              </h2>
              {ejemploActual.urlVerificacion && (
                <div style={{ marginBottom: '0.65rem' }}>
                  <a
                    href={ejemploActual.urlVerificacion}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-block',
                      backgroundColor: tema.azulSuave,
                      color: tema.azulClassroom,
                      padding: '0.24rem 0.65rem',
                      borderRadius: '6px',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      textDecoration: 'none'
                    }}
                  >
                    Documentación oficial: {ejemploActual.fuenteOficial || 'Flutter / Dart Docs'} ↗
                  </a>
                </div>
              )}
              <p style={{ color: tema.textoSecundario, fontSize: '0.88rem', marginBottom: '1.15rem', lineHeight: 1.55 }}>
                {ejemploActual.contexto}
              </p>

              {/* Comparador Lado a Lado */}
              <div className="columns is-variable is-3" style={{ marginBottom: '1.15rem' }}>
                <div className="column is-6-desktop" style={{ position: 'relative' }}>
                  <div style={{ position: 'relative' }}>
                    <BotonAyudaIA texto={ejemploActual.codigoRiesgosoIA} />
                    <div
                      style={{
                        backgroundColor: '#FCE8E6',
                        color: '#C5221F',
                        border: '1px solid #FAD2CF',
                        borderBottom: 'none',
                        padding: '0.5rem 2.2rem 0.5rem 0.85rem',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        borderRadius: '8px 8px 0 0'
                      }}
                    >
                      Código sugerido por IA sin auditar (riesgoso)
                    </div>
                    <pre
                      className="codethics-code-block"
                      style={{
                        padding: '0.85rem',
                        borderRadius: '0 0 8px 8px',
                        fontSize: '0.78rem',
                        overflowX: 'auto',
                        margin: 0
                      }}
                    >
                      {ejemploActual.codigoRiesgosoIA}
                    </pre>
                  </div>
                </div>
                <div className="column is-6-desktop" style={{ position: 'relative' }}>
                  <div style={{ position: 'relative' }}>
                    <BotonAyudaIA texto={ejemploActual.codigoEticoAuditado} />
                    <div
                      style={{
                        backgroundColor: '#E6F4EA',
                        color: '#137333',
                        border: '1px solid #CEEAD6',
                        borderBottom: 'none',
                        padding: '0.5rem 2.2rem 0.5rem 0.85rem',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        borderRadius: '8px 8px 0 0'
                      }}
                    >
                      Código Flutter auditado y verificado
                    </div>
                    <pre
                      className="codethics-code-block"
                      style={{
                        padding: '0.85rem',
                        borderRadius: '0 0 8px 8px',
                        fontSize: '0.78rem',
                        overflowX: 'auto',
                        margin: 0
                      }}
                    >
                      {ejemploActual.codigoEticoAuditado}
                    </pre>
                  </div>
                </div>
              </div>

              {/* Paso 1: Pregunta Orientadora con botón obligatorio «Responder» y bloqueo posterior */}
              {(() => {
                const confirmadaGuia = guiasConfirmadasPorEjemplo[ejemploActual.id] || null;
                const yaRespondioGuia = Boolean(confirmadaGuia);
                return (
                  <div
                    style={{
                      position: 'relative',
                      backgroundColor: tema.tarjetaSecundaria,
                      border: `1px solid ${tema.borde}`,
                      padding: '1.1rem',
                      borderRadius: '8px',
                      marginBottom: '1rem'
                    }}
                  >
                    <BotonAyudaIA
                      texto={[ejemploActual.preguntaGuia, ...(ejemploActual.opcionesGuia || []).map((o) => o.texto)].join(' ')}
                    />
                    <p style={{ fontWeight: 600, fontSize: '0.88rem', color: tema.textoPrincipal, margin: '0 2rem 0.65rem 0' }}>
                      Paso 1 · Pregunta orientadora: {ejemploActual.preguntaGuia}
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                      {ejemploActual.opcionesGuia.map((op) => {
                        const marcadaEnBorrador = !yaRespondioGuia && seleccionBorradorGuia === op.id;
                        const fueLaEnviada = yaRespondioGuia && confirmadaGuia.id === op.id;
                        let bgOpcion = tema.tarjeta;
                        let bordeOpcion = `1px solid ${tema.borde}`;
                        let colorTexto = tema.textoPrincipal;

                        if (marcadaEnBorrador) {
                          bgOpcion = tema.azulSuave;
                          bordeOpcion = '2px solid #1967D2';
                        } else if (fueLaEnviada) {
                          bgOpcion = op.esCorrecta ? '#E6F4EA' : '#FCE8E6';
                          bordeOpcion = op.esCorrecta ? '2px solid #1E8E3E' : '2px solid #D93025';
                          colorTexto = op.esCorrecta ? '#137333' : '#C5221F';
                        } else if (yaRespondioGuia && op.esCorrecta) {
                          bordeOpcion = '1.5px solid #1E8E3E';
                        }

                        return (
                          <button
                            key={op.id}
                            type="button"
                            disabled={yaRespondioGuia}
                            onClick={() => {
                              if (!yaRespondioGuia) setSeleccionBorradorGuia(op.id);
                            }}
                            style={{
                              textAlign: 'left',
                              padding: '0.65rem 0.9rem',
                              borderRadius: '8px',
                              border: bordeOpcion,
                              backgroundColor: bgOpcion,
                              color: colorTexto,
                              fontWeight: marcadaEnBorrador || fueLaEnviada ? 600 : 500,
                              fontSize: '0.83rem',
                              cursor: yaRespondioGuia ? 'default' : 'pointer',
                              opacity: yaRespondioGuia && !fueLaEnviada && !op.esCorrecta ? 0.72 : 1
                            }}
                          >
                            {op.id.toUpperCase()}) {op.texto}
                          </button>
                        );
                      })}
                    </div>

                    {!yaRespondioGuia ? (
                      <div style={{ marginTop: '0.7rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <button
                          type="button"
                          disabled={!seleccionBorradorGuia}
                          onClick={() => {
                            const objetoOp = ejemploActual.opcionesGuia.find(
                              (o) => o.id === seleccionBorradorGuia
                            );
                            if (!objetoOp) return;
                            setGuiasConfirmadasPorEjemplo({
                              ...guiasConfirmadasPorEjemplo,
                              [ejemploActual.id]: objetoOp
                            });
                            setOpcionGuiaElegida(objetoOp);
                          }}
                          className="button is-link is-small"
                          style={{
                            backgroundColor: seleccionBorradorGuia ? '#1967D2' : '#9AA0A6',
                            fontWeight: 600,
                            borderRadius: '6px',
                            padding: '0 1.15rem'
                          }}
                        >
                          Responder
                        </button>
                        <span style={{ fontSize: '0.77rem', color: tema.textoSecundario }}>
                          Selecciona una opción y pulsa «Responder» para comprobarla.
                        </span>
                      </div>
                    ) : (
                      <div
                        style={{
                          marginTop: '0.7rem',
                          padding: '0.7rem 0.9rem',
                          borderRadius: '6px',
                          backgroundColor: confirmadaGuia.esCorrecta ? '#E6F4EA' : '#FCE8E6',
                          color: confirmadaGuia.esCorrecta ? '#137333' : '#C5221F',
                          fontSize: '0.82rem',
                          fontWeight: 600
                        }}
                      >
                        {confirmadaGuia.retroalimentacion}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Paso 2: Constructor por Bloques */}
              <div
                style={{
                  position: 'relative',
                  backgroundColor: tema.tarjetaSecundaria,
                  border: `1px solid ${tema.borde}`,
                  padding: '1.1rem',
                  borderRadius: '8px',
                  marginBottom: '1rem'
                }}
              >
                <BotonAyudaIA
                  texto={(ejemploActual.bloquesDesordenados || []).map((b) => b.fragmento).join(' ')}
                />
                <p style={{ fontWeight: 600, fontSize: '0.88rem', color: tema.textoPrincipal, margin: '0 2rem 0.55rem 0' }}>
                  Paso 2 · Ordena los bloques lógicos (descarta el bloque trampa de la IA):
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.42rem', marginBottom: '0.8rem' }}>
                  {ejemploActual.bloquesDesordenados.map((b) => {
                    const yaAgregado = bloquesSeleccionados.some((item) => item.id === b.id);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        disabled={yaAgregado}
                        onClick={() => setBloquesSeleccionados([...bloquesSeleccionados, b])}
                        style={{
                          textAlign: 'left',
                          padding: '0.58rem 0.85rem',
                          borderRadius: '6px',
                          border: `1px solid ${tema.borde}`,
                          backgroundColor: yaAgregado ? tema.azulSuave : tema.tarjeta,
                          color: yaAgregado ? tema.textoSecundario : tema.textoPrincipal,
                          fontWeight: 500,
                          fontSize: '0.81rem',
                          cursor: yaAgregado ? 'not-allowed' : 'pointer'
                        }}
                      >
                        <strong>[{b.etiqueta}]</strong> {b.fragmento}
                      </button>
                    );
                  })}
                </div>

                <div className="codethics-code-block" style={{ padding: '0.8rem 0.9rem', marginBottom: '0.75rem' }}>
                  <p style={{ fontSize: '0.75rem', color: '#93C5FD', fontWeight: 600, margin: '0 0 0.4rem 0' }}>
                    Secuencia ensamblada ({bloquesSeleccionados.length} bloques):
                  </p>
                  {bloquesSeleccionados.length === 0 ? (
                    <p style={{ fontSize: '0.8rem', margin: 0, color: '#CBD5E1' }}>
                      Haz clic en los bloques superiores en el orden correcto.
                    </p>
                  ) : (
                    bloquesSeleccionados.map((b, i) => (
                      <div key={b.id} style={{ fontSize: '0.8rem', marginBottom: '0.25rem', color: '#FFFFFF' }}>
                        {i + 1}. {b.fragmento}
                      </div>
                    ))
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="button is-link is-small"
                    onClick={() => {
                      const ids = bloquesSeleccionados.map((b) => b.id);
                      const esIgual =
                        ids.length === ejemploActual.ordenCorrecto.length &&
                        ids.every((val, index) => val === ejemploActual.ordenCorrecto[index]);
                      if (esIgual) {
                        const nuevosEjemplosMap = {
                          ...ejemplosResueltosIds,
                          [ejemploActual.id]: true
                        };
                        setEjemplosResueltosIds(nuevosEjemplosMap);
                        const nuevosPuntos =
                          puntosHistoricosQuests + Object.keys(nuevosEjemplosMap).length * 50;
                        const nuevosAportes = `${cantidadQuestsCorrectas} Quests + ${
                          Object.keys(nuevosEjemplosMap).length
                        } Ejemplos IA`;
                        guardarProgresoUsuarioEnSupabase(
                          nuevosPuntos,
                          nuevosAportes,
                          respuestasQuests,
                          nuevosEjemplosMap
                        );
                      }
                      setMensajeValidacionBloques(
                        esIgual
                          ? '¡Secuencia correcta (+50 pts guardados)! Descartaste el riesgo de la IA y estructuraste el widget adecuadamente.'
                          : 'El orden aún no es correcto o incluiste el bloque trampa [RIESGO_IA]. Reinicia e intenta nuevamente.'
                      );
                    }}
                    style={{ backgroundColor: '#1967D2', fontWeight: 600, borderRadius: '6px' }}
                  >
                    Validar secuencia
                  </button>
                  <button
                    type="button"
                    className="button is-white is-small"
                    onClick={() => {
                      setBloquesSeleccionados([]);
                      setMensajeValidacionBloques(null);
                    }}
                    style={{ border: `1px solid ${tema.borde}`, color: tema.textoPrincipal, fontWeight: 600, borderRadius: '6px' }}
                  >
                    Reiniciar bloques
                  </button>
                </div>

                {mensajeValidacionBloques && (
                  <div
                    style={{
                      marginTop: '0.65rem',
                      padding: '0.65rem 0.85rem',
                      borderRadius: '6px',
                      backgroundColor: mensajeValidacionBloques.startsWith('¡Secuencia') ? '#E6F4EA' : '#FEF7E0',
                      color: mensajeValidacionBloques.startsWith('¡Secuencia') ? '#137333' : '#B06000',
                      fontWeight: 600,
                      fontSize: '0.82rem'
                    }}
                  >
                    {mensajeValidacionBloques}
                  </div>
                )}
              </div>

              {/* Paso 3: Corrida en Frío (Texto blanco preservado sobre tabla oscura) */}
              <div
                style={{
                  position: 'relative',
                  backgroundColor: tema.tarjetaSecundaria,
                  border: `1px solid ${tema.borde}`,
                  padding: '1.1rem',
                  borderRadius: '8px'
                }}
              >
                <BotonAyudaIA
                  texto={
                    (ejemploActual.corridaEnFrio || [])
                      .map((f) => [f.entrada, f.estado, f.salida].join(' '))
                      .join(' ') + ' widget build() Flutter'
                  }
                />
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    marginBottom: '0.65rem',
                    paddingRight: '2.2rem'
                  }}
                >
                  <p style={{ fontWeight: 600, fontSize: '0.88rem', color: tema.textoPrincipal, margin: 0 }}>
                    Paso 3 · Corrida en frío (estado en memoria paso a paso):
                  </p>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      className="button is-small is-white"
                      disabled={pasoCorridaActual === 0}
                      onClick={() => setPasoCorridaActual((p) => Math.max(0, p - 1))}
                      style={{ border: `1px solid ${tema.borde}`, fontWeight: 600 }}
                    >
                      ← Anterior
                    </button>
                    <button
                      type="button"
                      className="button is-small is-link"
                      disabled={pasoCorridaActual >= ejemploActual.corridaEnFrio.length - 1}
                      onClick={() =>
                        setPasoCorridaActual((p) => Math.min(ejemploActual.corridaEnFrio.length - 1, p + 1))
                      }
                      style={{ backgroundColor: '#1967D2', fontWeight: 600 }}
                    >
                      Siguiente →
                    </button>
                  </div>
                </div>
                <div className="table-container" style={{ marginBottom: 0 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', color: '#FFFFFF' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#1E293B', color: '#FFFFFF' }}>
                        <th style={{ padding: '0.55rem 0.7rem', textAlign: 'left', color: '#FFFFFF' }}>Paso</th>
                        <th style={{ padding: '0.55rem 0.7rem', textAlign: 'left', color: '#FFFFFF' }}>Evento / Entrada</th>
                        <th style={{ padding: '0.55rem 0.7rem', textAlign: 'left', color: '#FFFFFF' }}>Estado en Memoria</th>
                        <th style={{ padding: '0.55rem 0.7rem', textAlign: 'left', color: '#FFFFFF' }}>Resultado en Flutter</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ejemploActual.corridaEnFrio.map((fila, idx) => (
                        <tr
                          key={fila.paso}
                          style={{
                            backgroundColor: idx === pasoCorridaActual ? '#1967D2' : '#0F172A',
                            color: '#FFFFFF',
                            fontWeight: idx === pasoCorridaActual ? 600 : 400,
                            borderBottom: '1px solid #334155'
                          }}
                        >
                          <td style={{ padding: '0.55rem 0.7rem', color: '#FFFFFF' }}>#{fila.paso}</td>
                          <td style={{ padding: '0.55rem 0.7rem', color: '#FFFFFF' }}>{fila.entrada}</td>
                          <td style={{ padding: '0.55rem 0.7rem', color: '#FFFFFF' }}>{fila.estado}</td>
                          <td style={{ padding: '0.55rem 0.7rem', color: '#FFFFFF' }}>{fila.salida}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
            APARTADO 3: NOTICIAS VERIFICADAS (ESTILO CLASSROOM, SIN SUBTÍTULO DE ESTADO)
            ================================================================== */}
        {seccionActiva === 'noticias' && (
          <div id="tour-seccion-noticias">
            <div
              style={{
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #1967D2 0%, #174EA6 100%)',
                color: '#FFFFFF',
                padding: '1.35rem 1.6rem',
                marginBottom: '1.15rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem'
              }}
            >
              <div>
                <span style={{ fontSize: '0.78rem', opacity: 0.9, fontWeight: 500 }}>
                  Material de lectura · {articulosNoticias.slice(0, 10).length} de 10 artículos activos
                </span>
                <h2 style={{ color: '#FFFFFF', fontSize: '1.35rem', fontWeight: 600, margin: '0.2rem 0 0 0' }}>
                  Noticias sobre IA en entornos de programación
                </h2>
              </div>

              <div style={{ textAlign: 'right' }}>
                <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.76rem', fontWeight: 500, margin: '0 0 0.4rem 0' }}>
                  Próximo ciclo (08:00 AM): {formatearReloj24h(segundosRestantes24h)}
                </p>
                {esDocenteOAdmin && (
                  <button
                    type="button"
                    disabled={refrescandoTodoIA}
                    onClick={ejecutarRefrescoGlobalDocenteIA}
                    className={`button is-light is-small ${refrescandoTodoIA ? 'is-loading' : ''}`}
                    style={{
                      backgroundColor: '#FFFFFF',
                      color: '#1967D2',
                      fontWeight: 600,
                      borderRadius: '6px',
                      border: 'none'
                    }}
                  >
                    Refrescar con IA para todos los estudiantes
                  </button>
                )}
              </div>
            </div>

            {/* Buscador limpio estilo Classroom */}
            <div
              className="gc-surface"
              style={{
                padding: '0.75rem 1rem',
                marginBottom: '1.1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem'
              }}
            >
              <div className="control" style={{ flex: 1, minWidth: '240px' }}>
                <input
                  className="input is-small"
                  type="text"
                  value={filtroNoticia}
                  onChange={(e) => setFiltroNoticia(e.target.value)}
                  placeholder="Buscar por tema (ej. Null Safety, ListView, sqflite, Gemini)..."
                  style={{
                    backgroundColor: tema.tarjetaSecundaria,
                    color: tema.textoPrincipal,
                    borderColor: tema.borde,
                    borderRadius: '6px',
                    height: '2.35rem'
                  }}
                />
              </div>
              <span style={{ fontSize: '0.8rem', color: tema.textoSecundario, fontWeight: 500 }}>
                {
                  articulosNoticias
                    .slice(0, 10)
                    .filter((a) =>
                      (a.titulo + ' ' + a.resumen + ' ' + a.categoria)
                        .toLowerCase()
                        .includes(filtroNoticia.toLowerCase())
                    ).length
                }{' '}
                resultados
              </span>
            </div>

            {/* Lista de artículos estilo publicaciones de material en Classroom */}
            <div className="columns is-multiline is-variable is-3">
              {articulosNoticias
                .slice(0, 10)
                .filter((a) =>
                  (a.titulo + ' ' + a.resumen + ' ' + a.categoria)
                    .toLowerCase()
                    .includes(filtroNoticia.toLowerCase())
                )
                .map((art, idx) => (
                  <div key={art.id} className="column is-6-desktop" style={{ display: 'flex' }}>
                    <article
                      className="gc-surface gc-card-interactive"
                      style={{
                        width: '100%',
                        padding: '1.2rem 1.3rem',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem' }}>
                          <span
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              backgroundColor: tema.azulSuave,
                              color: tema.azulClassroom,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              flexShrink: 0
                            }}
                          >
                            {idx + 1}
                          </span>
                          <span style={{ fontSize: '0.76rem', color: tema.textoSecundario, fontWeight: 600 }}>
                            {art.categoria}
                          </span>
                        </div>

                        <h3 style={{ color: tema.textoPrincipal, fontSize: '1.02rem', fontWeight: 600, margin: '0 0 0.45rem 0', lineHeight: 1.35 }}>
                          {art.titulo}
                        </h3>
                        <p style={{ color: tema.textoSecundario, fontSize: '0.84rem', margin: '0 0 0.85rem 0', lineHeight: 1.5 }}>
                          {art.resumen}
                        </p>
                      </div>

                      <div>
                        <div
                          style={{
                            backgroundColor: tema.tarjetaSecundaria,
                            borderLeft: '3px solid #1967D2',
                            padding: '0.55rem 0.75rem',
                            borderRadius: '4px',
                            fontSize: '0.79rem',
                            color: tema.textoPrincipal
                          }}
                        >
                          <strong>Aplicación en clase:</strong> {art.recomendacion}
                        </div>
                        {art.urlFuente && (
                          <div style={{ marginTop: '0.7rem', textAlign: 'right' }}>
                            <a
                              href={art.urlFuente}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                color: tema.azulClassroom,
                                fontSize: '0.8rem',
                                fontWeight: 600,
                                textDecoration: 'none'
                              }}
                            >
                              Abrir fuente original ({art.origen || 'Enlace'}) ↗
                            </a>
                          </div>
                        )}
                      </div>
                    </article>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ==================================================================
            APARTADO 4: QUESTS (ESTILO CLASSROOM + BOTÓN RESPONDER ANTI-TRAMPA)
            ================================================================== */}
        {seccionActiva === 'quests' && (
          <div id="tour-seccion-quests">
            <div
              style={{
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #1967D2 0%, #174EA6 100%)',
                color: '#FFFFFF',
                padding: '1.35rem 1.6rem',
                marginBottom: '1.2rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem'
              }}
            >
              <div>
                <span style={{ fontSize: '0.78rem', opacity: 0.9, fontWeight: 500 }}>
                  Evaluación formativa · +150 pts por quest correcta · {planIncrementalActual.etiquetaNivel}
                </span>
                <h2 style={{ color: '#FFFFFF', fontSize: '1.35rem', fontWeight: 600, margin: '0.2rem 0 0.15rem 0' }}>
                  Quests diarias — {planIncrementalActual.tituloSemana}
                </h2>
                <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.85rem', margin: 0 }}>
                  Selecciona tu respuesta y pulsa «Responder». Cada misión permite un único envío definitivo.
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.76rem', fontWeight: 500, margin: '0 0 0.4rem 0' }}>
                  Próximo ciclo (08:00 AM): {formatearReloj24h(segundosRestantes24h)} · Puntaje: {puntosQuests} pts
                </p>
                {esDocenteOAdmin && (
                  <button
                    type="button"
                    disabled={refrescandoTodoIA}
                    onClick={ejecutarRefrescoGlobalDocenteIA}
                    className={`button is-light is-small ${refrescandoTodoIA ? 'is-loading' : ''}`}
                    style={{
                      backgroundColor: '#FFFFFF',
                      color: '#1967D2',
                      fontWeight: 600,
                      borderRadius: '6px',
                      border: 'none'
                    }}
                  >
                    Refrescar con IA para todos los estudiantes
                  </button>
                )}
              </div>
            </div>

            <div className="columns is-multiline is-variable is-3">
              {questsActivas.map((q) => {
                const elegidaConfirmada = respuestasQuests[q.id];
                const yaRespondida = Boolean(elegidaConfirmada);
                const opConfirmada = q.opciones.find((o) => o.id === elegidaConfirmada);
                const elegidaBorrador = seleccionBorradorQuests[q.id] || null;

                return (
                  <div key={q.id} className="column is-6-desktop" style={{ display: 'flex' }}>
                    <div
                      className="gc-surface"
                      style={{ position: 'relative', width: '100%', padding: '1.25rem 1.35rem' }}
                    >
                      <BotonAyudaIA
                        texto={[
                          q.nivel,
                          q.titulo,
                          q.escenario,
                          q.codigoInspeccion,
                          q.pregunta,
                          ...(q.opciones || []).map((o) => o.texto)
                        ].join(' ')}
                      />
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.5rem',
                          paddingRight: '2.2rem',
                          marginBottom: '0.4rem'
                        }}
                      >
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: tema.textoSecundario }}>
                          {q.nivel}
                        </span>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            padding: '0.16rem 0.55rem',
                            borderRadius: '999px',
                            backgroundColor: yaRespondida
                              ? opConfirmada?.correcta
                                ? '#E6F4EA'
                                : '#FCE8E6'
                              : tema.azulSuave,
                            color: yaRespondida
                              ? opConfirmada?.correcta
                                ? '#137333'
                                : '#C5221F'
                              : tema.azulClassroom
                          }}
                        >
                          {yaRespondida
                            ? opConfirmada?.correcta
                              ? '✓ +150 pts obtenidos'
                              : 'Respuesta enviada (0 pts)'
                            : `${q.puntos} puntos`}
                        </span>
                      </div>

                      <h3 style={{ color: tema.textoPrincipal, fontSize: '1.04rem', fontWeight: 600, margin: '0.2rem 0 0.4rem 0' }}>
                        {q.titulo}
                      </h3>

                      {q.urlVerificacion && (
                        <div style={{ marginBottom: '0.5rem' }}>
                          <a
                            href={q.urlVerificacion}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              color: tema.azulClassroom,
                              textDecoration: 'none'
                            }}
                          >
                            Referencia oficial: {q.fuenteOficial || 'Flutter / Dart Docs'} ↗
                          </a>
                        </div>
                      )}

                      <p style={{ color: tema.textoSecundario, fontSize: '0.83rem', marginBottom: '0.65rem', lineHeight: 1.48 }}>
                        {q.escenario}
                      </p>

                      <pre
                        className="codethics-code-block"
                        style={{ padding: '0.7rem', fontSize: '0.76rem', overflowX: 'auto', marginBottom: '0.65rem' }}
                      >
                        {q.codigoInspeccion}
                      </pre>

                      <button
                        type="button"
                        onClick={() => setPistasAbiertas({ ...pistasAbiertas, [q.id]: !pistasAbiertas[q.id] })}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                          color: tema.azulClassroom,
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          marginBottom: '0.5rem'
                        }}
                      >
                        {pistasAbiertas[q.id] ? 'Ocultar pista' : 'Ver pista pedagógica'}
                      </button>

                      {pistasAbiertas[q.id] && (
                        <div
                          style={{
                            fontSize: '0.79rem',
                            backgroundColor: tema.tarjetaSecundaria,
                            borderLeft: '3px solid #1967D2',
                            padding: '0.55rem 0.75rem',
                            borderRadius: '4px',
                            color: tema.textoPrincipal,
                            marginBottom: '0.6rem'
                          }}
                        >
                          {q.pista}
                        </div>
                      )}

                      <p style={{ fontWeight: 600, fontSize: '0.84rem', color: tema.textoPrincipal, margin: '0.45rem 0 0.55rem 0' }}>
                        {q.pregunta}
                      </p>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                        {q.opciones.map((op) => {
                          const marcadaBorrador = !yaRespondida && elegidaBorrador === op.id;
                          const fueLaEnviada = yaRespondida && elegidaConfirmada === op.id;
                          let bgBtn = tema.tarjeta;
                          let bordeBtn = `1px solid ${tema.borde}`;
                          let textoBtn = tema.textoPrincipal;

                          if (marcadaBorrador) {
                            bgBtn = tema.azulSuave;
                            bordeBtn = '2px solid #1967D2';
                          } else if (fueLaEnviada) {
                            bgBtn = op.correcta ? '#E6F4EA' : '#FCE8E6';
                            bordeBtn = op.correcta ? '2px solid #1E8E3E' : '2px solid #D93025';
                            textoBtn = op.correcta ? '#137333' : '#C5221F';
                          } else if (yaRespondida && op.correcta) {
                            bordeBtn = '1.5px solid #1E8E3E';
                          }

                          return (
                            <button
                              key={op.id}
                              type="button"
                              disabled={yaRespondida}
                              onClick={() => {
                                if (!yaRespondida) {
                                  setSeleccionBorradorQuests({
                                    ...seleccionBorradorQuests,
                                    [q.id]: op.id
                                  });
                                }
                              }}
                              style={{
                                textAlign: 'left',
                                padding: '0.6rem 0.85rem',
                                borderRadius: '8px',
                                border: bordeBtn,
                                backgroundColor: bgBtn,
                                color: textoBtn,
                                fontWeight: marcadaBorrador || fueLaEnviada ? 600 : 500,
                                fontSize: '0.8rem',
                                cursor: yaRespondida ? 'default' : 'pointer',
                                opacity: yaRespondida && !fueLaEnviada && !op.correcta ? 0.72 : 1
                              }}
                            >
                              {op.id.toUpperCase()}) {op.texto}
                            </button>
                          );
                        })}
                      </div>

                      {!yaRespondida ? (
                        <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.76rem', color: tema.textoSecundario }}>
                            {elegidaBorrador
                              ? `Opción ${elegidaBorrador.toUpperCase()} seleccionada · confirma con «Responder»`
                              : 'Elige una opción antes de enviar'}
                          </span>
                          <button
                            type="button"
                            disabled={!elegidaBorrador}
                            onClick={() => {
                              if (!elegidaBorrador || respuestasQuests[q.id]) return;
                              const opcionConfirmar = q.opciones.find((o) => o.id === elegidaBorrador);
                              if (!opcionConfirmar) return;

                              const nuevosPuntosQ = opcionConfirmar.correcta
                                ? puntosHistoricosQuests + q.puntos
                                : puntosHistoricosQuests;
                              const nuevasRespuestasQ = { ...respuestasQuests, [q.id]: opcionConfirmar.id };
                              setPuntosHistoricosQuests(nuevosPuntosQ);
                              setRespuestasQuests(nuevasRespuestasQ);

                              const cantCorrectasVisibles = Object.entries(nuevasRespuestasQ).filter(
                                ([idQ, resp]) => {
                                  const todasLasQuests = [
                                    ...QUESTS_PROGRAMACION_III,
                                    ...questsActivas
                                  ];
                                  const itemQ = todasLasQuests.find((item) => item.id === idQ);
                                  const opcionQ = itemQ?.opciones.find((o) => o.id === resp);
                                  return Boolean(opcionQ?.correcta);
                                }
                              ).length;
                              const cantCorrectas = Math.max(
                                cantCorrectasVisibles,
                                Math.round(nuevosPuntosQ / 150)
                              );
                              const totalPuntos =
                                nuevosPuntosQ + Object.keys(ejemplosResueltosIds).length * 50;
                              const nuevosAportes = `${cantCorrectas} Quests + ${
                                Object.keys(ejemplosResueltosIds).length
                              } Ejemplos IA`;
                              guardarProgresoUsuarioEnSupabase(
                                totalPuntos,
                                nuevosAportes,
                                nuevasRespuestasQ,
                                ejemplosResueltosIds
                              );
                            }}
                            className="button is-link is-small"
                            style={{
                              backgroundColor: elegidaBorrador ? '#1967D2' : '#9AA0A6',
                              fontWeight: 600,
                              borderRadius: '6px',
                              padding: '0 1.15rem'
                            }}
                          >
                            Responder
                          </button>
                        </div>
                      ) : (
                        opConfirmada && (
                          <div
                            style={{
                              marginTop: '0.75rem',
                              padding: '0.7rem 0.9rem',
                              borderRadius: '6px',
                              backgroundColor: opConfirmada.correcta ? '#E6F4EA' : '#FCE8E6',
                              color: opConfirmada.correcta ? '#137333' : '#C5221F',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              lineHeight: 1.45
                            }}
                          >
                            {opConfirmada.correcta
                              ? q.explicacion
                              : `Respuesta incorrecta. ${q.explicacion}`}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================================================================
            APARTADO 5: FORO DE LA CLASE (ESTILO GOOGLE CLASSROOM + TEMAS DOCENTES)
            ================================================================== */}
        {seccionActiva === 'foro' && (
          <div id="tour-seccion-foro">
            {/* Encabezado estilo Classroom del Foro */}
            <div
              style={{
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #1967D2 0%, #174EA6 100%)',
                color: '#FFFFFF',
                padding: '1.25rem 1.55rem',
                marginBottom: '1.15rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.85rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setSidebarForoAbierta(!sidebarForoAbierta)}
                  className="button is-small is-light"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.18)',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '6px',
                    fontWeight: 600
                  }}
                >
                  {sidebarForoAbierta ? 'Ocultar temas' : 'Mostrar temas'}
                </button>
                <div>
                  <span style={{ fontSize: '0.76rem', opacity: 0.9 }}>
                    Debate colaborativo · {tematicasForo.length} temas disponibles
                  </span>
                  <h2 style={{ fontSize: '1.28rem', fontWeight: 600, margin: '0.1rem 0 0 0', color: '#FFFFFF' }}>
                    Foro de la clase — Experiencias con IA en Flutter
                  </h2>
                </div>
              </div>

              {esDocenteOAdmin && (
                <button
                  type="button"
                  className="button is-light is-small"
                  onClick={() => {
                    setSidebarForoAbierta(true);
                    if (mostrarFormTematica) {
                      cancelarFormularioTematicaForo();
                    } else {
                      setIdTematicaEditando(null);
                      setTituloNuevaTematica('');
                      setDescNuevaTematica('');
                      setMostrarFormTematica(true);
                    }
                  }}
                  style={{
                    backgroundColor: '#FFFFFF',
                    color: '#1967D2',
                    fontWeight: 600,
                    borderRadius: '6px',
                    border: 'none'
                  }}
                >
                  {mostrarFormTematica ? 'Cerrar formulario' : '+ Crear tema'}
                </button>
              )}
            </div>

            {/* Estructura estilo Classroom: Columna de Temas a la izquierda + Hilo de discusión */}
            <div style={{ display: 'flex', gap: '1.1rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
              {sidebarForoAbierta && (
                <aside
                  className="gc-surface"
                  style={{
                    width: '295px',
                    flexShrink: 0,
                    padding: '1rem'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.7rem'
                    }}
                  >
                    <h3 style={{ fontSize: '0.92rem', fontWeight: 600, color: tema.textoPrincipal, margin: 0 }}>
                      Temas
                    </h3>
                    {esDocenteOAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          if (mostrarFormTematica) {
                            cancelarFormularioTematicaForo();
                          } else {
                            setIdTematicaEditando(null);
                            setTituloNuevaTematica('');
                            setDescNuevaTematica('');
                            setMostrarFormTematica(true);
                          }
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: tema.azulClassroom,
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {mostrarFormTematica ? 'Cancelar' : '+ Agregar'}
                      </button>
                    )}
                  </div>

                  {esDocenteOAdmin && mostrarFormTematica && (
                    <form
                      onSubmit={crearTematicaForoDocente}
                      style={{
                        backgroundColor: tema.tarjetaSecundaria,
                        border: `1px solid ${tema.borde}`,
                        padding: '0.85rem',
                        borderRadius: '8px',
                        marginBottom: '0.8rem'
                      }}
                    >
                      <p style={{ margin: '0 0 0.45rem 0', fontSize: '0.78rem', fontWeight: 600, color: tema.azulClassroom }}>
                        {idTematicaEditando ? 'Editar tema' : 'Nuevo tema para estudiantes'}
                      </p>
                      <div className="field" style={{ marginBottom: '0.45rem' }}>
                        <input
                          className="input is-small"
                          type="text"
                          value={tituloNuevaTematica}
                          onChange={(e) => setTituloNuevaTematica(e.target.value)}
                          placeholder="Nombre del tema (ej. SQLite y Joins)"
                          required
                        />
                      </div>
                      <div className="field" style={{ marginBottom: '0.55rem' }}>
                        <textarea
                          className="textarea is-small"
                          rows={2}
                          value={descNuevaTematica}
                          onChange={(e) => setDescNuevaTematica(e.target.value)}
                          placeholder="Descripción breve para la clase..."
                        />
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="submit"
                          disabled={guardandoTematica}
                          className={`button is-link is-small ${guardandoTematica ? 'is-loading' : ''}`}
                          style={{ backgroundColor: '#1967D2', fontWeight: 600, flex: 1, borderRadius: '6px' }}
                        >
                          {idTematicaEditando ? 'Guardar' : 'Publicar'}
                        </button>
                        {idTematicaEditando && (
                          <button
                            type="button"
                            className="button is-white is-small"
                            onClick={cancelarFormularioTematicaForo}
                          >
                            Cancelar
                          </button>
                        )}
                      </div>
                    </form>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {tematicasForo.map((t) => {
                      const activa = tematicaForoActiva === t.id;
                      const esPersonalizada = Number(t.orden) > 4;
                      const confirmandoQuitarTematica = idTematicaConfirmarQuitar === t.id;
                      return (
                        <div
                          key={t.id}
                          style={{
                            borderRadius: '8px',
                            backgroundColor: activa ? tema.azulSuave : 'transparent',
                            border: activa ? '1px solid rgba(25,103,210,0.35)' : '1px solid transparent',
                            transition: 'background-color 0.15s ease'
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setTematicaForoActiva(t.id)}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '0.65rem 0.75rem',
                              border: 'none',
                              backgroundColor: 'transparent',
                              color: activa ? tema.azulClassroom : tema.textoPrincipal,
                              cursor: 'pointer'
                            }}
                          >
                            <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>
                              {t.numero}. {t.titulo}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: tema.textoSecundario, marginTop: '0.18rem', lineHeight: 1.35 }}>
                              {t.descripcion}
                            </div>
                          </button>

                          {esDocenteOAdmin && (
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.35rem', padding: '0 0.65rem 0.5rem' }}>
                              <button
                                type="button"
                                onClick={() => iniciarEdicionTematicaForo(t)}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: tema.textoSecundario,
                                  fontSize: '0.73rem',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                Editar
                              </button>
                              {(esPersonalizada || esAdmin) &&
                                (confirmandoQuitarTematica ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => eliminarTematicaForoDocente(t.id)}
                                      style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: '#D93025',
                                        fontSize: '0.73rem',
                                        fontWeight: 700,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      Confirmar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setIdTematicaConfirmarQuitar(null)}
                                      style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: tema.textoSecundario,
                                        fontSize: '0.73rem',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      Cancelar
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setIdTematicaConfirmarQuitar(t.id)}
                                    style={{
                                      background: 'transparent',
                                      border: 'none',
                                      color: '#D93025',
                                      fontSize: '0.73rem',
                                      fontWeight: 600,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Quitar
                                  </button>
                                ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </aside>
              )}

              {/* Contenedor de publicaciones del tema seleccionado */}
              <div className="gc-surface" style={{ flex: 1, minWidth: '300px', padding: '1.25rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', marginBottom: '1.2rem' }}>
                  {(mensajesForo[tematicaForoActiva] || []).length === 0 && (
                    <div
                      style={{
                        backgroundColor: tema.tarjetaSecundaria,
                        border: `1px dashed ${tema.borde}`,
                        borderRadius: '8px',
                        padding: '1.25rem',
                        textAlign: 'center',
                        color: tema.textoSecundario,
                        fontSize: '0.85rem'
                      }}
                    >
                      Aún no hay comentarios en este tema. Comparte la primera consulta o fragmento abajo.
                    </div>
                  )}

                  {(mensajesForo[tematicaForoActiva] || []).map((msg) => (
                    <div
                      key={msg.id}
                      style={{
                        backgroundColor: tema.tarjeta,
                        border: `1px solid ${tema.borde}`,
                        borderLeft: msg.esPropio ? '4px solid #1967D2' : `1px solid ${tema.borde}`,
                        borderRadius: '8px',
                        padding: '1rem 1.15rem'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                          <span
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              backgroundColor: msg.esPropio ? '#1967D2' : '#5F6368',
                              color: '#FFFFFF',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}
                          >
                            {String(msg.autor || 'U').trim().charAt(0).toUpperCase()}
                          </span>
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: tema.textoPrincipal }}>
                              {msg.autor} {msg.esPropio ? '(Tú)' : ''}
                            </div>
                            <div style={{ fontSize: '0.73rem', color: tema.textoSecundario }}>
                              {msg.rol} · {msg.hora}
                            </div>
                          </div>
                        </div>
                      </div>

                      <p style={{ fontSize: '0.88rem', color: tema.textoPrincipal, margin: '0 0 0.65rem 0', lineHeight: 1.5 }}>
                        {msg.mensaje}
                      </p>

                      {msg.codigo && (
                        <pre
                          className="codethics-code-block"
                          style={{
                            padding: '0.75rem',
                            fontSize: '0.76rem',
                            overflowX: 'auto',
                            margin: '0 0 0.65rem 0'
                          }}
                        >
                          {msg.codigo}
                        </pre>
                      )}

                      {msg.notaAdministrada && (
                        <div
                          style={{
                            backgroundColor: tema.azulSuave,
                            color: tema.azulClassroom,
                            borderLeft: '3px solid #1967D2',
                            padding: '0.5rem 0.75rem',
                            borderRadius: '4px',
                            fontSize: '0.78rem',
                            fontWeight: 500,
                            marginBottom: '0.65rem'
                          }}
                        >
                          <strong>Nota colaborativa:</strong> {msg.notaAdministrada}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="button is-small is-white"
                          onClick={() => {
                            setIdComentarioRespondiendo(idComentarioRespondiendo === msg.id ? null : msg.id);
                            setTextoRespuesta('');
                            setCodigoRespuesta('');
                            setMostrarCodigoRespuesta(false);
                          }}
                          style={{ border: `1px solid ${tema.borde}`, color: tema.azulClassroom, fontWeight: 600 }}
                        >
                          Responder ({msg.respuestas.length})
                        </button>
                        <button
                          type="button"
                          className="button is-small is-white"
                          onClick={() => {
                            setIdComentarioAdministrando(idComentarioAdministrando === msg.id ? null : msg.id);
                            setTextoAdministrarNota(msg.notaAdministrada || '');
                          }}
                          style={{ border: `1px solid ${tema.borde}`, color: tema.textoSecundario, fontWeight: 600 }}
                        >
                          Agregar nota verificada
                        </button>
                      </div>

                      {idComentarioAdministrando === msg.id && (
                        <div style={{ marginTop: '0.7rem', backgroundColor: tema.tarjetaSecundaria, padding: '0.75rem', borderRadius: '8px', border: `1px solid ${tema.borde}` }}>
                          <input
                            className="input is-small"
                            type="text"
                            value={textoAdministrarNota}
                            onChange={(e) => setTextoAdministrarNota(e.target.value)}
                            placeholder="Escribe una nota técnica verificada para este comentario..."
                            style={{ marginBottom: '0.45rem' }}
                          />
                          <button
                            type="button"
                            className="button is-link is-small"
                            onClick={() => guardarNotaAdministrada(msg.id)}
                            style={{ backgroundColor: '#1967D2', fontWeight: 600, borderRadius: '6px' }}
                          >
                            Guardar nota
                          </button>
                        </div>
                      )}

                      {idComentarioRespondiendo === msg.id && (
                        <div style={{ marginTop: '0.7rem', backgroundColor: tema.tarjetaSecundaria, padding: '0.75rem', borderRadius: '8px', border: `1px solid ${tema.borde}` }}>
                          <textarea
                            className="textarea is-small"
                            rows={2}
                            value={textoRespuesta}
                            onChange={(e) => setTextoRespuesta(e.target.value)}
                            placeholder="Añade un comentario de clase..."
                            style={{ marginBottom: '0.45rem' }}
                          />
                          <div style={{ marginBottom: '0.45rem' }}>
                            <button
                              type="button"
                              className="button is-white is-small"
                              onClick={() => setMostrarCodigoRespuesta(!mostrarCodigoRespuesta)}
                              style={{ border: `1px solid ${tema.borde}`, fontWeight: 600 }}
                            >
                              {mostrarCodigoRespuesta ? 'Ocultar código' : '+ Adjuntar código Dart (opcional)'}
                            </button>
                          </div>
                          {mostrarCodigoRespuesta && (
                            <textarea
                              rows={3}
                              value={codigoRespuesta}
                              onChange={(e) => setCodigoRespuesta(e.target.value)}
                              placeholder="// Fragmento Dart / Flutter..."
                              className="codethics-code-block"
                              style={{
                                width: '100%',
                                fontSize: '0.76rem',
                                padding: '0.55rem',
                                marginBottom: '0.45rem'
                              }}
                            />
                          )}
                          <button
                            type="button"
                            className="button is-link is-small"
                            onClick={() => enviarRespuestaForo(msg.id)}
                            style={{ backgroundColor: '#1967D2', fontWeight: 600, borderRadius: '6px' }}
                          >
                            Publicar respuesta
                          </button>
                        </div>
                      )}

                      {msg.respuestas.length > 0 && (
                        <div style={{ marginTop: '0.75rem', paddingLeft: '0.9rem', borderLeft: `2px solid ${tema.borde}` }}>
                          {msg.respuestas.map((r) => (
                            <div
                              key={r.id}
                              style={{
                                backgroundColor: tema.tarjetaSecundaria,
                                padding: '0.6rem 0.75rem',
                                borderRadius: '6px',
                                marginBottom: '0.45rem'
                              }}
                            >
                              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: tema.textoPrincipal }}>
                                {r.autor} <span style={{ color: tema.textoSecundario, fontWeight: 400 }}>· {r.hora}</span>
                              </div>
                              <p style={{ fontSize: '0.82rem', color: tema.textoPrincipal, margin: '0.2rem 0 0 0' }}>{r.texto}</p>
                              {r.codigo && (
                                <pre
                                  className="codethics-code-block"
                                  style={{
                                    padding: '0.5rem',
                                    fontSize: '0.74rem',
                                    overflowX: 'auto',
                                    margin: '0.35rem 0 0 0'
                                  }}
                                >
                                  {r.codigo}
                                </pre>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Barra Inferior estilo Classroom ("Añade un comentario de clase...") */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    publicarMensajeForo(
                      textoChatInferior,
                      mostrarCodigoInferior ? codigoChatInferior : '',
                      () => {
                        setTextoChatInferior('');
                        setCodigoChatInferior('');
                        setMostrarCodigoInferior(false);
                      }
                    );
                  }}
                  style={{ borderTop: `1px solid ${tema.borde}`, paddingTop: '0.95rem' }}
                >
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: mostrarCodigoInferior ? '0.55rem' : 0 }}>
                    <input
                      className="input"
                      type="text"
                      value={textoChatInferior}
                      onChange={(e) => setTextoChatInferior(e.target.value)}
                      placeholder="Añade un comentario de clase..."
                      style={{
                        flex: 1,
                        minWidth: '220px',
                        backgroundColor: tema.tarjetaSecundaria,
                        color: tema.textoPrincipal,
                        borderColor: tema.borde,
                        borderRadius: '999px',
                        paddingLeft: '1rem'
                      }}
                    />
                    <button
                      type="button"
                      className="button is-white"
                      onClick={() => setMostrarCodigoInferior(!mostrarCodigoInferior)}
                      style={{
                        border: `1px solid ${tema.borde}`,
                        color: tema.textoPrincipal,
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        borderRadius: '999px'
                      }}
                    >
                      {mostrarCodigoInferior ? 'Ocultar código' : '+ Código'}
                    </button>
                    <button
                      type="submit"
                      className="button is-link"
                      style={{
                        backgroundColor: '#1967D2',
                        color: '#FFFFFF',
                        fontWeight: 600,
                        fontSize: '0.82rem',
                        borderRadius: '999px',
                        padding: '0 1.25rem'
                      }}
                    >
                      Publicar
                    </button>
                  </div>
                  {mostrarCodigoInferior && (
                    <textarea
                      rows={3}
                      value={codigoChatInferior}
                      onChange={(e) => setCodigoChatInferior(e.target.value)}
                      placeholder="// Fragmento de código Dart / Flutter opcional..."
                      className="codethics-code-block"
                      style={{
                        width: '100%',
                        fontSize: '0.78rem',
                        padding: '0.6rem'
                      }}
                    />
                  )}
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
            APARTADO 6: GESTOR COMPLETO DE BASE DE DATOS (EXCLUSIVO ROL 'admin')
            ================================================================== */}
        {seccionActiva === 'admin_bd' && esAdmin && (
          <div id="seccion-admin-bd">
            <PanelAdminBaseDatos
              tema={tema}
              onSincronizarGlobal={() => {
                cargarUsuariosDesdeSupabase();
                cargarAvisosDesdeSupabase();
                cargarTematicasDesdeSupabase();
                cargarForoDesdeSupabase(usuarioActivo?.correo || '');
              }}
            />
          </div>
        )}
        </div>
      </main>

      {/* PIE DE PÁGINA MINIMALISTA CON EASTER EGG EN 2026 */}
      <footer
        style={{
          backgroundColor: tema.fondoBarra,
          color: tema.textoSecundario,
          padding: '0.85rem 1rem',
          textAlign: 'center',
          fontSize: '0.78rem',
          borderTop: `1px solid ${tema.borde}`
        }}
      >
        Codethics · Programa con IA y criterio propio · Universidad de Margarita (UNIMAR) · Ingeniería de Sistemas ·{' '}
        <span
          onClick={manejarClicEasterEgg2026}
          style={{ cursor: 'pointer', fontWeight: 600, userSelect: 'none' }}
        >
          2026
        </span>
      </footer>
    </div>
  );
}