const express = require('express');
const db = require('../config/database');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/dashboard/admin/stats
// @desc    Get admin dashboard statistics
// @access  Private (Admin only)
router.get('/admin/stats', auth, authorize('admin'), async (req, res) => {
  try {
    // Get user statistics
    const [userStats] = await db.execute(`
      SELECT 
        COUNT(*) as total_users,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_users,
        COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY) THEN 1 END) as new_users_today,
        COUNT(CASE WHEN role = 'customer' THEN 1 END) as customers,
        COUNT(CASE WHEN role = 'seller' THEN 1 END) as sellers,
        COUNT(CASE WHEN role = 'admin' THEN 1 END) as admins
      FROM users
    `);

    // Get product statistics
    const [productStats] = await db.execute(`
      SELECT 
        COUNT(*) as total_products,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_products,
        COUNT(CASE WHEN stock_quantity < 10 THEN 1 END) as low_stock_products,
        AVG(price) as average_price
      FROM products
    `);

    // Get order statistics
    const [orderStats] = await db.execute(`
      SELECT 
        COUNT(*) as total_orders,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
        COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_orders,
        COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY) THEN 1 END) as orders_today,
        SUM(total_amount) as total_revenue,
        SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY) THEN total_amount ELSE 0 END) as revenue_today
      FROM orders
    `);

    // Get social media statistics
    const [socialStats] = await db.execute(`
      SELECT 
        (SELECT COUNT(*) FROM posts WHERE status = 'active') as total_posts,
        (SELECT COUNT(*) FROM post_comments WHERE status = 'active') as total_comments,
        (SELECT COUNT(*) FROM post_likes) as total_likes,
        (SELECT COUNT(*) FROM follows) as total_follows
    `);

    // Get recent activities
    const [recentUsers] = await db.execute(`
      SELECT name, email, created_at 
      FROM users 
      ORDER BY created_at DESC 
      LIMIT 5
    `);

    const [recentOrders] = await db.execute(`
      SELECT o.id, u.name as customer_name, o.total_amount, o.status, o.created_at
      FROM orders o
      JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC 
      LIMIT 5
    `);

    const [recentPosts] = await db.execute(`
      SELECT p.id, u.name as author_name, p.caption, p.created_at
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.status = 'active'
      ORDER BY p.created_at DESC 
      LIMIT 5
    `);

    // Get monthly revenue data for chart
    const [monthlyRevenue] = await db.execute(`
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as month,
        SUM(total_amount) as revenue
      FROM orders
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month
    `);

    res.json({
      status: 'success',
      data: {
        users: userStats[0],
        products: productStats[0],
        orders: orderStats[0],
        social: socialStats[0],
        recent_activities: {
          users: recentUsers,
          orders: recentOrders,
          posts: recentPosts
        },
        charts: {
          monthly_revenue: monthlyRevenue
        }
      }
    });
  } catch (error) {
    console.error('Get admin stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   GET /api/dashboard/user/stats
// @desc    Get user dashboard statistics
// @access  Private
router.get('/user/stats', auth, async (req, res) => {
  try {
    // Get user's order statistics
    const [orderStats] = await db.execute(`
      SELECT 
        COUNT(*) as total_orders,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
        COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_orders,
        SUM(total_amount) as total_spent,
        MAX(created_at) as last_order_date
      FROM orders
      WHERE user_id = ?
    `, [req.user.id]);

    // Get user's social media statistics
    const [socialStats] = await db.execute(`
      SELECT 
        (SELECT COUNT(*) FROM posts WHERE user_id = ? AND status = 'active') as total_posts,
        (SELECT COUNT(*) FROM post_likes pl JOIN posts p ON pl.post_id = p.id WHERE p.user_id = ?) as total_likes_received,
        (SELECT COUNT(*) FROM post_comments pc JOIN posts p ON pc.post_id = p.id WHERE p.user_id = ? AND pc.status = 'active') as total_comments_received,
        (SELECT COUNT(*) FROM follows WHERE following_id = ?) as followers_count,
        (SELECT COUNT(*) FROM follows WHERE follower_id = ?) as following_count
    `, [req.user.id, req.user.id, req.user.id, req.user.id, req.user.id]);

    // Get user's cart statistics
    const [cartStats] = await db.execute(`
      SELECT 
        COUNT(*) as cart_items,
        SUM(c.quantity * p.price) as cart_total
      FROM cart c
      JOIN products p ON c.product_id = p.id
      WHERE c.user_id = ? AND p.status = 'active'
    `, [req.user.id]);

    // Get user's recent orders
    const [recentOrders] = await db.execute(`
      SELECT id, total_amount, status, created_at
      FROM orders
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 5
    `, [req.user.id]);

    // Get user's recent posts
    const [recentPosts] = await db.execute(`
      SELECT p.id, p.caption, p.image_url, p.created_at,
             COUNT(DISTINCT pl.id) as likes_count,
             COUNT(DISTINCT pc.id) as comments_count
      FROM posts p
      LEFT JOIN post_likes pl ON p.id = pl.post_id
      LEFT JOIN post_comments pc ON p.id = pc.post_id AND pc.status = 'active'
      WHERE p.user_id = ? AND p.status = 'active'
      GROUP BY p.id
      ORDER BY p.created_at DESC
      LIMIT 5
    `, [req.user.id]);

    // Get wishlist items (from cart with a flag or separate table)
    const [wishlistItems] = await db.execute(`
      SELECT p.id, p.name, p.price, p.image_url
      FROM cart c
      JOIN products p ON c.product_id = p.id
      WHERE c.user_id = ? AND p.status = 'active'
      LIMIT 5
    `, [req.user.id]);

    res.json({
      status: 'success',
      data: {
        orders: orderStats[0],
        social: socialStats[0],
        cart: cartStats[0],
        recent_activities: {
          orders: recentOrders,
          posts: recentPosts,
          wishlist: wishlistItems
        }
      }
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   GET /api/dashboard/admin/users
// @desc    Get users for admin dashboard
// @access  Private (Admin only)
router.get('/admin/users', auth, authorize('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 10, search, role, status } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const queryParams = [];

    if (search) {
      whereClause += ' AND (name LIKE ? OR email LIKE ?)';
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    if (role) {
      whereClause += ' AND role = ?';
      queryParams.push(role);
    }

    if (status) {
      whereClause += ' AND status = ?';
      queryParams.push(status);
    }

    const [users] = await db.execute(`
      SELECT id, name, email, phone, role, status, created_at, updated_at
      FROM users
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `, [...queryParams, parseInt(limit), parseInt(offset)]);

    const [countResult] = await db.execute(`
      SELECT COUNT(*) as total FROM users ${whereClause}
    `, queryParams);

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      status: 'success',
      data: {
        users,
        pagination: {
          current_page: parseInt(page),
          total_pages: totalPages,
          total_items: total,
          items_per_page: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get admin users error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   GET /api/dashboard/admin/products
// @desc    Get products for admin dashboard
// @access  Private (Admin only)
router.get('/admin/products', auth, authorize('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 10, search, category, status } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const queryParams = [];

    if (search) {
      whereClause += ' AND (p.name LIKE ? OR p.description LIKE ?)';
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    if (category) {
      whereClause += ' AND p.category_id = ?';
      queryParams.push(category);
    }

    if (status) {
      whereClause += ' AND p.status = ?';
      queryParams.push(status);
    }

    const [products] = await db.execute(`
      SELECT p.*, c.name as category_name, u.name as seller_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN users u ON p.seller_id = u.id
      ${whereClause}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `, [...queryParams, parseInt(limit), parseInt(offset)]);

    const [countResult] = await db.execute(`
      SELECT COUNT(*) as total FROM products p ${whereClause}
    `, queryParams);

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      status: 'success',
      data: {
        products,
        pagination: {
          current_page: parseInt(page),
          total_pages: totalPages,
          total_items: total,
          items_per_page: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get admin products error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @route   GET /api/dashboard/admin/orders
// @desc    Get orders for admin dashboard
// @access  Private (Admin only)
router.get('/admin/orders', auth, authorize('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 10, status, date_from, date_to } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const queryParams = [];

    if (status) {
      whereClause += ' AND o.status = ?';
      queryParams.push(status);
    }

    if (date_from) {
      whereClause += ' AND o.created_at >= ?';
      queryParams.push(date_from);
    }

    if (date_to) {
      whereClause += ' AND o.created_at <= ?';
      queryParams.push(date_to);
    }

    const [orders] = await db.execute(`
      SELECT o.*, u.name as customer_name, u.email as customer_email,
             COUNT(oi.id) as item_count
      FROM orders o
      JOIN users u ON o.user_id = u.id
      LEFT JOIN order_items oi ON o.id = oi.order_id
      ${whereClause}
      GROUP BY o.id
      ORDER BY o.created_at DESC
      LIMIT ? OFFSET ?
    `, [...queryParams, parseInt(limit), parseInt(offset)]);

    const [countResult] = await db.execute(`
      SELECT COUNT(*) as total FROM orders o ${whereClause}
    `, queryParams);

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      status: 'success',
      data: {
        orders,
        pagination: {
          current_page: parseInt(page),
          total_pages: totalPages,
          total_items: total,
          items_per_page: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get admin orders error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

module.exports = router;