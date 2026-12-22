import { createHash } from 'node:crypto';
import { Pool } from 'pg';
import { consentText, consentVersion, type Intake } from './agency-intake';

let pool: Pool | undefined;
function database(): Pool {
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!connectionString) throw new Error('database_unconfigured');
  return pool ??= new Pool({ connectionString, max: 3, connectionTimeoutMillis: 5000 });
}

export async function saveIntake(input: Intake): Promise<{ id: string; duplicate: boolean } | null> {
  const client = await database().connect();
  const fingerprint = createHash('sha256').update(JSON.stringify(input)).digest('hex');
  try {
    await client.query('BEGIN');
    const inserted = await client.query(
      `INSERT INTO agency_inquiries (event_id, fingerprint, payload, consent_version, consent_text, is_test)
       VALUES ($1,$2,$3::jsonb,$4,$5,$6) ON CONFLICT (event_id) DO NOTHING RETURNING id`,
      [input.eventId, fingerprint, JSON.stringify(input), consentVersion, consentText, input.isTest]
    );
    if (!inserted.rowCount) {
      const existing = await client.query('SELECT id, fingerprint FROM agency_inquiries WHERE event_id=$1', [input.eventId]);
      await client.query('COMMIT');
      return existing.rows[0]?.fingerprint === fingerprint
        ? { id: String(existing.rows[0].id), duplicate: true } : null;
    }
    const id = String(inserted.rows[0].id);
    if (!input.isTest) {
      await client.query('INSERT INTO agency_tasks (inquiry_id, kind) VALUES ($1,$2)', [id, 'qualify_inquiry']);
      await client.query('INSERT INTO agency_outbox (inquiry_id, kind) VALUES ($1,$2)', [id, 'owner_alert']);
    }
    await client.query('COMMIT');
    return { id, duplicate: false };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function listTasks() {
  const result = await database().query(
    `SELECT t.id, t.kind, t.status, t.created_at, i.id AS inquiry_id, i.payload
     FROM agency_tasks t JOIN agency_inquiries i ON i.id=t.inquiry_id
     WHERE NOT i.is_test ORDER BY t.created_at DESC LIMIT 100`
  );
  return result.rows;
}
