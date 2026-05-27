const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = './uploads/avatars';
if (!fs.existsSync(uploadsDir)){
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const userCookie = req.cookies.user;
    const userId = userCookie ? (typeof userCookie === 'string' ? JSON.parse(userCookie).id : userCookie.id) : 'unknown';
    cb(null, 'avatar-' + userId + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|gif|webp/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Только изображения (jpeg, jpg, png, gif, webp)'));
  }
});

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'auto_sale_db',
  password: 'nikita22816382281',
  port: 5432,
});

const getUserIdFromCookie = (req) => {
  const userCookie = req.cookies.user;
  if (!userCookie) return null;
  const user = typeof userCookie === 'string' ? JSON.parse(userCookie) : userCookie;
  return user.id;
};

// Загрузка аватара
router.post('/avatar', upload.single('avatar'), async (req, res) => {
  const userId = getUserIdFromCookie(req);
  if (!userId) {
    return res.status(401).json({ error: 'Не авторизован' });
  }
  
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Файл не загружен' });
    }
    
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    
    await pool.query(
      'UPDATE users SET avatar_url = $1 WHERE id = $2',
      [avatarUrl, userId]
    );
    
    res.json({ avatar_url: avatarUrl });
  } catch (err) {
    console.error('Error uploading avatar:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/purchases', async (req, res) => {
  const userId = getUserIdFromCookie(req);
  if (!userId) {
    return res.status(401).json({ error: 'Не авторизован' });
  }
  
  try {
    const result = await pool.query(`
      SELECT 
        p.purchase_date, 
        p.price, 
        c.brand, 
        c.model, 
        c.year,
        COALESCE(
          (SELECT url FROM car_images ci WHERE ci.car_id = c.id AND ci.is_main = 1 LIMIT 1),
          c.image_url
        ) as car_image
      FROM purchases p
      JOIN cars c ON p.car_id = c.id
      WHERE p.user_id = $1
      ORDER BY p.purchase_date DESC
    `, [userId]);
    
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching purchases:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/data', async (req, res) => {
  const userId = getUserIdFromCookie(req);
  if (!userId) {
    return res.status(401).json({ error: 'Не авторизован' });
  }
  
  try {
    const result = await pool.query(`
      SELECT u.username, u.email, u.avatar_url, r.name as role
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = $1
    `, [userId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error fetching profile:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

router.put('/email', async (req, res) => {
  const userId = getUserIdFromCookie(req);
  if (!userId) {
    return res.status(401).json({ error: 'Не авторизован' });
  }
  
  const { email } = req.body;
  
  if (!email) {
    return res.status(400).json({ error: 'Email обязателен' });
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Некорректный формат email' });
  }
  
  try {
    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1 AND id != $2',
      [email, userId]
    );
    
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Этот email уже используется' });
    }
    
    await pool.query(
      'UPDATE users SET email = $1 WHERE id = $2',
      [email, userId]
    );
    
    res.json({ message: 'Email успешно обновлен', email });
  } catch (err) {
    console.error('Error updating email:', err);
    res.status(500).json({ error: 'Ошибка при обновлении email' });
  }
});

module.exports = router;