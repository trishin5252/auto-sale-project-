const express = require('express');
const router = express.Router();
const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'auto_sale_db',
  password: 'nikita22816382281',
  port: 5432,
});

const isDirector = async (req, res, next) => {
  try {
    const userCookie = req.cookies.user;
    
    if (!userCookie) {
      return res.status(401).json({ error: 'Не авторизован' });
    }

    const user = typeof userCookie === 'string' ? JSON.parse(userCookie) : userCookie;
    
    const result = await pool.query(
      `SELECT r.name as role_name 
       FROM users u 
       JOIN roles r ON u.role_id = r.id 
       WHERE u.id = $1`,
      [user.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Пользователь не найден' });
    }
    
    const userRole = result.rows[0].role_name;
    
    // Проверяем права
    if (userRole !== 'director' && userRole !== 'developer') {
      return res.status(403).json({ error: 'Доступ запрещен' });
    }
    
    req.userRole = userRole;
    next();
  } catch (err) {
    console.error('Auth check error:', err);
    res.status(500).json({ error: 'Ошибка проверки прав' });
  }
};


router.get('/users', isDirector, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.id, u.username, u.email, u.is_banned, u.ban_reason, u.ban_until, r.name as role 
      FROM users u JOIN roles r ON u.role_id = r.id
      ORDER BY u.id
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/users/ban/:id', isDirector, async (req, res) => {
  const { reason, days } = req.body;
  const currentRole = req.userRole; 
  const targetId = parseInt(req.params.id);
  
  try {
    const targetCheck = await pool.query(`
      SELECT u.role_id, r.name as role_name FROM users u 
      JOIN roles r ON u.role_id = r.id WHERE u.id = $1
    `, [targetId]);
    
    if (targetCheck.rows.length === 0) return res.status(404).json({ error: 'Пользователь не найден' });
    
    const targetRoleName = targetCheck.rows[0].role_name;
    
    if (currentRole === 'director') {
      if (targetRoleName === 'director' || targetRoleName === 'developer') {
        return res.status(403).json({ error: 'Нет прав для блокировки' });
      }
    }
    
    const banUntil = days ? new Date(Date.now() + parseInt(days) * 24 * 60 * 60 * 1000).toISOString() : null;
    
    await pool.query(
      'UPDATE users SET is_banned = TRUE, ban_reason = $1, ban_until = $2 WHERE id = $3',
      [reason, banUntil, targetId]
    );
    res.json({ status: 'ok' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/users/unban/:id', isDirector, async (req, res) => {
  const currentRole = req.userRole; 
  const targetId = parseInt(req.params.id);
  
  try {
    const targetCheck = await pool.query(`
      SELECT r.name as role_name FROM users u 
      JOIN roles r ON u.role_id = r.id WHERE u.id = $1
    `, [targetId]);
    
    if (targetCheck.rows.length === 0) return res.status(404).json({ error: 'Пользователь не найден' });
    
    const targetRoleName = targetCheck.rows[0].role_name;
    
    if (currentRole === 'director') {
      if (targetRoleName === 'director' || targetRoleName === 'developer') {
        return res.status(403).json({ error: 'Нет прав для разблокировки' });
      }
    }
    
    await pool.query('UPDATE users SET is_banned = FALSE, ban_reason = NULL, ban_until = NULL WHERE id = $1', [targetId]);
    res.json({ status: 'ok' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/users/role/:id', isDirector, async (req, res) => {
  const { roleId } = req.body;
  const newRoleId = parseInt(roleId);
  const currentRole = req.userRole; 
  const targetId = parseInt(req.params.id);
  
  try {
    if (isNaN(newRoleId)) return res.status(400).json({ error: 'Неверный ID роли' });

    const targetCheck = await pool.query(`
      SELECT r.name as role_name FROM users u 
      JOIN roles r ON u.role_id = r.id WHERE u.id = $1
    `, [targetId]);
    
    if (targetCheck.rows.length === 0) return res.status(404).json({ error: 'Пользователь не найден' });
    
    const targetRoleName = targetCheck.rows[0].role_name;
    
    const newRoleCheck = await pool.query('SELECT name FROM roles WHERE id = $1', [newRoleId]);
    const newRoleName = newRoleCheck.rows[0]?.name || 'user';
    
    if (currentRole === 'developer') {
      if (newRoleName === 'developer') {
        return res.status(403).json({ error: 'Роль разработчика уникальна и не может быть назначена' });
      }
    }
    
    if (currentRole === 'director') {
      if (targetRoleName === 'director' || targetRoleName === 'developer') {
        return res.status(403).json({ error: 'Нет прав для изменения роли этого пользователя' });
      }
      if (newRoleName === 'director' || newRoleName === 'developer') {
        return res.status(403).json({ error: 'Нет прав для назначения этой роли' });
      }
      const allowedSwitch = 
        (targetRoleName === 'user' && newRoleName === 'manager') ||
        (targetRoleName === 'manager' && newRoleName === 'user');
        
      if (!allowedSwitch) {
        return res.status(403).json({ error: 'Гендиректор может менять роль только между Пользователем и Менеджером' });
      }
    }
    
    await pool.query('UPDATE users SET role_id = $1 WHERE id = $2', [newRoleId, targetId]);
    res.json({ status: 'ok' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/users/:id', isDirector, async (req, res) => {
  const currentRole = req.userRole; 
  const targetId = parseInt(req.params.id);
  
  try {
    const targetCheck = await pool.query(`
      SELECT r.name as role_name FROM users u 
      JOIN roles r ON u.role_id = r.id WHERE u.id = $1
    `, [targetId]);
    
    if (targetCheck.rows.length === 0) return res.status(404).json({ error: 'Пользователь не найден' });
    
    const targetRoleName = targetCheck.rows[0].role_name;
    
    if (currentRole === 'director') {
      if (targetRoleName === 'director' || targetRoleName === 'developer') {
        return res.status(403).json({ error: 'Нет прав для удаления' });
      }
    }
    
    await pool.query('DELETE FROM users WHERE id = $1', [targetId]);
    res.json({ status: 'ok' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;