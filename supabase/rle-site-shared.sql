-- =========================================================
-- RLE livery site: shared state for the static landing + dashboard
-- All objects are prefixed rle_site_ so they can live next to
-- the other RLE community tables in the same Supabase project.
-- Public visitors read state through rle_site_state(); admin
-- mutations go through security-definer RPCs guarded by a
-- session token. Tables themselves are not exposed over REST.
-- =========================================================

-- ---------- tables ----------

create table if not exists public.rle_site_branding (
  id integer primary key check (id = 1),
  logo text not null default '',
  slogan text not null default '#JAGANAMABAIK',
  discord_invite text not null default '',
  admin_user text not null default 'admin',
  admin_pass_hash text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.rle_site_creators (
  id text primary key,
  name text not null,
  handle text not null,
  role text not null default 'Livery artist',
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.rle_site_liveries (
  id text primary key,
  name text not null,
  truck_id text not null,
  creator_id text not null references public.rle_site_creators(id) on delete restrict,
  pattern_image text not null default '',
  preview_image text not null default '',
  password text not null default '',
  note text not null default '',
  pattern text not null default '',
  color_a text not null default '',
  color_b text not null default '',
  accent text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.rle_site_activity (
  id text primary key,
  type text not null default 'system',
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.rle_site_sessions (
  token text primary key,
  role text not null check (role in ('admin', 'member')),
  name text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table public.rle_site_branding enable row level security;
alter table public.rle_site_creators enable row level security;
alter table public.rle_site_liveries enable row level security;
alter table public.rle_site_activity enable row level security;
alter table public.rle_site_sessions enable row level security;

revoke all on table public.rle_site_branding from public, anon, authenticated;
revoke all on table public.rle_site_creators from public, anon, authenticated;
revoke all on table public.rle_site_liveries from public, anon, authenticated;
revoke all on table public.rle_site_activity from public, anon, authenticated;
revoke all on table public.rle_site_sessions from public, anon, authenticated;

-- ---------- internal helpers ----------

create or replace function public.rle_site_is_admin(p_token text)
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1
    from public.rle_site_sessions
    where token = coalesce(p_token, '')
      and role = 'admin'
      and expires_at > now()
  );
$$;

create or replace function public.rle_site_add_activity(p_type text, p_message text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  insert into public.rle_site_activity (id, type, message, created_at)
  values ('a-' || encode(extensions.gen_random_bytes(5), 'hex'), coalesce(p_type, 'system'), p_message, now());
  delete from public.rle_site_activity
  where id not in (
    select id from public.rle_site_activity order by created_at desc, id desc limit 40
  );
end;
$$;

-- ---------- public read ----------

create or replace function public.rle_site_state(p_token text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_role text := null;
  v_include boolean := false;
  v_session public.rle_site_sessions;
begin
  if p_token is not null and length(p_token) > 0 then
    select * into v_session
    from public.rle_site_sessions
    where token = p_token and expires_at > now();
    if found then
      v_role := v_session.role;
      v_include := true;
    end if;
  end if;

  return jsonb_build_object(
    'authenticated', (v_role is not null),
    'role', v_role,
    'branding', (
      select jsonb_build_object(
        'logo', coalesce(logo, ''),
        'slogan', coalesce(slogan, '#JAGANAMABAIK'),
        'discordInvite', coalesce(discord_invite, ''),
        'adminUser', case when v_role = 'admin' then admin_user else '' end,
        'adminPass', ''
      )
      from public.rle_site_branding
      where id = 1
    ),
    'creators', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id,
        'name', name,
        'handle', handle,
        'role', role,
        'note', note,
        'createdAt', created_at
      ) order by created_at asc, id asc)
      from public.rle_site_creators
    ), '[]'::jsonb),
    'liveries', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id,
        'name', name,
        'truckId', truck_id,
        'creatorId', creator_id,
        'patternImage', pattern_image,
        'previewImage', preview_image,
        'password', case when v_include then password else '' end,
        'hasPassword', (password <> ''),
        'note', note,
        'pattern', pattern,
        'colorA', color_a,
        'colorB', color_b,
        'accent', accent,
        'createdAt', created_at,
        'updatedAt', updated_at
      ) order by created_at desc, id desc)
      from public.rle_site_liveries
    ), '[]'::jsonb),
    'activity', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id,
        'type', type,
        'text', message,
        'at', created_at
      ) order by created_at desc, id desc)
      from (
        select id, type, message, created_at
        from public.rle_site_activity
        order by created_at desc, id desc
        limit 40
      ) recent
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.rle_site_ok(p_token text, p_id text default null)
returns jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select jsonb_build_object(
    'ok', true,
    'id', p_id,
    'state', public.rle_site_state(p_token)
  );
