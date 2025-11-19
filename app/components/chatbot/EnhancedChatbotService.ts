/**
 * Enhanced Chatbot Service
 * Integrates the converted dialog dataset for more natural conversations
 */

import { knowledgeBase } from './KnowledgeBase';
import { datasetLoader, ChatbotDataset } from './DatasetLoader';

interface TrainingExample {
  id: string;
  input: string;
  output: string;
  context: Array<{ user: string; bot: string }>;
  quality_score: number;
  impression_score: number;
  dialog_id: number;
  turn_number: number;
}

export class EnhancedChatbotService {
  private dataset: ChatbotDataset | null = null;
  private conversationHistory: Array<{ user: string; bot: string }> = [];
  private isInitialized = false;

  constructor() {
    this.initializeDataset();
  }

  /**
   * Initialize the chatbot dataset
   */
  private async initializeDataset() {
    try {
      // Load the dataset using the DatasetLoader
      this.dataset = await datasetLoader.loadDataset();
      this.isInitialized = true;
      console.log('Enhanced chatbot service initialized with dataset');
    } catch (error) {
      console.error('Failed to initialize chatbot dataset:', error);
      this.isInitialized = false;
    }
  }

  /**
   * Get conversation category based on input
   */
  private categorizeMessage(message: string): string {
    const lower = message.toLowerCase();
    
    if (lower.match(/^(hi|hello|hey|good morning|good afternoon)/)) return 'greeting';
    if (lower.match(/\b(how are you|how's it going|what's up)\b/)) return 'wellbeing';
    if (lower.match(/\b(goodbye|bye|see you|talk later)\b/)) return 'farewell';
    
    // Financial terms
    if (lower.match(/\b(bitcoin|cryptocurrency|balance sheet|credit risk|leverage|liquidity|compound interest|fico score|net worth|asset allocation|financial|finance|bank|capital|investment|loan|interest rate)\b/)) return 'financial_education';
    
    // Ecommerce terms
    if (lower.match(/\b(payment|pay|credit card|shopping|buy|purchase|delivery|product|order|checkout)\b/)) return 'ecommerce';
    
    if (lower.match(/\b(what|who|where|when|why|how)\b/)) return 'question';
    if (lower.match(/\b(tell me|about|explain)\b/)) return 'information_request';
    if (lower.match(/\b(like|love|hate|enjoy|prefer)\b/)) return 'preference';
    
    return 'general';
  }

  /**
   * Find similar input from training examples
   */
  private findSimilarInput(input: string): TrainingExample | null {
    if (!this.dataset) return null;

    const inputLower = input.toLowerCase();
    const words = inputLower.split(' ');

    // Simple similarity matching - in production, use more sophisticated NLP
    let bestMatch: TrainingExample | null = null;
    let bestScore = 0;

    for (const example of this.dataset.training_examples) {
      const exampleWords = example.input.toLowerCase().split(' ');
      const commonWords = words.filter(word => exampleWords.includes(word));
      const similarity = commonWords.length / Math.max(words.length, exampleWords.length);

      if (similarity > bestScore && similarity > 0.3) {
        bestScore = similarity;
        bestMatch = example;
      }
    }

    return bestMatch;
  }

  /**
   * Get response from intent patterns
   */
  private getIntentResponse(category: string): string | null {
    if (!this.dataset || !this.dataset.intent_patterns[category]) return null;

    const patterns = this.dataset.intent_patterns[category];
    if (patterns.responses.length === 0) return null;

    // Return a random response from the category
    const randomIndex = Math.floor(Math.random() * patterns.responses.length);
    return patterns.responses[randomIndex];
  }

  /**
   * Get conversation starter response
   */
  private getConversationStarterResponse(input: string): string | null {
    if (!this.dataset) return null;

    const inputLower = input.toLowerCase();
    const starter = this.dataset.conversation_starters.find(s => 
      inputLower.includes(s.trigger) || s.trigger.includes(inputLower)
    );

    return starter ? starter.response : null;
  }

  /**
   * Generate a contextual response considering conversation history
   */
  private generateContextualResponse(input: string): string {
    // Check if this is a follow-up question
    if (this.conversationHistory.length > 0) {
      const lastInteraction = this.conversationHistory[this.conversationHistory.length - 1];
      
      // Simple follow-up detection
      const followUpWords = ['what about', 'and', 'also', 'tell me more', 'explain'];
      if (followUpWords.some(word => input.toLowerCase().includes(word))) {
        return "I'd be happy to elaborate on that! Could you be more specific about what aspect you'd like to know more about?";
      }
    }

    return "That's an interesting question! I'm here to help you with your business needs. Could you tell me more about what you're looking for?";
  }

