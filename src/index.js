const express = require('express');
const cors = require('cors');
require('dotenv').config();

const productRoutes = require('./routes/productRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors()); // Mengizinkan akses dari Web Next.js (Naira) & Mobile (Mutia)
app.use(express.json()); // Agar bisa membaca request body berformat JSON

// Route Tes Awal
app.get('/', (req, res) => {
  res.json({
    status: 'success',
    message: 'API Kasir & Inventaris Apotek PT Sistem Kode berjalan dengan lancar!',
  });
});

// Routes API
app.use('/api/products', productRoutes);

// Jalankan Server
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});