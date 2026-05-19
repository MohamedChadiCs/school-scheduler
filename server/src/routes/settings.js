import { Router } from 'express';
import { db, newId } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const settingsRouter = Router();
settingsRouter.use(authenticate);

settingsRouter.get('/', (req, res, next) => {
  try {
    res.json(db.settings.get());
  } catch (e) { next(e); }
});

settingsRouter.put('/', (req, res, next) => {
  try {
    const { smtpHost, smtpPort, smtpUser, smtpPass, senderEmail, senderName } = req.body;
    const updated = db.settings.update({ smtpHost, smtpPort, smtpUser, smtpPass, senderEmail, senderName });
    res.json(updated);
  } catch (e) { next(e); }
});
