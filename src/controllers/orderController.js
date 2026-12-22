const prisma = require('../config/prisma');

const VALID_DELIVERY_METHODS = ['PICKUP', 'DELIVERY'];
const VALID_PAYMENT_METHODS = ['QRIS', 'COD'];
const VALID_ORDER_STATUSES = [
  'PENDING',
  'DIBAYAR',
  'DIPROSES',
  'SIAP_DIAMBIL',
  'SIAP_DIANTAR',
  'DIANTAR',
  'SELESAI',
  'DIBATALKAN',
];
const DEFAULT_DELIVERY_FEE = 10000;

const ALLOWED_STATUS_TRANSITIONS = {
  PICKUP: {
    PENDING: ['DIPROSES', 'DIBATALKAN'],
    DIBAYAR: ['DIPROSES', 'DIBATALKAN'],
    DIPROSES: ['SIAP_DIAMBIL', 'DIBATALKAN'],
    SIAP_DIAMBIL: ['SELESAI', 'DIBATALKAN'],
    SELESAI: [],
    DIBATALKAN: [],
  },
  DELIVERY: {
    PENDING: ['DIPROSES', 'DIBATALKAN'],
    DIBAYAR: ['DIPROSES', 'DIBATALKAN'],
    DIPROSES: ['SIAP_DIANTAR', 'DIBATALKAN'],
    SIAP_DIANTAR: ['DIBATALKAN'],
    DIANTAR: [],
    SELESAI: [],
    DIBATALKAN: [],
  },
};

const orderInclude = {
  user: {
    select: { id: true, nama: true, email: true, role: true },
  },
  driver: {
    select: { id: true, nama: true, email: true, role: true },
  },
  orderItems: {
    include: {
      product: true,
    },
  },
};

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const parseOrderId = (rawId) => {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
};

// POST /api/orders - Buat pesanan baru (USER, KASIR)
const createOrder = async (req, res) => {
  try {
    const {
      metodePengiriman,
      metodePembayaran,
      alamatPengiriman,
      catatan,
      items,
    } = req.body;

    if (!VALID_DELIVERY_METHODS.includes(metodePengiriman)) {
      return res.status(400).json({
        success: false,
        message: 'metodePengiriman harus PICKUP atau DELIVERY',
      });
    }

    if (!VALID_PAYMENT_METHODS.includes(metodePembayaran)) {
      return res.status(400).json({
        success: false,
        message: 'metodePembayaran harus QRIS atau COD',
      });
    }

    const trimmedAlamat = alamatPengiriman ? String(alamatPengiriman).trim() : '';
    if (metodePengiriman === 'DELIVERY' && !trimmedAlamat) {
      return res.status(400).json({
        success: false,
        message: 'alamatPengiriman wajib diisi untuk metode pengiriman DELIVERY',
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'items pesanan wajib diisi dan tidak boleh kosong',
      });
    }

    // Gabungkan item dengan productId yang sama agar validasi & pengurangan stok akurat
    const qtyByProductId = new Map();
    for (const item of items) {
      const productId = Number(item.productId);
      const qty = Number(item.qty);

      if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(qty) || qty <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Setiap item harus memiliki productId dan qty berupa bilangan bulat positif',
        });
      }

      qtyByProductId.set(productId, (qtyByProductId.get(productId) || 0) + qty);
    }

    // Ongkir dihitung sepenuhnya di server (abaikan nilai ongkir dari client)
    const ongkirValue = metodePengiriman === 'DELIVERY' ? DEFAULT_DELIVERY_FEE : 0;

    const order = await prisma.$transaction(async (tx) => {
      let subtotal = 0;
      const orderItemsData = [];

      for (const [productId, qty] of qtyByProductId.entries()) {
        const product = await tx.product.findUnique({ where: { id: productId } });
        if (!product) {
          throw createHttpError(404, `Produk dengan ID ${productId} tidak ditemukan`);
        }

        if (product.stok < qty) {
          throw createHttpError(
            400,
            `Stok produk "${product.namaProduk}" tidak mencukupi (tersisa: ${product.stok})`
          );
        }

        const decremented = await tx.product.updateMany({
          where: {
            id: productId,
            stok: { gte: qty },
          },
          data: {
            stok: { decrement: qty },
          },
        });

        if (decremented.count === 0) {
          throw createHttpError(
            400,
            `Stok produk "${product.namaProduk}" tidak mencukupi`
          );
        }

        subtotal += product.harga * qty;
        orderItemsData.push({
          productId,
          qty,
          hargaSatuan: product.harga,
        });
      }

      const totalHarga = subtotal + ongkirValue;

      return tx.order.create({
        data: {
          userId: req.user.id,
          metodePengiriman,
          metodePembayaran,
          alamatPengiriman: metodePengiriman === 'DELIVERY' ? trimmedAlamat : null,
          catatan: catatan ? String(catatan).trim() : null,
          ongkir: ongkirValue,
          totalHarga,
          status: 'PENDING',
          orderItems: {
            create: orderItemsData,
          },
        },
        include: orderInclude,
      });
    });

    return res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat',
      data: order,
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.statusCode ? error.message : 'Gagal membuat pesanan',
      ...(statusCode === 500 && { error: error.message }),
    });
  }
};

