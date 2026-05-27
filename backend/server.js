require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const cookieParser = require('cookie-parser');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;


app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'auto_sale_db',
  password: 'nikita22816382281',
  port: 5432,
});

pool.connect((err, client, release) => {
  if (err) {
    console.error(' Ошибка подключения к PostgreSQL:', err.message);
  } else {
    console.log(' PostgreSQL подключен');
    release();
  }
});

const initDatabase = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id SERIAL PRIMARY KEY,
        name TEXT UNIQUE NOT NULL
      )
    `);

    const roles = ['user', 'manager', 'director', 'developer'];
    for (const role of roles) {
      await pool.query(
        'INSERT INTO roles (name) VALUES ($1) ON CONFLICT (name) DO NOTHING',
        [role]
      );
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role_id INTEGER DEFAULT 1 REFERENCES roles(id),
        is_banned BOOLEAN DEFAULT FALSE,
        ban_reason TEXT,
        ban_until TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        avatar_url TEXT
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS cars (
        id SERIAL PRIMARY KEY,
        brand TEXT NOT NULL,
        model TEXT NOT NULL,
        year INTEGER NOT NULL,
        price NUMERIC NOT NULL,
        mileage INTEGER NOT NULL,
        description TEXT,
        status TEXT DEFAULT 'available',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        image_url TEXT
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS car_images (
        id SERIAL PRIMARY KEY,
        car_id INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
        url TEXT NOT NULL,
        is_main BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS purchases (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id),
        car_id INTEGER NOT NULL REFERENCES cars(id),
        purchase_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const userCount = await pool.query('SELECT COUNT(*) FROM users');
    if (parseInt(userCount.rows[0].count) === 0) {
      const devRole = await pool.query("SELECT id FROM roles WHERE name = 'developer'");
      if (devRole.rows.length > 0) {
        await pool.query(
          `INSERT INTO users (username, email, password, role_id) 
           VALUES ($1, $2, $3, $4)`,
          ['developer', 'dev@autosale.ru', '$2b$10$Xo...', devRole.rows[0].id]
        );
        console.log(' Создан аккаунт разработчика: developer / dev123');
      }
    }

    console.log(' Таблицы инициализированы');
  } catch (err) {
    console.error(' Ошибка инициализации БД:', err);
  }
};

initDatabase();

app.set('db', pool);

const authRouter = require('./routes/auth');
const carsRouter = require('./routes/cars');
const imagesRouter = require('./routes/images');
const adminRouter = require('./routes/admin');
const profileRouter = require('./routes/profile'); 

app.use('/api/auth', authRouter);
app.use('/api/cars', carsRouter);
app.use('/api/cars', imagesRouter);
app.use('/api/admin', adminRouter);
app.use('/api/profile', profileRouter); 

app.listen(PORT, () => {
  console.log(` Сервер запущен на порту ${PORT}`);
  console.log(` Доступен по адресу: http://localhost:${PORT}`);
});

process.on('SIGINT', async () => {
  await pool.end();
  console.log(' PostgreSQL отключен');
  process.exit(0);
});