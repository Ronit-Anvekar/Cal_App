const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const port = process.env.PORT || 4000;

app.use(bodyParser.json());
app.use(cors());

// Postgres pool - read connection settings from env (docker-compose sets these)
const pool = new Pool({
  host: process.env.PGHOST || 'db',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'postgres',
  database: process.env.PGDATABASE || 'billingdb',
  port: process.env.PGPORT ? Number(process.env.PGPORT) : 5432,
});

async function initDb() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS invoices (
        id SERIAL PRIMARY KEY,
        customer TEXT NOT NULL,
        amount NUMERIC(12,2) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS invoices_history (
        id SERIAL PRIMARY KEY,
        orig_id INTEGER,
        customer TEXT NOT NULL,
        amount NUMERIC(12,2) NOT NULL,
        archived_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );
    `);
  } finally {
    client.release();
  }
}

app.get('/health', async (req, res) => {
  // basic db check
  try {
    const r = await pool.query('SELECT 1 as ok');
    res.json({ status: 'ok', db: r.rows[0].ok === 1 });
  } catch (e) {
    res.status(500).json({ status: 'error', message: e.message });
  }
});

// list active invoices
app.get('/api/invoices', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, customer, amount, created_at FROM invoices ORDER BY id ASC');
    res.json(result.rows);
  } catch (e) {
    console.error('GET /api/invoices error', e);
    res.status(500).json({ error: e.message });
  }
});

// create invoice
app.post('/api/invoices', async (req, res) => {
  const { customer, amount } = req.body || {};
  if (!customer || amount === undefined) {
    return res.status(400).json({ error: 'customer and amount required' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO invoices (customer, amount) VALUES ($1, $2) RETURNING id, customer, amount, created_at',
      [customer, amount]
    );
    res.status(201).json(result.rows[0]);
  } catch (e) {
    console.error('POST /api/invoices error', e);
    res.status(500).json({ error: e.message });
  }
});

// delete (archive) single invoice by id
app.delete('/api/invoices/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: 'invalid id' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const invoice = (await client.query('SELECT id, customer, amount FROM invoices WHERE id=$1', [id])).rows[0];
    if (!invoice) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'not found' });
    }
    await client.query('INSERT INTO invoices_history (orig_id, customer, amount) VALUES ($1,$2,$3)', [invoice.id, invoice.customer, invoice.amount]);
    await client.query('DELETE FROM invoices WHERE id=$1', [id]);
    await client.query('COMMIT');
    res.json({ deleted: id });
  } catch (e) {
    await client.query('ROLLBACK');
    console.error('DELETE /api/invoices/:id error', e);
    res.status(500).json({ error: e.message });
  } finally {
    client.release();
  }
});

// clear all: move current invoices to history
app.post('/api/invoices/clear', async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // move all to history
    await client.query(`
      INSERT INTO invoices_history (orig_id, customer, amount)
      SELECT id, customer, amount FROM invoices
    `);
    // delete all
    await client.query('DELETE FROM invoices');
    await client.query('COMMIT');
    res.json({ cleared: true });
  } catch (e) {
    await client.query('ROLLBACK');
    console.error('POST /api/invoices/clear error', e);
    res.status(500).json({ error: e.message });
  } finally {
    client.release();
  }
});

// get history
app.get('/api/invoices/history', async (req, res) => {
  try {
    const result = await pool.query('SELECT orig_id, customer, amount, archived_at FROM invoices_history ORDER BY archived_at DESC');
    res.json(result.rows);
  } catch (e) {
    console.error('GET /api/invoices/history error', e);
    res.status(500).json({ error: e.message });
  }
});

// start server after DB init
initDb().then(()=>{
  app.listen(port, ()=>console.log('Backend running on',port));
}).catch(err=>{
  console.error('Failed to init DB',err);
  process.exit(1);
});
