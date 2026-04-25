import { Router } from 'express';
import * as Items from '../controllers/items.controller.js';
import * as Enrich from '../controllers/enrich.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.post('/enrich', Enrich.enrich);
router.put('/:itemId', Items.update);
router.delete('/:itemId', Items.remove);

export default router;
