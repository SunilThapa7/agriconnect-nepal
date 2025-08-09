const express = require('express');
const db = require('../config/database');
const { auth, authorize } = require('../middleware/auth');
const { validateId } = require('../middleware/validation');
const { body } = require('express-validator');

const router = express.Router();

// Validation for crop prices
const validateCropPrice = [
  body('crop_name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Crop name must be between 2 and 100 characters'),
  body('category')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Category must be between 2 and 50 characters'),
  body('price')
    .isFloat({ min: 0.01 })
    .withMessage('Price must be a positive number'),
  body('unit')
    .trim()
    .isLength({ min: 1, max: 20 })
    .withMessage('Unit must be between 1 and 20 characters'),
  body('market_name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Market name must be between 2 and 100 characters'),
  body('location')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Location must be between 2 and 100 characters'),
];

// @route   GET /api/crop-prices
// @desc    Get all crop prices with filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      market,
      category,
      crop_name,
      date,
      sort = 'price_date',
      order = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    let whereClause = 'WHERE cp.status = "active"';
    const queryParams = [];

    // Build WHERE clause
    if (market) {
      whereClause += ' AND cp.market_name = ?';
      queryParams.push(market);
    }

    if (category) {
      whereClause += ' AND cp.category = ?';
      queryParams.push(category);
    }

    if (crop_name) {
      whereClause += ' AND cp.crop_name LIKE ?';
      queryParams.push(`%${crop_name}%`);
    }

    if (date) {
      whereClause += ' AND DATE(cp.price_date) = ?';
      queryParams.push(date);
    }

    // Validate sort column
    const allowedSortColumns = ['crop_name', 'price', 'price_date', 'market_name'];
    const sortColumn = allowedSortColumns.includes(sort) ? sort : 'price_date';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    // Get crop prices with price change calculation
    const [cropPrices] = await db.execute(
      `SELECT cp.*,
              LAG(cp.price) OVER (PARTITION BY cp.crop_name, cp.market_name ORDER BY cp.price_date) as previous_price,
              CASE 
                WHEN LAG(cp.price) OVER (PARTITION BY cp.crop_name, cp.market_name ORDER BY cp.price_date) IS NOT NULL
                THEN ROUND(((cp.price - LAG(cp.price) OVER (PARTITION BY cp.crop_name, cp.market_name ORDER BY cp.price_date)) / LAG(cp.price) OVER (PARTITION BY cp.crop_name, cp.market_name ORDER BY cp.price_date)) * 100, 2)
                ELSE 0
              END as price_change_percent
       FROM crop_prices cp
       ${whereClause}
       ORDER BY cp.${sortColumn} ${sortOrder}
       LIMIT ? OFFSET ?`,
      [...queryParams, parseInt(limit), parseInt(offset)]
    );

    // Get total count
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM crop_prices cp ${whereClause}`,
      queryParams
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      status: 'success',
      data: {
        crop_prices: cropPrices,
        pagination: {
          current_page: parseInt(page),
          total_pages: totalPages,
          total_items: total,
          items_per_page: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get crop prices error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   GET /api/crop-prices/latest
// @desc    Get latest prices for all crops
// @access  Public
router.get('/latest', async (req, res) => {
  try {
    const { market, category } = req.query;
    let whereClause = 'WHERE cp.status = "active"';
    const queryParams = [];

    if (market) {
      whereClause += ' AND cp.market_name = ?';
      queryParams.push(market);
    }

    if (category) {
      whereClause += ' AND cp.category = ?';
      queryParams.push(category);
    }

    const [latestPrices] = await db.execute(
      `SELECT cp.*,
              LAG(cp.price) OVER (PARTITION BY cp.crop_name, cp.market_name ORDER BY cp.price_date) as previous_price,
              CASE 
                WHEN LAG(cp.price) OVER (PARTITION BY cp.crop_name, cp.market_name ORDER BY cp.price_date) IS NOT NULL
                THEN ROUND(((cp.price - LAG(cp.price) OVER (PARTITION BY cp.crop_name, cp.market_name ORDER BY cp.price_date)) / LAG(cp.price) OVER (PARTITION BY cp.crop_name, cp.market_name ORDER BY cp.price_date)) * 100, 2)
                ELSE 0
              END as price_change_percent
       FROM crop_prices cp
       INNER JOIN (
         SELECT crop_name, market_name, MAX(price_date) as latest_date
         FROM crop_prices
         ${whereClause}
         GROUP BY crop_name, market_name
       ) latest ON cp.crop_name = latest.crop_name 
                AND cp.market_name = latest.market_name 
                AND cp.price_date = latest.latest_date
       ${whereClause}
       ORDER BY cp.crop_name, cp.market_name`,
      [...queryParams, ...queryParams]
    );

    res.json({
      status: 'success',
      data: {
        crop_prices: latestPrices
      }
    });
  } catch (error) {
    console.error('Get latest crop prices error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   GET /api/crop-prices/history/:cropName
// @desc    Get price history for a specific crop
// @access  Public
router.get('/history/:cropName', async (req, res) => {
  try {
    const { cropName } = req.params;
    const { market, days = 30 } = req.query;

    let whereClause = 'WHERE cp.crop_name = ? AND cp.status = "active"';
    const queryParams = [cropName];

    if (market) {
      whereClause += ' AND cp.market_name = ?';
      queryParams.push(market);
    }

    whereClause += ' AND cp.price_date >= DATE_SUB(NOW(), INTERVAL ? DAY)';
    queryParams.push(parseInt(days));

    const [priceHistory] = await db.execute(
      `SELECT cp.*, 
              LAG(cp.price) OVER (PARTITION BY cp.crop_name, cp.market_name ORDER BY cp.price_date) as previous_price
       FROM crop_prices cp
       ${whereClause}
       ORDER BY cp.price_date ASC`,
      queryParams
    );

    // Calculate statistics
    const prices = priceHistory.map(p => p.price);
    const stats = {
      average_price: prices.length > 0 ? (prices.reduce((a, b) => a + b, 0) / prices.length).toFixed(2) : 0,
      highest_price: prices.length > 0 ? Math.max(...prices) : 0,
      lowest_price: prices.length > 0 ? Math.min(...prices) : 0,
      total_records: prices.length
    };

    res.json({
      status: 'success',
      data: {
        crop_name: cropName,
        price_history: priceHistory,
        statistics: stats
      }
    });
  } catch (error) {
    console.error('Get crop price history error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   GET /api/crop-prices/markets
// @desc    Get all available markets
// @access  Public
router.get('/markets', async (req, res) => {
  try {
    const [markets] = await db.execute(
      `SELECT DISTINCT market_name, location, COUNT(*) as crop_count
       FROM crop_prices 
       WHERE status = 'active'
       GROUP BY market_name, location
       ORDER BY market_name`
    );

    res.json({
      status: 'success',
      data: {
        markets
      }
    });
  } catch (error) {
    console.error('Get markets error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   GET /api/crop-prices/categories
// @desc    Get all available crop categories
// @access  Public
router.get('/categories', async (req, res) => {
  try {
    const [categories] = await db.execute(
      `SELECT DISTINCT category, COUNT(*) as crop_count
       FROM crop_prices 
       WHERE status = 'active'
       GROUP BY category
       ORDER BY category`
    );

    res.json({
      status: 'success',
      data: {
        categories
      }
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   POST /api/crop-prices
// @desc    Add new crop price entry
// @access  Private (Admin only)
router.post('/', auth, authorize('admin'), validateCropPrice, async (req, res) => {
  try {
    const {
      crop_name,
      category,
      price,
      unit,
      market_name,
      location,
      price_date
    } = req.body;

    const [result] = await db.execute(
      `INSERT INTO crop_prices (crop_name, category, price, unit, market_name, location, price_date, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active', NOW())`,
      [crop_name, category, price, unit, market_name, location, price_date || new Date()]
    );

    // Get the created crop price entry
    const [cropPrices] = await db.execute(
      'SELECT * FROM crop_prices WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      status: 'success',
      message: 'Crop price added successfully',
      data: {
        crop_price: cropPrices[0]
      }
    });
  } catch (error) {
    console.error('Add crop price error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   PUT /api/crop-prices/:id
// @desc    Update crop price entry
// @access  Private (Admin only)
router.put('/:id', auth, authorize('admin'), validateId, validateCropPrice, async (req, res) => {
  try {
    const {
      crop_name,
      category,
      price,
      unit,
      market_name,
      location,
      price_date
    } = req.body;

    // Check if crop price entry exists
    const [cropPrices] = await db.execute(
      'SELECT id FROM crop_prices WHERE id = ?',
      [req.params.id]
    );

    if (cropPrices.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Crop price entry not found'
      });
    }

    await db.execute(
      `UPDATE crop_prices SET crop_name = ?, category = ?, price = ?, unit = ?, 
       market_name = ?, location = ?, price_date = ?, updated_at = NOW()
       WHERE id = ?`,
      [crop_name, category, price, unit, market_name, location, price_date, req.params.id]
    );

    // Get updated crop price entry
    const [updatedCropPrices] = await db.execute(
      'SELECT * FROM crop_prices WHERE id = ?',
      [req.params.id]
    );

    res.json({
      status: 'success',
      message: 'Crop price updated successfully',
      data: {
        crop_price: updatedCropPrices[0]
      }
    });
  } catch (error) {
    console.error('Update crop price error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   DELETE /api/crop-prices/:id
// @desc    Delete crop price entry (soft delete)
// @access  Private (Admin only)
router.delete('/:id', auth, authorize('admin'), validateId, async (req, res) => {
  try {
    // Check if crop price entry exists
    const [cropPrices] = await db.execute(
      'SELECT id FROM crop_prices WHERE id = ?',
      [req.params.id]
    );

    if (cropPrices.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Crop price entry not found'
      });
    }

    // Soft delete
    await db.execute(
      'UPDATE crop_prices SET status = "deleted", updated_at = NOW() WHERE id = ?',
      [req.params.id]
    );

    res.json({
      status: 'success',
      message: 'Crop price entry deleted successfully'
    });
  } catch (error) {
    console.error('Delete crop price error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   POST /api/crop-prices/bulk
// @desc    Bulk upload crop prices (CSV import)
// @access  Private (Admin only)
router.post('/bulk', auth, authorize('admin'), async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    await connection.beginTransaction();

    const { crop_prices } = req.body;

    if (!Array.isArray(crop_prices) || crop_prices.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Crop prices array is required'
      });
    }

    let successCount = 0;
    let errorCount = 0;
    const errors = [];

    for (const [index, cropPrice] of crop_prices.entries()) {
      try {
        const {
          crop_name,
          category,
          price,
          unit,
          market_name,
          location,
          price_date
        } = cropPrice;

        // Basic validation
        if (!crop_name || !category || !price || !unit || !market_name || !location) {
          errors.push(`Row ${index + 1}: Missing required fields`);
          errorCount++;
          continue;
        }

        await connection.execute(
          `INSERT INTO crop_prices (crop_name, category, price, unit, market_name, location, price_date, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'active', NOW())`,
          [crop_name, category, price, unit, market_name, location, price_date || new Date()]
        );

        successCount++;
      } catch (error) {
        errors.push(`Row ${index + 1}: ${error.message}`);
        errorCount++;
      }
    }

    await connection.commit();

    res.json({
      status: 'success',
      message: `Bulk upload completed. ${successCount} records added, ${errorCount} errors.`,
      data: {
        success_count: successCount,
        error_count: errorCount,
        errors: errors
      }
    });
  } catch (error) {
    await connection.rollback();
    console.error('Bulk upload crop prices error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during bulk upload'
    });
  } finally {
    connection.release();
  }
});

// @route   GET /api/crop-prices/analytics
// @desc    Get crop price analytics and trends
// @access  Public
router.get('/analytics', async (req, res) => {
  try {
    const { market, days = 30 } = req.query;
    let whereClause = 'WHERE cp.status = "active"';
    const queryParams = [];

    if (market) {
      whereClause += ' AND cp.market_name = ?';
      queryParams.push(market);
    }

    whereClause += ' AND cp.price_date >= DATE_SUB(NOW(), INTERVAL ? DAY)';
    queryParams.push(parseInt(days));

    // Get price trends by category
    const [categoryTrends] = await db.execute(
      `SELECT category,
              AVG(price) as avg_price,
              MIN(price) as min_price,
              MAX(price) as max_price,
              COUNT(*) as record_count
       FROM crop_prices cp
       ${whereClause}
       GROUP BY category
       ORDER BY avg_price DESC`,
      queryParams
    );

    // Get top volatile crops (highest price changes)
    const [volatileCrops] = await db.execute(
      `SELECT crop_name, market_name,
              AVG(price) as avg_price,
              STDDEV(price) as price_volatility,
              COUNT(*) as record_count
       FROM crop_prices cp
       ${whereClause}
       GROUP BY crop_name, market_name
       HAVING COUNT(*) > 1
       ORDER BY price_volatility DESC
       LIMIT 10`,
      queryParams
    );

    // Get daily average prices for chart
    const [dailyAverages] = await db.execute(
      `SELECT DATE(price_date) as date,
              AVG(price) as avg_price,
              COUNT(*) as record_count
       FROM crop_prices cp
       ${whereClause}
       GROUP BY DATE(price_date)
       ORDER BY date ASC`,
      queryParams
    );

    res.json({
      status: 'success',
      data: {
        category_trends: categoryTrends,
        volatile_crops: volatileCrops,
        daily_averages: dailyAverages,
        analysis_period: `${days} days`
      }
    });
  } catch (error) {
    console.error('Get crop price analytics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

module.exports = router;