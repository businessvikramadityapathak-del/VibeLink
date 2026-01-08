import pg from 'pg';

const passwordRaw = '5SUJv/s9*Cw8/f2';
const passwordEncoded = encodeURIComponent(passwordRaw);
const connectionString = `postgresql://postgres:${passwordEncoded}@db.rcxdcymjrzmaodzpzdoi.supabase.co:5432/postgres`;

const pool = new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false }
});

async function test() {
    try {
        const client = await pool.connect();

        // Check for 'questions' table
        const tablesRes = await client.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
        `);
        console.log('Tables:', tablesRes.rows.map(r => r.table_name));

        // Check columns in 'sessions'
        const sessionsCols = await client.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'sessions'
        `);
        console.log('Sessions Columns:', sessionsCols.rows);

        client.release();
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await pool.end();
    }
}

test();
