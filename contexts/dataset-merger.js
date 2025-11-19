/**
 * Dataset Merger
 * Converts and merges the financial/ecommerce intent dataset with existing conversation data
 */

const fs = require('fs');

class DatasetMerger {
  constructor() {
    this.existingDatasetPath = 'contexts/chatbot-training-data.json';
    this.newDatasetPath = 'contexts/financial-ecommerce-dataset-fixed.json';
    this.outputPath = 'contexts/merged-chatbot-dataset.json';
  }

  /**
   * Load the existing conversation dataset
   */
  loadExistingDataset() {
    try {
      console.log(`Loading existing dataset from: ${this.existingDatasetPath}`);
      const data = fs.readFileSync(this.existingDatasetPath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error loading existing dataset:', error);
      console.error('File path:', this.existingDatasetPath);
      console.error('Error details:', error.message);
      return null;
    }
  }

  /**
   * Load the new financial/ecommerce dataset
   */
  loadNewDataset() {
    try {
      console.log(`Loading new dataset from: ${this.newDatasetPath}`);
      const data = fs.readFileSync(this.newDatasetPath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error loading new dataset:', error);
      console.error('File path:', this.newDatasetPath);
      console.error('Error details:', error.message);
      return null;
    }
  }

  /**
   * Convert intent-based dataset to our training example format
   */
  convertIntentsToTrainingExamples(intents) {
    const trainingExamples = [];
    let exampleId = 1000; // Start from 1000 to avoid conflicts

    intents.forEach((intent, intentIndex) => {
      const { tag, patterns, responses } = intent;
      
      // Create training examples for each pattern-response combination
      patterns.forEach((pattern, patternIndex) => {
        responses.forEach((response, responseIndex) => {
          const example = {
            id: `intent_${intentIndex}_${patternIndex}_${responseIndex}`,
            input: pattern,
            output: response,
            context: [],
            quality_score: 3.0, // High quality for structured data
            impression_score: 2,
            dialog_id: exampleId + intentIndex,
            turn_number: 0,
            intent_tag: tag,
            source: 'financial_ecommerce'
          };
          trainingExamples.push(example);
        });
      });
    });

    return trainingExamples;
  }

  /**
   * Create conversation starters from intents
   */
  createConversationStartersFromIntents(intents) {
    const starters = [];
    
    intents.forEach(intent => {
      const { tag, patterns, responses } = intent;
      
      // Use the first pattern and first response for each intent
      if (patterns.length > 0 && responses.length > 0) {
        starters.push({
          trigger: patterns[0].toLowerCase(),
          response: responses[0],
          category: this.mapIntentToCategory(tag),
          intent_tag: tag
        });
      }
    });

    return starters;
  }

  /**
   * Map intent tags to our existing categories
   */
  mapIntentToCategory(tag) {
    const categoryMap = {
      'welcome': 'greeting',
      'endingnote': 'farewell',
      'name': 'question',
      'shopping': 'information_request',
      'time period': 'question',
      'location': 'question',
      'payments': 'question',
      'todaysOffers': 'question',
      'deliveryoption': 'question',
      'Thank you': 'general',
      'Bargain offer': 'preference'
    };

    // Financial terms get their own category
    const financialTerms = ['bitcoin', 'AsymmetricInformation', 'bail-out', 'Balance sheet', 
                           'bank', 'bank assests', 'Bank capital', 'Bond market', 'Bank Run',
                           'Bank reserves', 'Capital market', 'Capital ratio', 'Credit risk',
                           'Crowdfunding', 'cryptocurrency', 'Demonetisation', 'Financial crisis',
                           'liquidity', 'leverage', 'liquidity trap', 'Monetary stability',
                           'Moral hazard', 'nominal interest rate', 'real interest rate',
                           'narrow money', 'passporting', 'PRA', 'Ring Fence', 'VAR',
                           'Compound interest', 'FICO score', 'Net Worth', 'Asset allocation',
                           'Term life insurance'];

    if (financialTerms.includes(tag)) {
      return 'financial_education';
    }

    return categoryMap[tag] || 'general';
  }

  /**
   * Create enhanced intent patterns from the new dataset
   */
  createEnhancedIntentPatterns(existingPatterns, intents) {
    const enhancedPatterns = { ...existingPatterns };

    // Add financial education category
    enhancedPatterns.financial_education = {
      patterns: [],
      responses: [],
      examples: []
    };

    // Add ecommerce category
    enhancedPatterns.ecommerce = {
      patterns: [],
      responses: [],
      examples: []
    };

    intents.forEach(intent => {
      const { tag, patterns, responses } = intent;
      const category = this.mapIntentToCategory(tag);

      if (!enhancedPatterns[category]) {
        enhancedPatterns[category] = {
          patterns: [],
          responses: [],
          examples: []
        };
      }

      // Add patterns and responses
      enhancedPatterns[category].patterns.push(...patterns);
      enhancedPatterns[category].responses.push(...responses);

      // Add examples
      patterns.forEach(pattern => {
        responses.forEach(response => {
          enhancedPatterns[category].examples.push({
            input: pattern,
            output: response,
            quality: 3.0,
            intent_tag: tag
          });
        });
      });
    });

    // Remove duplicates and sort
    Object.keys(enhancedPatterns).forEach(category => {
      enhancedPatterns[category].patterns = [...new Set(enhancedPatterns[category].patterns)];
      enhancedPatterns[category].responses = [...new Set(enhancedPatterns[category].responses)];
      enhancedPatterns[category].examples.sort((a, b) => b.quality - a.quality);
    });

    return enhancedPatterns;
  }

  /**
   * Create business-specific knowledge entries
   */
  createBusinessKnowledgeEntries(intents) {
    const businessEntries = [];

    // Map financial terms to business knowledge
    const businessRelevantIntents = ['payments', 'bitcoin', 'cryptocurrency', 'Balance sheet',
                                   'bank', 'Capital market', 'Credit risk', 'Crowdfunding',
                                   'Financial crisis', 'liquidity', 'leverage', 'FICO score',
                                   'Net Worth', 'Asset allocation', 'Compound interest'];

    intents.forEach(intent => {
      const { tag, patterns, responses } = intent;
      
      if (businessRelevantIntents.includes(tag)) {
        businessEntries.push({
          tag: tag,
          title: tag.charAt(0).toUpperCase() + tag.slice(1),
          description: responses[0], // Use first response as description
          patterns: patterns,
          responses: responses,
          category: 'financial_business',
          priority: 'high'
        });
      }
    });

    return businessEntries;
  }

  /**
   * Merge datasets
   */
  mergeDatasets() {
    console.log('Loading datasets...');
    
    const existingDataset = this.loadExistingDataset();
    const newDataset = this.loadNewDataset();

    if (!existingDataset || !newDataset) {
      throw new Error('Failed to load datasets');
    }

    console.log(`Existing dataset: ${existingDataset.training_examples.length} examples`);
    console.log(`New dataset: ${newDataset.intents.length} intents`);

    // Convert intents to training examples
    const newTrainingExamples = this.convertIntentsToTrainingExamples(newDataset.intents);
    console.log(`Generated ${newTrainingExamples.length} training examples from intents`);

    // Create conversation starters
    const newStarters = this.createConversationStartersFromIntents(newDataset.intents);
    console.log(`Generated ${newStarters.length} conversation starters from intents`);

    // Merge training examples
    const mergedTrainingExamples = [
      ...existingDataset.training_examples,
      ...newTrainingExamples
    ];

    // Merge conversation starters (remove duplicates)
    const allStarters = [
      ...existingDataset.conversation_starters,
      ...newStarters
    ];
    const uniqueStarters = allStarters.filter((starter, index, self) => 
      index === self.findIndex(s => s.trigger === starter.trigger)
    );

    // Create enhanced intent patterns
    const enhancedIntentPatterns = this.createEnhancedIntentPatterns(
      existingDataset.intent_patterns, 
      newDataset.intents
    );

    // Create business knowledge entries
    const businessKnowledge = this.createBusinessKnowledgeEntries(newDataset.intents);

    // Create merged dataset
    const mergedDataset = {
      metadata: {
        total_examples: mergedTrainingExamples.length,
        quality_examples: mergedTrainingExamples.filter(ex => ex.quality_score >= 1.5).length,
        conversation_starters: uniqueStarters.length,
        intent_categories: Object.keys(enhancedIntentPatterns).length,
        financial_intents: newDataset.intents.length,
        business_knowledge_entries: businessKnowledge.length,
        generated_at: new Date().toISOString(),
        source: 'merged_datasets',
        datasets_merged: ['dialog_data_conversion', 'financial_ecommerce']
      },
      training_examples: mergedTrainingExamples,
      conversation_starters: uniqueStarters,
      intent_patterns: enhancedIntentPatterns,
      business_knowledge: businessKnowledge,
      original_intents: newDataset.intents,
      statistics: this.generateMergedStatistics(mergedTrainingExamples, existingDataset.statistics)
    };

    return mergedDataset;
  }

  /**
   * Generate statistics for merged dataset
   */
  generateMergedStatistics(trainingExamples, existingStats) {
    const newStats = {
      ...existingStats,
      total_examples: trainingExamples.length,
      sources: {
        conversation_data: trainingExamples.filter(ex => ex.source !== 'financial_ecommerce').length,
        financial_ecommerce: trainingExamples.filter(ex => ex.source === 'financial_ecommerce').length
      },
      intent_distribution: {},
      category_distribution_enhanced: {}
    };

    // Intent distribution
    trainingExamples.forEach(ex => {
      if (ex.intent_tag) {
        newStats.intent_distribution[ex.intent_tag] = 
          (newStats.intent_distribution[ex.intent_tag] || 0) + 1;
      }
    });

    // Enhanced category distribution
    trainingExamples.forEach(ex => {
      const category = ex.intent_tag ? 
        this.mapIntentToCategory(ex.intent_tag) : 
        this.categorizeMessage(ex.input);
      newStats.category_distribution_enhanced[category] = 
        (newStats.category_distribution_enhanced[category] || 0) + 1;
    });

    return newStats;
  }

  /**
   * Categorize message (helper method)
   */
  categorizeMessage(message) {
    const lower = message.toLowerCase();
    
    if (lower.match(/^(hi|hello|hey|good morning|good afternoon)/)) return 'greeting';
    if (lower.match(/\b(how are you|how's it going|what's up)\b/)) return 'wellbeing';
    if (lower.match(/\b(what|who|where|when|why|how)\b/)) return 'question';
    if (lower.match(/\b(tell me|about|explain)\b/)) return 'information_request';
    if (lower.match(/\b(like|love|hate|enjoy|prefer)\b/)) return 'preference';
    if (lower.match(/\b(goodbye|bye|see you|talk later)\b/)) return 'farewell';
    
    return 'general';
  }

  /**
   * Save merged dataset
   */
  saveMergedDataset(dataset) {
    try {
      fs.writeFileSync(this.outputPath, JSON.stringify(dataset, null, 2));
      console.log(`Merged dataset saved to ${this.outputPath}`);
    } catch (error) {
      console.error('Error saving merged dataset:', error);
      throw error;
    }
  }

  /**
   * Main merge process
   */
  merge() {
    try {
      const mergedDataset = this.mergeDatasets();
      this.saveMergedDataset(mergedDataset);
      
      console.log('\n=== Dataset Merger Complete ===');
      console.log(`Total training examples: ${mergedDataset.metadata.total_examples}`);
      console.log(`Quality examples: ${mergedDataset.metadata.quality_examples}`);
      console.log(`Conversation starters: ${mergedDataset.metadata.conversation_starters}`);
      console.log(`Intent categories: ${mergedDataset.metadata.intent_categories}`);
      console.log(`Financial intents: ${mergedDataset.metadata.financial_intents}`);
      console.log(`Business knowledge entries: ${mergedDataset.metadata.business_knowledge_entries}`);
      
      return mergedDataset;
    } catch (error) {
      console.error('Merge failed:', error);
      throw error;
    }
  }
}

// Export for use in other modules
module.exports = DatasetMerger;

// CLI usage
if (require.main === module) {
  const merger = new DatasetMerger();
  
  try {
    const dataset = merger.merge();
    console.log('\n=== Merge Statistics ===');
    console.log(`Source breakdown:`);
    console.log(`- Conversation data: ${dataset.statistics.sources.conversation_data}`);
    console.log(`- Financial/Ecommerce: ${dataset.statistics.sources.financial_ecommerce}`);
    console.log(`Top financial intent categories:`);
    
    const intentEntries = Object.entries(dataset.statistics.intent_distribution)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
    
    intentEntries.forEach(([intent, count]) => {
      console.log(`- ${intent}: ${count} examples`);
    });
    
  } catch (error) {
    console.error('Merger failed:', error);
    process.exit(1);
  }
}