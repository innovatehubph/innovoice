import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('Admin@InnoVoice2026', 12);
  const periodEnd = new Date();
  periodEnd.setMonth(periodEnd.getMonth() + 12); // 1 year

  const admin = await prisma.user.upsert({
    where: { email: 'admin@innovatehub.ph' },
    update: {},
    create: {
      email: 'admin@innovatehub.ph',
      passwordHash: adminPassword,
      name: 'Boss Marc',
      role: 'ADMIN',
      subscription: {
        create: {
          plan: 'ENTERPRISE',
          status: 'ACTIVE',
          charsLimit: 999999999, // Unlimited for admin
          periodEnd,
        },
      },
    },
  });

  console.log('Admin user created:', admin.email);

  // Create a demo user
  const demoPassword = await bcrypt.hash('Demo@123456', 12);
  const demoPeriodEnd = new Date();
  demoPeriodEnd.setMonth(demoPeriodEnd.getMonth() + 1);

  const demo = await prisma.user.upsert({
    where: { email: 'demo@innovatehub.ph' },
    update: {},
    create: {
      email: 'demo@innovatehub.ph',
      passwordHash: demoPassword,
      name: 'Demo User',
      role: 'USER',
      subscription: {
        create: {
          plan: 'FREE',
          status: 'ACTIVE',
          charsLimit: 10000,
          periodEnd: demoPeriodEnd,
        },
      },
    },
  });

  console.log('Demo user created:', demo.email);

  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
