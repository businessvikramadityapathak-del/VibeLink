import pg from 'pg';

// Connection details from your migration script
const password = encodeURIComponent('5SUJv/s9*Cw8/f2');
const connectionString = `postgresql://postgres:${password}@db.rcxdcymjrzmaodzpzdoi.supabase.co:5432/postgres`;

const pool = new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false }
});

async function checkStats() {
    const client = await pool.connect();
    try {
        console.log('--- VibeLink Traffic stats ---');

        const sessionsRes = await client.query('SELECT COUNT(*) FROM sessions');
        console.log(`Total Game Sessions: ${sessionsRes.rows[0].count}`);

        const participantsRes = await client.query('SELECT COUNT(*) FROM participants');
        console.log(`Total Participants Joined: ${participantsRes.rows[0].count}`);

        const recentSessions = await client.query('SELECT * FROM sessions ORDER BY created_at DESC LIMIT 5');
        console.log('\n--- Most recent 5 sessions ---');
        recentSessions.rows.forEach(s => {
            console.log(`- [${s.mode.toUpperCase()}] ${s.slug} (Status: ${s.status})`);
        });

    } catch (err) {
        console.error('Error fetching stats:', err);
    } finally {
        client.release();
        await pool.end();
    }
}

checkStats();
