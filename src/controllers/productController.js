const prisma = require('../config/prisma');

// Helper untuk menambahkan deep link mobileUrl ke objek produk
const appendMobileUrl = (product) => ({
  ...product,
  mobileUrl: `apotekapp://product/${product.id}`,
});

const parsePositivePrice = (value) => {
  if (value === '' || value === null || typeof value === 'boolean') return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1) return null;
  return num;
};

const parseNonNegativeStock = (value) => {
  if (value === '' || value === null || typeof value === 'boolean') return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) return null;
  return num;
};

// GET /api/products - Ambil semua produk (publik, mendukung ?search=)
const getAllProducts = async (req, res) => {
  try {
    const search = req.query.search ? String(req.query.search).trim() : '';

    const where = search
      ? {
          namaProduk: {
            contains: search,
            mode: 'insensitive',
          },
        }
      : undefined;

    const products = await prisma.product.findMany({
      where,
      orderBy: { id: 'desc' },
    });

    res.json({
      success: true,
      message: 'Berhasil mengambil data produk',
      data: products.map(appendMobileUrl),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data produk',
      error: error.message,
    });
  }
};

// GET /api/products/:id - Detail 1 produk (publik)
const getProductById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID produk tidak valid',
      });
    }

    const product = await prisma.product.findUnique({ where: { id } });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan',
      });
    }

    res.json({
      success: true,
      message: 'Berhasil mengambil detail produk',
      data: appendMobileUrl(product),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail produk',
      error: error.message,
    });
  }
};

// POST /api/products - Tambah produk baru
const createProduct = async (req, res) => {
  try {
    const { namaProduk, harga, stok, keterangan } = req.body;

    if (!namaProduk || !String(namaProduk).trim() || harga === undefined || stok === undefined) {
      return res.status(400).json({
        success: false,
        message: 'namaProduk, harga, dan stok wajib diisi',
      });
    }

    const parsedHarga = parsePositivePrice(harga);
    if (parsedHarga === null) {
      return res.status(400).json({
        success: false,
        message: 'harga harus berupa bilangan bulat positif (minimal 1)',
      });
    }

    const parsedStok = parseNonNegativeStock(stok);
    if (parsedStok === null) {
      return res.status(400).json({
        success: false,
        message: 'stok harus berupa bilangan bulat non-negatif (minimal 0)',
      });
    }

    const product = await prisma.product.create({
      data: {
        namaProduk: String(namaProduk).trim(),
        harga: parsedHarga,
        stok: parsedStok,
        keterangan: keterangan || '',
      },
    });

    res.status(201).json({
      success: true,
      message: 'Produk berhasil ditambahkan',
      data: product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal menambahkan produk',
      error: error.message,
    });
  }
};

// PUT /api/products/:id - Update produk / stok / keterangan
const updateProduct = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID produk tidak valid',
      });
    }
    const { namaProduk, harga, stok, keterangan } = req.body;

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan',
      });
    }

    const data = {};

    if (namaProduk !== undefined) {
      const trimmedNama = String(namaProduk).trim();
      if (!trimmedNama) {
        return res.status(400).json({
          success: false,
          message: 'namaProduk tidak boleh kosong',
        });
      }
      data.namaProduk = trimmedNama;
    }

    if (harga !== undefined) {
      const parsedHarga = parsePositivePrice(harga);
      if (parsedHarga === null) {
        return res.status(400).json({
          success: false,
          message: 'harga harus berupa bilangan bulat positif (minimal 1)',
        });
      }
      data.harga = parsedHarga;
    }

    if (stok !== undefined) {
      const parsedStok = parseNonNegativeStock(stok);
      if (parsedStok === null) {
        return res.status(400).json({
          success: false,
          message: 'stok harus berupa bilangan bulat non-negatif (minimal 0)',
        });
      }
      data.stok = parsedStok;
    }

    if (keterangan !== undefined) {
      data.keterangan = keterangan;
    }

    const product = await prisma.product.update({
      where: { id },
      data,
    });

    res.json({
      success: true,
      message: 'Produk berhasil diperbarui',
      data: product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal memperbarui produk',
      error: error.message,
    });
  }
};

// DELETE /api/products/:id - Hapus produk
const deleteProduct = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID produk tidak valid',
      });
    }

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan',
      });
    }

    await prisma.product.delete({ where: { id } });

    res.json({
      success: true,
      message: 'Produk berhasil dihapus',
    });
  } catch (error) {
    if (error.code === 'P2003') {
      return res.status(409).json({
        success: false,
        message: 'Produk tidak dapat dihapus karena sudah memiliki riwayat pesanan.',
      });
    }

    res.status(500).json({
      success: false,
      message: 'Gagal menghapus produk',
      error: error.message,
    });
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};