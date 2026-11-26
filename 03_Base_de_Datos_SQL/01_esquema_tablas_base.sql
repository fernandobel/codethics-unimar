-- ============================================================================
-- COMPAPRENDE UNIMAR - SINCRONIZACIÓN AUTOMÁTICA DE TODAS LAS TABLAS EN SUPABASE
-- (Ya aplicado directamente en el proyecto Supabase: sqdsjmhyajuvllgpsucr)
-- ============================================================================

-- 1. TABLAS COMPAPRENDE ADICIONALES
create table if not exists public.compaprende_respuestas (
  id                 text primary key,
  comentario_id      text not null,
  tematica           text,
  comentario_autor   text,
  comentario_mensaje text,
  autor              text,
  texto              text,
  codigo             text default '',
  hora               text,
  created_at         timestamptz default now()
);
create index if not exists idx_compaprende_respuestas_comentario
  on public.compaprende_respuestas (comentario_id);

create table if not exists public.compaprende_noticias (
  id             text primary key,
  categoria      text,
  titulo         text,
  resumen        text,
  recomendacion  text,
  origen         text,
  fecha_hora     text,
  actualizado_en timestamptz default now()
);

create table if not exists public.compaprende_quests (
  id             text primary key,
  orden          int,
  nivel          text,
  titulo         text,
  escenario      text,
  pregunta       text,
  pista          text,
  explicacion    text,
  puntos         int default 150,
  contenido      jsonb,
  ciclo_id       text,
  actualizado_en timestamptz default now()
);

create table if not exists public.compaprende_ejemplos (
  id             text primary key,
  orden          int,
  unidad         text,
  titulo         text,
  contexto       text,
  contenido      jsonb,
  ciclo_id       text,
  actualizado_en timestamptz default now()
);

-- 2. POLÍTICAS RLS Y PERMISOS ABIERTOS PARA TODAS LAS TABLAS
alter table public.compaprende_respuestas enable row level security;
alter table public.compaprende_noticias   enable row level security;
alter table public.compaprende_quests     enable row level security;
alter table public.compaprende_ejemplos   enable row level security;

grant all on
  public.compaprende_respuestas,
  public.compaprende_noticias,
  public.compaprende_quests,
  public.compaprende_ejemplos,
  public.foro_mensajes,
  public.foro_respuestas,
  public.noticias_ia,
  public.usuarios
to anon, authenticated;

-- 3. TRIGGER DE SINCRONIZACIÓN DE USUARIOS (compaprende_usuarios -> usuarios)
create or replace function public.compaprende_sync_usuarios()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.usuarios (nombre, cedula, correo, clave, materia, puntos_eticos, ejemplos_resueltos, quests_resueltas, creado_en)
  values (
    new.nombre,
    new.cedula,
    new.correo,
    new.clave,
    coalesce(new.materia, 'Programación III (Flutter y BD Básica)'),
    coalesce(new.puntos, 0),
    coalesce(new.ejemplos_resueltos, '{}'::jsonb),
    coalesce(new.quests_resueltas, '{}'::jsonb),
    coalesce(new.created_at, now())
  )
  on conflict (correo) do update set
    nombre = excluded.nombre,
    cedula = excluded.cedula,
    clave = excluded.clave,
    materia = excluded.materia,
    puntos_eticos = excluded.puntos_eticos,
    ejemplos_resueltos = excluded.ejemplos_resueltos,
    quests_resueltas = excluded.quests_resueltas;
  return new;
end;
$$;

-- 4. TRIGGER DE SINCRONIZACIÓN DE FORO, RESPUESTAS, NOTICIAS, QUESTS Y EJEMPLOS
create or replace function public.compaprende_sync_tablas()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  estado jsonb;
  msg_num_id bigint;
  noticia_num_id bigint;
