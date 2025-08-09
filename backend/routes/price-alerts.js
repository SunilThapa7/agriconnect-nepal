const express = require('express');
const db = require('../config/database');
const { auth } = require('../middleware/auth');
const { validateId } = require('../middleware/validation');
const { body } = require('express-validator');

const router = express.Router();

// Validation for price alerts
const validatePriceAlert = [
  body('crop_name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Crop name must be between 2 and 100 characters'),
  body('market_name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Market name must be between 2 and 100 characters'),
  body('target_price')
    .isFloat({ min: 0.01 })
    .withMessage('Target price must be a positive number'),
  body('alert_type')
    .isIn(['above', 'below', 'change'])
    .withMessage('Alert type must be above, below, or change'),
  body('phone_number')
    .isMobilePhone('ne-NP')
    .withMessage('Please provide a valid Nepali phone number'),
];

// @route   GET /api/price-alerts
// @desc    Get user's price alerts
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE pa.user_id = ?';
    const queryParams = [req.user.id];

    if (status) {
      whereClause += ' AND pa.status = ?';
      queryParams.push(status);
    }

    const [alerts] = await db.execute(
      `SELECT pa.*, 
              cp.price as current_price,
              cp.price_date as last_price_update
       FROM price_alerts pa
       LEFT JOIN (
         SELECT crop_name, market_name, price, price_date,
                ROW_NUMBER() OVER (PARTITION BY crop_name, market_name ORDER BY price_date DESC) as rn
         FROM crop_prices
         WHERE status = 'active'
       ) cp ON pa.crop_name = cp.crop_name 
            AND pa.market_name = cp.market_name 
            AND cp.rn = 1
       ${whereClause}
       ORDER BY pa.created_at DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, parseInt(limit), parseInt(offset)]
    );

    // Get total count
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM price_alerts pa ${whereClause}`,
      queryParams
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      status: 'success',
      data: {
        alerts,
        pagination: {
          current_page: parseInt(page),
          total_pages: totalPages,
          total_items: total,
          items_per_page: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get price alerts error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   POST /api/price-alerts
// @desc    Create new price alert
// @access  Private
router.post('/', auth, validatePriceAlert, async (req, res) => {
  try {
    const {
      crop_name,
      market_name,
      target_price,
      alert_type,
      phone_number,
      email_notifications = false
    } = req.body;

    // Check if similar alert already exists
    const [existingAlerts] = await db.execute(
      `SELECT id FROM price_alerts 
       WHERE user_id = ? AND crop_name = ? AND market_name = ? AND alert_type = ? AND status = 'active'`,
      [req.user.id, crop_name, market_name, alert_type]
    );

    if (existingAlerts.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Similar alert already exists for this crop and market'
      });
    }

    const [result] = await db.execute(
      `INSERT INTO price_alerts (user_id, crop_name, market_name, target_price, alert_type, 
                                phone_number, email_notifications, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active', NOW())`,
      [req.user.id, crop_name, market_name, target_price, alert_type, phone_number, email_notifications]
    );

    // Get the created alert
    const [alerts] = await db.execute(
      'SELECT * FROM price_alerts WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      status: 'success',
      message: 'Price alert created successfully',
      data: {
        alert: alerts[0]
      }
    });
  } catch (error) {
    console.error('Create price alert error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   PUT /api/price-alerts/:id
// @desc    Update price alert
// @access  Private
router.put('/:id', auth, validateId, validatePriceAlert, async (req, res) => {
  try {
    const {
      crop_name,
      market_name,
      target_price,
      alert_type,
      phone_number,
      email_notifications
    } = req.body;

    // Check if alert exists and belongs to user
    const [alerts] = await db.execute(
      'SELECT user_id FROM price_alerts WHERE id = ?',
      [req.params.id]
    );

    if (alerts.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Price alert not found'
      });
    }

    if (alerts[0].user_id !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to update this alert'
      });
    }

    await db.execute(
      `UPDATE price_alerts SET crop_name = ?, market_name = ?, target_price = ?, 
       alert_type = ?, phone_number = ?, email_notifications = ?, updated_at = NOW()
       WHERE id = ?`,
      [crop_name, market_name, target_price, alert_type, phone_number, email_notifications, req.params.id]
    );

    // Get updated alert
    const [updatedAlerts] = await db.execute(
      'SELECT * FROM price_alerts WHERE id = ?',
      [req.params.id]
    );

    res.json({
      status: 'success',
      message: 'Price alert updated successfully',
      data: {
        alert: updatedAlerts[0]
      }
    });
  } catch (error) {
    console.error('Update price alert error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   DELETE /api/price-alerts/:id
// @desc    Delete price alert
// @access  Private
router.delete('/:id', auth, validateId, async (req, res) => {
  try {
    // Check if alert exists and belongs to user
    const [alerts] = await db.execute(
      'SELECT user_id FROM price_alerts WHERE id = ?',
      [req.params.id]
    );

    if (alerts.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Price alert not found'
      });
    }

    if (alerts[0].user_id !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to delete this alert'
      });
    }

    // Soft delete
    await db.execute(
      'UPDATE price_alerts SET status = "deleted", updated_at = NOW() WHERE id = ?',
      [req.params.id]
    );

    res.json({
      status: 'success',
      message: 'Price alert deleted successfully'
    });
  } catch (error) {
    console.error('Delete price alert error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   POST /api/price-alerts/check
// @desc    Check and trigger price alerts (internal use)
// @access  Private (Admin only)
router.post('/check', auth, authorize('admin'), async (req, res) => {
  try {
    // Get all active alerts
    const [alerts] = await db.execute(
      `SELECT pa.*, u.email, u.name
       FROM price_alerts pa
       JOIN users u ON pa.user_id = u.id
       WHERE pa.status = 'active'`
    );

    const triggeredAlerts = [];

    for (const alert of alerts) {
      // Get latest price for this crop and market
      const [latestPrices] = await db.execute(
        `SELECT price, price_date
         FROM crop_prices
         WHERE crop_name = ? AND market_name = ? AND status = 'active'
         ORDER BY price_date DESC
         LIMIT 1`,
        [alert.crop_name, alert.market_name]
      );

      if (latestPrices.length > 0) {
        const currentPrice = latestPrices[0].price;
        let shouldTrigger = false;

        switch (alert.alert_type) {
          case 'above':
            shouldTrigger = currentPrice >= alert.target_price;
            break;
          case 'below':
            shouldTrigger = currentPrice <= alert.target_price;
            break;
          case 'change':
            // For change alerts, check if price changed by more than target_price percent
            const [previousPrices] = await db.execute(
              `SELECT price FROM crop_prices
               WHERE crop_name = ? AND market_name = ? AND status = 'active'
               ORDER BY price_date DESC
               LIMIT 1 OFFSET 1`,
              [alert.crop_name, alert.market_name]
            );
            
            if (previousPrices.length > 0) {
              const changePercent = Math.abs((currentPrice - previousPrices[0].price) / previousPrices[0].price) * 100;
              shouldTrigger = changePercent >= alert.target_price;
            }
            break;
        }

        if (shouldTrigger) {
          // Record triggered alert
          await db.execute(
            `INSERT INTO alert_notifications (alert_id, user_id, triggered_price, triggered_at, status)
             VALUES (?, ?, ?, NOW(), 'sent')`,
            [alert.id, alert.user_id, currentPrice]
          );

          triggeredAlerts.push({
            alert_id: alert.id,
            user_name: alert.name,
            crop_name: alert.crop_name,
            market_name: alert.market_name,
            target_price: alert.target_price,
            current_price: currentPrice,
            phone_number: alert.phone_number,
            email: alert.email
          });
        }
      }
    }

    res.json({
      status: 'success',
      message: `Alert check completed. ${triggeredAlerts.length} alerts triggered.`,
      data: {
        triggered_alerts: triggeredAlerts
      }
    });
  } catch (error) {
    console.error('Check price alerts error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

module.exports = router;