-- Canales de marketing · 007 · Correos corregidos (PROPUESTA, 15/12/2026). NO se ha corrido.
-- Proyecto Supabase: «Dashboard Canales de marketing» (NO es Cumplimiento de Clientes). Lo corre Keily, a mano, en el
-- SQL Editor de ese proyecto, DESPUÉS del 006 (mkt_avisos_ejecutivos). No lleva llaves ni datos.
--
-- La corrección se DETECTA leyendo el Store (Cumplimiento, SOLO LECTURA: contactos + historial). Estas tablas solo
-- guardan lo que el dashboard necesita recordar:
--  1. mkt_avisos_ejecutivos.tipo: distinguir aviso, recordatorio (24 h) y resumen diario a Marketing.
--  2. mkt_correos_corregidos: una fila por correo corregido, con sus fechas (corregido, confirmado, volvió a rebotar)
--     y si ya entró en el resumen diario. Así la fecha no se pierde aunque el Store cambie el contacto otra vez.
-- El servidor solo INSERTA y ACTUALIZA filas de mkt_correos_corregidos; nunca borra.

-- 1) Tipo de envío en el registro de avisos (aviso | recordatorio | resumen). El resumen va a Marketing: ejecutivo = 'Marketing'.
alter table public.mkt_avisos_ejecutivos
  add column if not exists tipo text not null default 'aviso' check (tipo in ('aviso', 'recordatorio', 'resumen'));

-- 2) Correos corregidos (uno por correo viejo + contacto).
create table if not exists public.mkt_correos_corregidos (
  id                  bigint generated always as identity primary key,
  correo_viejo        text not null,                 -- el que rebotaba (minúsculas)
  correo_nuevo        text,                          -- el que quedó en el Store (vacío = se quitó el correo)
  pais                text not null,
  cliente_codigo      text not null,
  cliente             text,
  cargo               text not null check (cargo in ('GG', 'GF', 'GO')),
  ejecutivo           text,                          -- con el reemplazo de ejecutivos aplicado
  corregido_en        timestamptz not null,          -- fecha del cambio según el historial del Store
  corregido_por       text,                          -- autor del cambio según el Store
  detectado_en        timestamptz not null default now(),
  confirmado_en       timestamptz,                   -- primera entrega del correo nuevo en una campaña posterior
  campana_confirmacion bigint,
  volvio_a_rebotar_en timestamptz,                   -- el correo nuevo rebotó: vuelve a «Pendiente»
  en_resumen_en       timestamptz,                   -- cuándo entró en el resumen diario a Marketing
  unique (correo_viejo, pais, cliente_codigo, cargo)
);
create index if not exists mkt_correos_corregidos_fecha on public.mkt_correos_corregidos (corregido_en desc);

-- Candado: nadie de afuera lee ni escribe; solo el servidor (llave secreta).
alter table public.mkt_correos_corregidos enable row level security;
revoke all on public.mkt_correos_corregidos from anon, authenticated;
grant select, insert, update on public.mkt_correos_corregidos to service_role;

-- Comprobación
select relname, relrowsecurity from pg_class where relname in ('mkt_avisos_ejecutivos', 'mkt_correos_corregidos');
select table_name, column_name, data_type
  from information_schema.columns
 where table_schema = 'public' and table_name in ('mkt_avisos_ejecutivos', 'mkt_correos_corregidos')
 order by table_name, ordinal_position;
