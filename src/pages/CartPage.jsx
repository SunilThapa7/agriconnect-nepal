import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  ArrowLeft, 
  ArrowRight,
  ShoppingBag,
  Heart
} from 'lucide-react';

const CartPage = () => {
  const { items, updateQuantity, removeFromCart, clearCart, total, loading } = useCart();
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [isClearing, setIsClearing] = useState(false);

  const handleQuantityChange = async (itemId, newQuantity) => {
    try {
      await updateQuantity(itemId, newQuantity);
    } catch (error) {
      console.error('Failed to update quantity:', error);
    }
  };

  const handleRemoveItem = async (itemId) => {
    try {
      await removeFromCart(itemId);
    } catch (error) {
      console.error('Failed to remove item:', error);
    }
  };

  const handleClearCart = async () => {
    if (window.confirm(t('cart.confirmClear'))) {
      try {
        setIsClearing(true);
        await clearCart();
      } catch (error) {
        console.error('Failed to clear cart:', error);
      } finally {
        setIsClearing(false);
      }
    }
  };

  const handleCheckout = () => {
    if (items.length === 0) return;
    navigate('/checkout');
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">{t('common.loading')}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <button
              onClick={() => navigate('/ecommerce')}
              className="mr-4 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                {t('cart.title')}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                {items.length} {items.length === 1 ? t('cart.item') : t('cart.items')} {t('cart.inYourCart')}
              </p>
            </div>
          </div>
          
          {items.length > 0 && (
            <button
              onClick={handleClearCart}
              disabled={isClearing}
              className="btn btn-secondary text-sm"
            >
              {isClearing ? t('cart.clearing') : t('cart.clearCart')}
            </button>
          )}
        </div>

        {items.length === 0 ? (
          /* Empty Cart */
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShoppingCart className="w-12 h-12 text-gray-400" />
            </div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('cart.empty.title')}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto">
              {t('cart.empty.description')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/ecommerce" className="btn btn-primary">
                <ShoppingBag className="w-5 h-5 mr-2" />
                {t('cart.empty.continueShopping')}
              </Link>
              <Link to="/crop-prices" className="btn btn-secondary">
                {t('cart.empty.checkPrices')}
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {t('cart.cartItems')}
                  </h2>
                </div>
                
                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                  {items.map((item) => (
                    <div key={item.id} className="p-6">
                      <div className="flex items-center space-x-4">
                        {/* Product Image */}
                        <div className="flex-shrink-0">
                          <img
                            src={item.image_url || 'https://images.pexels.com/photos/296230/pexels-photo-296230.jpeg'}
                            alt={item.name}
                            className="w-20 h-20 rounded-lg object-cover"
                          />
                        </div>
                        
                        {/* Product Details */}
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                            {item.name}
                          </h3>
                          <p className="text-gray-600 dark:text-gray-400">
                            रू {item.price}/{item.unit}
                          </p>
                          
                          {/* Quantity Controls */}
                          <div className="flex items-center mt-3">
                            <button
                              onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                              className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                            >
                              <Minus className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                            </button>
                            <span className="mx-3 font-medium text-gray-900 dark:text-white min-w-[2rem] text-center">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                              className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                            >
                              <Plus className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                            </button>
                          </div>
                        </div>
                        
                        {/* Price and Actions */}
                        <div className="text-right">
                          <p className="text-lg font-bold text-gray-900 dark:text-white">
                            रू {(item.total_price || item.price * item.quantity).toFixed(2)}
                          </p>
                          <div className="flex items-center space-x-2 mt-3">
                            <button
                              onClick={() => handleRemoveItem(item.id)}
                              className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                              title="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                            <button
                              className="p-2 text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-full transition-colors"
                              title="Save for later"
                            >
                              <Heart className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Continue Shopping */}
              <div className="mt-6">
                <Link 
                  to="/ecommerce"
                  className="inline-flex items-center text-primary-600 dark:text-primary-400 hover:underline"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Continue Shopping
                </Link>
              </div>
            </div>
            
            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 sticky top-24">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                  {t('cart.orderSummary')}
                </h2>
                
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">{t('cart.subtotal')}</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      रू {total.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">{t('cart.delivery')}</span>
                    <span className="text-gray-600 dark:text-gray-400">
                      {t('cart.calculatedAtCheckout')}
                    </span>
                  </div>
                  <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                    <div className="flex justify-between">
                      <span className="text-lg font-semibold text-gray-900 dark:text-white">{t('cart.total')}</span>
                      <span className="text-lg font-bold text-primary-600 dark:text-primary-400">
                        रू {total.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
                
                <button
                  onClick={handleCheckout}
                  disabled={items.length === 0}
                  className="btn btn-primary w-full mb-4 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ArrowRight className="w-5 h-5 mr-2" />
                  {t('cart.proceedToCheckout')}
                </button>
                
                {!isAuthenticated && (
                  <div className="text-center">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {t('cart.haveAccount')}
                    </p>
                    <Link 
                      to="/login" 
                      className="text-primary-600 dark:text-primary-400 hover:underline text-sm font-medium"
                    >
                      {t('cart.signInFaster')}
                    </Link>
                  </div>
                )}
                
                {/* Delivery Info */}
                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <h3 className="font-medium text-gray-900 dark:text-white mb-3">
                    {t('cart.deliveryInfo')}
                  </h3>
                  <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                    <div className="flex justify-between">
                      <span>{t('cart.standardDelivery')}:</span>
                      <span>रू 100 (5-7 {t('common.days')})</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{t('cart.expressDelivery')}:</span>
                      <span>रू 200 (2-3 {t('common.days')})</span>
                    </div>
                  </div>
                </div>
                
                {/* Security Badge */}
                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">
                    <div className="w-4 h-4 bg-green-500 rounded-full mr-2"></div>
                    {t('cart.secureCheckout')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;