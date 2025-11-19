/**
 * Dataset Integration
 * Handles loading the actual converted dataset in production
 */

import { ChatbotDataset } from './DatasetLoader';

/**
 * Load the actual converted dataset from the file system
 * This would be used in production to load the real data
 */
export async function loadActualDataset(): Promise<ChatbotDataset | null> {
  try {
    // In a real production environment, you would either:
    // 1. Import the JSON directly if it's bundled with the app
    // 2. Fetch it from a CDN or API endpoint
    // 3. Load it from a database
    
    // For now, this is a placeholder that could be replaced with:
    // const response = await fetch('/api/chatbot-dataset');
    // const dataset = await response.json();
    
    console.log('Loading actual dataset from converted file...');
    
    // This would load from the actual converted file
    // const dataset = await import('../../../contexts/chatbot-training-data.json');
    // return dataset.default;
    
    return null;
  } catch (error) {
    console.error('Failed to load actual dataset:', error);
    return null;
  }
}

/**
 * Initialize the dataset in the browser environment
 */
export async function initializeDatasetForBrowser(): Promise<ChatbotDataset | null> {
  // In a production app, you might want to:
  // 1. Lazy load the dataset only when the chatbot is first opened
  // 2. Cache it in localStorage for subsequent visits
  // 3. Load it progressively based on conversation needs
  
  try {
    const cachedDataset = localStorage.getItem('spensai-dataset');
    if (cachedDataset) {
      console.log('Loading cached dataset...');
      return JSON.parse(cachedDataset);
    }

    const dataset = await loadActualDataset();
    if (dataset) {
      // Cache for future use (with expiration)
      const cacheData = {
        dataset,
        timestamp: Date.now(),
        version: '1.0'
      };
      localStorage.setItem('spensai-dataset', JSON.stringify(cacheData));
      return dataset;
    }

    return null;
  } catch (error) {
    console.error('Failed to initialize dataset for browser:', error);
    return null;
  }
}

/**
 * Update the dataset cache when new data is available
 */
export function updateDatasetCache(dataset: ChatbotDataset): void {
  try {
    const cacheData = {
      dataset,
      timestamp: Date.now(),
      version: '1.0'
    };
    localStorage.setItem('spensai-dataset', JSON.stringify(cacheData));
    console.log('Dataset cache updated');
  } catch (error) {
    console.error('Failed to update dataset cache:', error);
  }
}

/**
 * Clear the dataset cache
 */
export function clearDatasetCache(): void {
  try {
    localStorage.removeItem('spensai-dataset');
    console.log('Dataset cache cleared');
  } catch (error) {
    console.error('Failed to clear dataset cache:', error);
  }
}