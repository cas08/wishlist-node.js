import { Router } from 'express';
import * as Users from '../controllers/users.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { makeUploader } from '../middleware/upload.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/me', Users.getMe);
router.post('/me/avatar', makeUploader('avatar'), Users.uploadAvatar);
router.delete('/me/avatar', Users.deleteAvatar);

router.get('/', authorize('ADMIN'), Users.listUsers);
router.get('/:id', authorize('ADMIN'), Users.getUser);

export default router;
