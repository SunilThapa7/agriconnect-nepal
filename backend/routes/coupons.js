const express = require('express');
const db = require('../config/database');
const { auth, authorize } = require('../middleware/auth');
const { validateId } = require('../middleware/validation');
const { body } = require('express-validator');
const { handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

// Validation for coupons
const validateCoupon = [
  body('code')
    .trim()
    .isLength({ min: 3, max: 20 })
    .isAlphanumeric()
    .withMessage('Coupon code must be 3-20 alphanumeric characters'),
  body('type')
    .isIn(['percentage', 'fixed'])
    .withMessage('Coupon type must be percentage or fixed'),
  body('value')
    .isFloat({ min: 0.01 })
    .withMessage('Coupon value must be a positive number'),
  body('usage_limit')
    .isInt({ min: 1 })
    .withMessage('Usage limit must be at least 1'),
  body('start_date')
    .isISO8601()
    .withMessage('Valid start date is required'),
  body('end_date')
    .isISO8601()
    .withMessage('Valid end date is required'),
  handleValidationErrors
];

// @route   GET /api/coupons
// @desc    Get all coupons (Admin only)
// @access  Private
router.get('/', auth, authorize('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const queryParams = [];

    if (status) {
      whereClause += ' AND status = ?';
      queryParams.push(status);
    }

    const [coupons] = await db.execute(
      `SELECT c.*, 
              COUNT(cu.id) as times_used,
              (c.usage_limit - c.usage_count) as remaining_uses
       FROM coupons c
       LEFT JOIN coupon_usage cu ON c.id = cu.coupon_id
       ${whereClause}
       GROUP BY c.id
       ORDER BY c.created_at DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, parseInt(limit), parseInt(offset)]
    );

    // Get total count
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM coupons ${whereClause}`,
      queryParams
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      status: 'success',
      data: {
        coupons,
        pagination: {
          current_page: parseInt(page),
          total_pages: totalPages,
          total_items: total,
          items_per_page: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get coupons error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   GET /api/coupons/active
// @desc    Get active coupons for users
// @access  Public
router.get('/active', async (req, res) => {
  try {
    const [coupons] = await db.execute(
      `SELECT code, description, type, value, min_order_amount, max_discount, end_date
       FROM coupons 
       WHERE status = 'active' 
       AND start_date <= NOW() 
       AND end_date >= NOW()
       AND usage_count < usage_limit
       ORDER BY value DESC`
    );

    res.json({
      status: 'success',
      data: {
        coupons
      }
    });
  } catch (error) {
    console.error('Get active coupons error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   POST /api/coupons
// @desc    Create new coupon
// @access  Private (Admin only)
router.post('/', auth, authorize('admin'), validateCoupon, async (req, res) => {
  try {
    const {
      code,
      description,
      type,
      value,
      min_order_amount,
      max_discount,
      usage_limit,
      start_date,
      end_date
    } = req.body;

    // Check if coupon code already exists
    const [existingCoupons] = await db.execute(
      'SELECT id FROM coupons WHERE code = ?',
      [code.toUpperCase()]
    );

    if (existingCoupons.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Coupon code already exists'
      });
    }

    const [result] = await db.execute(
      `INSERT INTO coupons (
        code, description, type, value, min_order_amount, max_discount,
        usage_limit, usage_count, start_date, end_date, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'active', NOW())`,
      [
        code.toUpperCase(), description || null, type, value,
        min_order_amount || null, max_discount || null,
        usage_limit, start_date, end_date
      ]
    );

    const [coupons] = await db.execute(
      'SELECT * FROM coupons WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      status: 'success',
      message: 'Coupon created successfully',
      data: {
        coupon: coupons[0]
      }
    });
  } catch (error) {
    console.error('Create coupon error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   PUT /api/coupons/:id
// @desc    Update coupon
// @access  Private (Admin only)
router.put('/:id', auth, authorize('admin'), validateId, validateCoupon, async (req, res) => {
  try {
    const {
      code,
      description,
      type,
      value,
      min_order_amount,
      max_discount,
      usage_limit,
      start_date,
      end_date
    } = req.body;

    // Check if coupon exists
    const [coupons] = await db.execute(
      'SELECT id FROM coupons WHERE id = ?',
      [req.params.id]
    );

    if (coupons.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Coupon not found'
      });
    }

    // Check if code is already taken by another coupon
    const [existingCoupons] = await db.execute(
      'SELECT id FROM coupons WHERE code = ? AND id != ?',
      [code.toUpperCase(), req.params.id]
    );

    if (existingCoupons.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Coupon code already exists'
      });
    }

    await db.execute(
      `UPDATE coupons SET 
       code = ?, description = ?, type = ?, value = ?, 
       min_order_amount = ?, max_discount = ?, usage_limit = ?,
       start_date = ?, end_date = ?, updated_at = NOW()
       WHERE id = ?`,
      [
        code.toUpperCase(), description || null, type, value,
        min_order_amount || null, max_discount || null, usage_limit,
        start_date, end_date, req.params.id
      ]
    );

    const [updatedCoupons] = await db.execute(
      'SELECT * FROM coupons WHERE id = ?',
      [req.params.id]
    );

    res.json({
      status: 'success',
      message: 'Coupon updated successfully',
      data: {
        coupon: updatedCoupons[0]
      }
    });
  } catch (error) {
    console.error('Update coupon error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   DELETE /api/coupons/:id
// @desc    Delete coupon (soft delete)
// @access  Private (Admin only)
router.delete('/:id', auth, authorize('admin'), validateId, async (req, res) => {
  try {
    // Check if coupon exists
    const [coupons] = await db.execute(
      'SELECT id FROM coupons WHERE id = ?',
      [req.params.id]
    );

    if (coupons.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Coupon not found'
      });
    }

    // Soft delete
    await db.execute(
      'UPDATE coupons SET status = "deleted", updated_at = NOW() WHERE id = ?',
      [req.params.id]
    );

    res.json({
      status: 'success',
      message: 'Coupon deleted successfully'
    });
  } catch (error) {
    console.error('Delete coupon error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

module.exports = router;