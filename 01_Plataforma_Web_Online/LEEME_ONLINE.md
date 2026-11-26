# 01 — Plataforma Web Online (Vite + React 18 + Bulma 1.0 + Supabase)

Esta carpeta contiene el código fuente completo de la versión en línea de **Codethics**, conectada en tiempo real a **PostgreSQL (Supabase)** y al agente verificador de **Gemini API**, desplegada en Vercel.

## Archivos de esta Carpeta

- `package.json`: Configuración del proyecto Vite y dependencias (`react`, `react-dom`, `vite`, `@vitejs/plugin-react`).
- `index.html`: Cabecera HTML que carga **Bulma CSS 1.0.2**, **Driver.js 1.3.1** y define las animaciones declarativas de cambio de pestaña.
- `public/logo-codethics.png` y `public/favicon-codethics.png`: Identidad gráfica oficial de Codethics.
- `src/main.jsx`: Punto de entrada que monta el componente raíz `<App />`.
- `src/App.tsx`: Código fuente integral de la aplicación, organizado internamente por secciones comentadas:
  1. **Diccionario básico y botón contextual (`!`)** exclusivo para Ejemplos y Quests.
  2. **Banco verificado de Ejemplos, Quests y Noticias** basado en documentación oficial de Flutter, Dart y SQLite.
  3. **Configuración de transiciones (`TRANSICIONES_APARTADOS_JSON`)** y normalizadores de unicidad de correo y cédula.
  4. **Gestor Completo de Base de Datos (`PanelAdminBaseDatos`)** para el rol `admin`.
  5. **Lógica de Autenticación, Rachas Diarias, Avisos del Docente y Temáticas del Foro**.
  6. **Interfaz visual con Bulma CSS 1.0** (Modo Claro / Modo Noche) y **Tour Guiado con Driver.js**.

## Comandos para Desarrollo (Con Node.js 18+)

```bash
npm install
npm run dev
```

Para generar la compilación optimizada de producción:

```bash
npm run build
```
