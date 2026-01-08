import pg from 'pg';

const passwordRaw = '5SUJv/s9*Cw8/f2';
const passwordEncoded = encodeURIComponent(passwordRaw);
const connectionString = `postgresql://postgres:${passwordEncoded}@db.rcxdcymjrzmaodzpzdoi.supabase.co:5432/postgres`;

const pool = new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false }
});

async function debugSchema() {
    try {
        const client = await pool.connect();

        const tables = ['sessions', 'participants', 'answers', 'questions'];

        for (const table of tables) {
            console.log(`\n--- Schema for table: ${table} ---`);
            const cols = await client.query(`
                SELECT column_name, data_type, is_nullable
                FROM information_schema.columns 
                WHERE table_name = $1 AND table_schema = 'public'
                ORDER BY ordinal_position
            `, [table]);
            console.table(cols.rows);
        }

        // Also check if there are any sessions/participants right now
        const sessionCount = await client.query('SELECT COUNT(*) FROM sessions');
        console.log(`\nTotal sessions: ${sessionCount.rows[0].count}`);

        const partCount = await client.query('SELECT COUNT(*) FROM participants');
        console.log(`Total participants: ${partCount.rows[0].count}`);

        // Get latest session slug for testing
        const latestSession = await client.query('SELECT slug FROM sessions ORDER BY created_at DESC LIMIT 1');
        if (latestSession.rows.length > 0) {
            console.log(`Latest session slug: ${latestSession.rows[0].slug}`);
        }

        client.release();
    } catch (err) {
        console.error('Debug Error:', err);
    } finally {
        await pool.end();
    }
}

debugSchema();
