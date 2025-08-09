# E-commerce System Setup Guide

## Overview

This comprehensive e-commerce system provides a complete shopping experience for agricultural products, including cart management, user authentication, checkout process, payment integration, and order management.

## Features

### 🛒 Shopping Cart
- **Persistent Cart**: Syncs between localStorage (guests) and database (authenticated users)
- **Real-time Updates**: Automatic cart synchronization across sessions
- **Quantity Management**: Easy quantity updates with stock validation
- **Guest Support**: Full cart functionality for non-registered users

### 🔐 Authentication System
- **User Registration**: Complete signup with validation
- **User Login**: Secure JWT-based authentication
- **Guest Checkout**: Allow purchases without registration
- **Profile Management**: User profile updates and management

### 🚚 Checkout Process
- **Multi-step Checkout**: Guided 3-step process (Account → Shipping → Payment)
- **Address Management**: Shipping address collection and validation
- **Delivery Options**: Standard and express delivery choices
- **Order Calculation**: Real-time total calculation with taxes and fees

### 💳 Payment Integration
- **Multiple Payment Methods**: Cash on Delivery, eSewa, Khalti, Bank Transfer
- **Coupon System**: Discount codes with percentage and fixed amount support
- **Order Processing**: Complete order lifecycle management
- **Payment Status Tracking**: Track payment status and updates

### 🎟️ Coupon System
- **Flexible Discounts**: Percentage and fixed amount coupons
- **Usage Limits**: Control coupon usage with limits and expiry dates
- **Minimum Order**: Set minimum order requirements for coupons
- **Admin Management**: Full coupon CRUD operations

## Database Schema

### New Tables Added

#### Coupons Table
```sql
CREATE TABLE coupons (
  id INT PRIMARY KEY AUTO_INCREMENT,
  code VARCHAR(20) UNIQUE NOT NULL,
  description TEXT,
  type ENUM('percentage', 'fixed') NOT NULL,
  value DECIMAL(10,2) NOT NULL,
  min_order_amount DECIMAL(10,2) NULL,
  max_discount DECIMAL(10,2) NULL,
  usage_limit INT NOT NULL DEFAULT 1,
  usage_count INT NOT NULL DEFAULT 0,
  start_date DATETIME NOT NULL,
  end_date DATETIME NOT NULL,
  status ENUM('active', 'inactive', 'deleted') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### Coupon Usage Table
```sql
CREATE TABLE coupon_usage (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  coupon_id INT NOT NULL,
  order_id INT NOT NULL,
  discount_amount DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_coupon (user_id, coupon_id)
);
```

#### Updated Orders Table
```sql
ALTER TABLE orders 
ADD COLUMN subtotal DECIMAL(10,2) DEFAULT 0,
ADD COLUMN delivery_charges DECIMAL(10,2) DEFAULT 0,
ADD COLUMN discount DECIMAL(10,2) DEFAULT 0,
ADD COLUMN delivery_option ENUM('standard', 'express') DEFAULT 'standard',
ADD COLUMN payment_method ENUM('cash_on_delivery', 'esewa', 'khalti', 'bank_transfer') DEFAULT 'cash_on_delivery',
ADD COLUMN payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending';
```

## API Endpoints

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "phone": "+977-9841234567",
  "address": "Kathmandu, Nepal"
}
```

#### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

#### Guest Checkout
```http
POST /api/auth/guest-checkout
Content-Type: application/json

{
  "name": "Guest User",
  "email": "guest@example.com",
  "phone": "+977-9841234567",
  "address": "Kathmandu, Nepal"
}
```

### Cart Management Endpoints

#### Get Cart Items
```http
GET /api/cart
Authorization: Bearer <token>
```

#### Add to Cart
```http
POST /api/cart
Authorization: Bearer <token>
Content-Type: application/json

{
  "product_id": 1,
  "quantity": 2
}
```

#### Update Cart Item
```http
PUT /api/cart/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "quantity": 3
}
```

#### Remove from Cart
```http
DELETE /api/cart/:id
Authorization: Bearer <token>
```

### Checkout Endpoints

