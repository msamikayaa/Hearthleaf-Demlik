-- Every table in the public schema must have row level security enabled.
begin;
select plan(1);

select is_empty(
  $$ select c.relname
       from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relkind = 'r'
        and not c.relrowsecurity $$,
  'all public tables have RLS enabled'
);

select * from finish();
rollback;
