import { Router } from 'express';
import { db, newId } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const settingsRouter = Router();
settingsRouter.use(authenticate);

settingsRouter.get('/', async (req, res, next) => {
  try {
    const settings = await db.settings.get();
    res.json(settings);
  } catch (e) { next(e); }
});

settingsRouter.put('/', async (req, res, next) => {
  try {
    const { smtpHost, smtpPort, smtpUser, smtpPass, senderEmail, senderName } = req.body;
    const updated = await db.settings.update({ smtpHost, smtpPort, smtpUser, smtpPass, senderEmail, senderName });
    res.json(updated);
  } catch (e) { next(e); }
});
