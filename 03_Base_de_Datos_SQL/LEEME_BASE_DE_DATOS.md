# 03 — Base de Datos SQL (PostgreSQL / Supabase)

Esta carpeta contiene los scripts SQL ordenados cronológicamente para reproducir exactamente el esquema relacional de **Codethics** en cualquier instancia de **PostgreSQL 15+** o proyecto de **Supabase**.

## Orden de Ejecución

1. **`01_esquema_tablas_base.sql`**: Crea las tablas base de usuarios (`compaprende_usuarios`), foro (`compaprende_foro`), respuestas (`compaprende_respuestas`), noticias (`compaprende_noticias`), quests (`compaprende_quests`) y ejemplos (`compaprende_ejemplos`).
2. **`02_migracion_roles_rachas_avisos_foro.sql`**:
   - Agrega el sistema de **3 roles** (`'usuario'`, `'docente'`, `'admin'`) con asignación automática `'usuario'` al registrarse.
   - Incorpora las columnas del **sistema de rachas diarias** (`racha_dias`, `mejor_racha`, `ultima_fecha_racha`).
   - Crea las tablas `compaprende_avisos` (cartelera docente en Página Principal) y `compaprende_tematicas_foro` (temáticas administrables del Foro Chat).
   - Inserta las cuentas institucionales precargadas del docente **Flavio** (`flavio@unimar.edu.ve`) y del **Administrador** (`admin@unimar.edu.ve`).
3. **`03_migracion_unicidad_correo_y_cedula.sql`**:
   - Crea índices únicos funcionales sobre el correo normalizado (`lower(btrim(correo))`) y los dígitos numéricos de la cédula (`regexp_replace(cedula, '[^0-9]', '', 'g')`) para impedir cuentas duplicadas bajo cualquier formato.
