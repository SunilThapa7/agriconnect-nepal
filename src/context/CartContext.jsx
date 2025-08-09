import React, { createContext, useState, useContext, useEffect } from 'react';
import { useAuth } from './AuthContext';

const CartContext = createContext({
  items: [],
  itemCount: 0,
  total: 0,
  addToCart: () => {},
  removeFromCart: () => {},
  updateQuantity: () => {},
  clearCart: () => {},
  loading: false
});

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const { user, token, isAuthenticated } = useAuth();

  // Load cart from localStorage for guests or API for authenticated users
  useEffect(() => {
    const loadCart = async () => {
      if (isAuthenticated && token) {
        try {
          setLoading(true);
          const response = await fetch('/api/cart', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });

          if (response.ok) {
            const data = await response.json();
            setItems(data.data.items || []);
          }
        } catch (error) {
          console.error('Load cart error:', error);
          // Fallback to localStorage
          const savedCart = localStorage.getItem('cart');
          if (savedCart) {
            setItems(JSON.parse(savedCart));
          }
        } finally {
          setLoading(false);
        }
      } else {
        // Load from localStorage for guests
        const savedCart = localStorage.getItem('cart');
        if (savedCart) {
          setItems(JSON.parse(savedCart));
        }
      }
    };

    loadCart();
  }, [isAuthenticated, token]);

  // Save to localStorage whenever items change (for guests)
  useEffect(() => {
    if (!isAuthenticated) {
      localStorage.setItem('cart', JSON.stringify(items));
    }
  }, [items, isAuthenticated]);

  const addToCart = async (product, quantity = 1) => {
    try {
      if (isAuthenticated && token) {
        // Add to server cart
        const response = await fetch('/api/cart', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            product_id: product.id,
            quantity
          })
        });

        if (response.ok) {
          // Reload cart from server
          const cartResponse = await fetch('/api/cart', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          if (cartResponse.ok) {
            const data = await cartResponse.json();
            setItems(data.data.items || []);
          }
        } else {
          const error = await response.json();
          throw new Error(error.message);
        }
      } else {
        // Add to local cart for guests
        setItems(prevItems => {
          const existingItem = prevItems.find(item => item.product_id === product.id);
          
          if (existingItem) {
            return prevItems.map(item =>
              item.product_id === product.id
                ? { ...item, quantity: item.quantity + quantity }
                : item
            );
          } else {
            return [...prevItems, {
              id: Date.now(),
              product_id: product.id,
              name: product.name,
              price: product.price,
              image_url: product.image_url,
              unit: product.unit,
              quantity,
              total_price: product.price * quantity
            }];
          }
        });
      }
    } catch (error) {
      console.error('Add to cart error:', error);
      throw error;
    }
  };

  const removeFromCart = async (itemId) => {
    try {
      if (isAuthenticated && token) {
        // Remove from server cart
        const response = await fetch(`/api/cart/${itemId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          setItems(prevItems => prevItems.filter(item => item.id !== itemId));
        } else {
          const error = await response.json();
          throw new Error(error.message);
        }
      } else {
        // Remove from local cart
        setItems(prevItems => prevItems.filter(item => item.id !== itemId));
      }
    } catch (error) {
      console.error('Remove from cart error:', error);
      throw error;
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    try {
      if (quantity <= 0) {
        return removeFromCart(itemId);
      }

      if (isAuthenticated && token) {
        // Update server cart
        const response = await fetch(`/api/cart/${itemId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ quantity })
        });

        if (response.ok) {
          setItems(prevItems =>
            prevItems.map(item =>
              item.id === itemId
                ? { ...item, quantity, total_price: item.price * quantity }
                : item
            )
          );
        } else {
          const error = await response.json();
          throw new Error(error.message);
        }
      } else {
        // Update local cart
        setItems(prevItems =>
          prevItems.map(item =>
            item.id === itemId
              ? { ...item, quantity, total_price: item.price * quantity }
              : item
          )
        );
      }
    } catch (error) {
      console.error('Update quantity error:', error);
      throw error;
    }
  };

  const clearCart = async () => {
    try {
      if (isAuthenticated && token) {
        // Clear server cart
        const response = await fetch('/api/cart', {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          setItems([]);
        }
      } else {
        // Clear local cart
        setItems([]);
        localStorage.removeItem('cart');
      }
    } catch (error) {
      console.error('Clear cart error:', error);
      throw error;
    }
  };

  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const total = items.reduce((total, item) => total + (item.total_price || item.price * item.quantity), 0);

  const value = {
    items,
    itemCount,
    total,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    loading
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};

export default CartContext;