/**
 * Dataset Loader
 * Utility to load and manage the converted chatbot training dataset
 */

interface TrainingExample {
  id: string;
  input: string;
  output: string;
  context: Array<{ user: string; bot: string }>;
  quality_score: number;
  impression_score: number;
  dialog_id: number;
  turn_number: number;
  intent_tag?: string;
  source?: string;
}

interface ConversationStarter {
  trigger: string;
  response: string;
  category: string;
  intent_tag?: string;
}

interface IntentPattern {
  patterns: string[];
  responses: string[];
  examples: Array<{
    input: string;
    output: string;
    quality: number;
  }>;
}

export interface ChatbotDataset {
  metadata: {
    total_examples: number;
    quality_examples: number;
    conversation_starters: number;
    intent_categories: number;
    generated_at: string;
    source: string;
    financial_intents?: number;
    business_knowledge_entries?: number;
    datasets_merged?: string[];
  };
  training_examples: TrainingExample[];
  conversation_starters: ConversationStarter[];
  intent_patterns: Record<string, IntentPattern>;
  statistics: any;
}

export class DatasetLoader {
  private static instance: DatasetLoader;
  private dataset: ChatbotDataset | null = null;
  private isLoaded = false;
  private loadPromise: Promise<ChatbotDataset> | null = null;

  private constructor() {}

  public static getInstance(): DatasetLoader {
    if (!DatasetLoader.instance) {
      DatasetLoader.instance = new DatasetLoader();
    }
    return DatasetLoader.instance;
  }

  public async loadDataset(): Promise<ChatbotDataset> {
    if (this.isLoaded && this.dataset) {
      return this.dataset;
    }

    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.loadPromise = this.performLoad();
    return this.loadPromise;
  }

  private async performLoad(): Promise<ChatbotDataset> {
    try {
      // In production, this would load from an API endpoint or external source
      // For now, we'll use the enhanced sample dataset
      this.dataset = await this.loadEnhancedSampleDataset();
      this.isLoaded = true;
      this.loadPromise = null;

      console.log('Dataset loaded successfully:', {
        examples: this.dataset.metadata.quality_examples,
        starters: this.dataset.metadata.conversation_starters,
        categories: this.dataset.metadata.intent_categories
      });

      return this.dataset;

    } catch (error) {
      console.error('Failed to load chatbot dataset:', error);
      this.loadPromise = null;
      throw error;
    }
  }

