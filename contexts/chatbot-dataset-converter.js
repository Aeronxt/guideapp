/**
 * Chatbot Dataset Converter
 * Converts the raw dialog data into a structured format suitable for chatbot training
 */

const fs = require('fs');

class ChatbotDatasetConverter {
  constructor(inputFile = 'contexts/data.json', outputFile = 'contexts/chatbot-training-data.json') {
    this.inputFile = inputFile;
    this.outputFile = outputFile;
  }

  /**
   * Load and parse the raw dialog data
   */
  loadDialogData() {
    try {
      const rawData = fs.readFileSync(this.inputFile, 'utf8');
      return JSON.parse(rawData);
    } catch (error) {
      console.error('Error loading dialog data:', error);
      throw error;
    }
  }

  /**
   * Extract quality metrics from dialog ratings
   */
  calculateQualityScore(dialogRatings) {
    if (!dialogRatings || dialogRatings.length === 0) return 0;
    
    const metrics = ['consistent', 'likeable', 'coherent', 'understanding', 'informative'];
    let totalScore = 0;
    let validRatings = 0;

    dialogRatings.forEach(rating => {
      metrics.forEach(metric => {
        if (typeof rating[metric] === 'number') {
          totalScore += rating[metric];
          validRatings++;
        }
      });
    });

    return validRatings > 0 ? (totalScore / validRatings) : 0;
  }

  /**
   * Process a single dialog into training examples
   */
  processDialog(dialog) {
    const qualityScore = this.calculateQualityScore(dialog.dialog_ratings);
    const trainingExamples = [];

    // Extract conversation pairs
    for (let i = 0; i < dialog.turns.length; i++) {
      const turn = dialog.turns[i];
      
      // Clean up the user and chatbot messages
      const userMessage = turn.user.replace('User: ', '').trim();
      const botMessage = turn.chatbot.replace('Chatbot: ', '').trim();
      
      // Skip empty responses
      if (!botMessage || botMessage.length === 0) continue;

      // Create training example
      const example = {
        id: `dialog_${dialog.dialog_id}_turn_${i}`,
        input: userMessage,
        output: botMessage,
        context: this.extractContext(dialog.turns, i),
        quality_score: qualityScore,
        impression_score: turn['overall impression'] || 0,
        dialog_id: dialog.dialog_id,
        turn_number: i
      };

      trainingExamples.push(example);
    }

    return trainingExamples;
  }

  /**
   * Extract conversation context for better training
   */
  extractContext(turns, currentIndex) {
    const contextTurns = turns.slice(Math.max(0, currentIndex - 3), currentIndex);
    return contextTurns.map(turn => ({
      user: turn.user.replace('User: ', '').trim(),
      bot: turn.chatbot.replace('Chatbot: ', '').trim()
    }));
  }

  /**
   * Filter examples based on quality thresholds
   */
  filterQualityExamples(examples, minQuality = 1.5, minImpression = 1) {
    return examples.filter(example => 
      example.quality_score >= minQuality && 
      example.impression_score >= minImpression &&
      example.output.length > 0
    );
  }

  /**
   * Generate conversation starters from high-quality examples
   */
  generateConversationStarters(examples) {
    const starters = examples
      .filter(ex => ex.turn_number === 0 && ex.impression_score >= 2)
      .map(ex => ({
        trigger: ex.input.toLowerCase(),
        response: ex.output,
        category: this.categorizeMessage(ex.input)
      }));

    return [...new Map(starters.map(s => [s.trigger, s])).values()];
  }

  /**
   * Categorize messages for better organization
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
   * Create intent patterns from the dataset
   */
  createIntentPatterns(examples) {
    const intents = {};
    
    examples.forEach(example => {
      const category = this.categorizeMessage(example.input);
      
      if (!intents[category]) {
        intents[category] = {
          patterns: [],
          responses: [],
          examples: []
        };
      }

      intents[category].patterns.push(example.input);
      intents[category].responses.push(example.output);
      intents[category].examples.push({
        input: example.input,
        output: example.output,
        quality: example.quality_score
      });
    });

    // Remove duplicates and sort by quality
    Object.keys(intents).forEach(category => {
      intents[category].patterns = [...new Set(intents[category].patterns)];
      intents[category].responses = [...new Set(intents[category].responses)];
      intents[category].examples.sort((a, b) => b.quality - a.quality);
    });

    return intents;
  }

