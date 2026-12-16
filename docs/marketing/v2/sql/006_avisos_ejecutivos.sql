-- Canales de marketing · 006 · Registro de avisos a ejecutivos («Correos por corregir» → «Enviar aviso»).
-- Proyecto Supabase: «Dashboard Canales de marketing» (NO es Cumplimiento de Clientes). Lo corre Keily, a mano,
-- en el SQL Editor de ese proyecto, cuando decida. NO se ha corrido. No lleva llaves ni datos.
-- Documentación: docs/marketing/v2/MAILING.md (avisos a ejecutivos) y DECISIONES.md (15/12/2026).
--
-- Para qué sirve:
--  - Guardar cada envío (quién lo mandó, a quién fue de verdad, qué correos incluía, en qué modo y cómo salió).
--  - No repetir el aviso del mismo correo al mismo ejecutivo antes de N días (MAILING_AVISOS_DIAS_SIN_REPETIR).
--  - Mientras esta tabla NO exista, el modo «activo» no envía nada (el modo «prueba» sí puede, sin registro).
--
-- El servidor solo INSERTA filas y las LEE; nunca cambia ni borra.

create table if not exists public.mkt_avisos_ejecutivos (
  id               bigint generated always as identity primary key,
  creado_en        timestamptz not null default now(),
  ejecutivo        text not null,                      -- nombre del ejecutivo (ya con el reemplazo aplicado)
  correo_ejecutivo text,                               -- correo del ejecutivo según la cartera (o el reemplazo)
  destinatario     text,                               -- a quién se envió DE VERDAD (en «prueba», el correo de prueba)
  cc               text,                               -- copia (Marketing)
  modo             text not null check (modo in ('prueba', 'activo')),
  origen           text not null default 'manual' check (origen in ('manual', 'programado')),
  enviado_por      text,                               -- nombre dado con la clave de Marketing, o «automático»
  correos          text[] not null default '{}',       -- correos de clientes incluidos en el aviso
  cantidad         integer not null default 0,
  asunto           text,
  resultado        text not null check (resultado in ('enviado', 'error', 'omitido')),
  error            text,                               -- mensaje corto, sin llaves ni datos privados
  id_mensaje       text                                -- número que devuelve Brevo (SMTP)
);
create index if not exists mkt_avisos_ejecutivos_buscar on public.mkt_avisos_ejecutivos (ejecutivo, creado_en desc);

-- Candado: nadie de afuera lee ni escribe; solo el servidor (llave secreta). Solo leer e insertar.
alter table public.mkt_avisos_ejecutivos enable row level security;
revoke all on public.mkt_avisos_ejecutivos from anon, authenticated;
grant select, insert on public.mkt_avisos_ejecutivos to service_role;

-- Comprobación: debe mostrar la tabla con relrowsecurity = true y sus 15 columnas.
select relname, relrowsecurity from pg_class where relname = 'mkt_avisos_ejecutivos';
select column_name, data_type, is_nullable
  from information_schema.columns
 where table_schema = 'public' and table_name = 'mkt_avisos_ejecutivos'
 order by ordinal_position;
