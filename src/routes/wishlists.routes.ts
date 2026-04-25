import { Router } from 'express';
import * as Wishlists from '../controllers/wishlists.controller.js';
import * as Items from '../controllers/items.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { makeUploader } from '../middleware/upload.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/', Wishlists.list);
router.post('/', Wishlists.create);
router.get('/:id', Wishlists.getById);
router.put('/:id', Wishlists.update);
router.delete('/:id', Wishlists.remove);

router.post('/:id/cover', makeUploader('cover'), Wishlists.uploadCover);
router.delete('/:id/cover', Wishlists.deleteCover);

router.get('/:id/items', Items.list);
router.post('/:id/items', Items.create);

export default router;
