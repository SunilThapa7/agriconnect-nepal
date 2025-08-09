# Crop Prices System Setup Guide

## Overview

The crop prices system provides real-time agricultural commodity pricing information from various markets across Nepal. It includes price tracking, historical data, analytics, and alert notifications for farmers.

## Features

- **Real-time Price Tracking**: Daily price updates from multiple markets
- **Historical Data**: Price trends and historical analysis
- **Price Alerts**: SMS and email notifications when prices reach target levels
- **Market Comparison**: Compare prices across different markets
- **Analytics**: Price volatility, trends, and market insights
- **Bulk Import**: CSV import for daily price updates
- **API Integration**: RESTful APIs for frontend integration

## Database Schema

### Tables Created

1. **crop_prices**: Stores daily crop prices from various markets
2. **price_alerts**: User-configured price alert preferences
3. **alert_notifications**: Log of triggered price alerts

### Key Features of Schema

- **Indexing**: Optimized indexes for fast price queries
- **Price Change Calculation**: Automatic calculation of price changes
- **Market Tracking**: Support for multiple markets and locations
- **Category Organization**: Crops organized by categories (Cereal, Vegetable, Fruit, etc.)

## API Endpoints

### Public Endpoints

#### Get All Crop Prices
```http
GET /api/crop-prices
```

**Query Parameters:**
- `page` (optional): Page number for pagination (default: 1)
- `limit` (optional): Items per page (default: 20)
- `market` (optional): Filter by market name
- `category` (optional): Filter by crop category
- `crop_name` (optional): Search by crop name
- `date` (optional): Filter by specific date (YYYY-MM-DD)
- `sort` (optional): Sort by field (crop_name, price, price_date, market_name)
- `order` (optional): Sort order (ASC, DESC)

**Response:**
```json
{
  "status": "success",
  "data": {
    "crop_prices": [
      {
        "id": 1,
        "crop_name": "Rice (Coarse)",
        "category": "Cereal",
        "price": 65.00,
        "unit": "kg",
        "market_name": "Kalimati",
        "location": "Kathmandu",
        "price_date": "2025-01-20",
        "previous_price": 63.50,
        "price_change_percent": 2.36
      }
    ],
    "pagination": {
      "current_page": 1,
      "total_pages": 5,
      "total_items": 100,
      "items_per_page": 20
    }
  }
}
```

#### Get Latest Prices
```http
GET /api/crop-prices/latest
```

Returns the most recent price for each crop in each market.

#### Get Price History
```http
GET /api/crop-prices/history/Rice%20(Coarse)
```

**Query Parameters:**
- `market` (optional): Filter by specific market
- `days` (optional): Number of days of history (default: 30)

#### Get Markets
```http
GET /api/crop-prices/markets
```

Returns all available markets with crop counts.

#### Get Categories
```http
GET /api/crop-prices/categories
```

Returns all crop categories with crop counts.

#### Get Analytics
```http
GET /api/crop-prices/analytics
```

Returns price trends, volatility analysis, and market insights.

### Admin-Only Endpoints

#### Add New Price Entry
```http
POST /api/crop-prices
Authorization: Bearer <admin_token>
```

**Request Body:**
```json
{
  "crop_name": "Rice (Coarse)",
  "category": "Cereal",
  "price": 65.00,
  "unit": "kg",
  "market_name": "Kalimati",
  "location": "Kathmandu",
  "price_date": "2025-01-20"
}
```

#### Bulk Upload Prices
```http
POST /api/crop-prices/bulk
Authorization: Bearer <admin_token>
```

**Request Body:**
```json
{
  "crop_prices": [
    {
      "crop_name": "Rice (Coarse)",
      "category": "Cereal",
      "price": 65.00,
      "unit": "kg",
      "market_name": "Kalimati",
      "location": "Kathmandu",
      "price_date": "2025-01-20"
    }
  ]
}
```

### Price Alerts Endpoints

#### Create Price Alert
```http
POST /api/price-alerts
Authorization: Bearer <user_token>
```

**Request Body:**
```json
{
  "crop_name": "Rice (Coarse)",
  "market_name": "Kalimati",
  "target_price": 70.00,
  "alert_type": "above",
  "phone_number": "+977-9841234567",
  "email_notifications": true
}
```

**Alert Types:**
- `above`: Alert when price goes above target
- `below`: Alert when price goes below target
- `change`: Alert when price changes by target percentage

## Setup Instructions

### 1. Database Migration

The crop prices tables are automatically created when you run the migration script:

```bash
cd backend
npm run migrate
```

This will create:
- `crop_prices` table with sample data
- `price_alerts` table
- `alert_notifications` table

### 2. Environment Variables

Add these optional variables to your `.env` file:

```env
# SMS Service Configuration (Optional)
SMS_API_KEY=your_sms_api_key
SMS_API_URL=https://api.smsservice.com/send

# Email Service Configuration (Optional)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# Price Update Schedule (Optional)
PRICE_UPDATE_CRON=0 9 * * *  # Daily at 9 AM
```

### 3. Data Sources Integration

#### Manual Data Entry
Use the admin panel or API endpoints to manually add price data.

#### CSV Import
Use the bulk upload endpoint to import daily price data from CSV files.

#### External API Integration
Integrate with government or market APIs for automatic price updates:

