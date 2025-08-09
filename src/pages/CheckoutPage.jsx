import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { 
  ArrowLeft, 
  ArrowRight, 
  CreditCard, 
  Truck, 
  MapPin, 
  User, 
  Phone, 
  Mail,
  Check,
  AlertCircle,
  Tag,
  X
} from 'lucide-react';

const CheckoutPage = () => {
  const { items, total: cartTotal, clearCart } = useCart();
  const { user, isAuthenticated, guestCheckout } = useAuth();
  const navigate = useNavigate();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Form states
  const [guestInfo, setGuestInfo] = useState({
    name: '',
    email: '',
    phone: '',
    address: ''
  });
  
  const [shippingAddress, setShippingAddress] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: '',
    postal_code: ''
  });
  
  const [deliveryOption, setDeliveryOption] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [orderSummary, setOrderSummary] = useState({
    subtotal: cartTotal,
    delivery_charges: 100,
    discount: 0,
    total: cartTotal + 100
  });

  // Redirect if cart is empty
  useEffect(() => {
    if (items.length === 0) {
      navigate('/ecommerce');
    }
  }, [items, navigate]);

  // Update order summary when delivery option changes
  useEffect(() => {
    const deliveryCharges = deliveryOption === 'express' ? 200 : 100;
    setOrderSummary(prev => ({
      ...prev,
      delivery_charges: deliveryCharges,
      total: prev.subtotal + deliveryCharges - prev.discount
    }));
  }, [deliveryOption]);

  const handleGuestInfoSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await guestCheckout(guestInfo);
      if (result.success) {
        setShippingAddress({
          name: guestInfo.name,
          phone: guestInfo.phone,
          address: guestInfo.address,
          city: '',
          postal_code: ''
        });
        setCurrentStep(2);
      } else {
        setError(result.message);
      }
    } catch (error) {
      setError('Failed to create guest account');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;

    try {
      const response = await fetch('/api/checkout/validate-coupon', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          coupon_code: couponCode,
          subtotal: cartTotal
        })
      });

      const data = await response.json();

      if (response.ok) {
        setAppliedCoupon(data.data.coupon);
        setOrderSummary(prev => ({
          ...prev,
          discount: data.data.coupon.discount,
          total: prev.subtotal + prev.delivery_charges - data.data.coupon.discount
        }));
        setCouponCode('');
      } else {
        setError(data.message);
        setTimeout(() => setError(null), 3000);
      }
    } catch (error) {
      setError('Failed to apply coupon');
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setOrderSummary(prev => ({
      ...prev,
      discount: 0,
      total: prev.subtotal + prev.delivery_charges
    }));
  };

  const handlePlaceOrder = async () => {
    setLoading(true);
    setError(null);

    try {
      const orderData = {
        items: items.map(item => ({
          product_id: item.product_id || item.id,
          quantity: item.quantity
        })),
        shipping_address: shippingAddress,
        delivery_option: deliveryOption,
        payment_method: paymentMethod,
        coupon_code: appliedCoupon?.code,
        notes: ''
      };

      const response = await fetch('/api/checkout/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(orderData)
      });

      const data = await response.json();

      if (response.ok) {
        // Clear cart and redirect to success page
        await clearCart();
        navigate('/order-success', { 
          state: { order: data.data.order } 
        });
      } else {
        setError(data.message);
      }
    } catch (error) {
      setError('Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { id: 1, name: 'Account', icon: User },
    { id: 2, name: 'Shipping', icon: MapPin },
    { id: 3, name: 'Payment', icon: CreditCard }
  ];

  const StepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {steps.map((step, index) => {
        const Icon = step.icon;
        const isActive = currentStep === step.id;
        const isCompleted = currentStep > step.id;
        
        return (
          <div key={step.id} className="flex items-center">
            <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
              isCompleted 
                ? 'bg-primary-600 border-primary-600 text-white' 
                : isActive 
                  ? 'border-primary-600 text-primary-600' 
                  : 'border-gray-300 text-gray-400'
            }`}>
              {isCompleted ? (
                <Check className="w-5 h-5" />
              ) : (
                <Icon className="w-5 h-5" />
              )}
            </div>
            <span className={`ml-2 text-sm font-medium ${
              isActive ? 'text-primary-600' : 'text-gray-500'
            }`}>
              {step.name}
            </span>
            {index < steps.length - 1 && (
              <div className={`w-16 h-0.5 mx-4 ${
                currentStep > step.id ? 'bg-primary-600' : 'bg-gray-300'
              }`} />
            )}
          </div>
        );
      })}
    </div>
  );

  const GuestInfoStep = () => (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
        Guest Checkout
      </h2>
      
      <form onSubmit={handleGuestInfoSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={guestInfo.name}
            onChange={(e) => setGuestInfo(prev => ({ ...prev, name: e.target.value }))}
            className="input w-full"
            placeholder="Enter your full name"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Email Address *
          </label>
          <input
            type="email"
            required
            value={guestInfo.email}
            onChange={(e) => setGuestInfo(prev => ({ ...prev, email: e.target.value }))}
            className="input w-full"
            placeholder="Enter your email"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Phone Number *
          </label>
          <input
            type="tel"
            required
            value={guestInfo.phone}
            onChange={(e) => setGuestInfo(prev => ({ ...prev, phone: e.target.value }))}
            className="input w-full"
            placeholder="98XXXXXXXX"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Address *
          </label>
          <textarea
            required
            value={guestInfo.address}
            onChange={(e) => setGuestInfo(prev => ({ ...prev, address: e.target.value }))}
            className="input w-full"
            rows="3"
            placeholder="Enter your full address"
          />
        </div>
        
        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary w-full"
        >
          {loading ? 'Creating Account...' : 'Continue as Guest'}
        </button>
      </form>
      
      <div className="mt-6 text-center">
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
          Already have an account?
        </p>
        <button
          onClick={() => navigate('/login')}
          className="text-primary-600 dark:text-primary-400 hover:underline font-medium"
        >
          Sign in instead
        </button>
      </div>
    </div>
  );

  const ShippingStep = () => (
    <div className="space-y-6">
      {/* Shipping Address */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
          Shipping Address
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={shippingAddress.name}
              onChange={(e) => setShippingAddress(prev => ({ ...prev, name: e.target.value }))}
              className="input w-full"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Phone Number *
            </label>
            <input
              type="tel"
              required
              value={shippingAddress.phone}
              onChange={(e) => setShippingAddress(prev => ({ ...prev, phone: e.target.value }))}
              className="input w-full"
            />
          </div>
          
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Address *
            </label>
            <textarea
              required
              value={shippingAddress.address}
              onChange={(e) => setShippingAddress(prev => ({ ...prev, address: e.target.value }))}
              className="input w-full"
              rows="3"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              City *
            </label>
            <input
              type="text"
              required
              value={shippingAddress.city}
              onChange={(e) => setShippingAddress(prev => ({ ...prev, city: e.target.value }))}
              className="input w-full"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Postal Code
            </label>
            <input
              type="text"
              value={shippingAddress.postal_code}
              onChange={(e) => setShippingAddress(prev => ({ ...prev, postal_code: e.target.value }))}
              className="input w-full"
            />
          </div>
        </div>
      </div>
      
      {/* Delivery Options */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
          Delivery Options
        </h2>
        
        <div className="space-y-4">
          <label className="flex items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
            <input
              type="radio"
              name="delivery"
              value="standard"
              checked={deliveryOption === 'standard'}
              onChange={(e) => setDeliveryOption(e.target.value)}
              className="mr-4"
            />
            <Truck className="w-6 h-6 text-gray-600 dark:text-gray-400 mr-4" />
            <div className="flex-1">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white">Standard Delivery</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">5-7 business days</p>
                </div>
                <span className="font-medium text-gray-900 dark:text-white">रू 100</span>
              </div>
            </div>
          </label>
          
          <label className="flex items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
            <input
              type="radio"
              name="delivery"
              value="express"
              checked={deliveryOption === 'express'}
              onChange={(e) => setDeliveryOption(e.target.value)}
              className="mr-4"
            />
            <Truck className="w-6 h-6 text-primary-600 mr-4" />
            <div className="flex-1">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white">Express Delivery</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">2-3 business days</p>
                </div>
                <span className="font-medium text-gray-900 dark:text-white">रू 200</span>
              </div>
            </div>
          </label>
        </div>
      </div>
      
      <div className="flex justify-between">
        <button
          onClick={() => setCurrentStep(1)}
          className="btn btn-secondary"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </button>
        <button
          onClick={() => setCurrentStep(3)}
          className="btn btn-primary"
        >
          Continue to Payment
          <ArrowRight className="w-4 h-4 ml-2" />
        </button>
      </div>
    </div>
  );

  const PaymentStep = () => (
    <div className="space-y-6">
      {/* Payment Methods */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
          Payment Method
        </h2>
        
        <div className="space-y-4">
          <label className="flex items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
            <input
              type="radio"
              name="payment"
              value="cash_on_delivery"
              checked={paymentMethod === 'cash_on_delivery'}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="mr-4"
            />
            <div className="w-12 h-8 bg-gray-200 dark:bg-gray-600 rounded flex items-center justify-center mr-4">
              <span className="text-xs font-bold">COD</span>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 dark:text-white">Cash on Delivery</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Pay when you receive your order</p>
            </div>
          </label>
          
          <label className="flex items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
            <input
              type="radio"
              name="payment"
              value="esewa"
              checked={paymentMethod === 'esewa'}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="mr-4"
            />
            <div className="w-12 h-8 bg-green-600 rounded flex items-center justify-center mr-4">
              <span className="text-xs font-bold text-white">eSewa</span>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 dark:text-white">eSewa</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Digital wallet payment</p>
            </div>
          </label>
          
          <label className="flex items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
            <input
              type="radio"
              name="payment"
              value="khalti"
              checked={paymentMethod === 'khalti'}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="mr-4"
            />
            <div className="w-12 h-8 bg-purple-600 rounded flex items-center justify-center mr-4">
              <span className="text-xs font-bold text-white">Khalti</span>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 dark:text-white">Khalti</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Digital wallet payment</p>
            </div>
          </label>
        </div>
      </div>
      
      <div className="flex justify-between">
        <button
          onClick={() => setCurrentStep(2)}
          className="btn btn-secondary"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </button>
        <button
          onClick={handlePlaceOrder}
          disabled={loading}
          className="btn btn-primary"
        >
          {loading ? 'Processing...' : `Place Order - रू ${orderSummary.total.toFixed(2)}`}
        </button>
      </div>
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center mb-8">
          <button
            onClick={() => navigate('/cart')}
            className="mr-4 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Checkout
          </h1>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-200 text-red-800 rounded-lg flex items-center">
            <AlertCircle className="w-5 h-5 mr-2" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <StepIndicator />
            
            {!isAuthenticated && currentStep === 1 && <GuestInfoStep />}
            {(isAuthenticated || currentStep > 1) && currentStep === 2 && <ShippingStep />}
            {currentStep === 3 && <PaymentStep />}
            
            {isAuthenticated && currentStep === 1 && setCurrentStep(2)}
          </div>
          
          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 sticky top-24">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                Order Summary
              </h2>
              
              {/* Cart Items */}
              <div className="space-y-4 mb-6">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center space-x-3">
                    <img
                      src={item.image_url || 'https://images.pexels.com/photos/296230/pexels-photo-296230.jpeg'}
                      alt={item.name}
                      className="w-12 h-12 rounded object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {item.name}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Qty: {item.quantity}
                      </p>
                    </div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      रू {(item.total_price || item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              
              {/* Coupon Code */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Coupon Code
                </label>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                    <div className="flex items-center">
                      <Tag className="w-4 h-4 text-green-600 mr-2" />
                      <span className="text-sm font-medium text-green-800 dark:text-green-200">
                        {appliedCoupon.code} applied
                      </span>
                    </div>
                    <button
                      onClick={handleRemoveCoupon}
                      className="text-green-600 hover:text-green-800 dark:text-green-400"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="Enter coupon code"
                      className="input flex-1 rounded-r-none"
                    />
                    <button
                      onClick={handleApplyCoupon}
                      className="btn btn-secondary rounded-l-none"
                    >
                      Apply
                    </button>
                  </div>
                )}
              </div>
              
              {/* Order Totals */}
              <div className="space-y-3 mb-6">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Subtotal</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    रू {orderSummary.subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Delivery</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    रू {orderSummary.delivery_charges.toFixed(2)}
                  </span>
                </div>
                {orderSummary.discount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Discount</span>
                    <span className="font-medium text-green-600">
                      -रू {orderSummary.discount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
                  <div className="flex justify-between">
                    <span className="text-lg font-semibold text-gray-900 dark:text-white">Total</span>
                    <span className="text-lg font-bold text-primary-600 dark:text-primary-400">
                      रू {orderSummary.total.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;