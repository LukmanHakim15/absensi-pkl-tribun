-- Referensi skema database Supabase untuk Sistem Monitoring & Jurnal PKL Tribun Banyumas

-- 1. Tabel users
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  role text not null check (role in ('siswa', 'pembina')),
  instansi text,
  divisi text,
  pin text not null check (char_length(pin) = 4),
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Tabel office_settings
create table if not exists public.office_settings (
  id integer primary key default 1,
  nama_kantor text not null default 'Kantor Redaksi Tribun Banyumas',
  alamat text,
  lat double precision not null,
  lng double precision not null,
  radius_meter integer not null default 150,
  jam_masuk text not null default '08:00',
  batas_toleransi text not null default '08:30',
  jam_pulang text not null default '15:30'
);

-- 3. Tabel daily_logs (kehadiran & jurnal harian)
create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  tanggal date not null,
  jam_masuk timestamptz,
  jam_pulang timestamptz,
  status_kehadiran text not null check (status_kehadiran in ('Hadir di Kantor', 'Liputan Luar / WFA', 'Izin', 'Sakit')),
  ketepatan_waktu text not null default '-',
  lat double precision,
  lng double precision,
  jarak_meter integer,
  foto_selfie_url text,
  progress_hari_ini text,
  link_bukti text,
  catatan_pembina text,
  nama_pembina_catatan text,
  created_at timestamptz not null default now(),
  unique (user_id, tanggal)
);

-- 4. Bucket storage 'selfies'
insert into storage.buckets (id, name, public)
values ('selfies', 'selfies', true)
on conflict (id) do nothing;
