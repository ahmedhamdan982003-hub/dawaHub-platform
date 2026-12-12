const express = require('express');
const pool = require('../db/pool');
const { authenticate, authorizeRole } = require('../middlewares/authMiddleware');

const router = express.Router();
const PACKAGING_UNITS = ['Strip', 'Packet', 'Bottle', 'Pack'];


//  تسجيل أو تحديث ملف الصيدلية (Seller Profile)

router.post('/profile', authenticate, authorizeRole('seller'), async (req, res, next) => {
  const { pharmacy_name, registration_number, address } = req.body;
  const userId = req.user.userId; // نأخذ رقم المستخدم من التوكن مباشرة للأمان

  if (!pharmacy_name || !address) {
    return res.status(400).json({ error: 'Pharmacy name and address are required.' });
  }

  try {
    // إدخال بيانات الصيدلية أو تحديثها إذا كانت موجودة مسبقاً (UPSERT)
    const result = await pool.query(
      `INSERT INTO seller_profiles (user_id, pharmacy_name, registration_number, address)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id) DO UPDATE SET
         pharmacy_name = EXCLUDED.pharmacy_name,
         registration_number = EXCLUDED.registration_number,
         address = EXCLUDED.address
       RETURNING user_id, pharmacy_name, registration_number, address, approved_at`,
      [userId, pharmacy_name.trim(), registration_number || null, address.trim()]
    );

    res.status(201).json({
      message: 'Pharmacy profile saved successfully.',
      profile: result.rows.at(0)
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'This registration number is already used.' });
    }
    next(error);
  }
});


//  إضافة دفعة دواء قريبة الانتهاء للمخزون (Add Batch)

router.post('/batches', authenticate, authorizeRole('seller'), async (req, res, next) => {
  const {
    product_id,
    batch_number,
    expires_on,
    quantity_available,
    unit_price,
    discount,
    packaging_unit
  } = req.body;
  const sellerId = req.user.userId;

  if (!product_id || !batch_number || !expires_on || quantity_available === undefined || unit_price === undefined) {
    return res.status(400).json({ error: 'All batch fields (product_id, batch_number, expires_on, quantity_available, unit_price) are required.' });
  }

  const discountValue = discount == null ? 0 : Number(discount);
  const validDiscount =
    discount == null ||
    ((typeof discount === 'number' || typeof discount === 'string') &&
      String(discount).trim() !== '' &&
      Number.isFinite(discountValue));
  if (!validDiscount || discountValue < 0) {
    return res.status(400).json({ error: 'Discount must be a non-negative number.' });
  }
  if (packaging_unit != null && !PACKAGING_UNITS.includes(packaging_unit)) {
    return res.status(400).json({ error: 'Invalid packaging_unit.' });
  }

  try {
    // التأكد أولاً أن الصيدلية أكملت ملفها الشخصي
    const profileCheck = await pool.query(
      'SELECT user_id, approved_at FROM seller_profiles WHERE user_id = $1',
      [sellerId]
    );

    if (profileCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Please complete your pharmacy profile first.' });
    }

    // إضافة الدفعة لجدول المخزون
    const result = await pool.query(
      `INSERT INTO inventory_batches
         (seller_id, product_id, batch_number, expires_on, quantity_available, unit_price, discount, packaging_unit)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        sellerId,
        product_id,
        batch_number.trim(),
        expires_on,
        quantity_available,
        unit_price,
        discountValue,
        packaging_unit ?? null
      ]
    );

    res.status(201).json({
      message: 'Inventory batch added successfully.',
      batch: result.rows.at(0)
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'This batch number already exists for this product in your pharmacy.' });
    }
    if (error.code === '23503') {
      return res.status(400).json({ error: 'Invalid product_id provided.' });
    }
    next(error);
  }
});


// 3. عرض الأدوية المتاحة في السوق مع البحث والفلترة

router.get('/batches', async (req, res, next) => {
  const { search, category_id } = req.query;

  try {
    const conditions = [
      'ib.quantity_available > 0',
      'ib.expires_on >= CURRENT_DATE',
      'p.is_active = true'
    ];
    const values = [];

    // إذا كتب المستخدم كلمة في مربع البحث (يبحث عن اسم الدواء أو الصيدلية أو التصنيف)
    if (search) {
      values.push(`%${search.trim()}%`);
      const idx = values.length;
      conditions.push(`(p.name ILIKE $${idx} OR sp.pharmacy_name ILIKE $${idx} OR c.name ILIKE $${idx})`);
    }

    // إذا اختار المستخدم تصنيفاً محدداً من القائمة المنسدلة
    if (category_id) {
      values.push(category_id);
      conditions.push(`p.category_id = $${values.length}`);
    }

    const query = `
      SELECT 
        ib.id AS batch_id,
        ib.batch_number,
        ib.expires_on,
        ib.quantity_available,
        ib.unit_price,
        ib.discount,
        ib.packaging_unit,
        p.id AS product_id,
        p.name AS product_name,
        p.description,
        p.image_url,
        p.is_otc,
        c.name AS category_name,
        sp.pharmacy_name,
        sp.address AS pharmacy_address
      FROM inventory_batches ib
      JOIN products p ON ib.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      JOIN seller_profiles sp ON ib.seller_id = sp.user_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY ib.expires_on ASC
    `;

    const result = await pool.query(query, values);
    res.json({ available_batches: result.rows });
  } catch (error) {
    next(error);
  }
});

module.exports = router;