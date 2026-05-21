create extension if not exists pgcrypto;

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text,
  phone text,
  address text,
  role text default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz default now()
);

alter table profiles add column if not exists status text default 'active';
alter table profiles add column if not exists avatar_url text;

create table if not exists products (
  id text primary key,
  slug text unique not null,
  name text not null,
  brand text not null,
  category text not null,
  price numeric not null,
  old_price numeric,
  rating numeric default 0,
  review_count integer default 0,
  stock integer default 0,
  badge text,
  trending boolean default false,
  flash_sale boolean default false,
  best_seller boolean default false,
  featured boolean default false,
  deal boolean default false,
  short_description text,
  description text,
  delivery text,
  tags jsonb default '[]'::jsonb,
  visual jsonb default '{}'::jsonb,
  specifications jsonb default '{}'::jsonb,
  reviews jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

create table if not exists cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  product_id text not null references products(id) on delete cascade,
  quantity integer not null default 1,
  created_at timestamptz default now(),
  unique (user_id, product_id)
);

create table if not exists wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  product_id text not null references products(id) on delete cascade,
  created_at timestamptz default now(),
  unique (user_id, product_id)
);

create table if not exists orders (
  id text primary key,
  user_id uuid references profiles(id) on delete set null,
  order_number text unique not null,
  status text default 'Processing',
  shipping_address jsonb not null,
  payment_method text not null,
  items jsonb not null,
  totals jsonb not null,
  created_at timestamptz default now()
);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references products(id) on delete cascade,
  author text,
  rating numeric default 0,
  comment text,
  status text default 'approved',
  created_at timestamptz default now()
);

create table if not exists coupons (
  id text primary key,
  code text unique not null,
  discount_percent numeric not null default 0,
  expires_at timestamptz,
  active boolean default true,
  created_at timestamptz default now()
);

create table if not exists site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

create table if not exists inventory_snapshots (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references products(id) on delete cascade,
  stock integer not null default 0,
  created_at timestamptz default now()
);

create table if not exists analytics_snapshots (
  id uuid primary key default gen_random_uuid(),
  key text not null,
  value jsonb not null default '{}'::jsonb,
  created_at timestamptz default now()
);

alter table profiles enable row level security;
alter table cart_items enable row level security;
alter table wishlists enable row level security;
alter table orders enable row level security;
alter table reviews enable row level security;
alter table coupons enable row level security;
alter table site_settings enable row level security;
alter table inventory_snapshots enable row level security;
alter table analytics_snapshots enable row level security;

create policy "Users can read own profile" on profiles
for select using (auth.uid() = id);

create policy "Users can update own profile" on profiles
for update using (auth.uid() = id);

create policy "Users can manage own cart" on cart_items
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage own wishlist" on wishlists
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can read own orders" on orders
for select using (auth.uid() = user_id);

create policy "Users can create own orders" on orders
for insert with check (auth.uid() = user_id or user_id is null);

create policy "Users can read product reviews" on reviews
for select using (true);
