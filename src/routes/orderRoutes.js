const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  getAvailableDeliveries,
  getMyDeliveries,
  takeDelivery,
  completeDelivery,
} = require('../controllers/orderController');
const { verifyToken, authorizeRole } = require('../middlewares/authMiddleware');

// Semua endpoint /api/orders wajib autentikasi JWT
router.use(verifyToken);

// Route statis didefinisikan sebelum /:id agar tidak tertangkap sebagai parameter :id
router.get('/my-orders', authorizeRole('USER'), getMyOrders);
router.get('/driver/available', authorizeRole('DRIVER', 'ADMIN'), getAvailableDeliveries);
router.get('/driver/my-deliveries', authorizeRole('DRIVER'), getMyDeliveries);

// Route umum order
router.post('/', authorizeRole('USER', 'KASIR'), createOrder);
router.get('/', authorizeRole('ADMIN', 'KASIR'), getAllOrders);
router.get('/:id', getOrderById);
router.patch('/:id/status', authorizeRole('ADMIN', 'KASIR'), updateOrderStatus);
router.patch('/:id/take-delivery', authorizeRole('DRIVER'), takeDelivery);
router.patch('/:id/complete-delivery', authorizeRole('DRIVER'), completeDelivery);

module.exports = router;
