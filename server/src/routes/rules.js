import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const rulesRouter = Router();
rulesRouter.use(authenticate);

rulesRouter.get('/', (req, res, next) => {
  try {
    const rules = db.rule.findMany({ include: { blocks: true, connections: true } });
    res.json(rules);
  } catch (e) { next(e); }
});

rulesRouter.get('/:id', (req, res, next) => {
  try {
    const rule = db.rule.findUnique({ where: { id: req.params.id }, include: { blocks: true, connections: true } });
    if (!rule) return res.status(404).json({ error: 'Not found' });
    res.json(rule);
  } catch (e) { next(e); }
});

rulesRouter.post('/', (req, res, next) => {
  try {
    const { name, description, ruleType, priority, blocks, connections } = req.body;
    const rule = db.rule.create({ data: { name, description, ruleType: ruleType||'soft', priority: priority||5 } });
    if (blocks?.length) {
      for (const b of blocks) db.ruleBlock.create({ data: { ...b, ruleId: rule.id } });
    }
    if (connections?.length) {
      for (const c of connections) db.ruleConnection.create({ data: { ...c, ruleId: rule.id } });
    }
    const full = db.rule.findUnique({ where: { id: rule.id }, include: { blocks: true, connections: true } });
    res.status(201).json(full);
  } catch (e) { next(e); }
});

rulesRouter.put('/:id', (req, res, next) => {
  try {
    const { name, description, ruleType, priority, enabled, blocks, connections } = req.body;
    db.ruleConnection.deleteMany({ where: { ruleId: req.params.id } });
    db.ruleBlock.deleteMany({ where: { ruleId: req.params.id } });
    db.rule.update({ where: { id: req.params.id }, data: { name, description, ruleType, priority, enabled } });
    if (blocks?.length) {
      for (const b of blocks) db.ruleBlock.create({ data: { ...b, ruleId: req.params.id } });
    }
    if (connections?.length) {
      for (const c of connections) db.ruleConnection.create({ data: { ...c, ruleId: req.params.id } });
    }
    const rule = db.rule.findUnique({ where: { id: req.params.id }, include: { blocks: true, connections: true } });
    res.json(rule);
  } catch (e) { next(e); }
});

rulesRouter.patch('/:id/toggle', (req, res, next) => {
  try {
    const rule = db.rule.findUnique({ where: { id: req.params.id } });
    if (!rule) return res.status(404).json({ error: 'Not found' });
    const updated = db.rule.update({ where: { id: req.params.id }, data: { enabled: !rule.enabled } });
    res.json(updated);
  } catch (e) { next(e); }
});

rulesRouter.delete('/:id', (req, res, next) => {
  try {
    db.rule.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});
