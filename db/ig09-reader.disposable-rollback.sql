-- Only for the disposable test database. Refuse unexpected dependent objects.
BEGIN;
DROP TABLE ig09.metrics, ig09.creatives, ig09.updates, ig09.assignments, ig09.projects, ig09.memberships;
DROP SCHEMA ig09;
DROP ROLE ig09_reader, ig09_owner;
COMMIT;

