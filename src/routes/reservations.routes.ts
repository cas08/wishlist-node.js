import { Router } from 'express';
import * as Reservations from '../controllers/reservations.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/', Reservations.list);
router.post('/', Reservations.create);
router.post('/:id/fulfill', Reservations.fulfill);
router.post('/:id/cancel', Reservations.cancel);

export default router;
