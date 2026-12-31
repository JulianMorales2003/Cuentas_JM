-- Cuentas JM - Esquema Supabase con RLS estricto (solo usuarios autenticados: Wilo e Ingrid)
-- Ejecuta este script una sola vez en el SQL Editor de Supabase.

create table if not exists public.expenses (
  id text primary key,
  date date not null,
  person text not null check (person in ('WILO', 'INGRID')),
  scope text not null check (scope in ('casa', 'personal')),
  method text not null check (method in ('efectivo', 'debito', 'credito')),
  card_last4 text,
  category text not null,
  amount numeric not null,
  note text,
  formula text,
  warning text,
  source text not null default 'manual' check (source in ('excel', 'manual')),
  cell_ref text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cash_ins (
  id text primary key,
  date date not null,
  person text not null check (person in ('WILO', 'INGRID')),
  amount numeric not null,
  note text,
  label text,
  source text not null default 'manual' check (source in ('excel', 'manual')),
  created_at timestamptz not null default now()
);

create table if not exists public.savings_movements (
  id text primary key,
  account_name text not null default 'Cuenta Caja Social',
  date date,
  month_label text,
  income numeric not null default 0,
  withdrawal numeric not null default 0,
  balance numeric,
  concept text not null,
  note text,
  source_row integer,
  created_at timestamptz not null default now()
);

create table if not exists public.loans (
  id text primary key,
  group_name text not null,
  date date,
  amount numeric not null,
  concept text not null,
  note text,
  warning text,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id text primary key,
  scope text not null check (scope in ('casa', 'personal')),
  name text not null,
  icon text not null default '🏷️',
  created_at timestamptz not null default now(),
  unique (scope, name)
);

create table if not exists public.carryovers (
  id text primary key,
  year integer not null,
  section text not null,
  label text not null,
  amount numeric,
  note text,
  formula text,
  warning text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- Índices para consultas rápidas
create index if not exists idx_expenses_date on public.expenses (date desc);
create index if not exists idx_expenses_person_scope on public.expenses (person, scope);
create index if not exists idx_savings_date on public.savings_movements (date desc);

-- Activar Row Level Security (RLS) en todas las tablas
alter table public.expenses enable row level security;
alter table public.cash_ins enable row level security;
alter table public.savings_movements enable row level security;
alter table public.loans enable row level security;
alter table public.categories enable row level security;
alter table public.carryovers enable row level security;

-- Políticas: solo usuarios autenticados (Wilo e Ingrid; el registro público debe estar desactivado en Auth)
create policy "Solo autenticados - expenses" on public.expenses
  for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "Solo autenticados - cash_ins" on public.cash_ins
  for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "Solo autenticados - savings_movements" on public.savings_movements
  for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "Solo autenticados - loans" on public.loans
  for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "Solo autenticados - categories" on public.categories
  for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "Solo autenticados - carryovers" on public.carryovers
  for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

-- Habilitar sincronización en tiempo real entre Wilo e Ingrid
alter publication supabase_realtime add table public.expenses;
alter publication supabase_realtime add table public.cash_ins;
alter publication supabase_realtime add table public.savings_movements;
alter publication supabase_realtime add table public.loans;
alter publication supabase_realtime add table public.categories;
alter publication supabase_realtime add table public.carryovers;