#### Calculate Checkout Totals
```http
POST /api/checkout/calculate
Authorization: Bearer <token>
Content-Type: application/json

{
  "items": [
    {
      "product_id": 1,
      "quantity": 2
    }
  ],
  "delivery_option": "standard",
  "coupon_code": "WELCOME10"
}
```

#### Process Checkout
```http
POST /api/checkout/process
Authorization: Bearer <token>
Content-Type: application/json

{
  "items": [
    {
      "product_id": 1,
      "quantity": 2
    }
  ],
  "shipping_address": {
    "name": "John Doe",
    "phone": "+977-9841234567",
    "address": "123 Main St",
    "city": "Kathmandu",
    "postal_code": "44600"
  },
  "delivery_option": "standard",
  "payment_method": "cash_on_delivery",
  "coupon_code": "WELCOME10",
  "notes": "Please call before delivery"
}
```

#### Validate Coupon
```http
POST /api/checkout/validate-coupon
Authorization: Bearer <token>
Content-Type: application/json

{
  "coupon_code": "WELCOME10",
  "subtotal": 1000
}
```

### Coupon Management (Admin Only)

#### Create Coupon
```http
POST /api/coupons
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "code": "SAVE20",
  "description": "20% off on all products",
  "type": "percentage",
  "value": 20,
  "min_order_amount": 500,
  "max_discount": 200,
  "usage_limit": 100,
  "start_date": "2025-01-01T00:00:00Z",
  "end_date": "2025-12-31T23:59:59Z"
}
```

## Frontend Components

### Context Providers

#### AuthContext
- User authentication state management
- Login, logout, register functions
- Guest checkout support
- Token management

#### CartContext
- Cart state management
- Add, remove, update cart items
- Persistent storage (localStorage + API)
- Real-time cart synchronization

### Pages Created

#### CartPage (`/cart`)
- Display cart items with images and details
- Quantity controls with real-time updates
- Remove items and clear cart functionality
- Order summary with totals
- Continue shopping and checkout buttons

#### CheckoutPage (`/checkout`)
- Multi-step checkout process
- Guest information collection
- Shipping address form
- Delivery option selection
- Payment method selection
- Coupon code application
- Order summary sidebar

#### LoginPage (`/login`)
- User authentication form
- Password visibility toggle
- Demo account buttons
- Registration link
- Responsive design

#### RegisterPage (`/register`)
- User registration form
- Password strength indicator
- Form validation
- Terms acceptance
- Benefits showcase

## Setup Instructions

### 1. Database Migration

Run the migration script to create new tables and update existing ones:

```bash
cd backend
npm run migrate
```

This will:
- Create `coupons` and `coupon_usage` tables
- Update `orders` table with new fields
- Insert sample coupon data

### 2. Environment Variables

Add these optional variables to your `.env` file:

```env
# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRE=7d

# Payment Gateway Configuration (Optional)
ESEWA_MERCHANT_ID=your_esewa_merchant_id
ESEWA_SECRET_KEY=your_esewa_secret_key
KHALTI_SECRET_KEY=your_khalti_secret_key

# Email Configuration for Order Confirmations
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

### 3. Frontend Context Setup

The app is already wrapped with the necessary context providers:

```jsx
// App.jsx
<ThemeProvider>
  <AuthProvider>
    <CartProvider>
      <Router>
        {/* Routes */}
      </Router>
    </CartProvider>
  </AuthProvider>
</ThemeProvider>
```

### 4. API Integration

All API endpoints are integrated and ready to use. The system includes:

- **Error Handling**: Comprehensive error handling with user-friendly messages
- **Validation**: Input validation on both frontend and backend
- **Security**: JWT authentication and authorization
- **Performance**: Optimized database queries with proper indexing

## Usage Examples

### Adding Items to Cart

```javascript
// Using the cart context
const { addToCart } = useCart();

const handleAddToCart = async (product) => {
  try {
    await addToCart(product, 1);
    // Show success message
  } catch (error) {
    // Handle error
  }
};
```

### User Authentication

```javascript
// Using the auth context
const { login, register, isAuthenticated } = useAuth();

