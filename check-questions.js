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
        const res = await client.query("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'questions')");
        console.log('Questions table exists:', res.rows[0].exists);
        client.release();
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await pool.end();
    }
}

test();
