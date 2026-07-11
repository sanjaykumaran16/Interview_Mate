import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

// ─── Sample admin user ────────────────────────────────────────────────────────

const adminUser = {
  name: 'Admin User',
  email: 'admin@interviewmate.com',
  password: 'admin123',
};

// ─── Seed functions ───────────────────────────────────────────────────────────

const seedAdminUser = async () => {
  const existing = await prisma.user.findUnique({
    where: { email: adminUser.email },
  });

  if (existing) {
    console.log('👤 Admin user already exists — skipping.');
    return;
  }

  const passwordHash = bcrypt.hashSync(adminUser.password, 12);

  const admin = await prisma.user.create({
    data: {
      name: adminUser.name,
      email: adminUser.email,
      passwordHash,
      isActive: true,
      profile: {
        create: {
          bio: 'Platform administrator',
          targetRole: 'Admin',
        },
      },
    },
  });

  console.log('✅ Admin user created');
  console.log(`   Name:     ${admin.name}`);
  console.log(`   Email:    ${admin.email}`);
  console.log(`   Password: ${adminUser.password}`);
};

// ─── Main ─────────────────────────────────────────────────────────────────────

const seedDatabase = async () => {
  try {
    console.log('🌱 Starting database seeding (Prisma / MySQL)...\n');

    await prisma.$connect();
    console.log('✅ Database connected');

    await seedAdminUser();

    console.log('\n🎉 Seeding completed successfully!');
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
};

seedDatabase();