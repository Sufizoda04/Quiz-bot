const express = require('express');
const admin = require('../controllers/adminController');
const { finalizeStaleSessions } = require('../controllers/quizController');
const { localOnly, adminAuth } = require('../middlewares/auth.middleware');

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.use(localOnly, adminAuth);

// Tashlab ketilgan testlar natijalar ro'yxatida ko'rinishi uchun yakunlanadi
router.use(
  wrap(async (req, res, next) => {
    await finalizeStaleSessions();
    next();
  }),
);

router.post('/login', wrap(admin.login));
router.get('/stats', wrap(admin.stats));

router.get('/students', wrap(admin.students));
router.get('/students/:id', wrap(admin.studentDetail));

router.get('/results', wrap(admin.results));
router.get('/results/:id', wrap(admin.resultDetail));

router.get('/hadiths', wrap(admin.hadiths));
router.post('/hadiths', wrap(admin.createHadith));
router.put('/hadiths/:id', wrap(admin.updateHadith));
router.patch('/hadiths/:id/open', wrap(admin.toggleHadith));
router.delete('/hadiths/:id', wrap(admin.deleteHadith));

router.get('/questions', wrap(admin.questions));
router.post('/questions', wrap(admin.createQuestion));
router.put('/questions/:id', wrap(admin.updateQuestion));
router.delete('/questions/:id', wrap(admin.deleteQuestion));

module.exports = router;