```javascript
// Example: Daily price update job
const updatePricesFromAPI = async () => {
  try {
    // Fetch from external API
    const response = await fetch('https://api.kalimatimarket.gov.np/prices');
    const data = await response.json();
    
    // Transform and bulk upload
    const cropPrices = data.map(item => ({
      crop_name: item.commodity,
      category: item.category,
      price: item.price,
      unit: item.unit,
      market_name: 'Kalimati',
      location: 'Kathmandu',
      price_date: new Date().toISOString().split('T')[0]
    }));
    
    // Bulk upload via API
    await fetch('/api/crop-prices/bulk', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({ crop_prices: cropPrices })
    });
  } catch (error) {
    console.error('Price update failed:', error);
  }
};
```

### 4. Price Alert System

#### SMS Integration
To enable SMS alerts, integrate with a local SMS service provider:

```javascript
// Example SMS service integration
const sendSMSAlert = async (phoneNumber, message) => {
  try {
    const response = await fetch(process.env.SMS_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.SMS_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        to: phoneNumber,
        message: message
      })
    });
    
    return response.ok;
  } catch (error) {
    console.error('SMS sending failed:', error);
    return false;
  }
};
```

#### Automated Alert Checking
Set up a cron job to check price alerts:

```javascript
// Add to your server.js or create a separate job file
const cron = require('node-cron');

// Check price alerts every hour
cron.schedule('0 * * * *', async () => {
  try {
    const response = await fetch('/api/price-alerts/check', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${adminToken}`
      }
    });
    
    const result = await response.json();
    console.log(`Alert check completed: ${result.data.triggered_alerts.length} alerts triggered`);
  } catch (error) {
    console.error('Alert check failed:', error);
  }
});
```

### 5. Frontend Integration

#### Fetching Crop Prices
```javascript
// Get latest crop prices
const fetchLatestPrices = async () => {
  try {
    const response = await fetch('/api/crop-prices/latest');
    const data = await response.json();
    return data.data.crop_prices;
  } catch (error) {
    console.error('Failed to fetch prices:', error);
    return [];
  }
};

// Get price history for charts
const fetchPriceHistory = async (cropName, market, days = 30) => {
  try {
    const response = await fetch(
      `/api/crop-prices/history/${encodeURIComponent(cropName)}?market=${market}&days=${days}`
    );
    const data = await response.json();
    return data.data.price_history;
  } catch (error) {
    console.error('Failed to fetch price history:', error);
    return [];
  }
};
```

#### Creating Price Alerts
```javascript
// Create a price alert
const createPriceAlert = async (alertData, userToken) => {
  try {
    const response = await fetch('/api/price-alerts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`
      },
      body: JSON.stringify(alertData)
    });
    
    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Failed to create price alert:', error);
    throw error;
  }
};
```

## Data Management

### Daily Price Updates

1. **Manual Entry**: Use admin panel for small-scale updates
2. **CSV Import**: Bulk upload daily market data
3. **API Integration**: Automated updates from market APIs
4. **Data Validation**: All prices are validated before storage

### Data Quality

- **Duplicate Prevention**: Unique constraints on crop-market-date combinations
- **Price Validation**: Ensures positive prices and valid units
- **Historical Integrity**: Maintains complete price history
- **Market Standardization**: Consistent market and location naming

### Backup and Maintenance

```sql
-- Backup crop prices data
SELECT * FROM crop_prices 
WHERE price_date >= DATE_SUB(NOW(), INTERVAL 1 YEAR)
INTO OUTFILE '/backup/crop_prices_backup.csv'
FIELDS TERMINATED BY ',' 
ENCLOSED BY '"' 
LINES TERMINATED BY '\n';

-- Clean old alert notifications (keep last 6 months)
DELETE FROM alert_notifications 
WHERE triggered_at < DATE_SUB(NOW(), INTERVAL 6 MONTH);
```

## Performance Optimization

### Database Indexes
- Composite indexes on frequently queried combinations
- Date-based partitioning for large datasets
- Regular index optimization

### Caching Strategy
- Cache latest prices for 1 hour
- Cache market lists for 24 hours
- Cache analytics data for 6 hours

### API Rate Limiting
- Public endpoints: 100 requests per 15 minutes
- Authenticated endpoints: 200 requests per 15 minutes
- Admin endpoints: 500 requests per 15 minutes

## Monitoring and Alerts

### System Health Checks
- Monitor API response times
- Track database query performance
- Alert on failed price updates

### Business Metrics
- Daily price update counts
- Alert trigger rates
- User engagement with price data

## Security Considerations

- **Input Validation**: All price data is validated
- **Access Control**: Admin-only endpoints for data management
- **Rate Limiting**: Prevents API abuse
- **Data Integrity**: Foreign key constraints and validation rules

## Troubleshooting

### Common Issues

1. **Price Data Not Updating**
   - Check cron job status
   - Verify API credentials
   - Check database connectivity

2. **Alerts Not Triggering**
   - Verify alert check cron job
   - Check SMS/email service configuration
   - Validate alert conditions

3. **Performance Issues**
   - Check database indexes
   - Monitor query execution times
   - Consider data archiving for old records

### Logs and Debugging

```bash
# Check application logs
tail -f logs/app.log | grep "crop-prices"

# Check database queries
tail -f logs/db.log | grep "crop_prices"

# Monitor alert system
tail -f logs/alerts.log
```

## Future Enhancements

1. **Machine Learning**: Price prediction models
2. **Weather Integration**: Correlate prices with weather data
3. **Market Analysis**: Advanced analytics and insights
4. **Mobile App**: Dedicated mobile application
5. **Real-time Updates**: WebSocket-based live price feeds
6. **Export Features**: PDF reports and data exports
7. **API Partnerships**: Integration with more data sources