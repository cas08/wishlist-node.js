import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './db';

async function main() {
  await prisma.$connect();
  app.listen(env.PORT, () => {
    console.log(`Wishlist API running at http://localhost:${env.PORT}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
