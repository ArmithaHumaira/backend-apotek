require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Memulai proses seeding database apotek_db...');

  // 1. Seed 1 akun Admin default
  const hashedAdminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@apotek.com' },
    update: {},
    create: {
      nama: 'Admin Apotek',
      email: 'admin@apotek.com',
      password: hashedAdminPassword,
      role: 'ADMIN',
    },
  });
  console.log(`Akun admin siap: ${admin.email} (role: ${admin.role})`);

  // 2. Seed 1 akun Kasir default
  const hashedKasirPassword = await bcrypt.hash('kasir123', 10);
  const kasir = await prisma.user.upsert({
    where: { email: 'kasir@apotek.com' },
    update: {},
    create: {
      nama: 'Kasir Apotek',
      email: 'kasir@apotek.com',
      password: hashedKasirPassword,
      role: 'KASIR',
    },
  });
  console.log(`Akun kasir siap: ${kasir.email} (role: ${kasir.role})`);

  // 3. Seed 1 akun Driver default
  const hashedDriverPassword = await bcrypt.hash('driver123', 10);
  const driver = await prisma.user.upsert({
    where: { email: 'driver@apotek.com' },
    update: {},
    create: {
      nama: 'Driver Apotek',
      email: 'driver@apotek.com',
      password: hashedDriverPassword,
      role: 'DRIVER',
    },
  });
  console.log(`Akun driver siap: ${driver.email} (role: ${driver.role})`);

  // 4. Seed 1 akun User default
  const hashedUserPassword = await bcrypt.hash('user123', 10);
  const user = await prisma.user.upsert({
    where: { email: 'user@apotek.com' },
    update: {},
    create: {
      nama: 'User Apotek',
      email: 'user@apotek.com',
      password: hashedUserPassword,
      role: 'USER',
    },
  });
  console.log(`Akun user siap: ${user.email} (role: ${user.role})`);

  // 5. Seed 5 sample produk apotek (idempotent berdasarkan namaProduk)
  const sampleProducts = [
    {
      namaProduk: 'Paracetamol 500mg',
      harga: 5000,
      stok: 100,
      keterangan: 'Obat penurun demam dan pereda nyeri ringan hingga sedang (strip 10 kaplet).',
    },
    {
      namaProduk: 'Amoxicillin 500mg',
      harga: 12000,
      stok: 50,
      keterangan: 'Antibiotik spektrum luas untuk infeksi bakteri. Gunakan sesuai resep dokter (strip 10 kapsul).',
    },
    {
      namaProduk: 'Vitamin C 1000mg',
      harga: 25000,
      stok: 80,
      keterangan: 'Suplemen daya tahan tubuh dan antioksidan harian (botol 30 tablet).',
    },
    {
      namaProduk: 'OBH Combi',
      harga: 18000,
      stok: 60,
      keterangan: 'Sirup obat batuk hitam untuk meredakan batuk berdahak (botol 100ml).',
    },
    {
      namaProduk: 'Antasida Doen',
      harga: 7000,
      stok: 90,
      keterangan: 'Obat maag untuk menetralkan asam lambung dan meredakan nyeri ulu hati (strip 10 tablet kunyah).',
    },
  ];

  let createdCount = 0;
  for (const item of sampleProducts) {
    const existing = await prisma.product.findFirst({
      where: { namaProduk: item.namaProduk },
    });

    if (!existing) {
      await prisma.product.create({ data: item });
      createdCount++;
    }
  }

  console.log(`Seeding produk selesai: ${createdCount} produk baru ditambahkan.`);
}

main()
  .catch((error) => {
    console.error('Gagal melakukan seeding database:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
