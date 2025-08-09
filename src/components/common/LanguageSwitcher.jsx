import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

const LanguageSwitcher = ({ className = "" }) => {
  const { currentLanguage, changeLanguage, t } = useLanguage();

  return (
    <div className={`flex rounded-full border border-gray-300 dark:border-gray-700 ${className}`}>
      <button
        onClick={() => changeLanguage('ne')}
        className={`px-3 py-1 rounded-l-full text-xs font-medium transition-colors ${
          currentLanguage === 'ne'
            ? 'bg-primary-600 text-white'
            : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
        }`}
      >
        {t('header.language.nepali')}
      </button>
      <button
        onClick={() => changeLanguage('en')}
        className={`px-3 py-1 rounded-r-full text-xs font-medium transition-colors ${
          currentLanguage === 'en'
            ? 'bg-primary-600 text-white'
            : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
        }`}
      >
        {t('header.language.english')}
      </button>
    </div>
  );
};

export default LanguageSwitcher;