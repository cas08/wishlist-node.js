import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { env } from './env.js';
import { prisma } from '../db/index.js';

export function initPassport() {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return;
  }

  passport.use(
    new GoogleStrategy(
      {
        clientID: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        callbackURL: env.GOOGLE_CALLBACK_URL,
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) return done(new Error('Google profile has no email'));

          let user = await prisma.user.findUnique({ where: { googleId: profile.id } });
          if (!user) {
            user = await prisma.user.findUnique({ where: { email } });
            if (user) {
              user = await prisma.user.update({
                where: { id: user.id },
                data: {
                  googleId: profile.id,
                  avatarUrl: user.avatarUrl ?? profile.photos?.[0]?.value ?? null,
                },
              });
            } else {
              user = await prisma.user.create({
                data: {
                  name: profile.displayName || email.split('@')[0],
                  email,
                  googleId: profile.id,
                  avatarUrl: profile.photos?.[0]?.value ?? null,
                },
              });
            }
          }
          return done(null, {
            userId: user.id,
            email: user.email,
            role: user.role,
          });
        } catch (err) {
          return done(err as Error);
        }
      },
    ),
  );
}