  /**
   * Main method to generate AI response
   */
  public async generateResponse(input: string, brandId?: string): Promise<string> {
    // Store conversation history
    const userInput = { user: input, bot: '' };
    
    try {
      // 1. Check knowledge base first (business-specific queries)
      const searchResults = knowledgeBase.search(input, 1);
      if (searchResults.length > 0) {
        const relevantEntry = searchResults[0];
        const response = `Here's what I found about "${relevantEntry.title}": ${relevantEntry.description}. ${relevantEntry.actions ? 'You can: ' + relevantEntry.actions.join(', ') + '.' : ''}`;
        
        userInput.bot = response;
        this.conversationHistory.push(userInput);
        return response;
      }

      // 2. Handle business-specific queries (existing logic)
      const businessResponse = await this.handleBusinessQueries(input, brandId);
      if (businessResponse) {
        userInput.bot = businessResponse;
        this.conversationHistory.push(userInput);
        return businessResponse;
      }

      // 3. Use enhanced dataset responses
      if (this.isInitialized && this.dataset) {
        // Check conversation starters
        const starterResponse = this.getConversationStarterResponse(input);
        if (starterResponse) {
          userInput.bot = starterResponse;
          this.conversationHistory.push(userInput);
          return starterResponse;
        }

        // Check intent patterns
        const category = this.categorizeMessage(input);
        const intentResponse = this.getIntentResponse(category);
        if (intentResponse) {
          userInput.bot = intentResponse;
          this.conversationHistory.push(userInput);
          return intentResponse;
        }

        // Find similar training examples
        const similarExample = this.findSimilarInput(input);
        if (similarExample && similarExample.quality_score > 2) {
          userInput.bot = similarExample.output;
          this.conversationHistory.push(userInput);
          return similarExample.output;
        }
      }

      // 4. Generate contextual response
      const contextualResponse = this.generateContextualResponse(input);
      userInput.bot = contextualResponse;
      this.conversationHistory.push(userInput);
      return contextualResponse;

    } catch (error) {
      console.error('Error generating enhanced response:', error);
      const fallbackResponse = "I apologize, but I'm having trouble processing your request right now. Please try again later.";
      userInput.bot = fallbackResponse;
      this.conversationHistory.push(userInput);
      return fallbackResponse;
    }
  }

  /**
   * Handle business-specific queries (existing SpensAI logic)
   */
  private async handleBusinessQueries(query: string, brandId?: string): Promise<string | null> {
    const lowerQuery = query.toLowerCase();

    // Handle financial queries
    if (lowerQuery.includes('revenue') || lowerQuery.includes('sales')) {
      return "I can help you analyze your revenue! To get detailed revenue reports, please check your dashboard or use the reports section. You can view revenue by time period, product, or customer segments.";
    }

    if (lowerQuery.includes('customers') || lowerQuery.includes('client')) {
      return "For customer analytics, you can view detailed customer information in the customers section. I can help you understand customer behavior, purchase patterns, and engagement metrics.";
    }

    if (lowerQuery.includes('invoice') || lowerQuery.includes('billing')) {
      return "For invoicing assistance, you can create, manage, and track invoices in the invoicing section. I can help you understand payment status, overdue invoices, and billing cycles.";
    }

    if (lowerQuery.includes('payment') || lowerQuery.includes('transaction')) {
      return "I can help you with payment-related queries! Check your payment methods setup, transaction history, and payment links in the respective sections. All payment data is tracked and analyzed for insights.";
    }

    return null;
  }

  /**
   * Get conversation suggestions
   */
  public getConversationSuggestions(): string[] {
    if (!this.dataset) {
      return [
        "Show me my revenue",
        "Customer analytics",
        "Create payment link",
        "Business insights"
      ];
    }

    return this.dataset.conversation_starters
      .slice(0, 4)
      .map(starter => starter.response);
  }

  /**
   * Clear conversation history
   */
  public clearHistory(): void {
    this.conversationHistory = [];
  }

  /**
   * Get conversation statistics
   */
  public getStatistics() {
    return {
      isInitialized: this.isInitialized,
      datasetLoaded: !!this.dataset,
      conversationLength: this.conversationHistory.length,
      availableIntents: this.dataset ? Object.keys(this.dataset.intent_patterns).length : 0
    };
  }
}

// Export singleton instance
export const enhancedChatbotService = new EnhancedChatbotService();