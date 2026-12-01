// The docs registry in Postgres.
import {Pool} from 'pg';

export type RegistryRow = {
  id: number;
  name: string;
  folder: string;
  branch: string;
  last_refresh: string | null;
};

const globalForPool = globalThis as unknown as {registryPool?: Pool; registryReady?: Promise<void>};

function pool(): Pool {
  if (!globalForPool.registryPool) {
    globalForPool.registryPool = new Pool({
      host: process.env.PGHOST || 'postgres',
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER || 'docsite',
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE || 'docsite',
      max: 5,
    });
  }
  return globalForPool.registryPool;
}

/** Make the table on first use, and seed one row when the table is empty. */
async function ready(): Promise<void> {
  if (!globalForPool.registryReady) {
    globalForPool.registryReady = (async () => {
      await pool().query(`CREATE TABLE IF NOT EXISTS registry (
        id serial PRIMARY KEY,
        name text NOT NULL UNIQUE,
        folder text NOT NULL,
        branch text NOT NULL DEFAULT '',
        last_refresh timestamptz
      )`);
      await pool().query(
        `INSERT INTO registry (name, folder, branch, last_refresh)
         SELECT $1, $2, $3, now() WHERE NOT EXISTS (SELECT 1 FROM registry)`,
        [
          process.env.REGISTRY_SEED_NAME || 'tenant-docsite',
          process.env.REGISTRY_SEED_FOLDER || 'tenant-docsite/docs/site',
          process.env.REGISTRY_SEED_BRANCH || '',
        ],
      );
    })().catch((error) => {
      globalForPool.registryReady = undefined;
      throw error;
    });
  }
  return globalForPool.registryReady;
}

const columns = `id, name, folder, branch, to_char(last_refresh AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS last_refresh`;

export async function listProjects(): Promise<RegistryRow[]> {
  await ready();
  return (await pool().query<RegistryRow>(`SELECT ${columns} FROM registry ORDER BY name`)).rows;
}

export async function getProject(name: string): Promise<RegistryRow | null> {
  await ready();
  const result = await pool().query<RegistryRow>(`SELECT ${columns} FROM registry WHERE name = $1`, [name]);
  return result.rows[0] ?? null;
}

/** Insert a row (no id) or update a row (id). The last refresh is the time of the save. */
export async function saveProject(row: {
  id?: number;
  name: string;
  folder: string;
  branch: string;
}): Promise<RegistryRow | null> {
  await ready();
  if (row.id !== undefined) {
    const result = await pool().query<RegistryRow>(
      `UPDATE registry SET name = $2, folder = $3, branch = $4, last_refresh = now() WHERE id = $1 RETURNING ${columns}`,
      [row.id, row.name, row.folder, row.branch],
    );
    return result.rows[0] ?? null;
  }
  const result = await pool().query<RegistryRow>(
    `INSERT INTO registry (name, folder, branch, last_refresh) VALUES ($1, $2, $3, now()) RETURNING ${columns}`,
    [row.name, row.folder, row.branch],
  );
  return result.rows[0] ?? null;
}