  /**
   * Main conversion method
   */
  convert() {
    console.log('Loading dialog data...');
    const rawData = this.loadDialogData();
    
    console.log(`Processing ${rawData.length} dialogs...`);
    
    // Process all dialogs
    let allExamples = [];
    rawData.forEach(dialog => {
      const examples = this.processDialog(dialog);
      allExamples = allExamples.concat(examples);
    });

    console.log(`Generated ${allExamples.length} training examples`);

    // Filter for quality
    const qualityExamples = this.filterQualityExamples(allExamples);
    console.log(`Filtered to ${qualityExamples.length} quality examples`);

    // Generate conversation starters
    const conversationStarters = this.generateConversationStarters(qualityExamples);
    console.log(`Generated ${conversationStarters.length} conversation starters`);

    // Create intent patterns
    const intentPatterns = this.createIntentPatterns(qualityExamples);
    console.log(`Created ${Object.keys(intentPatterns).length} intent categories`);

    // Create final dataset
    const dataset = {
      metadata: {
        total_examples: allExamples.length,
        quality_examples: qualityExamples.length,
        conversation_starters: conversationStarters.length,
        intent_categories: Object.keys(intentPatterns).length,
        generated_at: new Date().toISOString(),
        source: 'dialog_data_conversion'
      },
      training_examples: qualityExamples,
      conversation_starters: conversationStarters,
      intent_patterns: intentPatterns,
      statistics: this.generateStatistics(allExamples, qualityExamples)
    };

    // Save the dataset
    this.saveDataset(dataset);
    
    return dataset;
  }

  /**
   * Generate statistics about the dataset
   */
  generateStatistics(allExamples, qualityExamples) {
    const stats = {
      total_dialogs: new Set(allExamples.map(ex => ex.dialog_id)).size,
      average_quality_score: qualityExamples.reduce((sum, ex) => sum + ex.quality_score, 0) / qualityExamples.length,
      quality_distribution: {},
      category_distribution: {},
      turn_distribution: {}
    };

    // Quality distribution
    qualityExamples.forEach(ex => {
      const qualityBucket = Math.floor(ex.quality_score);
      stats.quality_distribution[qualityBucket] = (stats.quality_distribution[qualityBucket] || 0) + 1;
    });

    // Category distribution
    qualityExamples.forEach(ex => {
      const category = this.categorizeMessage(ex.input);
      stats.category_distribution[category] = (stats.category_distribution[category] || 0) + 1;
    });

    // Turn distribution
    qualityExamples.forEach(ex => {
      const turnBucket = ex.turn_number < 5 ? ex.turn_number : '5+';
      stats.turn_distribution[turnBucket] = (stats.turn_distribution[turnBucket] || 0) + 1;
    });

    return stats;
  }

  /**
   * Save the processed dataset
   */
  saveDataset(dataset) {
    try {
      fs.writeFileSync(this.outputFile, JSON.stringify(dataset, null, 2));
      console.log(`Dataset saved to ${this.outputFile}`);
    } catch (error) {
      console.error('Error saving dataset:', error);
      throw error;
    }
  }
}

// Export for use in other modules
module.exports = ChatbotDatasetConverter;

// CLI usage
if (require.main === module) {
  const converter = new ChatbotDatasetConverter();
  
  try {
    const dataset = converter.convert();
    console.log('\n=== Dataset Conversion Complete ===');
    console.log(`Total examples: ${dataset.metadata.total_examples}`);
    console.log(`Quality examples: ${dataset.metadata.quality_examples}`);
    console.log(`Conversation starters: ${dataset.metadata.conversation_starters}`);
    console.log(`Intent categories: ${dataset.metadata.intent_categories}`);
    console.log(`Average quality score: ${dataset.statistics.average_quality_score.toFixed(2)}`);
  } catch (error) {
    console.error('Conversion failed:', error);
    process.exit(1);
  }
}