$$;

-- ---------- auth ----------

create or replace function public.rle_site_admin_login(p_user text, p_pass text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user text;
  v_hash text;
  v_token text;
  v_session jsonb;
begin
  select admin_user, admin_pass_hash into v_user, v_hash
  from public.rle_site_branding where id = 1;

  if v_user is null
     or lower(btrim(coalesce(p_user, ''))) <> lower(v_user)
     or v_hash is null
     or extensions.crypt(coalesce(p_pass, ''), v_hash) is distinct from v_hash then
    perform pg_sleep(0.25);
    return jsonb_build_object('ok', false, 'message', 'Username atau password admin tidak cocok.');
  end if;

  delete from public.rle_site_sessions where expires_at <= now();
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.rle_site_sessions (token, role, name, expires_at)
  values (v_token, 'admin', 'Admin RLE', now() + interval '30 days');
  v_session := jsonb_build_object('role', 'admin', 'name', 'Admin RLE', 'at', now());
  return jsonb_build_object(
    'ok', true,
    'token', v_token,
    'session', v_session,
    'state', public.rle_site_state(v_token)
  );
end;
$$;

create or replace function public.rle_site_member_login(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text;
  v_token text;
  v_session jsonb;
begin
  v_name := btrim(regexp_replace(coalesce(p_name, ''), '^@+', ''));
  if char_length(v_name) < 2 then
    return jsonb_build_object('ok', false, 'message', 'Isi nama Discord kamu, minimal 2 karakter.');
  end if;
  v_name := left(v_name, 40);

  delete from public.rle_site_sessions where expires_at <= now();
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.rle_site_sessions (token, role, name, expires_at)
  values (v_token, 'member', v_name, now() + interval '7 days');
  v_session := jsonb_build_object('role', 'member', 'name', v_name, 'at', now());
  return jsonb_build_object(
    'ok', true,
    'token', v_token,
    'session', v_session,
    'state', public.rle_site_state(v_token)
  );
end;
$$;

create or replace function public.rle_site_logout(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  delete from public.rle_site_sessions where token = coalesce(p_token, '');
  return jsonb_build_object('ok', true);
end;
$$;

-- ---------- livery mutations ----------

create or replace function public.rle_site_livery_create(
  p_token text,
  p_name text,
  p_truck_id text,
  p_creator_id text,
  p_pattern_image text,
  p_preview_image text,
  p_note text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_pass text := btrim(coalesce(p_password, ''));
  v_id text;
begin
  if not public.rle_site_is_admin(p_token) then
    return jsonb_build_object('ok', false, 'unauthorized', true, 'message', 'Sesi admin sudah berakhir. Silakan masuk lagi.');
  end if;
  if v_name = '' then
    return jsonb_build_object('ok', false, 'message', 'Nama livery wajib diisi.');
  end if;
  if coalesce(p_truck_id, '') not in (
    'man-tgx', 'man-tga', 'volvo-fh', 'scania-r', 'scania-s', 'daf-xf',
    'ford-fmax', 'mercedes-actros', 'mercedes-axor', 'renault-t', 'iveco-sway'
  ) then
    return jsonb_build_object('ok', false, 'message', 'Pilih truk yang valid.');
  end if;
  if not exists (select 1 from public.rle_site_creators where id = p_creator_id) then
    return jsonb_build_object('ok', false, 'message', 'Pilih kreator yang valid.');
  end if;

  v_id := 'l-' || encode(extensions.gen_random_bytes(5), 'hex');
  insert into public.rle_site_liveries (
    id, name, truck_id, creator_id, pattern_image, preview_image, password, note, created_at, updated_at
  ) values (
    v_id, v_name, p_truck_id, p_creator_id,
    coalesce(p_pattern_image, ''), coalesce(p_preview_image, ''),
    v_pass, btrim(coalesce(p_note, '')), now(), now()
  );
  perform public.rle_site_add_activity('livery', 'Livery ' || v_name || ' ditambahkan');
  return public.rle_site_ok(p_token, v_id);
end;
$$;

create or replace function public.rle_site_livery_update(
  p_token text,
  p_id text,
  p_name text,
  p_truck_id text,
  p_creator_id text,
  p_pattern_image text,
  p_preview_image text,
  p_note text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text;
  v_found boolean := false;
begin
  if not public.rle_site_is_admin(p_token) then
    return jsonb_build_object('ok', false, 'unauthorized', true, 'message', 'Sesi admin sudah berakhir. Silakan masuk lagi.');
  end if;
  select true into v_found from public.rle_site_liveries where id = p_id for update;
  if not coalesce(v_found, false) then
    return jsonb_build_object('ok', false, 'message', 'Livery tidak ditemukan.');
  end if;
  v_name := btrim(coalesce(p_name, ''));
  if v_name = '' then
    return jsonb_build_object('ok', false, 'message', 'Nama livery wajib diisi.');
  end if;
  if p_truck_id is not null and p_truck_id not in (
    'man-tgx', 'man-tga', 'volvo-fh', 'scania-r', 'scania-s', 'daf-xf',
    'ford-fmax', 'mercedes-actros', 'mercedes-axor', 'renault-t', 'iveco-sway'
  ) then
    return jsonb_build_object('ok', false, 'message', 'Truk tidak ditemukan.');
  end if;
  if p_creator_id is not null and not exists (select 1 from public.rle_site_creators where id = p_creator_id) then
    return jsonb_build_object('ok', false, 'message', 'Kreator tidak ditemukan.');
  end if;

  update public.rle_site_liveries
  set name = v_name,
      truck_id = coalesce(p_truck_id, truck_id),
      creator_id = coalesce(p_creator_id, creator_id),
      pattern_image = coalesce(p_pattern_image, pattern_image),
      preview_image = coalesce(p_preview_image, preview_image),
      note = coalesce(p_note, note),
      updated_at = now()
  where id = p_id;
  perform public.rle_site_add_activity('livery', 'Livery ' || v_name || ' diperbarui');
  return public.rle_site_ok(p_token, p_id);
end;
$$;

create or replace function public.rle_site_livery_delete(p_token text, p_id text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text;
begin
  if not public.rle_site_is_admin(p_token) then
    return jsonb_build_object('ok', false, 'unauthorized', true, 'message', 'Sesi admin sudah berakhir. Silakan masuk lagi.');
  end if;
  select name into v_name from public.rle_site_liveries where id = p_id for update;
  if v_name is null then
    return jsonb_build_object('ok', false, 'message', 'Livery tidak ditemukan.');
  end if;
  delete from public.rle_site_liveries where id = p_id;
  perform public.rle_site_add_activity('livery', 'Livery ' || v_name || ' dihapus');
  return public.rle_site_ok(p_token, p_id);
end;
$$;

create or replace function public.rle_site_livery_password(p_token text, p_id text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text;
  v_had boolean;
  v_next text := btrim(coalesce(p_password, ''));
  v_message text;
begin
  if not public.rle_site_is_admin(p_token) then
    return jsonb_build_object('ok', false, 'unauthorized', true, 'message', 'Sesi admin sudah berakhir. Silakan masuk lagi.');
  end if;
  select name, (password <> '') into v_name, v_had
  from public.rle_site_liveries where id = p_id for update;
  if v_name is null then
    return jsonb_build_object('ok', false, 'message', 'Livery tidak ditemukan.');
  end if;

  update public.rle_site_liveries
  set password = v_next, updated_at = now()
  where id = p_id;

  if v_next <> '' and v_had then
    v_message := 'Password ' || v_name || ' diperbarui';
  elsif v_next <> '' then
    v_message := 'Password ' || v_name || ' ditambahkan';
  else
    v_message := 'Password ' || v_name || ' dihapus';
  end if;
  perform public.rle_site_add_activity('password', v_message);
  return public.rle_site_ok(p_token, p_id);
end;
$$;

-- ---------- creator mutations ----------

create or replace function public.rle_site_creator_create(
  p_token text,
  p_name text,
  p_handle text,
  p_role text,
  p_note text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_handle text := btrim(regexp_replace(coalesce(p_handle, ''), '^@+', ''));
  v_role text := coalesce(nullif(btrim(coalesce(p_role, '')), ''), 'Livery artist');
  v_id text;
begin
  if not public.rle_site_is_admin(p_token) then
    return jsonb_build_object('ok', false, 'unauthorized', true, 'message', 'Sesi admin sudah berakhir. Silakan masuk lagi.');
  end if;
  if v_name = '' then
    return jsonb_build_object('ok', false, 'message', 'Nama kreator wajib diisi.');
  end if;
  if v_handle = '' then
    return jsonb_build_object('ok', false, 'message', 'Username kreator wajib diisi.');
  end if;
  if exists (select 1 from public.rle_site_creators where lower(handle) = lower(v_handle)) then
    return jsonb_build_object('ok', false, 'message', 'Username itu sudah dipakai kreator lain.');
  end if;

  v_id := 'c-' || encode(extensions.gen_random_bytes(5), 'hex');
  insert into public.rle_site_creators (id, name, handle, role, note, created_at, updated_at)
  values (v_id, v_name, v_handle, v_role, btrim(coalesce(p_note, '')), now(), now());
  perform public.rle_site_add_activity('creator', 'Kreator ' || v_name || ' bergabung');
  return public.rle_site_ok(p_token, v_id);
end;
$$;

create or replace function public.rle_site_creator_update(
  p_token text,
  p_id text,
  p_name text,
  p_handle text,
  p_role text,
  p_note text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_current public.rle_site_creators;
  v_name text;
  v_handle text;
  v_role text;
  v_note text;
begin
  if not public.rle_site_is_admin(p_token) then
    return jsonb_build_object('ok', false, 'unauthorized', true, 'message', 'Sesi admin sudah berakhir. Silakan masuk lagi.');
  end if;
  select * into v_current from public.rle_site_creators where id = p_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', 'Kreator tidak ditemukan.');
  end if;

  v_name := btrim(coalesce(p_name, v_current.name));
  v_handle := btrim(regexp_replace(coalesce(p_handle, v_current.handle), '^@+', ''));
  v_role := coalesce(nullif(btrim(coalesce(p_role, v_current.role)), ''), 'Livery artist');
  v_note := btrim(coalesce(p_note, v_current.note));

  if v_name = '' then
    return jsonb_build_object('ok', false, 'message', 'Nama kreator wajib diisi.');
  end if;
  if v_handle = '' then
    return jsonb_build_object('ok', false, 'message', 'Username kreator wajib diisi.');
  end if;
  if exists (
    select 1 from public.rle_site_creators
    where id <> p_id and lower(handle) = lower(v_handle)
  ) then
    return jsonb_build_object('ok', false, 'message', 'Username itu sudah dipakai kreator lain.');
  end if;

  update public.rle_site_creators
  set name = v_name, handle = v_handle, role = v_role, note = v_note, updated_at = now()
  where id = p_id;
  perform public.rle_site_add_activity('creator', 'Data kreator ' || v_name || ' diperbarui');
  return public.rle_site_ok(p_token, p_id);
end;
$$;

create or replace function public.rle_site_creator_delete(p_token text, p_id text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text;
  v_count integer;
begin
  if not public.rle_site_is_admin(p_token) then
    return jsonb_build_object('ok', false, 'unauthorized', true, 'message', 'Sesi admin sudah berakhir. Silakan masuk lagi.');
  end if;
  select name into v_name from public.rle_site_creators where id = p_id for update;
  if v_name is null then
    return jsonb_build_object('ok', false, 'message', 'Kreator tidak ditemukan.');
  end if;
  select count(*) into v_count from public.rle_site_liveries where creator_id = p_id;
  if v_count > 0 then
    return jsonb_build_object(
      'ok', false,
      'message', v_name || ' masih memegang ' || v_count || ' livery. Pindahkan livery ke kreator lain sebelum menghapus.'
    );
  end if;
  delete from public.rle_site_creators where id = p_id;
  perform public.rle_site_add_activity('creator', 'Kreator ' || v_name || ' dihapus');
  return public.rle_site_ok(p_token, p_id);
end;
$$;

-- ---------- branding + admin ----------

create or replace function public.rle_site_branding_update(
  p_token text,
  p_logo text,
  p_slogan text,
  p_invite text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_slogan text;
  v_invite text;
begin
  if not public.rle_site_is_admin(p_token) then
    return jsonb_build_object('ok', false, 'unauthorized', true, 'message', 'Sesi admin sudah berakhir. Silakan masuk lagi.');
  end if;

  if p_slogan is not null then
    v_slogan := btrim(p_slogan);
    if v_slogan = '' then
      v_slogan := '#JAGANAMABAIK';
    end if;
  end if;
  if p_invite is not null then
    v_invite := btrim(p_invite);
    if v_invite <> '' and v_invite !~* '^https?://[^[:space:]]+$' then
      return jsonb_build_object('ok', false, 'message', 'Tautan undangan harus diawali http:// atau https://.');
    end if;
  end if;

  update public.rle_site_branding
  set logo = coalesce(p_logo, logo),
      slogan = coalesce(v_slogan, slogan),
      discord_invite = case when p_invite is null then discord_invite else v_invite end,
      updated_at = now()
  where id = 1;

  perform public.rle_site_add_activity('branding', 'Identitas situs diperbarui');
  return public.rle_site_ok(p_token, null);
end;
$$;

create or replace function public.rle_site_admin_password(p_token text, p_current text, p_next text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_next text := coalesce(p_next, '');
begin
  if not public.rle_site_is_admin(p_token) then
    return jsonb_build_object('ok', false, 'unauthorized', true, 'message', 'Sesi admin sudah berakhir. Silakan masuk lagi.');
  end if;
  select admin_pass_hash into v_hash from public.rle_site_branding where id = 1;
  if extensions.crypt(coalesce(p_current, ''), v_hash) is distinct from v_hash then
    return jsonb_build_object('ok', false, 'message', 'Password admin saat ini tidak cocok.');
  end if;
  if char_length(v_next) < 6 then
    return jsonb_build_object('ok', false, 'message', 'Password baru minimal 6 karakter.');
  end if;

  update public.rle_site_branding
  set admin_pass_hash = extensions.crypt(v_next, extensions.gen_salt('bf')), updated_at = now()
  where id = 1;
  delete from public.rle_site_sessions where role = 'admin' and token <> coalesce(p_token, '');
  perform public.rle_site_add_activity('branding', 'Password admin diperbarui');
  return public.rle_site_ok(p_token, null);
end;
$$;

-- ---------- seed content + reset ----------

create or replace function public.rle_site_seed_content()
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  insert into public.rle_site_creators (id, name, handle, role, note, created_at, updated_at) values
    ('c-rans', 'Rans', 'rans', 'Founder', 'Pemegang arah visual RLE.', '2026-11-24T09:00:00+07:00', '2026-11-24T09:00:00+07:00'),
    ('c-aksa', 'Aksa', 'aksa.builds', 'Livery artist', 'Spesialis garis agresif dan decal.', '2026-11-25T09:00:00+07:00', '2026-11-25T09:00:00+07:00'),
    ('c-nayla', 'Nayla', 'naylivery', 'Painter', 'Suka warna lembut dan gradasi.', '2026-11-26T09:00:00+07:00', '2026-11-26T09:00:00+07:00'),
    ('c-bima', 'Bima', 'bimasena', 'Designer', 'Merancang pola dan tipografi.', '2026-11-27T09:00:00+07:00', '2026-11-27T09:00:00+07:00'),
    ('c-kayla', 'Kayla', 'kay.studio', 'Moderator', 'Menjaga kru dan distribusi password.', '2026-11-28T09:00:00+07:00', '2026-11-28T09:00:00+07:00')
  on conflict (id) do nothing;

  insert into public.rle_site_liveries (
    id, name, truck_id, creator_id, pattern, color_a, color_b, accent, password, note, created_at, updated_at
  ) values
    ('l-violet-surge', 'Violet Surge', 'man-tgx', 'c-rans', 'surge', '#7c3aed', '#1b0b33', '#e9d5ff', 'RLE-SURGE-01', 'Signature pertama RLE. Ungu pekat dengan sapuan diagonal.', '2026-11-28T10:20:00+07:00', '2026-11-28T10:20:00+07:00'),
    ('l-night-claw', 'Night Claw', 'scania-s', 'c-aksa', 'claw', '#a855f7', '#12051f', '#f0abfc', 'RLE-CLAW-77', 'Tiga cakar neon untuk Scania S. Dibuat untuk sesi malam.', '2026-11-30T21:05:00+07:00', '2026-11-30T21:05:00+07:00'),
    ('l-aurora-line', 'Aurora Line', 'volvo-fh', 'c-nayla', 'aurora', '#6d28d9', '#0e1a3a', '#a5f3fc', 'RLE-AURORA-220', 'Gradasi ungu dan es yang tenang, cocok untuk rute panjang.', '2026-12-01T08:45:00+07:00', '2026-12-01T08:45:00+07:00'),
    ('l-circuit-bloom', 'Circuit Bloom', 'daf-xf', 'c-bima', 'circuit', '#8b5cf6', '#101a2e', '#7dd3fc', 'RLE-CIRCUIT-09', 'Jalur sirkuit tipis dengan simpul biru dingin.', '2026-12-02T19:10:00+07:00', '2026-12-02T19:10:00+07:00'),
    ('l-split-theory', 'Split Theory', 'mercedes-actros', 'c-kayla', 'split', '#9333ea', '#1e0a33', '#fde68a', 'RLE-SPLIT-45', 'Belahan diagonal dengan satu garis amber sebagai pemecah.', '2026-12-03T13:30:00+07:00', '2026-12-03T13:30:00+07:00'),
    ('l-velocity-88', 'Velocity 88', 'ford-fmax', 'c-rans', 'velocity', '#7e22ce', '#1a0a2e', '#c4b5fd', 'RLE-VELOCITY-88', 'Garis horizontal dan chevron, dibuat untuk lorong cepat.', '2026-12-04T17:00:00+07:00', '2026-12-04T17:00:00+07:00'),
    ('l-lavender-dusk', 'Lavender Dusk', 'scania-r', 'c-nayla', 'aurora', '#c084fc', '#2e1065', '#f5d0fe', 'RLE-DUSK-21', 'Versi lembut dari Aurora, memakai lavender senja.', '2026-12-05T20:25:00+07:00', '2026-12-05T20:25:00+07:00'),
    ('l-ion-drift', 'Ion Drift', 'renault-t', 'c-aksa', 'surge', '#8b5cf6', '#0b132b', '#67e8f9', '', 'Eksperimen warna dingin. Password belum dirilis admin.', '2026-12-06T11:40:00+07:00', '2026-12-06T11:40:00+07:00')
  on conflict (id) do nothing;

  insert into public.rle_site_activity (id, type, message, created_at) values
    ('a-1', 'livery', 'Ion Drift masuk ke koleksi, password belum diatur', '2026-12-06T11:40:00+07:00'),
    ('a-2', 'livery', 'Lavender Dusk ditambahkan oleh Nayla', '2026-12-05T20:25:00+07:00'),
    ('a-3', 'livery', 'Velocity 88 ditambahkan oleh Rans', '2026-12-04T17:00:00+07:00'),
    ('a-4', 'creator', 'Kayla bergabung sebagai moderator kru', '2026-12-03T15:00:00+07:00'),
    ('a-5', 'branding', 'Pola RLE Signature dipakai di trailer seluruh armada', '2026-12-01T09:00:00+07:00')
  on conflict (id) do nothing;
end;
$$;

create or replace function public.rle_site_reset(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.rle_site_is_admin(p_token) then
    return jsonb_build_object('ok', false, 'unauthorized', true, 'message', 'Sesi admin sudah berakhir. Silakan masuk lagi.');
  end if;
  delete from public.rle_site_activity where id is not null;
  delete from public.rle_site_liveries where id is not null;
  delete from public.rle_site_creators where id is not null;
  perform public.rle_site_seed_content();
  update public.rle_site_branding
  set logo = '', slogan = '#JAGANAMABAIK', discord_invite = '', updated_at = now()
  where id = 1;
  perform public.rle_site_add_activity('system', 'Data situs dikembalikan ke kondisi awal');
  return public.rle_site_ok(p_token, null);
end;
$$;

-- ---------- function privileges ----------

revoke all on function public.rle_site_is_admin(text) from public, anon, authenticated;
revoke all on function public.rle_site_add_activity(text, text) from public, anon, authenticated;
revoke all on function public.rle_site_ok(text, text) from public, anon, authenticated;
revoke all on function public.rle_site_seed_content() from public, anon, authenticated;

revoke all on function public.rle_site_state(text) from public;
revoke all on function public.rle_site_admin_login(text, text) from public;
revoke all on function public.rle_site_member_login(text) from public;
revoke all on function public.rle_site_logout(text) from public;
revoke all on function public.rle_site_livery_create(text, text, text, text, text, text, text, text) from public;
revoke all on function public.rle_site_livery_update(text, text, text, text, text, text, text, text) from public;
revoke all on function public.rle_site_livery_delete(text, text) from public;
revoke all on function public.rle_site_livery_password(text, text, text) from public;
revoke all on function public.rle_site_creator_create(text, text, text, text, text) from public;
revoke all on function public.rle_site_creator_update(text, text, text, text, text, text) from public;
revoke all on function public.rle_site_creator_delete(text, text) from public;
revoke all on function public.rle_site_branding_update(text, text, text, text) from public;
revoke all on function public.rle_site_admin_password(text, text, text) from public;
revoke all on function public.rle_site_reset(text) from public;

grant execute on function public.rle_site_state(text) to anon, authenticated;
grant execute on function public.rle_site_admin_login(text, text) to anon, authenticated;
grant execute on function public.rle_site_member_login(text) to anon, authenticated;
grant execute on function public.rle_site_logout(text) to anon, authenticated;
grant execute on function public.rle_site_livery_create(text, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.rle_site_livery_update(text, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.rle_site_livery_delete(text, text) to anon, authenticated;
grant execute on function public.rle_site_livery_password(text, text, text) to anon, authenticated;
grant execute on function public.rle_site_creator_create(text, text, text, text, text) to anon, authenticated;
grant execute on function public.rle_site_creator_update(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.rle_site_creator_delete(text, text) to anon, authenticated;
grant execute on function public.rle_site_branding_update(text, text, text, text) to anon, authenticated;
grant execute on function public.rle_site_admin_password(text, text, text) to anon, authenticated;
grant execute on function public.rle_site_reset(text) to anon, authenticated;

-- ---------- storage bucket for logo + livery images ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'rle-site', 'rle-site', true, 5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif', 'image/avif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "rle_site_public_read" on storage.objects;
create policy "rle_site_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'rle-site');

drop policy if exists "rle_site_public_upload" on storage.objects;
create policy "rle_site_public_upload" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'rle-site');

-- ---------- initial seed ----------

insert into public.rle_site_branding (id, admin_user, admin_pass_hash)
values (1, 'admin', extensions.crypt('jaganamabaik', extensions.gen_salt('bf')))
on conflict (id) do nothing;

select public.rle_site_seed_content();

notify pgrst, 'reload schema';