// GET /api/orders/my-orders - Riwayat pesanan milik USER yang login
const getMyOrders = async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: orderInclude,
      orderBy: { id: 'desc' },
    });

    return res.json({
      success: true,
      message: 'Berhasil mengambil riwayat pesanan',
      data: orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil riwayat pesanan',
      error: error.message,
    });
  }
};

// GET /api/orders - Semua pesanan (ADMIN, KASIR) dengan filter opsional
const getAllOrders = async (req, res) => {
  try {
    const { status, metodePengiriman } = req.query;
    const where = {};

    if (status) {
      const normalizedStatus = String(status).trim().toUpperCase();
      if (!VALID_ORDER_STATUSES.includes(normalizedStatus)) {
        return res.status(400).json({
          success: false,
          message: `Filter status tidak valid. Pilihan: ${VALID_ORDER_STATUSES.join(', ')}`,
        });
      }
      where.status = normalizedStatus;
    }

    if (metodePengiriman) {
      const normalizedMethod = String(metodePengiriman).trim().toUpperCase();
      if (!VALID_DELIVERY_METHODS.includes(normalizedMethod)) {
        return res.status(400).json({
          success: false,
          message: 'Filter metodePengiriman harus PICKUP atau DELIVERY',
        });
      }
      where.metodePengiriman = normalizedMethod;
    }

    const orders = await prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { id: 'desc' },
    });

    return res.json({
      success: true,
      message: 'Berhasil mengambil semua pesanan',
      data: orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pesanan',
      error: error.message,
    });
  }
};

// GET /api/orders/:id - Detail pesanan (pemilik, ADMIN, KASIR, atau DRIVER yang ditugaskan)
const getOrderById = async (req, res) => {
  try {
    const id = parseOrderId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID pesanan tidak valid',
      });
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: orderInclude,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan',
      });
    }

    const isPrivileged = req.user.role === 'ADMIN' || req.user.role === 'KASIR';
    const isOwner = order.userId === req.user.id;
    const isAssignedDriver = req.user.role === 'DRIVER' && order.driverId === req.user.id;

    if (!isPrivileged && !isOwner && !isAssignedDriver) {
      return res.status(403).json({
        success: false,
        message: 'Akses ditolak. Anda tidak memiliki izin untuk melihat pesanan ini.',
      });
    }

    return res.json({
      success: true,
      message: 'Berhasil mengambil detail pesanan',
      data: order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail pesanan',
      error: error.message,
    });
  }
};

// PATCH /api/orders/:id/status - Perbarui status pesanan (ADMIN, KASIR)
const updateOrderStatus = async (req, res) => {
  try {
    const id = parseOrderId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID pesanan tidak valid',
      });
    }

    const { status } = req.body;
    const normalizedStatus = status ? String(status).trim().toUpperCase() : '';

    if (!VALID_ORDER_STATUSES.includes(normalizedStatus)) {
      return res.status(400).json({
        success: false,
        message: `Status tidak valid. Pilihan: ${VALID_ORDER_STATUSES.join(', ')}`,
      });
    }

    if (normalizedStatus === 'DIANTAR') {
      return res.status(400).json({
        success: false,
        message: 'Status DIANTAR hanya dapat diatur oleh driver saat mengambil pengantaran.',
      });
    }

    const existing = await prisma.order.findUnique({
      where: { id },
      include: { orderItems: true },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan',
      });
    }

    if (existing.metodePengiriman === 'DELIVERY' && normalizedStatus === 'SIAP_DIAMBIL') {
      return res.status(400).json({
        success: false,
        message: 'Status SIAP_DIAMBIL hanya berlaku untuk pesanan PICKUP',
      });
    }

    if (existing.metodePengiriman === 'PICKUP' && normalizedStatus === 'SIAP_DIANTAR') {
      return res.status(400).json({
        success: false,
        message: 'Status SIAP_DIANTAR hanya berlaku untuk pesanan DELIVERY',
      });
    }

    const allowedNext =
      ALLOWED_STATUS_TRANSITIONS[existing.metodePengiriman]?.[existing.status] || [];

    if (!allowedNext.includes(normalizedStatus)) {
      let message;
      if (existing.status === 'DIANTAR') {
        message =
          'Pesanan sedang diantar. Hanya driver yang ditugaskan yang dapat menyelesaikan pengantaran melalui endpoint complete-delivery.';
      } else if (allowedNext.length === 0) {
        message = `Status pesanan ${existing.status} bersifat final dan tidak dapat diubah lagi.`;
      } else {
        message = `Transisi status tidak valid dari ${existing.status} ke ${normalizedStatus} untuk pesanan ${existing.metodePengiriman}. Status yang diizinkan: ${allowedNext.join(', ')}.`;
      }

      return res.status(400).json({
        success: false,
        message,
      });
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      // Update bersyarat pada status sebelumnya untuk mencegah race condition & pengembalian stok ganda
      const updated = await tx.order.updateMany({
        where: {
          id,
          status: existing.status,
        },
        data: { status: normalizedStatus },
      });

      if (updated.count === 0) {
        throw createHttpError(
          409,
          'Status pesanan telah diubah oleh proses lain. Silakan coba lagi.'
        );
      }

      // Kembalikan stok hanya sekali saat bertransisi ke DIBATALKAN (DIBATALKAN bersifat terminal)
      if (normalizedStatus === 'DIBATALKAN') {
        for (const item of existing.orderItems) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stok: { increment: item.qty } },
          });
        }
      }

      return tx.order.findUnique({
        where: { id },
        include: orderInclude,
      });
    });

    return res.json({
      success: true,
      message: `Status pesanan berhasil diperbarui menjadi ${normalizedStatus}`,
      data: updatedOrder,
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.statusCode ? error.message : 'Gagal memperbarui status pesanan',
      ...(statusCode === 500 && { error: error.message }),
    });
  }
};

