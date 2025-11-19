// Example usage of Language Context for Database Queries
// This file demonstrates how to use the language context for database language switching

import React from 'react';
import { useLanguage, useDatabaseLanguage, useLocalizedText } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';

// Example 1: Using the language context in a component
export function ExampleComponent() {
  const { language, isBengali, isEnglish, getLocalizedText } = useLanguage();
  
  return (
    <div>
      <h1>{getLocalizedText('Welcome', 'স্বাগতম')}</h1>
      <p>Current language: {language}</p>
      <p>Is Bengali: {isBengali ? 'Yes' : 'No'}</p>
    </div>
  );
}

// Example 2: Using database language for queries
export async function fetchLocalizedData() {
  const language = 'english'; // This would come from useDatabaseLanguage() hook
  
  // Example query that switches based on language
  const { data, error } = await supabase
    .from('some_table')
    .select(`
      id,
      ${language === 'bengali' ? 'name_bengali' : 'name_english'} as name,
      ${language === 'bengali' ? 'description_bengali' : 'description_english'} as description
    `);
    
  return { data, error };
}

// Example 3: Hook for localized database queries
export function useLocalizedQuery() {
  const databaseLanguage = useDatabaseLanguage();
  
  const fetchData = async (tableName: string) => {
    const nameField = databaseLanguage === 'bengali' ? 'name_bengali' : 'name_english';
    const descField = databaseLanguage === 'bengali' ? 'description_bengali' : 'description_english';
    
    const { data, error } = await supabase
      .from(tableName)
      .select(`
        id,
        ${nameField} as name,
        ${descField} as description
      `);
      
    return { data, error };
  };
  
  return { fetchData, databaseLanguage };
}

// Example 4: Using localized text helper
export function LocalizedButton() {
  const getLocalizedText = useLocalizedText();
  
  return (
    <button>
      {getLocalizedText('Save', 'সংরক্ষণ করুন')}
    </button>
  );
}

// Example 5: Database query with language-specific fields
export async function getProductWithLocalizedFields(productId: string) {
  // Get current language from context (this would be used in a component)
  const language = 'english'; // In real usage: const { getDatabaseLanguage } = useLanguage();
  
  const { data, error } = await supabase
    .from('products')
    .select(`
      id,
      sku,
      price,
      ${language === 'bengali' ? 'name_bengali' : 'name_english'} as name,
      ${language === 'bengali' ? 'description_bengali' : 'description_english'} as description,
      ${language === 'bengali' ? 'category_bengali' : 'category_english'} as category
    `)
    .eq('id', productId)
    .single();
    
  return { data, error };
}
