# Codethics — Programa con IA y criterio propio (UNIMAR)

Plataforma educativa interactiva desarrollada para la cátedra **Programación III (Flutter y Bases de Datos Básicas)** de la Escuela de Ingeniería de Sistemas en la **Universidad de Margarita (UNIMAR)**.

Su objetivo es fomentar el uso ético, crítico y verificado de la Inteligencia Artificial en programación mediante casos prácticos auditados en **Dart / Flutter**, misiones diarias (**Quests**), boletín de noticias técnicas reales, **sistema de rachas diarias**, **Leaderboard** y **Foro Chat** supervisado por el docente.

---

## Estructura del Repositorio (Organizado por Carpetas)

El proyecto está dividido en **4 carpetas numeradas e independientes** para facilitar al máximo su revisión, despliegue o uso sin conexión:

```text
Codethics-UNIMAR/
├── Abrir_Codethics_Sin_Internet.bat          # Acceso directo: abre la versión sin internet con doble clic
├── README.md                                 # Guía general del proyecto
│
├── 01_Plataforma_Web_Online/                 # Código fuente web conectado a Supabase + Gemini API (Vercel)
│   ├── LEEME_ONLINE.md                       # Instrucciones detalladas de la versión en línea
│   ├── package.json                          # Dependencias de React 18 y Vite
│   ├── index.html                            # Plantilla principal con Bulma CSS 1.0 y Driver.js
│   ├── public/                               # Logotipo e ícono oficial de Codethics
│   └── src/
│       ├── main.jsx                          # Punto de montaje de React
│       └── App.tsx                           # Aplicación completa (Roles, Rachas, Quests, Ejemplos, Foro, Admin BD)
│
├── 02_Version_Local_Sin_Internet/            # Versión 100% autónoma que corre SIN INTERNET y SIN Node.js
│   ├── LEEME_SIN_INTERNET.md                 # Manual de uso local, respaldo y restauración
│   ├── Iniciar_Codethics_Sin_Internet.bat    # Ejecutable por doble clic para Windows
│   ├── Codethics_Sin_Internet.html           # Archivo HTML principal offline
│   ├── assets/                               # Logos locales de Codethics
│   ├── librerias_locales/                    # Bulma CSS 1.0.2 y Driver.js 1.3.1 descargados localmente
│   ├── base_de_datos_local/                  # Motor localStorage que emula PostgreSQL/Supabase sin red
│   └── app/                                  # Paquete precompilado de Codethics listo para abrir en navegador
│
├── 03_Base_de_Datos_SQL/                     # Scripts SQL ordenados de la base de datos en PostgreSQL / Supabase
│   ├── LEEME_BASE_DE_DATOS.md                # Explicación de tablas, relaciones, roles e índices únicos
│   ├── 01_esquema_tablas_base.sql            # Creación de tablas principales
│   ├── 02_migracion_roles_rachas_avisos_foro.sql # Sistema de 3 roles, rachas, avisos docentes y temáticas
│   └── 03_migracion_unicidad_correo_y_cedula.sql # Restricciones únicas estrictas de correo y cédula
│
└── 04_Documentacion_y_Diagramas_Tesis/       # Material visual y presentación de defensa de grado
    ├── LEEME_DOCUMENTACION.md                # Descripción de cada diagrama técnico
    ├── Diagrama_Base_Datos_Codethics.png     # Modelo Entidad-Relación de las tablas del sistema
    ├── Diagrama_Casos_Uso_Codethics.png      # Diagrama UML de Casos de Uso (Estudiante, Docente, Admin)
    ├── Diagrama_Flujo_Codethics.png          # Diagrama de Flujo en 3 fases operativas
    └── Presentacion_Codethics_UNIMAR.pptx    # Diapositivas actualizadas con la identidad Codethics
```

---

## Cómo Ejecutar sin Internet (En 1 Clic)

No necesitas conexión a internet ni instalar Node.js:

1. Haz doble clic sobre **`Abrir_Codethics_Sin_Internet.bat`** (en la raíz) o entra en [`02_Version_Local_Sin_Internet/`](./02_Version_Local_Sin_Internet/) y abre **`Codethics_Sin_Internet.html`** en Chrome, Edge, Brave o Firefox.
2. Todos los estilos (**Bulma CSS 1.0**), recorridos interactivos (**Driver.js**), imágenes y datos están almacenados localmente.
3. Los registros nuevos, puntajes, rachas, avisos del docente y mensajes del foro se guardan automáticamente en la memoria persistente del navegador (`localStorage`), e incluye un botón en la esquina inferior derecha para **exportar respaldo JSON** o **restaurar los datos originales**.

---

## Cuentas de Prueba Precargadas (Online y Offline)

| Rol en el Sistema | Correo de Acceso | Contraseña | Permisos Principales |
| :--- | :--- | :--- | :--- |
| **Docente** (`docente`) | `flavio@unimar.edu.ve` | `12345678` | Publicar/editar/quitar avisos en Inicio, crear/editar/quitar temáticas del Foro y botón global **Refrescar con IA para Todos**. |
| **Administrador** (`admin`) | `admin@unimar.edu.ve` | `12345678` | Todas las funciones docentes + pestaña exclusiva **BASE DE DATOS (ADMIN)** para crear, editar o eliminar registros de cualquier tabla. |
| **Estudiante** (`usuario`) | `f.beltran.6649@gmail.com` | `31216649` | Resolver Ejemplos (+50 PTS), Quests (+150 PTS), sumar racha diaria, consultar Noticias, usar el Auditor Dart y participar en el Foro. |

*(Cualquier persona que se registre desde el formulario público recibe automáticamente el rol de **Estudiante (`usuario`)**, validando que no se repita ni el correo electrónico ni el número de cédula).*

---

## Despliegue en Línea (Producción)

- **URL Principal Codethics**: https://codethics-unimar.vercel.app
- **URL Alterna**: https://compaprende-unimar.vercel.app

---

**Autor:** Fernando Beltrán  
**Institución:** Universidad de Margarita (UNIMAR) — Ingeniería de Sistemas (2026)
