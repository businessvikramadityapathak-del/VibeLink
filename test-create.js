import pg from 'pg';

const passwordRaw = '5SUJv/s9*Cw8/f2';
const passwordEncoded = encodeURIComponent(passwordRaw);
const connectionString = `postgresql://postgres:${passwordEncoded}@db.rcxdcymjrzmaodzpzdoi.supabase.co:5432/postgres`;

const pool = new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false }
});

async function testCreate() {
    let client;
    try {
        client = await pool.connect();
        console.log('Connected to DB');

        const type = 'dual';
        const mode = 'friendship';
        const creator_alias = 'Tester';
        const questions = [
            { id: 101, text: "What brings you here today?", level: 1, type: "text" }
        ];
        const slug = 'TEST99';

        console.log('Inserting session...');
        const sessionRes = await client.query(
            `INSERT INTO sessions (slug, type, mode, status, questions) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [slug, type, mode, 'waiting', JSON.stringify(questions)]
        );
        const session = sessionRes.rows[0];
        console.log('Session inserted:', session.id);

        console.log('Inserting participant...');
        await client.query(
            `INSERT INTO participants (session_id, name, avatar, is_host) VALUES ($1, $2, $3, true)`,
            [session.id, creator_alias, '👽']
        );
        console.log('Participant inserted');

        // Clean up
        await client.query('DELETE FROM participants WHERE session_id = $1', [session.id]);
        await client.query('DELETE FROM sessions WHERE id = $1', [session.id]);
        console.log('Cleanup successful');

    } catch (err) {
        console.error('Test Create Error:', err);
    } finally {
        if (client) client.release();
        await pool.end();
    }
}

testCreate();
