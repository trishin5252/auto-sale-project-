const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Настройка хранилища для фото
const uploadsDir = './uploads';
if (!fs.existsSync(uploadsDir)){
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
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
    cb(new Error('Разрешены только изображения (jpeg, jpg, png, gif, webp)'));
  }
});

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'auto_sale_db',
  password: 'nikita22816382281',
  port: 5432,
});

// Middleware для проверки прав
const checkManager = async (req, res, next) => {
  try {
    const userCookie = req.cookies.user;
    if (!userCookie) return res.status(401).json({ error: 'Не авторизован' });
    
    const user = typeof userCookie === 'string' ? JSON.parse(userCookie) : userCookie;
    const result = await pool.query(`SELECT r.name as role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = $1`, [user.id]);
    
    if (result.rows.length === 0) return res.status(401).json({ error: 'Пользователь не найден' });
    
    const userRole = result.rows[0].role_name;
    if (userRole !== 'manager' && userRole !== 'director' && userRole !== 'developer') {
      return res.status(403).json({ error: 'Доступ запрещен' });
    }
    next();
  } catch (err) {
    res.status(500).json({ error: 'Ошибка проверки прав' });
  }
};

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        c.*,
        COALESCE(
          (SELECT url FROM car_images ci WHERE ci.car_id = c.id AND ci.is_main = 1 LIMIT 1),
          c.image_url
        ) as display_image_url
      FROM cars c
      ORDER BY c.year DESC
    `);
    
    const carsWithImages = result.rows.map(car => ({
      ...car,
      image_url: car.display_image_url || car.image_url
    }));
    
    res.json(carsWithImages);
  } catch (err) {
    console.error('Error fetching cars:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/', checkManager, upload.single('image'), async (req, res) => {
  const { brand, model, year, price, mileage, description, status } = req.body;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
  
  try {
    const result = await pool.query(
      'INSERT INTO cars (brand, model, year, price, mileage, description, status, image_url) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
      [brand, model, year, price, mileage, description, status || 'available', imageUrl]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', checkManager, upload.single('image'), async (req, res) => {
  const { brand, model, year, price, mileage, description, status, currentImage } = req.body;
  
  try {
    const currentCar = await pool.query('SELECT image_url FROM cars WHERE id = $1', [req.params.id]);
    let imageUrl = currentImage || (currentCar.rows[0] ? currentCar.rows[0].image_url : null);
    
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    }

    if (!brand || !model || !year || !price || !mileage) {
      return res.status(400).json({ error: 'Заполните все обязательные поля' });
    }

    const result = await pool.query(
      'UPDATE cars SET brand=$1, model=$2, year=$3, price=$4, mileage=$5, description=$6, status=$7, image_url=$8 WHERE id=$9 RETURNING *',
      [brand, model, year, price, mileage, description, status || 'available', imageUrl, req.params.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Автомобиль не найден' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error updating car:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/buy', async (req, res) => {
  try {
    const userCookie = req.cookies.user;
    if (!userCookie) return res.status(401).json({ error: 'Нужно войти в систему' });
    const user = typeof userCookie === 'string' ? JSON.parse(userCookie) : userCookie;
    
    const carCheck = await pool.query('SELECT * FROM cars WHERE id = $1', [req.params.id]);
    if (carCheck.rows.length === 0) return res.status(404).json({ error: 'Автомобиль не найден' });
    
    const car = carCheck.rows[0];
    if (car.status !== 'available') return res.status(400).json({ error: 'Автомобиль уже продан' });
    
    await pool.query('UPDATE cars SET status = $1 WHERE id = $2', ['sold', req.params.id]);
    await pool.query('INSERT INTO purchases (user_id, car_id, price) VALUES ($1, $2, $3)', [user.id, req.params.id, car.price]);
    
    res.json({ message: 'Автомобиль успешно куплен' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/comments', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.id, c.text, c.created_at, u.username, u.role_id, u.id as user_id 
      FROM comments c JOIN users u ON c.user_id = u.id 
      WHERE c.car_id = $1 ORDER BY c.created_at ASC
    `, [req.params.id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/comments', async (req, res) => {
  try {
    const userCookie = req.cookies.user;
    if (!userCookie) return res.status(401).json({ error: 'Нужно войти в систему' });
    const user = typeof userCookie === 'string' ? JSON.parse(userCookie) : userCookie;
    
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'Текст комментария пуст' });

    const result = await pool.query(
      'INSERT INTO comments (car_id, user_id, text) VALUES ($1, $2, $3) RETURNING *',
      [req.params.id, user.id, text]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/comments/:commentId', async (req, res) => {
  try {
    const userCookie = req.cookies.user;
    if (!userCookie) return res.status(401).json({ error: 'Нужно войти в систему' });
    const user = typeof userCookie === 'string' ? JSON.parse(userCookie) : userCookie;
    
    const comment = await pool.query('SELECT * FROM comments WHERE id = $1', [req.params.commentId]);
    if (comment.rows.length === 0) return res.status(404).json({ error: 'Комментарий не найден' });

    const authorId = comment.rows[0].user_id;
    const roleResult = await pool.query(`SELECT r.name as role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = $1`, [user.id]);
    const currentRole = roleResult.rows[0]?.role_name;
    
    const isAuthor = authorId === user.id;
    const isAdmin = currentRole === 'director' || currentRole === 'developer';

    if (!isAuthor && !isAdmin) return res.status(403).json({ error: 'Нет прав' });

    await pool.query('DELETE FROM comments WHERE id = $1', [req.params.commentId]);
    res.json({ status: 'ok' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;