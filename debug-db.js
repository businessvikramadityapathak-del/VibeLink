import pg from 'pg';

const passwordRaw = '5SUJv/s9*Cw8/f2';
const passwordEncoded = encodeURIComponent(passwordRaw);
const connectionString = `postgresql://postgres:${passwordEncoded}@db.rcxdcymjrzmaodzpzdoi.supabase.co:5432/postgres`;

console.log('Testing connection to:', connectionString.replace(passwordEncoded, '***'));

const pool = new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false }
});

async function test() {
    try {
        console.log('Connecting...');
        const client = await pool.connect();
        console.log('Connected! Querying...');
        const res = await client.query('SELECT NOW()');
        console.log('Result:', res.rows[0]);
        client.release();
    } catch (err) {
        console.error('Connection FAILED:', err);
    } finally {
        await pool.end();
    }
}

test();
