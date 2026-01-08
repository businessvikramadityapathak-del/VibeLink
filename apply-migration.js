import pg from 'pg';

const passwordRaw = '5SUJv/s9*Cw8/f2';
const passwordEncoded = encodeURIComponent(passwordRaw);
const connectionString = `postgresql://postgres:${passwordEncoded}@db.rcxdcymjrzmaodzpzdoi.supabase.co:5432/postgres`;

const pool = new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false }
});

async function migrate() {
    const client = await pool.connect();
    try {
        console.log('Starting migration...');

        // 1. Add 'mode' column if missing
        await client.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='questions' AND column_name='mode') THEN 
                    ALTER TABLE questions ADD COLUMN mode TEXT; 
                    RAISE NOTICE 'Added mode column';
                END IF; 
            END $$;
        `);

        // 2. Add 'type' column if missing
        await client.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='questions' AND column_name='type') THEN 
                    ALTER TABLE questions ADD COLUMN type TEXT DEFAULT 'text'; 
                END IF; 
            END $$;
        `);

        // 3. Add 'options' column if missing
        await client.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='questions' AND column_name='options') THEN 
                    ALTER TABLE questions ADD COLUMN options JSONB; 
                END IF; 
            END $$;
        `);

        // 4. Add 'created_at' if missing (it wasn't in the previous check)
        await client.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='questions' AND column_name='created_at') THEN 
                    ALTER TABLE questions ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(); 
                END IF; 
            END $$;
        `);

        console.log('Migration complete.');
    } catch (err) {
        console.error('Migration failed:', err);
    } finally {
        client.release();
        await pool.end();
    }
}

migrate();
