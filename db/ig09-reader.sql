-- Review migration for an empty disposable database. Run as migration administrator.
BEGIN;
CREATE ROLE ig09_owner NOLOGIN NOBYPASSRLS;
CREATE ROLE ig09_reader NOLOGIN NOBYPASSRLS;
CREATE SCHEMA ig09 AUTHORIZATION ig09_owner;
SET LOCAL ROLE ig09_owner;
REVOKE ALL ON SCHEMA ig09 FROM PUBLIC;
GRANT USAGE ON SCHEMA ig09 TO ig09_reader;

CREATE TABLE ig09.memberships (
  tenant_id uuid NOT NULL,
  principal_id uuid NOT NULL,
  access_role text NOT NULL CHECK (access_role IN ('viewer','editor','publisher','manager')),
  active boolean NOT NULL DEFAULT false,
  PRIMARY KEY (tenant_id, principal_id)
);

CREATE TABLE ig09.projects (
  tenant_id uuid NOT NULL,
  project_id uuid NOT NULL,
  display_name text NOT NULL,
  visible boolean NOT NULL DEFAULT false,
  PRIMARY KEY (tenant_id, project_id)
);

CREATE TABLE ig09.assignments (
  tenant_id uuid NOT NULL,
  principal_id uuid NOT NULL,
  project_id uuid NOT NULL,
  PRIMARY KEY (tenant_id, principal_id, project_id),
  FOREIGN KEY (tenant_id, principal_id) REFERENCES ig09.memberships,
  FOREIGN KEY (tenant_id, project_id) REFERENCES ig09.projects
);

-- Client-facing projection only. No internal notes, object keys or provider credentials.
CREATE TABLE ig09.updates (
  tenant_id uuid NOT NULL,
  project_id uuid NOT NULL,
  item_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('status','milestone','content')),
  body text NOT NULL,
  due_on date,
  completed_on date,
  released_at timestamptz,
  PRIMARY KEY (tenant_id, project_id, item_id),
  FOREIGN KEY (tenant_id, project_id) REFERENCES ig09.projects
);

CREATE TABLE ig09.creatives (
  tenant_id uuid NOT NULL,
  project_id uuid NOT NULL,
  asset_id uuid NOT NULL,
  version_id uuid NOT NULL,
  display_name text NOT NULL,
  clean boolean NOT NULL DEFAULT false,
  released_at timestamptz,
  PRIMARY KEY (tenant_id, project_id, asset_id),
  UNIQUE (tenant_id, project_id, version_id),
  FOREIGN KEY (tenant_id, project_id) REFERENCES ig09.projects,
  CHECK (released_at IS NULL OR clean)
);

CREATE TABLE ig09.metrics (
  tenant_id uuid NOT NULL,
  project_id uuid NOT NULL,
  source_label text NOT NULL,
  reporting_day date NOT NULL,
  reporting_zone text NOT NULL,
  metric text NOT NULL,
  unit text NOT NULL,
  amount numeric NOT NULL,
  refreshed_at timestamptz NOT NULL,
  released_at timestamptz,
  PRIMARY KEY (tenant_id, project_id, source_label, reporting_day, reporting_zone, metric, unit),
  FOREIGN KEY (tenant_id, project_id) REFERENCES ig09.projects
);

-- The trusted server supplies both IDs transaction-locally after session validation.
CREATE POLICY own_membership ON ig09.memberships FOR SELECT TO ig09_reader USING (
  active AND access_role = 'viewer'
  AND tenant_id = nullif(current_setting('ig09.tenant', true), '')::uuid
  AND principal_id = nullif(current_setting('ig09.principal', true), '')::uuid
);
CREATE POLICY own_assignment ON ig09.assignments FOR SELECT TO ig09_reader USING (
  EXISTS (SELECT FROM ig09.memberships m
          WHERE (m.tenant_id,m.principal_id) = (assignments.tenant_id,assignments.principal_id))
);
CREATE POLICY assigned ON ig09.projects FOR SELECT TO ig09_reader USING (
  visible AND EXISTS (SELECT FROM ig09.assignments a
                      WHERE (a.tenant_id,a.project_id) = (projects.tenant_id,projects.project_id))
);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['updates','metrics','creatives'] LOOP
    EXECUTE format('CREATE POLICY released ON ig09.%1$I FOR SELECT TO ig09_reader USING (
      released_at <= statement_timestamp() AND EXISTS (
        SELECT FROM ig09.projects p WHERE (p.tenant_id,p.project_id) = (%1$I.tenant_id,%1$I.project_id)
      ))', t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['memberships','assignments','projects','updates','metrics','creatives'] LOOP
    EXECUTE format('ALTER TABLE ig09.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE ig09.%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON ig09.%I FROM PUBLIC, ig09_reader', t);
    EXECUTE format('GRANT SELECT ON ig09.%I TO ig09_reader', t);
  END LOOP;
END $$;
COMMIT;

