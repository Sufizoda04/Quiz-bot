const express = require('express');
const quiz = require('../controllers/quizController');
const { telegramAuth } = require('../middlewares/auth.middleware');

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.use(telegramAuth);

router.get('/me', wrap(quiz.me));
router.get('/hadiths', wrap(quiz.hadiths));
router.post('/quiz/start', wrap(quiz.start));
router.post('/quiz/answer', wrap(quiz.answer));
router.post('/quiz/finish', wrap(quiz.finish));
router.get('/leaderboard', wrap(quiz.leaderboard));
router.get('/history', wrap(quiz.history));
router.get('/history/:id', wrap(quiz.historyDetail));

module.exports = router;
