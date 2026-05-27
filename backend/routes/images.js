const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'uploads', 'cars');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'car-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Только изображения'));
    }
  }
});

router.post('/:carId/images', upload.array('image', 10), async (req, res) => {
  try {
    const { carId } = req.params;
    const db = req.app.get('db');
    
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'Файлы не загружены' });
    }

    const newImages = [];

    const existingImages = await db.query(
      'SELECT COUNT(*) FROM car_images WHERE car_id = $1',
      [carId]
    );
    
    const isFirstImage = parseInt(existingImages.rows[0].count) === 0;

    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const imageUrl = `/uploads/cars/${file.filename}`;
      
      const isMain = (isFirstImage && i === 0) ? 1 : 0;
      
      const result = await db.query(
        'INSERT INTO car_images (car_id, url, is_main) VALUES ($1, $2, $3) RETURNING *',
        [carId, imageUrl, isMain]
      );

      newImages.push(result.rows[0]);
      
      if (isFirstImage && i === 0) {
        await db.query(
          'UPDATE cars SET image_url = $1 WHERE id = $2',
          [imageUrl, carId]
        );
      }
    }

    res.json({ message: 'Изображения загружены', images: newImages });
  } catch (error) {
    console.error('Ошибка загрузки:', error);
    res.status(500).json({ error: 'Ошибка: ' + error.message });
  }
});

router.patch('/:carId/images/:imageId/main', async (req, res) => {
  try {
    const { carId, imageId } = req.params;
    const db = req.app.get('db');

    const imageResult = await db.query(
      'SELECT url FROM car_images WHERE id = $1 AND car_id = $2',
      [imageId, carId]
    );
    
    if (imageResult.rows.length === 0) {
      return res.status(404).json({ error: 'Фото не найдено' });
    }
    
    const newMainUrl = imageResult.rows[0].url;

    await db.query('UPDATE car_images SET is_main = 0 WHERE car_id = $1', [carId]);
    await db.query('UPDATE car_images SET is_main = 1 WHERE id = $1', [imageId]);
    
    await db.query(
      'UPDATE cars SET image_url = $1 WHERE id = $2',
      [newMainUrl, carId]
    );
    
    res.json({ message: 'Главное фото установлено' });
  } catch (error) {
    console.error('Ошибка:', error);
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:carId/images/:imageId', async (req, res) => {
  try {
    const { carId, imageId } = req.params;
    const db = req.app.get('db');

    const result = await db.query(
      'SELECT * FROM car_images WHERE id = $1 AND car_id = $2',
      [imageId, carId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Фото не найдено' });
    }

    const image = result.rows[0];
    const filePath = path.join(__dirname, '..', image.url);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await db.query('DELETE FROM car_images WHERE id = $1', [imageId]);
    
    const remainingImages = await db.query(
      'SELECT * FROM car_images WHERE car_id = $1 ORDER BY id LIMIT 1',
      [carId]
    );
    
    if (remainingImages.rows.length > 0) {
      const newMain = remainingImages.rows[0];
      await db.query('UPDATE car_images SET is_main = 1 WHERE id = $1', [newMain.id]);
      await db.query(
        'UPDATE cars SET image_url = $1 WHERE id = $2',
        [newMain.url, carId]
      );
    } else {
      await db.query(
        'UPDATE cars SET image_url = NULL WHERE id = $1',
        [carId]
      );
    }
    
    res.json({ message: 'Удалено' });
  } catch (error) {
    console.error('Ошибка:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/:carId/images', async (req, res) => {
  try {
    const { carId } = req.params;
    const db = req.app.get('db');

    const result = await db.query(
      'SELECT * FROM car_images WHERE car_id = $1 ORDER BY is_main DESC, id ASC',
      [carId]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;