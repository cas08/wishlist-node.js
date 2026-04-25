import { Router } from 'express';
import authRoutes from './auth.routes.js';
import usersRoutes from './users.routes.js';
import wishlistsRoutes from './wishlists.routes.js';
import itemsRoutes from './items.routes.js';
import reservationsRoutes from './reservations.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/wishlists', wishlistsRoutes);
router.use('/items', itemsRoutes);
router.use('/reservations', reservationsRoutes);

export default router;