// GET /api/orders/driver/available - Daftar pesanan DELIVERY berstatus SIAP_DIANTAR (DRIVER, ADMIN)
const getAvailableDeliveries = async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        metodePengiriman: 'DELIVERY',
        status: 'SIAP_DIANTAR',
        driverId: null,
      },
      include: orderInclude,
      orderBy: { id: 'asc' },
    });

    return res.json({
      success: true,
      message: 'Berhasil mengambil daftar pesanan siap diantar',
      data: orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil daftar pesanan siap diantar',
      error: error.message,
    });
  }
};

// GET /api/orders/driver/my-deliveries - Daftar pesanan yang ditugaskan ke DRIVER login
const getMyDeliveries = async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { driverId: req.user.id },
      include: orderInclude,
      orderBy: { id: 'desc' },
    });

    return res.json({
      success: true,
      message: 'Berhasil mengambil daftar pengantaran saya',
      data: orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil daftar pengantaran',
      error: error.message,
    });
  }
};

// PATCH /api/orders/:id/take-delivery - Driver mengambil pesanan SIAP_DIANTAR -> DIANTAR
const takeDelivery = async (req, res) => {
  try {
    const id = parseOrderId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID pesanan tidak valid',
      });
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({ where: { id } });
      if (!existing) {
        throw createHttpError(404, 'Pesanan tidak ditemukan');
      }

      if (existing.metodePengiriman !== 'DELIVERY') {
        throw createHttpError(400, 'Pesanan ini bukan pesanan DELIVERY');
      }

      if (existing.status !== 'SIAP_DIANTAR' || existing.driverId !== null) {
        throw createHttpError(400, 'Pesanan tidak tersedia untuk diambil atau sudah diambil driver lain');
      }

      const claimed = await tx.order.updateMany({
        where: {
          id,
          metodePengiriman: 'DELIVERY',
          status: 'SIAP_DIANTAR',
          driverId: null,
        },
        data: {
          driverId: req.user.id,
          status: 'DIANTAR',
        },
      });

      if (claimed.count === 0) {
        throw createHttpError(409, 'Pesanan sudah diambil oleh driver lain');
      }

      return tx.order.findUnique({
        where: { id },
        include: orderInclude,
      });
    });

    return res.json({
      success: true,
      message: 'Pesanan berhasil diambil untuk diantar',
      data: updatedOrder,
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.statusCode ? error.message : 'Gagal mengambil pesanan untuk diantar',
      ...(statusCode === 500 && { error: error.message }),
    });
  }
};

// PATCH /api/orders/:id/complete-delivery - Driver menyelesaikan pengantaran DIANTAR -> SELESAI
const completeDelivery = async (req, res) => {
  try {
    const id = parseOrderId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID pesanan tidak valid',
      });
    }

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan',
      });
    }

    if (existing.driverId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Akses ditolak. Pesanan ini bukan tugas pengantaran Anda.',
      });
    }

    if (existing.status !== 'DIANTAR') {
      return res.status(400).json({
        success: false,
        message: 'Pesanan harus berstatus DIANTAR untuk dapat diselesaikan',
      });
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { status: 'SELESAI' },
      include: orderInclude,
    });

    return res.json({
      success: true,
      message: 'Pengantaran selesai. Status pesanan diperbarui menjadi SELESAI.',
      data: updatedOrder,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal menyelesaikan pengantaran',
      error: error.message,
    });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  getAvailableDeliveries,
  getMyDeliveries,
  takeDelivery,
  completeDelivery,
};
