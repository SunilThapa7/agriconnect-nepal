import React, { useState, useContext, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ThemeContext } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import LanguageSwitcher from '../common/LanguageSwitcher';
import { 
  Sun, 
  Moon, 
  Menu, 
  X, 
  User, 
  LogIn, 
  LogOut,
  ShoppingCart,
  Sprout
} from 'lucide-react';

const navLinks = [
  { name: 'Home', path: '/' },
  { name: 'Community', path: '/social-feed' },
  { name: 'Weather', path: '/weather' },
  { name: 'Crop Prices', path: '/crop-prices' },
  { name: 'Government Schemes', path: '/gov-schemes' },
  { name: 'Training', path: '/training' },
  { name: 'Crop Planner', path: '/crop-planner' },
  { name: 'E-Commerce', path: '/ecommerce' },
  { name: 'Contact', path: '/contact' },
];

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount } = useCart();
  const { t } = useLanguage();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);

  return (
    <header 
      className={`fixed w-full top-0 z-50 transition-all duration-300 ${
        isScrolled 
          ? 'bg-white/90 dark:bg-gray-900/90 backdrop-blur-md shadow-sm py-2' 
          : 'bg-transparent py-4'
      }`}
    >
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <Sprout className="h-8 w-8 text-primary-600" />
            <span className="text-xl font-bold text-primary-800 dark:text-primary-400">
              {t('header.title')}
            </span>
          </Link>
          
          {/* Desktop Navigation */}
          <nav className="hidden lg:flex space-x-6">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`text-sm font-medium transition-colors hover:text-primary-600 ${
                  location.pathname === link.path 
                    ? 'text-primary-600 dark:text-primary-400' 
                    : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                {t(`common.${link.name.toLowerCase().replace(/\s+/g, '')}`)}
              </Link>
            ))}
          </nav>
          
          {/* Right Side Actions */}
          <div className="flex items-center space-x-4">
            {/* Language Switcher */}
            <LanguageSwitcher className="hidden md:flex" />
            
            {/* Theme Toggle */}
            <button 
              onClick={toggleTheme}
              className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5 text-yellow-400" />
              ) : (
                <Moon className="h-5 w-5 text-gray-700" />
              )}
            </button>
            
            {/* Cart */}
            <Link 
              to="/cart" 
              className="hidden sm:flex p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 relative"
            >
              <ShoppingCart className="h-5 w-5 text-gray-700 dark:text-gray-300" />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 text-xs rounded-full bg-primary-600 text-white flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </Link>
            
            {/* Auth Buttons */}
            {isAuthenticated ? (
              <div className="hidden md:flex items-center space-x-4">
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center space-x-2 p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800"
                  >
                    <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-medium">
                        {user.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {user.name}
                    </span>
                  </button>
                  
                  {/* User Dropdown */}
                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-2 z-50">
                      <Link
                        to="/user/dashboard"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <User className="w-4 h-4 mr-2" />
                        {t('common.dashboard')}
                      </Link>
                      <button
                        onClick={() => {
                          logout();
                          setUserMenuOpen(false);
                        }}
                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                        <LogOut className="w-4 h-4 mr-2" />
                        {t('common.logout')}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="hidden md:flex space-x-2">
                <Link to="/login" className="btn btn-secondary flex items-center space-x-1 text-sm">
                  <LogIn className="h-4 w-4" />
                  <span>{t('common.login')}</span>
                </Link>
                <Link to="/register" className="btn btn-primary flex items-center space-x-1 text-sm">
                  <User className="h-4 w-4" />
                  <span>{t('common.register')}</span>
                </Link>
              </div>
            )}
            
            {/* Mobile Menu Button */}
            <button 
              className="lg:hidden p-2 rounded-md hover:bg-gray-200 dark:hover:bg-gray-800"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="h-6 w-6 text-gray-700 dark:text-gray-300" />
              ) : (
                <Menu className="h-6 w-6 text-gray-700 dark:text-gray-300" />
              )}
            </button>
          </div>
        </div>
      </div>
      
      {/* Mobile Menu */}
      <div 
        className={`lg:hidden absolute top-full left-0 right-0 bg-white dark:bg-gray-900 shadow-md transition-all duration-300 overflow-hidden ${
          mobileMenuOpen ? 'max-h-screen py-4' : 'max-h-0'
        }`}
      >
        <div className="container mx-auto px-4 flex flex-col space-y-4">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`text-sm font-medium py-2 border-b border-gray-100 dark:border-gray-800 ${
                location.pathname === link.path 
                  ? 'text-primary-600 dark:text-primary-400' 
                  : 'text-gray-700 dark:text-gray-300'
              }`}
            >
              {t(`common.${link.name.toLowerCase().replace(/\s+/g, '')}`)}
            </Link>
          ))}
          
          {/* Mobile Language Switcher */}
          <LanguageSwitcher className="self-start my-2" />
          
          {/* Mobile Auth Buttons */}
          {isAuthenticated ? (
            <div className="space-y-2 pt-2">
              <div className="flex items-center space-x-3 px-3 py-2">
                <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  {user.name}
                </span>
              </div>
              <Link
                to="/user/dashboard"
                className="flex items-center space-x-3 px-3 py-2 text-gray-700 dark:text-gray-300"
              >
                <User className="w-5 h-5" />
                <span>{t('common.dashboard')}</span>
              </Link>
              <button
                onClick={logout}
                className="flex items-center space-x-3 px-3 py-2 text-gray-700 dark:text-gray-300 w-full text-left"
              >
                <LogOut className="w-5 h-5" />
                <span>{t('common.logout')}</span>
              </button>
            </div>
          ) : (
            <div className="flex space-x-2 pt-2">
              <Link to="/login" className="btn btn-secondary flex items-center space-x-1 text-sm flex-1">
                <LogIn className="h-4 w-4" />
                <span>{t('common.login')}</span>
              </Link>
              <Link to="/register" className="btn btn-primary flex items-center space-x-1 text-sm flex-1">
                <User className="h-4 w-4" />
                <span>{t('common.register')}</span>
              </Link>
            </div>
          )}
        </div>
      </div>
      
      {/* Click outside to close user menu */}
      {userMenuOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setUserMenuOpen(false)}
        />
      )}
    </header>
  );
};

export default Header;