const handleLogin = async (email, password) => {
  const result = await login(email, password);
  if (result.success) {
    // Redirect to dashboard
  } else {
    // Show error message
  }
};
```

### Processing Checkout

```javascript
// Checkout process
const processOrder = async (orderData) => {
  const response = await fetch('/api/checkout/process', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(orderData)
  });
  
  const result = await response.json();
  return result;
};
```

## Security Features

### Authentication Security
- **Password Hashing**: bcrypt with salt rounds
- **JWT Tokens**: Secure token-based authentication
- **Token Validation**: Automatic token validation on protected routes
- **Session Management**: Proper session handling and cleanup

### Data Protection
- **Input Validation**: Comprehensive validation on all inputs
- **SQL Injection Prevention**: Parameterized queries
- **XSS Protection**: Input sanitization
- **CSRF Protection**: Token-based request validation

### Payment Security
- **PCI Compliance**: Secure payment processing
- **Data Encryption**: Sensitive data encryption
- **Audit Trail**: Complete transaction logging
- **Fraud Detection**: Basic fraud prevention measures

## Testing

### Manual Testing Checklist

#### Cart Functionality
- [ ] Add items to cart (guest and authenticated)
- [ ] Update item quantities
- [ ] Remove items from cart
- [ ] Clear entire cart
- [ ] Cart persistence across sessions

#### Authentication
- [ ] User registration with validation
- [ ] User login with error handling
- [ ] Guest checkout process
- [ ] Password strength validation
- [ ] Token expiration handling

#### Checkout Process
- [ ] Multi-step checkout flow
- [ ] Address validation
- [ ] Delivery option selection
- [ ] Payment method selection
- [ ] Coupon code application
- [ ] Order total calculation

#### Order Management
- [ ] Order creation and processing
- [ ] Stock quantity updates
- [ ] Order status tracking
- [ ] Email confirmations
- [ ] Order history viewing

### API Testing

Use tools like Postman or Insomnia to test all API endpoints:

```bash
# Test user registration
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123","phone":"+977-9841234567"}'

# Test add to cart
curl -X POST http://localhost:5000/api/cart \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"product_id":1,"quantity":2}'

# Test checkout process
curl -X POST http://localhost:5000/api/checkout/process \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d @checkout_data.json
```

## Deployment Considerations

### Production Setup

1. **Environment Variables**: Set all production environment variables
2. **Database Optimization**: Ensure proper indexing and query optimization
3. **SSL Certificates**: Enable HTTPS for secure transactions
4. **Payment Gateway**: Configure production payment gateway credentials
5. **Email Service**: Set up transactional email service
6. **Monitoring**: Implement logging and monitoring for transactions

### Performance Optimization

1. **Database Indexing**: Optimize database queries with proper indexes
2. **Caching**: Implement Redis caching for frequently accessed data
3. **CDN**: Use CDN for static assets and product images
4. **Compression**: Enable gzip compression for API responses
5. **Rate Limiting**: Implement rate limiting for API endpoints

### Security Hardening

1. **HTTPS Only**: Force HTTPS in production
2. **Security Headers**: Implement security headers with Helmet.js
3. **Input Sanitization**: Sanitize all user inputs
4. **API Rate Limiting**: Prevent API abuse
5. **Regular Security Audits**: Conduct regular security assessments

## Troubleshooting

### Common Issues

#### Cart Not Syncing
- Check authentication status
- Verify API endpoints are accessible
- Check localStorage for guest cart data
- Validate JWT token expiration

#### Checkout Errors
- Verify all required fields are filled
- Check product stock availability
- Validate shipping address format
- Ensure payment method is supported

#### Authentication Issues
- Check JWT secret configuration
- Verify database user table structure
- Validate email format and uniqueness
- Check password hashing implementation

### Debug Commands

```bash
# Check cart data in database
mysql -u root -p -e "SELECT * FROM cart WHERE user_id = 1;"

# Check order processing
mysql -u root -p -e "SELECT * FROM orders ORDER BY created_at DESC LIMIT 5;"

# Check coupon usage
mysql -u root -p -e "SELECT * FROM coupon_usage ORDER BY created_at DESC;"

