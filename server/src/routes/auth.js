const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

const router = express.Router();

//رابط انشاء الحساب الجديد (Register)

router.post('/register', async (req,res,next) => {
    const{ email, password, full_name, role } = req.body;
    //التأكد من ادخال جميع البيانات الاساسيه
    if(!email || !password || !full_name)
    {
        return res.status(400).json({ error: 'Email, Password, and Full name are required.' });
    }
    
    //تحديد نوع الحساب (اذا لم يحدد افتراضيا مشتري)

    const userRole = role === 'seller' ? 'seller' : 'buyer';

    const client = await pool.connect();
    try{
        //بدء المعامله الامنه
        await client.query('BEGIN');
        
        //تشفير كلمه المرور لحمايتها
        const passwordHash = await bcrypt.hash(password, 10);

        //وارجاع بياناته(users)اضافه المستخدم في جدول 
        const userResult = await client.query(
            `INSERT INTO users (email, password_hash, full_name)
             VALUES ($1 , $2 ,$3)
             RETURNING id, email, full_name, created_at`,
             [email.toLowerCase(), passwordHash, full_name]
        );
        const newUser = userResult.rows.at(0);

          // جلب رقم الدور (role_id) من جدول roles
    const roleResult = await client.query('SELECT id FROM roles WHERE name = $1', [userRole]);
    const roleId = roleResult.rows.at(0).id;

    // ربط المستخدم بدوره في جدول user_roles
    await client.query(
      'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)',
      [newUser.id, roleId]
    );

    // تثبيت التغييرات في قاعدة البيانات
    await client.query('COMMIT');

    res.status(201).json({
      message: 'Account created successfully.',
      user: { ...newUser, role: userRole }
    });
  } catch (error) {
    // في حال حدوث أي خطأ، تراجع عن كل شيء
    await client.query('ROLLBACK');
    
    // إذا كان البريد الإلكتروني مسجلاً مسبقاً (كود الخطأ 23505 في Postgres)
    if (error.code === '23505') {
      return res.status(409).json({ error: 'This email is already registered.' });
    }
    next(error);
  } finally {
    // إعادة الاتصال للمجمع (Pool)
    client.release();
  }
});

// 2. رابط تسجيل الدخول (Login)
router.post('/login', async (req, res, next) => {
  const { email, password } = req.body;

  // if (!email || !password) {
  //   return res.status(400).json({ error: 'Please provide both email and password.' });
  // }

  try {
    // البحث عن المستخدم وجلب دوره
    const result = await pool.query(
      `SELECT u.id, u.email, u.password_hash, u.full_name, u.is_active, r.name AS role
       FROM users u
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       LEFT JOIN roles r ON ur.role_id = r.id
       WHERE u.email = $1`,
      [email.toLowerCase()]
    );

    const user = result.rows.at(0);

    // التأكد من وجود المستخدم وصحة كلمة المرور
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'This account is suspended.' });
    }

    // إنشاء بطاقة الدخول (JWT Token) صالحة لمدة 7 أيام
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Logged in successfully.',
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
    });

module.exports = router;