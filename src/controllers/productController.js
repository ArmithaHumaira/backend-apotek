const prisma = require('../config/prisma');

// Helper untuk menambahkan deep link mobileUrl ke objek produk
const appendMobileUrl = (product) => ({
  ...product,
  mobileUrl: `apotekapp://product/${product.id}`,
});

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

    if (!namaProduk || harga === undefined || stok === undefined) {
      return res.status(400).json({
        success: false,
        message: 'namaProduk, harga, dan stok wajib diisi',
      });
    }

    const product = await prisma.product.create({
      data: {
        namaProduk,
        harga: Number(harga),
        stok: Number(stok),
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

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(namaProduk !== undefined && { namaProduk }),
        ...(harga !== undefined && { harga: Number(harga) }),
        ...(stok !== undefined && { stok: Number(stok) }),
        ...(keterangan !== undefined && { keterangan }),
      },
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