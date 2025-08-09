const express = require('express');
const db = require('../config/database');
const { auth } = require('../middleware/auth');
const { body } = require('express-validator');
const { handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

// Validation for checkout
const validateCheckout = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Cart must contain at least one item'),
  body('items.*.product_id')
    .isInt({ min: 1 })
    .withMessage('Valid product ID is required'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1'),
  body('shipping_address.name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('shipping_address.phone')
    .isMobilePhone('ne-NP')
    .withMessage('Please provide a valid Nepali phone number'),
  body('shipping_address.address')
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Address must be between 10 and 500 characters'),
  body('shipping_address.city')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('City must be between 2 and 50 characters'),
  body('shipping_address.postal_code')
    .optional()
    .trim()
    .isLength({ max: 10 })
    .withMessage('Postal code must not exceed 10 characters'),
  body('delivery_option')
    .isIn(['standard', 'express'])
    .withMessage('Delivery option must be standard or express'),
  body('payment_method')
    .isIn(['cash_on_delivery', 'esewa', 'khalti', 'bank_transfer'])
    .withMessage('Invalid payment method'),
  handleValidationErrors
];

// @route   POST /api/checkout/calculate
// @desc    Calculate checkout totals
// @access  Private
router.post('/calculate', auth, async (req, res) => {
  try {
    const { items, delivery_option = 'standard', coupon_code } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Cart items are required'
      });
    }

    let subtotal = 0;
    const calculatedItems = [];

    // Calculate subtotal and validate items
    for (const item of items) {
      const [products] = await db.execute(
        'SELECT id, name, price, stock_quantity FROM products WHERE id = ? AND status = "active"',
        [item.product_id]
      );

      if (products.length === 0) {
        return res.status(400).json({
          status: 'error',
          message: `Product with ID ${item.product_id} not found`
        });
      }

      const product = products[0];

      if (product.stock_quantity < item.quantity) {
        return res.status(400).json({
          status: 'error',
          message: `Insufficient stock for ${product.name}. Available: ${product.stock_quantity}`
        });
      }

      const itemTotal = product.price * item.quantity;
      subtotal += itemTotal;

      calculatedItems.push({
        product_id: product.id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
        total: itemTotal
      });
    }

    // Calculate delivery charges
    const deliveryCharges = delivery_option === 'express' ? 200 : 100;

    // Apply coupon if provided
    let discount = 0;
    let couponDetails = null;

    if (coupon_code) {
      const [coupons] = await db.execute(
        `SELECT * FROM coupons 
         WHERE code = ? AND status = 'active' 
         AND start_date <= NOW() AND end_date >= NOW()
         AND usage_count < usage_limit`,
        [coupon_code]
      );

      if (coupons.length > 0) {
        const coupon = coupons[0];
        
        // Check if user already used this coupon
        const [userCoupons] = await db.execute(
          'SELECT id FROM coupon_usage WHERE user_id = ? AND coupon_id = ?',
          [req.user.id, coupon.id]
        );

        if (userCoupons.length === 0) {
          if (coupon.type === 'percentage') {
            discount = Math.min((subtotal * coupon.value) / 100, coupon.max_discount || subtotal);
          } else {
            discount = Math.min(coupon.value, subtotal);
          }

          couponDetails = {
            id: coupon.id,
            code: coupon.code,
            type: coupon.type,
            value: coupon.value,
            discount: discount
          };
        }
      }
    }

    const total = subtotal + deliveryCharges - discount;

    res.json({
      status: 'success',
      data: {
        items: calculatedItems,
        subtotal,
        delivery_charges: deliveryCharges,
        discount,
        total,
        coupon: couponDetails
      }
    });
  } catch (error) {
    console.error('Calculate checkout error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   POST /api/checkout/process
// @desc    Process checkout and create order
// @access  Private
router.post('/process', auth, validateCheckout, async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    await connection.beginTransaction();

    const {
      items,
      shipping_address,
      delivery_option,
      payment_method,
      coupon_code,
      notes
    } = req.body;

    // Recalculate totals to ensure accuracy
    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
      const [products] = await connection.execute(
        'SELECT id, name, price, stock_quantity FROM products WHERE id = ? AND status = "active"',
        [item.product_id]
      );

      if (products.length === 0) {
        await connection.rollback();
        return res.status(400).json({
          status: 'error',
          message: `Product with ID ${item.product_id} not found`
        });
      }

      const product = products[0];

      if (product.stock_quantity < item.quantity) {
        await connection.rollback();
        return res.status(400).json({
          status: 'error',
          message: `Insufficient stock for ${product.name}. Available: ${product.stock_quantity}`
        });
      }

      const itemTotal = product.price * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        product_id: product.id,
        quantity: item.quantity,
        unit_price: product.price,
        total_price: itemTotal
      });
    }

    // Calculate charges and discounts
    const deliveryCharges = delivery_option === 'express' ? 200 : 100;
    let discount = 0;
    let couponId = null;

    if (coupon_code) {
      const [coupons] = await connection.execute(
        `SELECT * FROM coupons 
         WHERE code = ? AND status = 'active' 
         AND start_date <= NOW() AND end_date >= NOW()
         AND usage_count < usage_limit`,
        [coupon_code]
      );

      if (coupons.length > 0) {
        const coupon = coupons[0];
        
        const [userCoupons] = await connection.execute(
          'SELECT id FROM coupon_usage WHERE user_id = ? AND coupon_id = ?',
          [req.user.id, coupon.id]
        );

        if (userCoupons.length === 0) {
          if (coupon.type === 'percentage') {
            discount = Math.min((subtotal * coupon.value) / 100, coupon.max_discount || subtotal);
          } else {
            discount = Math.min(coupon.value, subtotal);
          }
          couponId = coupon.id;
        }
      }
    }

    const total = subtotal + deliveryCharges - discount;

    // Create order
    const [orderResult] = await connection.execute(
      `INSERT INTO orders (
        user_id, subtotal, delivery_charges, discount, total_amount, 
        status, shipping_address, delivery_option, payment_method, 
        payment_status, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, 'pending', ?, NOW())`,
      [
        req.user.id, subtotal, deliveryCharges, discount, total,
        JSON.stringify(shipping_address), delivery_option, payment_method, notes || null
      ]
    );

    const orderId = orderResult.insertId;

    // Create order items and update stock
    for (const item of orderItems) {
      await connection.execute(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price, total_price)
         VALUES (?, ?, ?, ?, ?)`,
        [orderId, item.product_id, item.quantity, item.unit_price, item.total_price]
      );

      // Update product stock
      await connection.execute(
        'UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    // Record coupon usage
    if (couponId) {
      await connection.execute(
        'INSERT INTO coupon_usage (user_id, coupon_id, order_id, discount_amount, created_at) VALUES (?, ?, ?, ?, NOW())',
        [req.user.id, couponId, orderId, discount]
      );

      // Update coupon usage count
      await connection.execute(
        'UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ?',
        [couponId]
      );
    }

    // Clear user's cart
    await connection.execute('DELETE FROM cart WHERE user_id = ?', [req.user.id]);

    await connection.commit();

    // Get created order with items
    const [orders] = await db.execute(
      'SELECT * FROM orders WHERE id = ?',
      [orderId]
    );

    const [orderItemsData] = await db.execute(
      `SELECT oi.*, p.name as product_name, p.image_url
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = ?`,
      [orderId]
    );

    res.status(201).json({
      status: 'success',
      message: 'Order created successfully',
      data: {
        order: {
          ...orders[0],
          items: orderItemsData,
          shipping_address: JSON.parse(orders[0].shipping_address)
        }
      }
    });
  } catch (error) {
    await connection.rollback();
    console.error('Process checkout error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during checkout'
    });
  } finally {
    connection.release();
  }
});

// @route   GET /api/checkout/delivery-options
// @desc    Get available delivery options
// @access  Public
router.get('/delivery-options', async (req, res) => {
  try {
    const deliveryOptions = [
      {
        id: 'standard',
        name: 'Standard Delivery',
        description: '5-7 business days',
        price: 100,
        estimated_days: '5-7'
      },
      {
        id: 'express',
        name: 'Express Delivery',
        description: '2-3 business days',
        price: 200,
        estimated_days: '2-3'
      }
    ];

    res.json({
      status: 'success',
      data: {
        delivery_options: deliveryOptions
      }
    });
  } catch (error) {
    console.error('Get delivery options error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   GET /api/checkout/payment-methods
// @desc    Get available payment methods
// @access  Public
router.get('/payment-methods', async (req, res) => {
  try {
    const paymentMethods = [
      {
        id: 'cash_on_delivery',
        name: 'Cash on Delivery',
        description: 'Pay when you receive your order',
        fee: 0,
        available: true
      },
      {
        id: 'esewa',
        name: 'eSewa',
        description: 'Digital wallet payment',
        fee: 0,
        available: true
      },
      {
        id: 'khalti',
        name: 'Khalti',
        description: 'Digital wallet payment',
        fee: 0,
        available: true
      },
      {
        id: 'bank_transfer',
        name: 'Bank Transfer',
        description: 'Direct bank account transfer',
        fee: 25,
        available: true
      }
    ];

    res.json({
      status: 'success',
      data: {
        payment_methods: paymentMethods
      }
    });
  } catch (error) {
    console.error('Get payment methods error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   POST /api/checkout/validate-coupon
// @desc    Validate coupon code
// @access  Private
router.post('/validate-coupon', auth, async (req, res) => {
  try {
    const { coupon_code, subtotal } = req.body;

    if (!coupon_code) {
      return res.status(400).json({
        status: 'error',
        message: 'Coupon code is required'
      });
    }

    // Check if coupon exists and is valid
    const [coupons] = await db.execute(
      `SELECT * FROM coupons 
       WHERE code = ? AND status = 'active' 
       AND start_date <= NOW() AND end_date >= NOW()
       AND usage_count < usage_limit`,
      [coupon_code]
    );

    if (coupons.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid or expired coupon code'
      });
    }

    const coupon = coupons[0];

    // Check if user already used this coupon
    const [userCoupons] = await db.execute(
      'SELECT id FROM coupon_usage WHERE user_id = ? AND coupon_id = ?',
      [req.user.id, coupon.id]
    );

    if (userCoupons.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: 'You have already used this coupon'
      });
    }

    // Check minimum order amount
    if (coupon.min_order_amount && subtotal < coupon.min_order_amount) {
      return res.status(400).json({
        status: 'error',
        message: `Minimum order amount of रू ${coupon.min_order_amount} required for this coupon`
      });
    }

    // Calculate discount
    let discount = 0;
    if (coupon.type === 'percentage') {
      discount = Math.min((subtotal * coupon.value) / 100, coupon.max_discount || subtotal);
    } else {
      discount = Math.min(coupon.value, subtotal);
    }

    res.json({
      status: 'success',
      message: 'Coupon is valid',
      data: {
        coupon: {
          id: coupon.id,
          code: coupon.code,
          type: coupon.type,
          value: coupon.value,
          discount: discount,
          description: coupon.description
        }
      }
    });
  } catch (error) {
    console.error('Validate coupon error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

module.exports = router;