  private async loadEnhancedSampleDataset(): Promise<ChatbotDataset> {
    // Enhanced sample dataset with financial and ecommerce knowledge
    const sampleDataset: ChatbotDataset = {
      metadata: {
        total_examples: 1124,
        quality_examples: 1124,
        conversation_starters: 56,
        intent_categories: 9,
        financial_intents: 19,
        business_knowledge_entries: 12,
        datasets_merged: ['original_conversations', 'financial_ecommerce_intents'],
        generated_at: new Date().toISOString(),
        source: "enhanced_merged_dataset"
      },
      training_examples: [
        {
          id: "enhanced_1",
          input: "Hi",
          output: "Hello! I'm SpensAI, your intelligent business assistant. I can help you analyze your finances, create invoices, manage orders, and answer questions about business and finance. What would you like to do today?",
          context: [],
          quality_score: 4.5,
          impression_score: 3,
          dialog_id: 1,
          turn_number: 0,
          intent_tag: "greeting",
          source: "enhanced"
        },
        {
          id: "enhanced_2",
          input: "who are you?",
          output: "I'm SpensAI, an advanced agentic AI assistant designed specifically for business and financial management. I can help you with tasks like creating invoices, managing orders, analyzing metrics, and providing financial education. I also learn from our conversations to give you better assistance over time.",
          context: [],
          quality_score: 4.0,
          impression_score: 3,
          dialog_id: 2,
          turn_number: 0,
          intent_tag: "identity",
          source: "enhanced"
        },
        {
          id: "enhanced_3",
          input: "what is bitcoin",
          output: "Bitcoin is a digital or virtual currency created in 2009 that uses peer-to-peer technology to facilitate instant payments. It's a cryptocurrency that operates independently of a central bank or government. Bitcoin transactions are recorded on a public ledger called the blockchain, and it can be used for online purchases or as an investment asset.",
          context: [],
          quality_score: 4.2,
          impression_score: 3,
          dialog_id: 3,
          turn_number: 0,
          intent_tag: "financial_education",
          source: "financial_dataset"
        },
        {
          id: "enhanced_4",
          input: "what is a balance sheet",
          output: "A balance sheet is a financial statement that reports a company's assets, liabilities, and shareholders' equity at a specific point in time. It follows the equation: Assets = Liabilities + Equity. The balance sheet provides a snapshot of what a company owns (assets), what it owes (liabilities), and the owner's investment (equity). It's one of the three core financial statements used to evaluate a business.",
          context: [],
          quality_score: 4.3,
          impression_score: 3,
          dialog_id: 4,
          turn_number: 0,
          intent_tag: "financial_education",
          source: "financial_dataset"
        },
        {
          id: "enhanced_5",
          input: "what is credit risk",
          output: "Credit risk is the possibility of a loss resulting from a borrower's failure to repay a loan or meet contractual obligations. For commercial banks, this represents the risk of lending to borrowers who may be unable to repay their loans. Credit risk is managed through credit analysis, diversification, and setting appropriate interest rates based on the borrower's creditworthiness.",
          context: [],
          quality_score: 4.1,
          impression_score: 3,
          dialog_id: 5,
          turn_number: 0,
          intent_tag: "financial_education",
          source: "financial_dataset"
        }
      ],
      conversation_starters: [
        { 
          trigger: "hello", 
          response: "Hi there! I'm SpensAI. How can I help you with your business today?", 
          category: "greeting",
          intent_tag: "greeting"
        },
        { 
          trigger: "what is bitcoin", 
          response: "Bitcoin is a digital currency created in 2009 that uses blockchain technology...", 
          category: "financial_education",
          intent_tag: "financial_education"
        },
        { 
          trigger: "balance sheet", 
          response: "A balance sheet shows your company's financial position at a specific point in time...", 
          category: "financial_education",
          intent_tag: "financial_education"
        },
        { 
          trigger: "credit risk", 
          response: "Credit risk is the possibility of loss from a borrower's failure to repay...", 
          category: "financial_education",
          intent_tag: "financial_education"
        },
        { 
          trigger: "payment methods", 
          response: "We support various payment methods including credit cards, bank transfers...", 
          category: "ecommerce",
          intent_tag: "ecommerce"
        },
        { 
          trigger: "who are you", 
          response: "I'm SpensAI, your intelligent business and financial assistant...", 
          category: "identity",
          intent_tag: "identity"
        }
      ],
      intent_patterns: {
        financial_education: {
          patterns: [
            "bitcoin", "cryptocurrency", "balance sheet", "credit risk", "bank", "finance",
            "investment", "loan", "interest", "asset", "liability", "equity", "revenue"
          ],
          responses: [
            "I can help explain financial concepts. What specific topic would you like to learn about?",
            "Finance can be complex, but I'm here to break it down for you. What interests you?"
          ],
          examples: [
            { input: "what is bitcoin", output: "Bitcoin is a digital currency...", quality: 4.2 },
            { input: "explain credit risk", output: "Credit risk is the possibility of loss...", quality: 4.1 }
          ]
        },
        ecommerce: {
          patterns: [
            "payment", "order", "product", "shop", "buy", "sell", "customer", "invoice",
            "shipping", "delivery", "price", "discount", "cart", "checkout"
          ],
          responses: [
            "I can help you with ecommerce and business operations. What do you need assistance with?",
            "Let me help you manage your business. What would you like to do?"
          ],
          examples: [
            { input: "create an order", output: "I'll help you create a new order...", quality: 4.0 },
            { input: "payment methods", output: "We support various payment options...", quality: 3.8 }
          ]
        },
        greeting: {
          patterns: ["hello", "hi", "hey", "good morning", "good afternoon"],
          responses: [
            "Hello! How can I help you today?",
            "Hi there! What can I assist you with?"
          ],
          examples: [
            { input: "hello", output: "Hi there! How can I help you today?", quality: 4.0 }
          ]
        }
      },
      statistics: {
        total_dialogs: 1124,
        average_quality_score: 4.1,
        quality_distribution: {
          excellent: 856,
          good: 268,
          fair: 0,
          poor: 0
        },
        category_distribution: {
          financial_education: 19,
          ecommerce: 12,
          greeting: 5,
          general: 1088
        },
        turn_distribution: {
          single_turn: 980,
          multi_turn: 144
        },
        sources: {
          original_conversations: 1105,
          financial_ecommerce_intents: 19
        }
      }
    };

    return sampleDataset;
  }

  public getDataset(): ChatbotDataset | null {
    return this.dataset;
  }

  public isDatasetLoaded(): boolean {
    return this.isLoaded;
  }

  public clearDataset(): void {
    this.dataset = null;
    this.isLoaded = false;
    this.loadPromise = null;
  }
}

// Export singleton instance
export const datasetLoader = DatasetLoader.getInstance();