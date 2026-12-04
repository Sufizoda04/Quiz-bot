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

// Darsliklar va mavzular
router.get('/courses', wrap(admin.courses));
router.post('/courses', wrap(admin.createCourse));
router.put('/courses/:id', wrap(admin.updateCourse));
router.delete('/courses/:id', wrap(admin.deleteCourse));
router.get('/courses/:id/topics', wrap(admin.courseTopics));
router.post('/courses/:id/topics', wrap(admin.createTopic));
router.put('/topics/:id', wrap(admin.updateTopic));
router.delete('/topics/:id', wrap(admin.deleteTopic));

// Mavzu ruxsatlari (kimga ochiq)
router.get('/topics/:id/access', wrap(admin.topicAccess));
router.put('/topics/:id/access', wrap(admin.updateTopicAccess));

// O'quvchilar
router.get('/students', wrap(admin.students));
router.get('/students/:id', wrap(admin.studentDetail));
router.patch('/students/:id', wrap(admin.updateStudent));
router.delete('/students/:id', wrap(admin.deleteStudent));
router.put('/students/:id/access', wrap(admin.setStudentAccess));
router.post('/students/:id/open-next', wrap(admin.openNextForStudent));

// Natijalar
router.get('/results', wrap(admin.results));
router.get('/results/:id', wrap(admin.resultDetail));

// Savollar
router.get('/questions', wrap(admin.questions));
router.post('/questions', wrap(admin.createQuestion));
router.post('/questions/bulk', wrap(admin.bulkQuestions));
router.put('/questions/:id', wrap(admin.updateQuestion));
router.delete('/questions/:id', wrap(admin.deleteQuestion));

// Sozlamalar
router.get('/settings', wrap(admin.settings));
router.put('/settings', wrap(admin.updateSettings));

module.exports = router;
