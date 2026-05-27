const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'auto_sale_db',
  password: 'nikita22816382281',
  port: 5432,
});

router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;
  
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Все поля обязательны для заполнения' });
  }
  
  try {
    const existing = await pool.query(
      'SELECT id FROM users WHERE username = $1 OR email = $2',
      [username, email]
    );
    
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Пользователь с таким именем или email уже существует' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const roleResult = await pool.query("SELECT id FROM roles WHERE name = 'user'");
    
    await pool.query(
      'INSERT INTO users (username, email, password, role_id) VALUES ($1, $2, $3, $4)',
      [username, email, hashedPassword, roleResult.rows[0].id]
    );
    
    res.status(201).json({ message: 'Пользователь успешно зарегистрирован' });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Ошибка регистрации: ' + err.message });
  }
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Введите логин и пароль' });
  }
  
  try {
    const result = await pool.query(`
      SELECT u.id, u.username, u.password, u.is_banned, u.ban_reason, u.ban_until, r.name as role_name 
      FROM users u 
      JOIN roles r ON u.role_id = r.id 
      WHERE u.username = $1
    `, [username]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }
    
    const user = result.rows[0];
    
    if (user.is_banned) {
      if (user.ban_until && new Date(user.ban_until) < new Date()) {
        await pool.query('UPDATE users SET is_banned = FALSE WHERE id = $1', [user.id]);
      } else {
        return res.status(403).json({ 
          error: 'blocked',
          reason: user.ban_reason,
          until: user.ban_until 
        });
      }
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }
    
    res.cookie('user', JSON.stringify({
      id: user.id,
      username: user.username,
      role: user.role_name
    }), { 
      httpOnly: false,
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: 'lax'
    });
    
    res.json({ 
      message: 'Успешный вход',
      user: {
        id: user.id,
        username: user.username,
        role: user.role_name
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Ошибка сервера: ' + err.message });
  }
});

router.get('/me', async (req, res) => {
  try {
    const userCookie = req.cookies.user;
    
    if (!userCookie) {
      return res.status(401).json({ error: 'Не авторизован' });
    }

    const user = typeof userCookie === 'string' ? JSON.parse(userCookie) : userCookie;
    
    const result = await pool.query(
      'SELECT u.id, u.username, u.avatar_url, r.name as role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = $1',
      [user.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Пользователь не найден' });
    }
    
    res.json({
      id: result.rows[0].id,
      username: result.rows[0].username,
      avatar_url: result.rows[0].avatar_url, 
      role: result.rows[0].role_name
    });
  } catch (err) {
    console.error('Get me error:', err);
    res.status(500).json({ error: 'Ошибка: ' + err.message });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('user');
  res.json({ message: 'Успешный выход' });
});

module.exports = router;