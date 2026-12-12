const express = require('express');
const pool = require('../db/pool');
const { authenticate, authorizeRole } = require('../middlewares/authMiddleware');

const router = express.Router();


// 1. قسم التصنيفات (Categories)


// عرض جميع التصنيفات (متاح للجميع)
router.get('/categories', async (req, res, next) => {
  try {
    const result = await pool.query('SELECT id, name FROM categories ORDER BY name ASC');
    res.json({ categories: result.rows });
  } catch (error) {
    next(error);
  }
});

// إضافة تصنيف جديد (محمي: للبائع والمدير فقط)
router.post('/categories', authenticate, authorizeRole('seller', 'admin'), async (req, res, next) => {
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Category name is required.' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO categories (name) VALUES ($1) RETURNING id, name',
      [name.trim()]
    );
    res.status(201).json({
      message: 'Category created successfully.',
      category: result.rows.at(0)
    });
  } catch (error) {
    // منع تكرار اسم التصنيف
    if (error.code === '23505') {
      return res.status(409).json({ error: 'This category already exists.' });
    }
    next(error);
  }
});


// 2. قسم كتالوج الأدوية والمنتجات (Products)


// عرض جميع المنتجات النشطة مع اسم التصنيف (متاح للجميع)
router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT p.id, p.name, p.description, p.product_code, p.image_url, p.is_otc,
              c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.is_active = true
       ORDER BY p.created_at DESC`
    );
    res.json({ products: result.rows });
  } catch (error) {
    next(error);
  }
});

// إضافة منتج/دواء جديد للكتالوج (محمي: للبائع والمدير فقط)
router.post('/', authenticate, authorizeRole('seller', 'admin'), async (req, res, next) => {
  const { category_id, name, description, product_code, image_url, is_otc } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Product name is required.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO products (category_id, name, description, product_code, image_url, is_otc)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, category_id, name, description, product_code, image_url, is_otc, created_at`,
      [
        category_id || null,
        name.trim(),
        description || '',
        product_code || null,
        image_url || null,
        is_otc !== undefined ? is_otc : true
      ]
    );

    res.status(201).json({
      message: 'Product added successfully.',
      product: result.rows.at(0)
    });
  } catch (error) {
    // منع تكرار كود المنتج (Barcode/SKU)
    if (error.code === '23505') {
      return res.status(409).json({ error: 'A product with this code already exists.' });
    }
    // إذا أدخل رقم تصنيف غير موجود في قاعدة البيانات
    if (error.code === '23503') {
      return res.status(400).json({ error: 'Invalid category_id provided.' });
    }
    next(error);
  }
});

module.exports = router;