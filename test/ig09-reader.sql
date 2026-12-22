-- Disposable database ONLY. Run as fixture administrator after ig09-reader.sql.
BEGIN;
-- A1 and B1 deliberately share the same project UUID.
INSERT INTO ig09.memberships
SELECT md5(t)::uuid, md5(u)::uuid, r, enabled FROM (VALUES
 ('A','Alice','viewer',true), ('B','Bob','viewer',true),
 ('A','Disabled','viewer',false), ('A','Staff','editor',true)
) f(t,u,r,enabled);
INSERT INTO ig09.projects
SELECT md5(t)::uuid, md5(p)::uuid, t||p, true
FROM (VALUES ('A','1'),('A','2'),('B','1')) f(t,p);
INSERT INTO ig09.assignments SELECT tenant_id,principal_id,md5('1')::uuid FROM ig09.memberships;
INSERT INTO ig09.updates
SELECT tenant_id,project_id,md5(s)::uuid,'status',display_name||s,NULL,NULL,
 CASE s WHEN 'live' THEN now() WHEN 'future' THEN now()+interval '1 day' END
FROM ig09.projects CROSS JOIN (VALUES ('live'),('draft'),('future')) f(s);
INSERT INTO ig09.creatives
SELECT tenant_id,project_id,md5(s)::uuid,md5(s)::uuid,display_name||s,true,
 CASE WHEN s='live' THEN now() END
FROM ig09.projects CROSS JOIN (VALUES ('live'),('draft')) f(s);
INSERT INTO ig09.metrics
SELECT tenant_id,project_id,display_name||s,current_date,'UTC','clicks','count',
 CASE display_name WHEN 'A1' THEN 17 ELSE 99 END,now(),CASE WHEN s='live' THEN now() END
FROM ig09.projects CROSS JOIN (VALUES ('live'),('draft')) f(s);

DO $$
BEGIN
  BEGIN
    INSERT INTO ig09.assignments VALUES (md5('B')::uuid,md5('Bob')::uuid,md5('2')::uuid);
    RAISE EXCEPTION 'cross-tenant reference allowed';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
END $$;
COMMIT;

-- Invoker privileges only. A NULL expectation means zero visible rows.
CREATE FUNCTION pg_temp.verify_scope(expected text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF ((SELECT array_agg(display_name) FROM ig09.projects) IS DISTINCT FROM
       CASE WHEN expected IS NOT NULL THEN ARRAY[expected] END
    OR (SELECT array_agg(body) FROM ig09.updates) IS DISTINCT FROM
       CASE WHEN expected IS NOT NULL THEN ARRAY[expected||'live'] END
    OR (SELECT array_agg(display_name) FROM ig09.creatives) IS DISTINCT FROM
       CASE WHEN expected IS NOT NULL THEN ARRAY[expected||'live'] END
    OR (SELECT array_agg(source_label) FROM ig09.metrics) IS DISTINCT FROM
       CASE WHEN expected IS NOT NULL THEN ARRAY[expected||'live'] END
    OR (SELECT count(*) FROM ig09.assignments) <> (expected IS NOT NULL)::int
    OR (SELECT count(*) FROM ig09.memberships) <> (expected IS NOT NULL)::int
  ) THEN RAISE EXCEPTION 'unexpected scope for %', expected;
  END IF;
END $$;

SET ROLE ig09_reader;
SELECT pg_temp.verify_scope(NULL);
BEGIN;
SELECT set_config('ig09.tenant',md5('A'),true),set_config('ig09.principal',md5('Alice'),true);
SELECT pg_temp.verify_scope('A1');
DO $$
BEGIN
  IF (SELECT sum(amount) FROM ig09.metrics) IS DISTINCT FROM 17::numeric THEN
    RAISE EXCEPTION 'incorrect aggregate';
  END IF;
  BEGIN
    UPDATE ig09.metrics SET amount=0;
    RAISE EXCEPTION 'reader could write';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
COMMIT;
SELECT pg_temp.verify_scope(NULL);
BEGIN;
SELECT set_config('ig09.tenant',md5('B'),true),set_config('ig09.principal',md5('Bob'),true);
SELECT pg_temp.verify_scope('B1');
SELECT set_config('ig09.tenant',md5('A'),true);
SELECT pg_temp.verify_scope(NULL);
SELECT set_config('ig09.principal',md5('Disabled'),true);
SELECT pg_temp.verify_scope(NULL);
SELECT set_config('ig09.principal',md5('Staff'),true);
SELECT pg_temp.verify_scope(NULL);
ROLLBACK;
SELECT pg_temp.verify_scope(NULL);
RESET ROLE;
UPDATE ig09.memberships SET active=false WHERE principal_id=md5('Alice')::uuid;
SET ROLE ig09_reader;
BEGIN;
SELECT set_config('ig09.tenant',md5('A'),true),set_config('ig09.principal',md5('Alice'),true);
SELECT pg_temp.verify_scope(NULL);
COMMIT;
RESET ROLE;

