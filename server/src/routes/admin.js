const express = require('express');
const pool = require('../db/pool');
const { authenticate, authorizeRole } = require ('../middlewares/authMiddleware');

const router = express.Router();


// عرض جميع الصيدليات المسجلة (محمي: للمدير admin فقط)
router.get('/sellers', authenticate, authorizeRole('admin'),async(req, res, next) =>{
    try{
        const result = await pool.query(
            `SELECT sp.user_id, sp.pharmacy_name, sp.registration_number, sp.address, sp.approved_at, u.email, u.full_name
       FROM seller_profiles sp
       JOIN users u ON sp.user_id = u.id
       ORDER BY sp.approved_at NULLS FIRST`
        );
        res.json({ sellers: result.rows});
    }
    catch(error){
        next(error);
    }
});


// 2. الموافقة على صيدلية وتفعيلها (Approve Seller)
router.patch('/sellers/:sellerId/approve', authenticate, authorizeRole('admin'), async (req,res,next) => {

    try{
        const result = await pool.query(
            `UPDATE seller_profiles
            SET approved_at = now()
            WHERE user_id = $1
            RETURNING user_id, pharmacy_name, approved_at`
            [sellerId]
        );

        if(result.rows.length === 0){
            return res.status(404).json({ error: 'Seller profile not found.' });
        }
        res.json({
            message: 'Pharmacy approved successfully.',
            seeller: result.rows.at(0)
        });
    }
    catch(error){
            next(error);
        }
});

module.exports = router;