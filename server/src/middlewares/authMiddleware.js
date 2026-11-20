const jwt = require('jsonwebtoken');

//داله التحقق من بطاقه الدخول (Authentication)
function authenticate(req,res,next){
    //قراءة البطاقه من رأس الطلب
    const authHeader = req.headers.authorization;

    if(!authHeader || !authHeader.startsWith('Bearer ')){
        return res.status(401).json({error: 'Access denied. No token provided.' })
    }
    
    const token = authHeader.split(' ').at(1);

    try{
        //فك تشفير البطاقه و التأكد من صحتها باستخدام المفتاح السري
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        //حفظ بيانات المتخدم داخل الطلب ليستخدمهاالكود التالي
        req.user = decoded;

        //السماح بالمرور للخطوه التاليه
        next();
    }
    catch(error){
        return res.status(401).json({error: 'Invalid or expired token.' });
    }
}

//داله التأكد من الصلاحيه او الدور (Authorization)
function authorizeRole(...allowedRoles){
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)){
            return res.status(403).json({
                error: 'Forbidden. You do not have premission to perform this action.'
            });
        }
        next();
    };
}

module.exports = {
    authenticate,
    authorizeRole,
};