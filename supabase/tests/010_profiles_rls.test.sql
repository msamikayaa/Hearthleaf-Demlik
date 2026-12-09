begin;
select plan(11);

-- Two users; the trigger creates their profiles.
insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'),
  ('00000000-0000-0000-0000-00000000000b');

select is(
  (select count(*)::int from public.profiles),
  2,
  'a profile is created for every new auth user'
);

-- Act as user A.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);

select is(
  (select count(*)::int from public.profiles),
  1,
  'user A sees only one profile'
);
select is(
  (select id from public.profiles),
  '00000000-0000-0000-0000-00000000000a'::uuid,
  'and it is their own'
);

select lives_ok(
  $$ update public.profiles set display_name = 'Ayla', locale = 'tr'
      where id = '00000000-0000-0000-0000-00000000000a' $$,
  'user A can update their own profile'
);

update public.profiles set display_name = 'Hacked'
 where id = '00000000-0000-0000-0000-00000000000b';

select throws_ok(
  $$ update public.profiles set display_name = 'A'
      where id = '00000000-0000-0000-0000-00000000000a' $$,
  '23514',
  null,
  'display names shorter than 2 characters are rejected'
);

select throws_ok(
  $$ insert into public.profiles (id) values ('00000000-0000-0000-0000-00000000000c') $$,
  '42501',
  null,
  'user A cannot create a profile for someone else'
);

select throws_ok(
  $$ update public.profiles set created_at = now() - interval '1 year'
      where id = '00000000-0000-0000-0000-00000000000a' $$,
  '42501',
  null,
  'created_at is not client-writable'
);

select throws_ok(
  $$ delete from public.profiles $$,
  '42501',
  null,
  'clients cannot delete profiles'
);

-- Check B from a privileged role.
reset role;
select is(
  (select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000b'),
  null,
  'user A could not change user B''s profile'
);
select is(
  (select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  'Ayla',
  'user A''s own change was saved'
);

-- Anonymous visitors see nothing.
set local role anon;
select throws_ok(
  $$ select * from public.profiles $$,
  '42501',
  null,
  'anon has no access to profiles'
);

select * from finish();
rollback;