begin
  if new.id = 'sistema_ciclo_diario_8am' then
    if jsonb_typeof(new.respuestas) = 'array' then
      estado := new.respuestas -> 0;
    end if;
    if estado is not null then
      if jsonb_typeof(estado -> 'questsActivas') = 'array' and jsonb_array_length(estado -> 'questsActivas') > 0 then
        insert into public.compaprende_quests (id, orden, nivel, titulo, escenario, pregunta, pista, explicacion, puntos, contenido, ciclo_id, actualizado_en)
        select item ->> 'id', (ord - 1)::int, item ->> 'nivel', item ->> 'titulo', item ->> 'escenario', item ->> 'pregunta', item ->> 'pista', item ->> 'explicacion', coalesce((item ->> 'puntos')::int, 150), item, estado ->> 'cicloId', now()
        from jsonb_array_elements(estado -> 'questsActivas') with ordinality as t(item, ord)
        on conflict (id) do update set
          orden = excluded.orden, nivel = excluded.nivel, titulo = excluded.titulo,
          escenario = excluded.escenario, pregunta = excluded.pregunta, pista = excluded.pista,
          explicacion = excluded.explicacion, puntos = excluded.puntos,
          contenido = excluded.contenido, ciclo_id = excluded.ciclo_id, actualizado_en = now();
      end if;

      if jsonb_typeof(estado -> 'ejemplosActivos') = 'array' and jsonb_array_length(estado -> 'ejemplosActivos') > 0 then
        insert into public.compaprende_ejemplos (id, orden, unidad, titulo, contexto, contenido, ciclo_id, actualizado_en)
        select item ->> 'id', (ord - 1)::int, item ->> 'unidad', item ->> 'titulo', item ->> 'contexto', item, estado ->> 'cicloId', now()
        from jsonb_array_elements(estado -> 'ejemplosActivos') with ordinality as t(item, ord)
        on conflict (id) do update set
          orden = excluded.orden, unidad = excluded.unidad, titulo = excluded.titulo,
          contexto = excluded.contexto, contenido = excluded.contenido,
          ciclo_id = excluded.ciclo_id, actualizado_en = now();
      end if;
    end if;
    return new;
  end if;

  if new.tematica = 'noticias_24h' then
    insert into public.compaprende_noticias (id, categoria, titulo, resumen, recomendacion, origen, fecha_hora, actualizado_en)
    values (new.id, new.rol, new.mensaje, new.codigo, new.nota_administrada, new.autor, new.hora, now())
    on conflict (id) do update set
      categoria = excluded.categoria, titulo = excluded.titulo, resumen = excluded.resumen,
      recomendacion = excluded.recomendacion, origen = excluded.origen,
      fecha_hora = excluded.fecha_hora, actualizado_en = now();

    noticia_num_id := coalesce(nullif(regexp_replace(new.id, '\D', '', 'g'), '')::bigint, (abs(hashtext(new.id)) % 1000000)::bigint);
    insert into public.noticias_ia (id, categoria, titulo, resumen, recomendacion, fecha_texto, origen, creado_en)
    values (
      noticia_num_id,
      coalesce(new.rol, 'IA en Entornos de Programación'),
      coalesce(new.mensaje, 'Noticia IA'),
      coalesce(new.codigo, ''),
      coalesce(new.nota_administrada, ''),
      coalesce(new.hora, 'Ciclo 08:00 AM'),
      coalesce(new.autor, 'Gemini API 24h'),
      coalesce(new.created_at, now())
    )
    on conflict (id) do update set
      categoria = excluded.categoria,
      titulo = excluded.titulo,
      resumen = excluded.resumen,
      recomendacion = excluded.recomendacion,
      fecha_texto = excluded.fecha_texto,
      origen = excluded.origen;
    return new;
  end if;

  if new.tematica is not null and left(new.tematica, 2) <> '__' then
    msg_num_id := coalesce(nullif(regexp_replace(new.id, '\D', '', 'g'), '')::bigint, (abs(hashtext(new.id)))::bigint);

    insert into public.foro_mensajes (id, tematica_id, autor, correo_autor, rol, mensaje, codigo, nota_administrada, hora_texto, creado_en)
    values (
      msg_num_id,
      new.tematica,
      new.autor,
      coalesce(new.autor_correo, ''),
      coalesce(new.rol, 'Estudiante de Programación III'),
      new.mensaje,
      coalesce(new.codigo, ''),
      coalesce(new.nota_administrada, ''),
      coalesce(new.hora, 'Reciente'),
      coalesce(new.created_at, now())
    )
    on conflict (id) do update set
      tematica_id = excluded.tematica_id,
      autor = excluded.autor,
      correo_autor = excluded.correo_autor,
      rol = excluded.rol,
      mensaje = excluded.mensaje,
      codigo = excluded.codigo,
      nota_administrada = excluded.nota_administrada,
      hora_texto = excluded.hora_texto;

    if jsonb_typeof(new.respuestas) = 'array' and jsonb_array_length(new.respuestas) > 0 then
      insert into public.compaprende_respuestas (id, comentario_id, tematica, comentario_autor, comentario_mensaje, autor, texto, codigo, hora)
      select coalesce(item ->> 'id', new.id || '-r' || ord), new.id, new.tematica, new.autor, new.mensaje, item ->> 'autor', item ->> 'texto', coalesce(item ->> 'codigo', ''), item ->> 'hora'
      from jsonb_array_elements(new.respuestas) with ordinality as t(item, ord)
      on conflict (id) do update set
        comentario_id = excluded.comentario_id, tematica = excluded.tematica,
        comentario_autor = excluded.comentario_autor, comentario_mensaje = excluded.comentario_mensaje,
        autor = excluded.autor, texto = excluded.texto, codigo = excluded.codigo, hora = excluded.hora;

      insert into public.foro_respuestas (id, mensaje_id, autor, texto, codigo, hora_texto)
      select
        coalesce(nullif(regexp_replace(coalesce(item ->> 'id', ''), '\D', '', 'g'), '')::bigint, (msg_num_id * 100 + ord)::bigint),
        msg_num_id,
        coalesce(item ->> 'autor', 'Estudiante'),
        coalesce(item ->> 'texto', ''),
        coalesce(item ->> 'codigo', ''),
        coalesce(item ->> 'hora', 'Reciente')
      from jsonb_array_elements(new.respuestas) with ordinality as t(item, ord)
      on conflict (id) do update set
        mensaje_id = excluded.mensaje_id,
        autor = excluded.autor,
        texto = excluded.texto,
        codigo = excluded.codigo,
        hora_texto = excluded.hora_texto;
    end if;
  end if;
  return new;
end;
$$;
