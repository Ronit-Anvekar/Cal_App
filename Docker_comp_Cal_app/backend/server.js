const express = require('express');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const port = 4000;

app.use(express.json());

const pool = new Pool({
  host: process.env.POSTGRES_HOST || 'db',
  port: process.env.POSTGRES_PORT || 5432,
  user: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || 'postgres',
  database: process.env.POSTGRES_DB || 'calcdb',
});

async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS history (
      id SERIAL PRIMARY KEY,
      a NUMERIC NOT NULL,
      b NUMERIC NOT NULL,
      op TEXT NOT NULL,
      result NUMERIC NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
    )
  `);
}

app.post('/api/calc', async (req, res) => {
  const { a, b, op } = req.body;
  if (typeof a !== 'number' || typeof b !== 'number') {
    return res.status(400).json({ error: 'a and b must be numbers' });
  }
  let result;
  try {
    switch (op) {
      case 'add': result = a + b; break;
      case 'sub': result = a - b; break;
      case 'mul': result = a * b; break;
      case 'div':
        if (b === 0) return res.status(400).json({ error: 'division by zero' });
        result = a / b; break;
      default:
        return res.status(400).json({ error: 'unknown operation' });
    }

    await pool.query(
      'INSERT INTO history (a,b,op,result) VALUES ($1,$2,$3,$4)',
      [a, b, op, result]
    );

    return res.json({ result });
  } catch (err) {
    console.error('calc error:', err);
    return res.status(500).json({ error: 'server error' });
  }
});

app.get('/api/history', async (req, res) => {
  try {
    const r = await pool.query('SELECT id,a,b,op,result,created_at FROM history ORDER BY id DESC LIMIT 10');
    return res.json(r.rows);
  } catch (err) {
    console.error('history error:', err);
    return res.status(500).json({ error: 'server error' });
  }
});

app.get('/health', (req, res) => res.send('ok'));

async function start() {
  const maxRetries = 10;
  for (let i = 0; i < maxRetries; i++) {
    try {
      await pool.query('SELECT 1');
      console.log('DB ready');
      break;
    } catch (err) {
      console.log(`DB not ready, retry ${i+1}/${maxRetries}`);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
  try {
    await ensureTable();
    console.log('Ensured history table');
  } catch (err) {
    console.error('Could not ensure table:', err);
  }

  app.listen(port, () => console.log(`Calc backend listening on ${port}`));
}

start();
