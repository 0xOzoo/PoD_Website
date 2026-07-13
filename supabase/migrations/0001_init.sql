-- ============================================================================
-- POD Car Posters — Schéma initial Supabase
-- À exécuter dans le SQL Editor de votre projet Supabase (ou via supabase db push)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Décors (fonds) proposés dans l'éditeur — gérés depuis l'admin
-- ---------------------------------------------------------------------------
create table if not exists public.backdrops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category text not null default 'Divers',
  image_url text not null,
  thumbnail_url text,
  sort_order int not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Designs de posters (JSONB) — créés par les visiteurs (guest-first, pas de compte)
-- ---------------------------------------------------------------------------
create table if not exists public.designs (
  id uuid primary key default gen_random_uuid(),
  design jsonb not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Paniers PayPal en attente de capture
-- ---------------------------------------------------------------------------
create table if not exists public.pending_checkouts (
  id uuid primary key default gen_random_uuid(),
  items jsonb not null,
  paypal_order_id text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Commandes
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  email text not null,
  customer_name text not null default '',
  shipping jsonb not null,
  status text not null default 'paid',
  payment_provider text not null,
  payment_id text not null unique,
  amount_total int not null,
  currency text not null default 'eur',
  printoclock_order_id text,
  tracking_number text,
  tracking_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  design_id uuid not null references public.designs(id),
  format text not null,
  quantity int not null default 1,
  unit_price int not null,
  print_file_url text,
  created_at timestamptz not null default now()
);

-- Historique / audit des événements de commande (paiement, imprimeur, erreurs)
create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  type text not null,
  payload jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created on public.orders(created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_order_events_order on public.order_events(order_id);

-- updated_at automatique
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated before update on public.orders
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- Le site fonctionne SANS compte client : les visiteurs ne lisent que les
-- décors actifs ; tout le reste passe par la clé service (serveur uniquement).
-- ---------------------------------------------------------------------------
alter table public.backdrops enable row level security;
alter table public.designs enable row level security;
alter table public.pending_checkouts enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;

drop policy if exists "backdrops publics en lecture" on public.backdrops;
create policy "backdrops publics en lecture"
  on public.backdrops for select
  using (is_active = true);

-- Aucune policy sur designs / orders / etc. : accès uniquement via service role.

-- ---------------------------------------------------------------------------
-- Storage
--   uploads : PUBLIC  — photos détourées + images de décors
--   prints  : PRIVÉ   — fichiers d'impression HD sans watermark (URLs signées)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('prints', 'prints', false)
on conflict (id) do nothing;

drop policy if exists "lecture publique uploads" on storage.objects;
create policy "lecture publique uploads"
  on storage.objects for select
  using (bucket_id = 'uploads');

-- ---------------------------------------------------------------------------
-- Seed : décors de démonstration (remplacer par vos visuels HD sous licence)
-- ---------------------------------------------------------------------------
insert into public.backdrops (name, slug, category, image_url, sort_order) values
  ('Garage minimaliste', 'garage-minimaliste', 'Studio',
   'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=3000&q=85', 10),
  ('Circuit de nuit', 'circuit-de-nuit', 'Circuit',
   'https://images.unsplash.com/photo-1519677100203-a0e668c92439?w=3000&q=85', 20),
  ('Route 66 — désert', 'route-66-desert', 'Road trip',
   'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=3000&q=85', 30),
  ('Ville néon — Japon', 'ville-neon-japon', 'Urbain',
   'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=3000&q=85', 40),
  ('Col de montagne', 'col-de-montagne', 'Nature',
   'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=3000&q=85', 50),
  ('Parking rooftop', 'parking-rooftop', 'Urbain',
   'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=3000&q=85', 60)
on conflict (slug) do nothing;
