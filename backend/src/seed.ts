import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const adapter = new PrismaMariaDb({
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '',
  database: 'capsgo',
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const hashedPassword = await bcrypt.hash('password123', 10);

  await prisma.user.upsert({
    where: { email: 'operator@sdn003samarinda.sch.id' },
    update: {},
    create: {
      name: 'Operator SDN 003',
      email: 'operator@sdn003samarinda.sch.id',
      username: 'operator',
      password: hashedPassword,
      role: 'operator',
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'guru@sdn003samarinda.sch.id' },
    update: {},
    create: {
      name: 'Budi Santoso, S.Pd',
      email: 'guru@sdn003samarinda.sch.id',
      username: 'guru_budi',
      password: hashedPassword,
      role: 'guru',
      isActive: true,
    },
  });

  await prisma.schoolProfile.upsert({
    where: { id: 1 },
    update: {},
    create: {
      schoolName: 'SDN 003 Samarinda',
      shortDescription: 'Sekolah Dasar Negeri 003 Samarinda',
      address: 'Samarinda, Kalimantan Timur',
    },
  });

  console.log('Seed completed');
}

main().catch(console.error).finally(() => prisma.$disconnect());
