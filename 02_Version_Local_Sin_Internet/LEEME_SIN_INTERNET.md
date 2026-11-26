# 02 — Versión Local Sin Internet (100% Autónoma)

Esta carpeta contiene una edición autocontenida de **Codethics** diseñada para funcionar **sin conexión a internet** y **sin necesidad de instalar Node.js, servidores ni motores externos** (ideal para defensas académicas, laboratorios sin Wi-Fi o demostraciones portátiles en pendrive).

## Cómo Abrirlo

1. Haz doble clic en **`Iniciar_Codethics_Sin_Internet.bat`** (en Windows) o abre directamente **`Codethics_Sin_Internet.html`** en cualquier navegador moderno (Chrome, Edge, Brave, Firefox).
2. No realiza ninguna petición a servidores externos: todas las hojas de estilo, librerías, imágenes y datos cargan desde esta misma carpeta.

## Estructura Interna

- `Codethics_Sin_Internet.html`: Página principal sin enlaces CDN externos.
- `librerias_locales/`:
  - `bulma.min.css`: Framework visual **Bulma CSS 1.0.2** completo.
  - `driver.css` y `driver.js.iife.js`: Motor de tours interactivos y foco animado **Driver.js 1.3.1**.
- `base_de_datos_local/`:
  - `datos_iniciales_codethics.js`: Instantánea real exportada desde Supabase con estudiantes, docente (`flavio@unimar.edu.ve` / `12345678`), administrador (`admin@unimar.edu.ve` / `12345678`), foro, temáticas, quests, noticias y ejemplos.
  - `motor_supabase_offline.js`: Emulador local de PostgreSQL/PostgREST sobre `localStorage`. Valida correos y cédulas únicas, persiste puntos y rachas, guarda avisos y temáticas del docente, y ofrece un botón flotante en la esquina inferior derecha para **exportar respaldo `.json`** o **restaurar los datos originales**.
- `assets/`: Logotipo oficial e ícono de Codethics.
- `app/codethics_bundle_offline.js`: Aplicación React 18 precompilada lista para ejecutarse directamente desde el navegador.
