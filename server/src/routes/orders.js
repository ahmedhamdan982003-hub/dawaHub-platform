const express = require('express');
const pool = require('../db/pool');
const { authenticate, authorizeRole } = require('../middlewares/authMiddleware');

const router = express.Router();


// 1. إنشاء طلب شراء جديد (للمشترين فقط)

router.post('/', authenticate, authorizeRole('buyer'), async (req, res, next) => {
  const { items } = req.body; // مصفوفة تحتوي على: [{ inventory_batch_id, quantity }]
  const buyerId = req.user.userId;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain at least one item.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let subtotal = 0;
    const processedItems = [];

    // المرور على كل دواء في السلة للتحقق من توفره وحساب سعره
    for (const item of items) {
      const { inventory_batch_id, quantity } = item;

      if (!inventory_batch_id || !quantity || quantity <= 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Each item must have a valid inventory_batch_id and quantity > 0.' });
      }

      // جلب بيانات الدفعة واسم الدواء مع قفل الصف لمنع تضارب الطلبات المتزامنة
      const batchResult = await client.query(
        `SELECT ib.id, ib.quantity_available, ib.unit_price, ib.expires_on, p.name AS product_name
         FROM inventory_batches ib
         JOIN products p ON ib.product_id = p.id
         WHERE ib.id = $1
         FOR UPDATE OF ib`,
        [inventory_batch_id]
      );

      const batch = batchResult.rows.at(0);

      if (!batch) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: `Inventory batch #${inventory_batch_id} not found.` });
      }

      if (new Date(batch.expires_on) < new Date().setHours(0, 0, 0, 0)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `Batch #${inventory_batch_id} has expired.` });
      }

      if (batch.quantity_available < quantity) {
        await client.query('ROLLBACK');
        return res.status(400).json({ 
          error: `Insufficient stock for ${batch.product_name}. Available: ${batch.quantity_available}` 
        });
      }

      const unitPrice = Number(batch.unit_price);
      const lineTotal = unitPrice * quantity;
      subtotal += lineTotal;

      processedItems.push({
        inventory_batch_id: batch.id,
        product_name_snapshot: batch.product_name,
        quantity,
        unit_price: unitPrice,
        line_total: lineTotal
      });

      // خصم الكمية المشتراة من المخزون
      await client.query(
        'UPDATE inventory_batches SET quantity_available = quantity_available - $1 WHERE id = $2',
        [quantity, batch.id]
      );
    }

    // إنشاء سجل الطلب الرئيسي في جدول orders
    const orderResult = await client.query(
      `INSERT INTO orders (buyer_id, status, subtotal, discount_total, total)
       VALUES ($1, 'pending', $2, 0, $2)
       RETURNING id, buyer_id, status, subtotal, total, created_at`,
      [buyerId, subtotal]
    );
    const newOrder = orderResult.rows.at(0);

    // إضافة تفاصيل المنتجات في جدول order_items
    for (const pItem of processedItems) {
      await client.query(
        `INSERT INTO order_items (order_id, inventory_batch_id, product_name_snapshot, quantity, unit_price, line_total)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [newOrder.id, pItem.inventory_batch_id, pItem.product_name_snapshot, pItem.quantity, pItem.unit_price, pItem.line_total]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Order placed successfully.',
      order: {
        ...newOrder,
        items: processedItems
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
});

// 2. عرض طلبات المشتري السابقة (My Orders)

router.get('/my-orders', authenticate, authorizeRole('buyer'), async (req, res, next) => {
  const buyerId = req.user.userId;

  try {
    const result = await pool.query(
      `SELECT id, status, subtotal, discount_total, total, created_at
       FROM orders
       WHERE buyer_id = $1
       ORDER BY created_at DESC`,
      [buyerId]
    );

    res.json({ orders: result.rows });
  } catch (error) {
    next(error);
  }
});

// 3. عرض تفاصيل فاتورة محددة (View Invoice)

router.get('/:orderId', authenticate, authorizeRole('buyer'), async (req, res, next) => {
  const { orderId } = req.params;
  const buyerId = req.user.userId;

  try {
    // جلب بيانات الطلب الرئيسية والتأكد أنه يخص هذا المشتري
    const orderResult = await pool.query(
      `SELECT id, status, subtotal, discount_total, total, created_at
       FROM orders
       WHERE id = $1 AND buyer_id = $2`,
      [orderId, buyerId]
    );

    const order = orderResult.rows.at(0);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    // جلب تفاصيل الأدوية داخل الفاتورة مع اسم الصيدلية
    const itemsResult = await pool.query(
      `SELECT oi.id, oi.product_name_snapshot, oi.quantity, oi.unit_price, oi.line_total, sp.pharmacy_name
       FROM order_items oi
       JOIN inventory_batches ib ON oi.inventory_batch_id = ib.id
       JOIN seller_profiles sp ON ib.seller_id = sp.user_id
       WHERE oi.order_id = $1`,
      [orderId]
    );

    res.json({
      invoice: {
        ...order,
        items: itemsResult.rows
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;