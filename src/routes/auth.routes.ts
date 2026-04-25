import { Router } from 'express';
import passport from 'passport';
import * as Auth from '../controllers/auth.controller.js';
import { env } from '../config/env.js';
import { signToken } from '../services/auth.service.js';

const router = Router();

router.post('/register', Auth.register);
router.post('/login', Auth.login);
router.post('/request-password-reset', Auth.requestPasswordReset);
router.post('/reset-password', Auth.resetPassword);

// якщо нема - 404
if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
  router.get(
    '/google',
    passport.authenticate('google', { scope: ['profile', 'email'], session: false }),
  );

  router.get(
    '/google/callback',
    passport.authenticate('google', {
      failureRedirect: `${env.FRONTEND_URL}/?oauth=failed`,
      session: false,
    }),
    (req, res) => {
      const user = req.user;
      if (!user) {
        return res.redirect(`${env.FRONTEND_URL}/?oauth=failed`);
      }
      const token = signToken({
        userId: user.userId,
        email: user.email,
        role: user.role,
      });
      res.redirect(`${env.FRONTEND_URL}/?token=${encodeURIComponent(token)}`);
    },
  );
}

export default router;
