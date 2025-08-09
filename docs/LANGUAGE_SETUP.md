# Language Translation System Setup Guide

## Overview

The AgriConnect Nepal application now supports bilingual functionality with Nepali and English translations using react-i18next. This system provides seamless language switching with persistent user preferences.

## 🌐 Features

### Language Support
- **English (en)**: Default language
- **Nepali (ne)**: Full Nepali translation with Devanagari script
- **Automatic Detection**: Browser language detection with fallback
- **Persistent Storage**: User language preference saved in localStorage

### Translation Coverage
- **Navigation**: All menu items and navigation elements
- **Pages**: Home, E-commerce, Cart, Checkout, Authentication pages
- **Components**: Widgets, forms, buttons, and interactive elements
- **Messages**: Error messages, notifications, and user feedback
- **Content**: Static content, labels, and descriptions

## 📁 File Structure

```
src/
├── i18n/
│   ├── index.js                 # i18n configuration
│   └── locales/
│       ├── en.json             # English translations
│       └── ne.json             # Nepali translations
├── context/
│   └── LanguageContext.jsx    # Language context provider
├── components/
│   └── common/
│       └── LanguageSwitcher.jsx # Language toggle component
```

## 🔧 Setup Instructions

### 1. Dependencies Installation

The required packages are already installed:
```bash
npm install react-i18next i18next i18next-browser-languagedetector i18next-http-backend
```

### 2. Context Provider Setup

The app is wrapped with the LanguageProvider in `App.jsx`:
```jsx
<LanguageProvider>
  <ThemeProvider>
    <AuthProvider>
      <CartProvider>
        {/* Rest of app */}
      </CartProvider>
    </AuthProvider>
  </ThemeProvider>
</LanguageProvider>
```

### 3. Using Translations in Components

Import and use the translation hook:
```jsx
import { useLanguage } from '../context/LanguageContext';

const MyComponent = () => {
  const { t, currentLanguage, changeLanguage, isNepali } = useLanguage();
  
  return (
    <div>
      <h1>{t('common.home')}</h1>
      <p>{t('home.hero.title')}</p>
    </div>
  );
};
```

### 4. Language Switcher Component

Use the LanguageSwitcher component anywhere:
```jsx
import LanguageSwitcher from '../components/common/LanguageSwitcher';

<LanguageSwitcher className="my-custom-class" />
```

## 📝 Translation Keys Structure

### Common Keys
```json
{
  "common": {
    "home": "Home / गृहपृष्ठ",
    "login": "Login / लगइन",
    "register": "Register / दर्ता"
  }
}
```

### Page-Specific Keys
```json
{
  "home": {
    "hero": {
      "title": "Page title",
      "subtitle": "Page subtitle"
    }
  }
}
```

### Nested Object Access
```jsx
// Access nested translations
{t('home.hero.title')}
{t('auth.login.emailAddress')}
{t('widgets.weather.title')}
```

## 🎯 Usage Examples

### Basic Translation
```jsx
const { t } = useLanguage();

// Simple translation
<h1>{t('common.home')}</h1>

// With fallback
<p>{t('page.title', 'Default Title')}</p>
```

### Language Detection
```jsx
const { currentLanguage, isNepali } = useLanguage();

// Conditional rendering based on language
{isNepali ? (
  <div className="font-nepali">नेपाली फन्ट</div>
) : (
  <div className="font-english">English Font</div>
)}
```

### Dynamic Language Change
```jsx
const { changeLanguage } = useLanguage();

// Change language programmatically
<button onClick={() => changeLanguage('ne')}>
  Switch to Nepali
</button>
```

## 🔄 Adding New Translations

### 1. Add to Translation Files

**English (`src/i18n/locales/en.json`)**:
```json
{
  "newSection": {
    "title": "New Section Title",
    "description": "Section description"
  }
}
```

**Nepali (`src/i18n/locales/ne.json`)**:
```json
{
  "newSection": {
    "title": "नयाँ खण्डको शीर्षक",
    "description": "खण्डको विवरण"
  }
}
```

### 2. Use in Components
```jsx
const { t } = useLanguage();

<h2>{t('newSection.title')}</h2>
<p>{t('newSection.description')}</p>
```

## 🎨 Styling Considerations

### Font Support
Add Nepali font support in your CSS:
```css
/* Add to index.css */
@import url('https://fonts.googleapis.com/css2?family=Mukti:wght@400;500;600;700&display=swap');

.font-nepali {
  font-family: 'Mukti', 'Noto Sans Devanagari', sans-serif;
}

/* Apply based on language */
[lang="ne"] {
  font-family: 'Mukti', 'Noto Sans Devanagari', sans-serif;
}
```

