import pg from 'pg';

const password = encodeURIComponent('5SUJv/s9*Cw8/f2');
const connectionString = `postgresql://postgres:${password}@db.rcxdcymjrzmaodzpzdoi.supabase.co:5432/postgres`;

const pool = new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false }
});

const schema = `
-- Drop existing tables to ensure clean slate
DROP TABLE IF EXISTS answers CASCADE;
DROP TABLE IF EXISTS participants CASCADE;
DROP TABLE IF EXISTS questions CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS question_packs CASCADE;

-- Create Sessions
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(6) UNIQUE NOT NULL,
    type VARCHAR(20) NOT NULL,
    mode VARCHAR(20) NOT NULL,
    status VARCHAR(20) DEFAULT 'waiting',
    questions JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create Questions
CREATE TABLE questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    text TEXT NOT NULL,
    category VARCHAR(50),
    level INTEGER DEFAULT 1,
    hint TEXT
);

-- Create Participants
CREATE TABLE participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES sessions(id),
    name VARCHAR(50) NOT NULL,
    avatar VARCHAR(10),
    is_host BOOLEAN DEFAULT false,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create Answers
CREATE TABLE answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES sessions(id),
    question_id UUID REFERENCES questions(id),
    participant_id UUID REFERENCES participants(id),
    answer_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Seed Basic Questions
INSERT INTO questions (text, category, level, hint) VALUES
('What is your idea of a perfect day?', 'general', 1, 'Think morning to night'),
('If you could have dinner with anyone, dead or alive, who would it be?', 'general', 1, 'Celebrity, historical figure, or relative?'),
('What is a goal you are currently working towards?', 'ambition', 2, 'Career, personal, or fitness?'),
('What is your biggest fear?', 'deep', 3, 'Heights, failure, spiders?'),
('What is one thing you would change about the world?', 'deep', 3, 'Politics, environment, society?');
`;

async function migrate() {
    console.log('Connecting to Supabase...');
    const client = await pool.connect();
    try {
        console.log('Running Schema...');
        await client.query(schema);
        console.log('Schema applied successfully!');
    } catch (err) {
        console.error('Migration failed:', err);
        import('fs').then(fs => fs.writeFileSync('migration-error.log', JSON.stringify(err, Object.getOwnPropertyNames(err), 2)));
    } finally {
        client.release();
        await pool.end();
    }
}

migrate();
