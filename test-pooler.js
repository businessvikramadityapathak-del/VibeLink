import pg from 'pg';

const passwordRaw = '5SUJv/s9*Cw8/f2';
const passwordEncoded = encodeURIComponent(passwordRaw);
const projectId = 'rcxdcymjrzmaodzpzdoi';

// Supabase Pooler Connection String
const host = 'aws-0-ap-southeast-1.pooler.supabase.com';
const user = `postgres.rcxdcymjrzmaodzpzdoi`;
const connectionString = `postgresql://${user}:${passwordEncoded}@${host}:5432/postgres`;




const pool = new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false }
});

async function testPooler() {
    try {
        console.log('Connecting to Pooler:', host);
        const client = await pool.connect();
        console.log('Connected!');
        const res = await client.query('SELECT now()');
        console.log('Time from DB:', res.rows[0].now);
        client.release();
    } catch (err) {
        console.error('Pooler Error:', err);
    } finally {
        await pool.end();
    }
}

testPooler();
