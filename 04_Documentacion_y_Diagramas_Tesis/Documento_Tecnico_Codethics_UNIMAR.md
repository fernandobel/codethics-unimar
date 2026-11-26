# Documento Técnico Integral — Plataforma **Codethics** (UNIMAR)

> [!IMPORTANT]
> **Identificación del Sistema:** **Codethics** (*«Programa con IA y criterio propio»*) es una plataforma web educativa gamificada y auditada diseñada para la asignatura **Programación III (Flutter y Bases de Datos Básicas)** de la Escuela de Ingeniería de Sistemas en la **Universidad de Margarita (UNIMAR)**. Cuenta con arquitectura dual: **En Línea (Cloud)** y **Local Autónoma Sin Internet (Offline)**.

---

## 1. Resumen Ejecutivo de Ingeniería

| Atributo Técnico | Especificación Implementada |
| :--- | :--- |
| **Nombre del Sistema** | Codethics — Programa con IA y criterio propio |
| **Tipo de Arquitectura** | SPA Reactiva Dual: Cliente-Servidor Cloud (BaaS REST + Serverless) y Ejecutable Local Autónomo (`file://` + `localStorage`) |
| **Frontend Core** | **React 18.3.1** (Hooks funcionales: `useState`, `useEffect`, `useRef`) + **JSX / TSX** |
| **Empaquetador y Build** | **Vite 5.4.1** con `@vitejs/plugin-react` 4.3.1 (ES Modules optimizados con *tree-shaking*) |
| **Framework de Estilos UI** | **Bulma CSS 1.0.2** (`card`, `box`, `level`, `columns`, `table`, `panel`, `message`, `tags`, `progress`, `tabs`) + soporte nativo `data-theme="light" \| "dark"` |
| **Tours y Guías Interactivas** | **Driver.js 1.3.1** (Recorrido interactivo paso a paso sobre el DOM real) |
| **Motor de Animaciones UI** | Coreografía declarativa en **JSON** (`TRANSICIONES_APARTADOS_JSON`) + CSS3 `@keyframes` acelerados por GPU (`translate3d`) |
| **Base de Datos en la Nube** | **PostgreSQL 15+** gestionado en **Supabase** con API REST automática (**PostgREST**) y **Row Level Security (RLS)** |
| **Motor de Base de Datos Offline** | Emulador local **PostgREST sobre `localStorage`** ([motor_supabase_offline.js](file:///c:/Users/Usuario/Desktop/TesisCompAprende/02_Version_Local_Sin_Internet/base_de_datos_local/motor_supabase_offline.js)) con exportación/restauración JSON |
| **Automatización con IA** | **Supabase Edge Functions (Deno / TypeScript)** + **Google Gemini API** + Fuentes oficiales verificadas (`docs.flutter.dev`, `api.flutter.dev`, `dart.dev`, `pub.dev`, GitHub Security Advisories) |
| **Infraestructura de Despliegue** | **Vercel Cloud Edge Network** (HTTPS/TLS automático, CDN global, dominios `codethics-unimar.vercel.app` y `compaprende-unimar.vercel.app`) |

---

## 2. Arquitectura General del Sistema (Online y Offline)

La plataforma desacopla completamente la capa de presentación respecto a la capa de persistencia mediante el estándar `fetch` sobre endpoints RESTful. Gracias a este diseño, el mismo núcleo de aplicación opera conectado a **Supabase Cloud** o de forma **100% sin internet** interceptando localmente las peticiones REST.

```mermaid
flowchart TD
    subgraph Cliente["Capa de Presentación (Navegador Web)"]
        UI["Interfaz React 18 + Bulma CSS 1.0"]
        JSONAnim["Motor de Transiciones JSON + Driver.js"]
        Auditor["Auditor Estático Dart / Flutter en Cliente"]
    end

    subgraph ModoOnline["Modo 01: Plataforma Web en Línea (Vercel)"]
        PostgREST["Supabase PostgREST API (HTTPS)"]
        EdgeFn["Supabase Edge Function (compaprende-agente-ia)"]
        DB[("PostgreSQL 15+ (Tablas + Índices Únicos + RLS)")]
        Gemini["Google Gemini API + Fuentes Oficiales Flutter/Dart"]
    end

    subgraph ModoOffline["Modo 02: Versión Local Sin Internet (PC / Pendrive)"]
        Interceptor["Interceptor REST Local (motor_supabase_offline.js)"]
        LocalDB[("Almacenamiento Persistente (localStorage + Respaldo JSON)")]
        Semilla["Instantánea Precargada (datos_iniciales_codethics.js)"]
    end

    UI --> JSONAnim
    UI --> Auditor
    UI -->|"Con Internet"| PostgREST
    UI -->|"Refresco Docente / Ayuda (!)"| EdgeFn
    PostgREST --> DB
    EdgeFn --> Gemini

    UI -.->|"Sin Internet (file://)"| Interceptor
    Interceptor -.-> LocalDB
    Semilla -.-> LocalDB
```

---

## 3. Estructura Modular del Proyecto en Carpetas

El repositorio en [TesisCompAprende](file:///c:/Users/Usuario/Desktop/TesisCompAprende) está dividido en **4 directorios numerados** según su responsabilidad técnica:

1. **`01_Plataforma_Web_Online/`**: Proyecto fuente Vite + React conectado a Supabase y desplegado en Vercel ([index.html](file:///c:/Users/Usuario/Desktop/TesisCompAprende/01_Plataforma_Web_Online/index.html), [package.json](file:///c:/Users/Usuario/Desktop/TesisCompAprende/01_Plataforma_Web_Online/package.json), [App.tsx](file:///c:/Users/Usuario/Desktop/TesisCompAprende/01_Plataforma_Web_Online/src/App.tsx)).
2. **`02_Version_Local_Sin_Internet/`**: Edición autónoma que se ejecuta sin conexión ni Node.js ([Codethics_Sin_Internet.html](file:///c:/Users/Usuario/Desktop/TesisCompAprende/02_Version_Local_Sin_Internet/Codethics_Sin_Internet.html), librerías locales de Bulma y Driver.js, semilla SQL exportada y motor `localStorage`).
3. **`03_Base_de_Datos_SQL/`**: Scripts DDL y migraciones secuenciales de PostgreSQL ([01_esquema_tablas_base.sql](file:///c:/Users/Usuario/Desktop/TesisCompAprende/03_Base_de_Datos_SQL/01_esquema_tablas_base.sql), [02_migracion_roles_rachas_avisos_foro.sql](file:///c:/Users/Usuario/Desktop/TesisCompAprende/03_Base_de_Datos_SQL/02_migracion_roles_rachas_avisos_foro.sql), [03_migracion_unicidad_correo_y_cedula.sql](file:///c:/Users/Usuario/Desktop/TesisCompAprende/03_Base_de_Datos_SQL/03_migracion_unicidad_correo_y_cedula.sql)).
4. **`04_Documentacion_y_Diagramas_Tesis/`**: Diagramas técnicos de Base de Datos, Casos de Uso UML, Flujo Operativo, presentación PowerPoint y este documento técnico.

---

## 4. Modelo de Base de Datos Relacional y Reglas de Integridad

El esquema en **PostgreSQL (Supabase)** combina columnas relacionales tipadas con estructuras `JSONB` para almacenar el historial gamificado por estudiante sin perder atomicidad.

```mermaid
erDiagram
    COMPAPRENDE_USUARIOS {
        bigint id PK
        text nombre
        text cedula UK
        text correo UK
        text clave
        text rol "usuario | docente | admin"
        integer puntos
        text aportes
        integer racha_dias
        integer mejor_racha
        date ultima_fecha_racha
        jsonb quests_resueltas
        jsonb ejemplos_resueltos
        timestamptz created_at
    }

    COMPAPRENDE_AVISOS {
        bigint id PK
        text titulo
        text contenido
        text importancia "informativo | importante | evaluacion"
        text autor_nombre
        text autor_correo
        boolean activo
        timestamptz created_at
    }

    COMPAPRENDE_TEMATICAS_FORO {
        text id PK
        text numero
        text titulo
        text descripcion
        text creado_por
        integer orden
        timestamptz created_at
    }

    COMPAPRENDE_FORO {
        text id PK
        text tematica FK
        text autor
        text autor_correo
        text rol
        text hora
        text mensaje
        text codigo
        text nota_administrada
        jsonb respuestas
        timestamptz created_at
    }

    COMPAPRENDE_USUARIOS ||--o{ COMPAPRENDE_AVISOS : "publica (docente/admin)"
    COMPAPRENDE_TEMATICAS_FORO ||--o{ COMPAPRENDE_FORO : "agrupa mensajes"
    COMPAPRENDE_USUARIOS ||--o{ COMPAPRENDE_FORO : "participa"
```

### Índices Únicos Funcionales Anti-Duplicados
Para impedir que existan dos cuentas con el mismo correo o la misma cédula aunque varíen mayúsculas, puntos o prefijos (`V-29.412.880` vs `29412880`), la base de datos aplica dos índices funcionales en PostgreSQL además de la validación reactiva en vivo en el formulario:
- `compaprende_usuarios_correo_lower_uk`: `UNIQUE (lower(btrim(correo)))`
- `compaprende_usuarios_cedula_digitos_uk`: `UNIQUE ((regexp_replace(cedula, '[^0-9]', '', 'g')))`

---

## 5. Control de Acceso Basado en Roles (RBAC — 3 Niveles)

El sistema implementa tres perfiles estrictamente diferenciados mediante el atributo `rol` en `compaprende_usuarios`:

1. **Estudiante / Usuario (`rol = 'usuario'`)**:
   - **Asignación automática y obligatoria** en el formulario público de registro (el estudiante no puede elegir otro rol al registrarse).
   - Acceso a resolución de Ejemplos (`+50 PTS`), Quests (`+150 PTS`), Leaderboard, Racha Diaria, Auditor Estático de Dart, Lista de Verificación Pre-Entrega, Noticias verificadas y participación en el Foro Chat.
   - **Restricciones**: no tiene acceso al botón de refresco global con IA ni a la edición de avisos, temáticas o tablas de base de datos.
2. **Docente (`rol = 'docente'`)**:
   - Se asigna directamente en base de datos (cuenta institucional precargada: **Prof. Flavio** — `flavio@unimar.edu.ve`).
   - **Funciones exclusivas**:
     - Publicar, editar y quitar comunicados en la **Cartelera Oficial de Avisos** en la Página Principal (visibles para todos los estudiantes).
     - Agregar nuevas **Temáticas de Discusión** en el Foro Chat, editarlas o quitar las personalizadas.
     - Ejecutar el botón **«Refrescar con IA para todos los estudiantes»**, que sincroniza simultáneamente el mismo lote verificado de Quests, Noticias y Ejemplos para toda la sección.
3. **Administrador (`rol = 'admin'`)**:
   - Cuenta institucional: `admin@unimar.edu.ve`.
   - Posee todos los permisos docentes más el módulo exclusivo **`BASE DE DATOS (ADMIN)`** (`PanelAdminBaseDatos`), que permite inspeccionar, filtrar, insertar (`POST`), editar (`PATCH`, incluyendo columnas `JSONB`) y eliminar (`DELETE`) registros en cualquiera de las tablas del sistema en tiempo real.

---

## 6. Mecanismos Pedagógicos, Gamificación y Seguridad Académica

### 6.1. Sistema de Rachas Diarias Sincronizado (`sincronizarRachaUsuarioEnBD`)
- En cada inicio de sesión se calcula la fecha local (`America/Caracas`, formato `YYYY-MM-DD`) y se compara con `ultima_fecha_racha`:
  - **Mismo día**: conserva `racha_dias` actual sin inflar el contador.
  - **Día consecutivo exacto (`ayer`)**: incrementa `racha_dias + 1` y actualiza `mejor_racha = GREATEST(mejor_racha, nueva_racha)`.
  - **Día saltado**: reinicia `racha_dias = 1` preservando el récord histórico `mejor_racha`.

### 6.2. Mecanismo Anti-Trampa con Confirmación Explícita («RESPONDER»)
- Tanto en la **Pregunta Orientadora de Ejemplos** (2 opciones) como en las **Quests Prácticas** (3 opciones `A/B/C` barajadas), hacer clic sobre una opción únicamente actualiza un **estado borrador temporal** (`seleccionBorradorGuia` / `seleccionBorradorQuests`) sin revelar la respuesta ni sumar puntos.
- Recién al pulsar el botón **`RESPONDER`**:
  1. Se bloquean definitivamente las opciones de esa pregunta (`disabled`).
  2. Se evalúa la exactitud y, si es correcta, se acreditan los puntos (`+150 PTS` por Quest; `+50 PTS` al validar el constructor de bloques en Ejemplos) persistiendo de inmediato en `compaprende_usuarios` (`puntos`, `aportes`, `quests_resueltas`, `ejemplos_resueltos`).

### 6.3. Auditor Estático de Código Flutter / Dart y Botón Contextual (`!`)
- **Auditor Estático Local**: analiza mediante expresiones regulares estructurales fragmentos pegados por el estudiante para detectar malas prácticas típicas de código generado por IA sin supervisión:
  1. Abuso del operador *null-assertion* (`!`) propenso a `Null check operator used on a null value`.
  2. Invocación de `setState()` dentro de `build()` (bucle infinito de renderizado).
  3. Uso de `TextEditingController` sin liberación en `dispose()` (fuga de memoria).
  4. Uso de `BuildContext` tras `await` sin verificar `if (!mounted) return;`.
  5. Concatenación directa de variables en sentencias SQL (`rawQuery`) en lugar de consultas parametrizadas con `?` y `whereArgs`.
- **Botón Contextual `!` (`BotonAyudaIA`)**: presente exclusivamente en los apartados de **Ejemplos** y **Quests**, identifica hasta 3 términos técnicos de Flutter/Dart presentes en la tarjeta y muestra una definición breve y directa (apoyado por caché en memoria `CACHE_AYUDA_IA` y glosario local).

### 6.4. Calibración y Verificación de Contenidos IA (Cero Datos Inventados)
- El motor de rotación diaria (ciclo automático de las `08:00 AM` o refresco manual del docente) sincroniza un único estado global en la fila `id = 'sistema_ciclo_diario_8am'` para garantizar que **todos los estudiantes vean exactamente las mismas Quests, Noticias y Ejemplos**.
- Todos los casos técnicos incluyen enlace verificable (`urlVerificacion` / `urlFuente`) hacia documentación primaria oficial (`docs.flutter.dev`, `api.flutter.dev`, `dart.dev`, `sqlite.org` o boletines CVE/GHSA de `github.com/advisories`), descartando enlaces sintéticos o paquetes inexistentes (*slopsquatting*).

---

## 7. Diseño Visual Responsivo (Bulma CSS 1.0) y Coreografía JSON

- **Sistema de Diseño**: construido sobre **Bulma CSS 1.0.2** combinado con variables CSS personalizadas (`--codethics-navy`, `--codethics-royal`, `--codethics-sky`), tarjetas con bordes suaves, cabecera con efecto *glassmorphism* (`backdrop-filter: blur(12px)`), soporte completo para **Modo Claro** y **Modo Noche**, y reglas responsivas anti-desbordamiento (`min-width: 0`, `max-width: 100%`, `overflow-wrap: anywhere`) para móviles, tablets y monitores de escritorio.
- **Transiciones JSON (`TRANSICIONES_APARTADOS_JSON`)**: cada módulo tiene un índice posicional (`orden: 0..5`). Al cambiar de pestaña, `cambiarSeccionConTransicion` calcula automáticamente el vector direccional (deslizamiento desde la derecha o desde la izquierda), activa la barra superior luminosa de progreso (`.codethics-barra-transicion`) y ejecuta una entrada escalonada en cascada (`.codethics-cascada`) sobre las tarjetas hijas.
- **Tour Guiado (`Driver.js`)**: accesible desde el menú de ajustes (`⚙️`), recorre de forma interactiva los componentes clave de la interfaz iluminando cada elemento real en pantalla.

---

## 8. Funcionamiento del Modo Local Sin Internet (`02_Version_Local_Sin_Internet`)

Para garantizar operatividad total en aulas o defensas sin conectividad Wi-Fi ni entornos de desarrollo instalados:

1. **Cero Dependencias de Red**: [Codethics_Sin_Internet.html](file:///c:/Users/Usuario/Desktop/TesisCompAprende/02_Version_Local_Sin_Internet/Codethics_Sin_Internet.html) carga localmente `bulma.min.css`, `driver.css`, `driver.js.iife.js`, logotipos y el paquete compilado de React en formato clásico ejecutable directamente sobre protocolo `file:///`.
2. **Emulador REST Transaccional ([motor_supabase_offline.js](file:///c:/Users/Usuario/Desktop/TesisCompAprende/02_Version_Local_Sin_Internet/base_de_datos_local/motor_supabase_offline.js))**:
   - Intercepta `window.fetch` hacia el dominio de Supabase y traduce en memoria las operaciones `GET`, `POST` (incluyendo *upserts* con `on_conflict`), `PATCH` y `DELETE`, así como filtros `eq`, `neq`, `ilike`, `order` y `limit`.
   - Replica exactamente las restricciones de unicidad de correo y cédula (devolviendo código HTTP `409` ante duplicados) y persiste todos los cambios en `localStorage` (`codethics_unimar_bd_local_v1`).
   - Incorpora un widget flotante inferior derecho para **exportar respaldo `.json`** o **restaurar la semilla original** con un clic.
