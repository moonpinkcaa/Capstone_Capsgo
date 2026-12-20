/**
 * Salin satu kali seluruh data dari MySQL lokal (XAMPP) ke PostgreSQL (Neon).
 * Tabel tujuan harus sudah dibuat (`prisma7 db push`) dan masih kosong.
 *
 *   MYSQL_URL="mysql://root:@localhost:3306/capsgo" PG_URL="postgres://..." npx tsx src/scripts/copyMysqlToPostgres.ts
 */
import mariadb from 'mariadb';
import { Client } from 'pg';

const BATCH = 200;

async function main() {
  const mysqlUrl = new URL(process.env.MYSQL_URL || 'mysql://root:@localhost:3306/capsgo');
  if (!process.env.PG_URL) throw new Error('PG_URL belum diatur.');

  const my = await mariadb.createConnection({
    host: mysqlUrl.hostname,
    port: Number(mysqlUrl.port || 3306),
    user: decodeURIComponent(mysqlUrl.username),
    password: decodeURIComponent(mysqlUrl.password),
    database: mysqlUrl.pathname.slice(1),
    dateStrings: true, // hindari pergeseran zona waktu: tanggal disalin persis apa adanya
    bigIntAsNumber: true,
  });
  const pg = new Client({ connectionString: process.env.PG_URL });
  await pg.connect();

  try {
    const { rows: tables } = await pg.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> '_prisma_migrations'`,
    );
    const { rows: fks } = await pg.query<{ child: string; parent: string }>(
      `SELECT DISTINCT tc.table_name AS child, ccu.table_name AS parent
       FROM information_schema.table_constraints tc
       JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = tc.constraint_name
       WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'`,
    );

    // Urutkan agar tabel induk diisi sebelum tabel anak (foreign key).
    const remaining = new Set(tables.map((t) => t.table_name));
    const order: string[] = [];
    while (remaining.size) {
      const ready = [...remaining].filter((t) => !fks.some((fk) => fk.child === t && fk.parent !== t && remaining.has(fk.parent)));
      if (!ready.length) throw new Error(`Siklus foreign key: ${[...remaining].join(', ')}`);
      ready.sort().forEach((t) => { order.push(t); remaining.delete(t); });
    }

    for (const table of order) {
      const { rows: [{ count }] } = await pg.query(`SELECT COUNT(*)::int AS count FROM "${table}"`);
      if (count > 0) throw new Error(`Tabel tujuan "${table}" tidak kosong (${count} baris). Dibatalkan agar data tidak dobel.`);
    }

    await pg.query('BEGIN');
    for (const table of order) {
      const { rows: columns } = await pg.query<{ column_name: string; udt_name: string }>(
        `SELECT column_name, udt_name FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position`,
        [table],
      );
      const names = columns.map((c) => c.column_name);
      const boolColumns = new Set(columns.filter((c) => c.udt_name === 'bool').map((c) => c.column_name));
      const source: Record<string, unknown>[] = await my.query(`SELECT ${names.map((n) => `\`${n}\``).join(', ')} FROM \`${table}\``);

      for (let start = 0; start < source.length; start += BATCH) {
        const chunk = source.slice(start, start + BATCH);
        const values: unknown[] = [];
        const tuples = chunk.map((row) => `(${names.map((name) => {
          let value = row[name];
          if (boolColumns.has(name) && value !== null) value = Boolean(Number(value));
          values.push(value);
          return `$${values.length}`;
        }).join(', ')})`);
        await pg.query(`INSERT INTO "${table}" (${names.map((n) => `"${n}"`).join(', ')}) VALUES ${tuples.join(', ')}`, values);
      }

      // Lanjutkan nomor id otomatis dari id terbesar yang disalin.
      if (names.includes('id')) {
        await pg.query(
          `SELECT setval(pg_get_serial_sequence($1, 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 1), (SELECT MAX(id) FROM "${table}") IS NOT NULL)
           WHERE pg_get_serial_sequence($1, 'id') IS NOT NULL`,
          [`"${table}"`],
        );
      }
      console.log(`  ${table}: ${source.length} baris`);
    }
    await pg.query('COMMIT');

    // Verifikasi jumlah baris.
    let mismatch = 0;
    for (const table of order) {
      const [{ n }] = await my.query(`SELECT COUNT(*) AS n FROM \`${table}\``);
      const { rows: [{ count }] } = await pg.query(`SELECT COUNT(*)::int AS count FROM "${table}"`);
      if (Number(n) !== count) { mismatch++; console.error(`  ! ${table}: MySQL ${n} vs Postgres ${count}`); }
    }
    console.log(mismatch ? `\n${mismatch} tabel tidak cocok.` : `\nSelesai: ${order.length} tabel tersalin, jumlah baris cocok semua.`);
    if (mismatch) process.exitCode = 1;
  } catch (error) {
    await pg.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    await my.end();
    await pg.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
