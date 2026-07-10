import dotenv from 'dotenv';
dotenv.config();

import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('❌ DATABASE_URL is not set in .env');
  console.error('💡 Set it in server/.env like: DATABASE_URL="mysql://user:password@localhost:3306/interviewmate_db"');
  process.exit(1);
}

// Ensure the connection string uses the 'mariadb://' protocol format for the driver
const driverConnectionString = connectionString.startsWith('mysql://')
  ? connectionString.replace(/^mysql:\/\//, 'mariadb://')
  : connectionString;

// Instantiate the Prisma MariaDB adapter factory
const adapter = new PrismaMariaDb(driverConnectionString);

// Instantiate the PrismaClient with the adapter
const prisma = new PrismaClient({ adapter });

export default prisma;
