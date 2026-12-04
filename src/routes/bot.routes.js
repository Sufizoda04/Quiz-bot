const botController = require('../controllers/botController');

function registerBotRoutes(bot) {
  bot.start(botController.start);
  bot.help(botController.help);
  bot.on('contact', botController.contact);
  bot.on('text', botController.text);
  bot.on('message', botController.fallback);
}

module.exports = registerBotRoutes;