### Text Direction
For languages that require RTL support:
```jsx
const { currentLanguage } = useLanguage();

<div dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
  {content}
</div>
```

## 🔧 Advanced Configuration

### Custom Language Detection
```javascript
// In src/i18n/index.js
i18n.init({
  detection: {
    order: ['localStorage', 'navigator', 'htmlTag'],
    lookupLocalStorage: 'language',
    caches: ['localStorage']
  }
});
```

### Interpolation
```json
{
  "welcome": "Welcome {{name}} to AgriConnect!"
}
```

```jsx
{t('welcome', { name: user.name })}
```

### Pluralization
```json
{
  "items": "{{count}} item",
  "items_plural": "{{count}} items"
}
```

```jsx
{t('items', { count: itemCount })}
```

## 📱 Mobile Considerations

### Responsive Language Switcher
The LanguageSwitcher component is responsive:
- Desktop: Shows in header
- Mobile: Shows in mobile menu
- Maintains state across screen sizes

### Touch-Friendly Interface
- Larger touch targets for mobile
- Proper spacing for finger navigation
- Optimized for both languages

## 🚀 Production Deployment

### 1. Build Optimization
```bash
# Build with translations
npm run build
```

### 2. CDN for Translation Files
For better performance, serve translation files from CDN:
```javascript
i18n.init({
  backend: {
    loadPath: 'https://cdn.example.com/locales/{{lng}}.json'
  }
});
```

### 3. Language-Specific URLs (Optional)
```javascript
// For SEO-friendly URLs
const routes = {
  en: '/en/home',
  ne: '/ne/गृहपृष्ठ'
};
```

## 🧪 Testing Translations

### Manual Testing
1. Switch between languages using the language switcher
2. Verify all text changes appropriately
3. Check for missing translations (shows key instead of text)
4. Test on different screen sizes

### Automated Testing
```javascript
// Test translation loading
import { render } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import i18n from '../i18n';

test('renders in Nepali', () => {
  i18n.changeLanguage('ne');
  const { getByText } = render(
    <I18nextProvider i18n={i18n}>
      <MyComponent />
    </I18nextProvider>
  );
  expect(getByText('गृहपृष्ठ')).toBeInTheDocument();
});
```

## 🔍 Troubleshooting

### Common Issues

1. **Missing Translations**
   - Check if key exists in both language files
   - Verify correct key path (nested objects)
   - Check for typos in translation keys

2. **Language Not Switching**
   - Verify LanguageProvider wraps the app
   - Check localStorage for saved language
   - Ensure i18n is properly initialized

3. **Fonts Not Loading**
   - Add Nepali font imports to CSS
   - Check font fallbacks
   - Verify font loading in browser

### Debug Mode
Enable debug mode to see missing translations:
```javascript
// In src/i18n/index.js
i18n.init({
  debug: true, // Enable in development
  // ... other config
});
```

## 📈 Performance Optimization

### Lazy Loading
Load translations on demand:
```javascript
i18n.init({
  backend: {
    loadPath: '/locales/{{lng}}.json'
  },
  react: {
    useSuspense: false
  }
});
```

### Namespace Splitting
Split large translation files:
```json
// common.json
{ "buttons": { "save": "Save" } }

// pages.json  
{ "home": { "title": "Home" } }
```

## 🌟 Best Practices

### 1. Translation Key Naming
- Use descriptive, hierarchical keys
- Group related translations
- Use consistent naming conventions

### 2. Content Guidelines
- Keep translations contextually appropriate
- Consider cultural differences
- Use formal/informal tone consistently

### 3. Maintenance
- Regular translation reviews
- Update both languages simultaneously
- Use translation management tools for larger projects

## 🔮 Future Enhancements

### Additional Languages
To add more languages:
1. Create new translation file (e.g., `hi.json` for Hindi)
2. Add to resources in `i18n/index.js`
3. Update LanguageSwitcher component
4. Add language option to UI

### Professional Translation
- Use professional translation services
- Implement translation review workflow
- Add translation validation tools

### Advanced Features
- **Pluralization rules** for complex grammar
- **Date/time localization** with moment.js
- **Number formatting** for currency and measurements
- **Image localization** for language-specific graphics

This translation system provides a solid foundation for multilingual support and can be easily extended for additional languages and advanced localization features.