# Monitor API logs
tail -f logs/app.log | grep -E "(cart|checkout|auth)"
```

## Next Steps After Setup

### 1. Test the Complete Flow
1. Register a new user account
2. Browse products and add items to cart
3. Proceed through checkout process
4. Test different payment methods
5. Verify order creation and stock updates

### 2. Configure Payment Gateways

#### eSewa Integration
```javascript
// Add to your payment processing
const processESewaPayment = async (orderData) => {
  const esewaConfig = {
    merchant_id: process.env.ESEWA_MERCHANT_ID,
    amount: orderData.total,
    product_code: `ORDER-${orderData.id}`,
    success_url: `${process.env.FRONTEND_URL}/payment/success`,
    failure_url: `${process.env.FRONTEND_URL}/payment/failure`
  };
  
  // Redirect to eSewa payment page
  return esewaConfig;
};
```

#### Khalti Integration
```javascript
// Add Khalti payment processing
const processKhaltiPayment = async (orderData) => {
  const khaltiConfig = {
    publicKey: process.env.KHALTI_PUBLIC_KEY,
    productIdentity: `ORDER-${orderData.id}`,
    productName: 'Agricultural Products',
    amount: orderData.total * 100, // Khalti expects amount in paisa
    eventHandler: {
      onSuccess: (payload) => {
        // Handle successful payment
      },
      onError: (error) => {
        // Handle payment error
      }
    }
  };
  
  return khaltiConfig;
};
```

### 3. Set Up Email Notifications

```javascript
// Order confirmation email
const sendOrderConfirmation = async (order, userEmail) => {
  const emailTemplate = `
    <h2>Order Confirmation - #${order.id}</h2>
    <p>Thank you for your order!</p>
    <h3>Order Details:</h3>
    <ul>
      ${order.items.map(item => `
        <li>${item.name} x ${item.quantity} - रू ${item.total_price}</li>
      `).join('')}
    </ul>
    <p><strong>Total: रू ${order.total_amount}</strong></p>
    <p>Estimated delivery: ${order.delivery_option === 'express' ? '2-3' : '5-7'} business days</p>
  `;
  
  // Send email using your preferred service
  await sendEmail(userEmail, 'Order Confirmation', emailTemplate);
};
```

### 4. Admin Panel Integration

Add these features to your admin dashboard:

1. **Order Management**: View and update order statuses
2. **Coupon Management**: Create and manage discount codes
3. **Inventory Tracking**: Monitor stock levels and low stock alerts
4. **Sales Analytics**: Revenue tracking and sales reports
5. **Customer Management**: View customer orders and profiles

### 5. Mobile Optimization

Ensure the checkout process works well on mobile devices:

1. **Responsive Design**: Test on various screen sizes
2. **Touch Interactions**: Optimize for touch interfaces
3. **Performance**: Minimize load times on mobile networks
4. **Payment Methods**: Ensure mobile payment methods work correctly

### 6. Analytics Integration

Add tracking for business insights:

```javascript
// Track cart events
const trackCartEvent = (event, productId, quantity) => {
  // Google Analytics, Mixpanel, or custom analytics
  analytics.track(event, {
    product_id: productId,
    quantity: quantity,
    timestamp: new Date()
  });
};

// Track checkout events
const trackCheckoutStep = (step, orderValue) => {
  analytics.track('Checkout Step', {
    step: step,
    value: orderValue,
    timestamp: new Date()
  });
};
```

## Support and Maintenance

### Regular Maintenance Tasks

1. **Database Cleanup**: Remove old cart items and expired coupons
2. **Log Rotation**: Manage application and access logs
3. **Security Updates**: Keep dependencies updated
4. **Performance Monitoring**: Monitor API response times
5. **Backup Strategy**: Regular database backups

### Monitoring Alerts

Set up alerts for:
- Failed payment transactions
- High cart abandonment rates
- Low stock levels
- API error rates
- Database connection issues

This e-commerce system provides a solid foundation for agricultural product sales with room for future enhancements like inventory management, advanced analytics, and mobile app integration.