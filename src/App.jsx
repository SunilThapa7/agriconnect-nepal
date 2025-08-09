import React from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { LanguageProvider } from './context/LanguageContext';
import Layout from './components/layout/Layout';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import WeatherPage from './pages/WeatherPage';
import CropPricesPage from './pages/CropPricesPage';
import GovSchemesPage from './pages/GovSchemesPage';
import TrainingPage from './pages/TrainingPage';
import CropPlannerPage from './pages/CropPlannerPage';
import EcommercePage from './pages/EcommercePage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ContactPage from './pages/ContactPage';
import Feed from './pages/Feed';
import CreatePostPage from './pages/CreatePostPage';
import PostDetailsPage from './pages/PostDetailsPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboard from './pages/AdminDashboard';
import UserDashboard from './pages/UserDashboard';

function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
            <Router>
              <Layout>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/weather" element={<WeatherPage />} />
                  <Route path="/crop-prices" element={<CropPricesPage />} />
                  <Route path="/gov-schemes" element={<GovSchemesPage />} />
                  <Route path="/training" element={<TrainingPage />} />
                  <Route path="/crop-planner" element={<CropPlannerPage />} />
                  <Route path="/ecommerce" element={<EcommercePage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/social-feed" element={<Feed />} />
                  <Route path="/create-post" element={<CreatePostPage />} />
                  <Route path="/post/:id" element={<PostDetailsPage />} />
                  <Route path="/profile/:username" element={<ProfilePage />} />
                  <Route path="/admin/dashboard" element={<AdminDashboard />} />
                  <Route path="/user/dashboard" element={<UserDashboard />} />
                </Routes>
              </Layout>
            </Router>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}

export default App;