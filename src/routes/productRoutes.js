const express = require('express');
const router = express.Router();
const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { verifyToken, authorizeRole } = require('../middlewares/authMiddleware');

// Endpoint publik (untuk katalog Web Next.js & Mobile)
router.get('/', getAllProducts);
router.get('/:id', getProductById);

// Endpoint terproteksi (hanya ADMIN)
router.post('/', verifyToken, authorizeRole('ADMIN'), createProduct);
router.put('/:id', verifyToken, authorizeRole('ADMIN'), updateProduct);
router.delete('/:id', verifyToken, authorizeRole('ADMIN'), deleteProduct);

module.exports = router;