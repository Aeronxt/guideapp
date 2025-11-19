/**
 * Advanced Agentic Chatbot with Memory, Learning, and Task Execution
 * Implements the complete behavior pattern with self-update and contextual recall
 */

import { memorySystem, MemoryEntry, LearningContext } from './MemorySystem';
import { agenticActions, ActionResult, ActionContext } from './AgenticActions';
import { knowledgeBase } from './KnowledgeBase';
import { enhancedChatbotService } from './EnhancedChatbotService';

export interface ChatbotResponse {
  message: string;
  memoryReferences: number[];
  actionExecuted?: ActionResult;
  clarifications?: string[];
  learningSummary?: string;
  confidence: number;
  suggestions?: string[];
}

export interface ConversationContext {
  sessionId: string;
  userId?: string;
  brandId?: string;
  currentRoute?: string;
  conversationHistory: Array<{
    user: string;
    bot: string;
    timestamp: string;
    memoryReferences?: number[];
  }>;
}

export class AdvancedAgenticChatbot {
  private context: ConversationContext;
  private processingQueue: Array<{ input: string; resolve: Function; reject: Function }> = [];
  private isProcessing = false;

  constructor(context: ConversationContext) {
    this.context = context;
  }

  /**
   * Main entry point for processing user messages
   */
  async processMessage(input: string): Promise<ChatbotResponse> {
    return new Promise((resolve, reject) => {
      this.processingQueue.push({ input, resolve, reject });
      this.processQueue();
    });
  }

  /**
   * Process message queue to ensure sequential handling
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.processingQueue.length === 0) return;

    this.isProcessing = true;
    const { input, resolve, reject } = this.processingQueue.shift()!;

    try {
      const response = await this.handleMessage(input);
      resolve(response);
    } catch (error) {
      reject(error);
    } finally {
      this.isProcessing = false;
      if (this.processingQueue.length > 0) {
        setTimeout(() => this.processQueue(), 100);
      }
    }
  }

  /**
   * Core message handling with full agentic behavior
   */
  private async handleMessage(input: string): Promise<ChatbotResponse> {
    console.log(`[AdvancedBot] Processing: "${input.substring(0, 50)}..."`);

    // Step 1: Ingest & Index - Extract and store key concepts
    const memoryIds = await this.ingestAndIndex(input);

    // Step 2: Detect corrections and self-update
    await this.detectAndHandleCorrections(input);

    // Step 3: Contextual recall - Find relevant past interactions
    const relevantMemories = await this.contextualRecall(input);

    // Step 4: Analyze for agentic actions
    const actionContext: ActionContext = {
      userId: this.context.userId,
      brandId: this.context.brandId,
      sessionId: this.context.sessionId,
      currentRoute: this.context.currentRoute,
      userInput: input
    };

    const actionIntent = await agenticActions.analyzeIntent(input, actionContext);
    let actionResult: ActionResult | undefined;
    let clarifications: string[] = [];

    // Step 5: Execute actions or ask for clarifications
    if (actionIntent.action && actionIntent.confidence > 0.7) {
      if (actionIntent.clarifications && actionIntent.clarifications.length > 0) {
        clarifications = actionIntent.clarifications;
      } else {
        actionResult = await agenticActions.executeAction(
          actionIntent.action,
          actionIntent.parameters,
          actionContext
        );
      }
    }

    // Step 6: Generate response using enhanced chatbot service
    let message: string;
    let confidence = 0.8;

    if (actionResult) {
      // Action was executed
      message = actionResult.message;
      confidence = actionResult.success ? 0.9 : 0.6;
      
      if (actionResult.nextAction) {
        message += `\n\n${actionResult.nextAction}`;
      }
    } else if (clarifications.length > 0) {
      // Need clarifications
      message = `I'd be happy to help with that! I need a few more details:\n\n${clarifications.map(q => `• ${q}`).join('\n')}`;
      confidence = 0.7;
    } else {
      // Regular conversation response with memory context
      message = await this.generateContextualResponse(input, relevantMemories);
    }

    // Step 7: Add memory references to response
    const allMemoryIds = [
      ...memoryIds,
      ...(actionResult?.memoryIds || []),
      ...relevantMemories.map(m => m.id)
    ];

    if (allMemoryIds.length > 0) {
      const uniqueIds = Array.from(new Set(allMemoryIds));
      if (uniqueIds.length <= 3) {
        // Only show memory references if not too many
        const memRefs = uniqueIds.map(id => `[Mem#${id}]`).join(' ');
        if (!message.includes('[Mem#')) {
          message += ` ${memRefs}`;
        }
      }
    }

    // Step 8: Update conversation history
    this.updateConversationHistory(input, message, allMemoryIds);

    // Step 9: Generate suggestions for follow-up
    const suggestions = await this.generateSuggestions(input, actionResult);

    // Step 10: Check if session summary should be generated
    const learningSummary = this.shouldGenerateLearningSummary() ? 
      memorySystem.generateLearningSummary(this.context.sessionId) : undefined;

    return {
      message,
      memoryReferences: allMemoryIds,
      actionExecuted: actionResult,
      clarifications,
      learningSummary,
      confidence,
      suggestions
    };
  }

  /**
   * Ingest user input and extract key concepts for storage
   */
  private async ingestAndIndex(input: string): Promise<number[]> {
    const learningContext: LearningContext = {
      sessionId: this.context.sessionId,
      userId: this.context.userId,
      brandId: this.context.brandId,
      currentRoute: this.context.currentRoute,
      conversationHistory: this.context.conversationHistory
    };

    return memorySystem.extractAndStore(input, learningContext);
  }

  /**
   * Detect corrections and update knowledge base
   */
  private async detectAndHandleCorrections(input: string): Promise<void> {
    const lower = input.toLowerCase();
    
    // Detection patterns for corrections
    const correctionPatterns = [
      /\b(actually|correction|wrong|mistake|not correct|incorrect)\b/,
      /\b(that's not right|that's wrong)\b/,
      /\b(no,|no that's|that should be)\b/
    ];

    const isCorrection = correctionPatterns.some(pattern => pattern.test(lower));
    
    if (isCorrection) {
      // Find recent memories that might need correction
      const recentMemories = memorySystem.getRecent(5, {
        metadata: { sessionId: this.context.sessionId }
      });

      // Store the correction
      const correctionId = memorySystem.store(
        input,
        ['correction', 'user_feedback'],
        'correction',
        {
          confidence: 0.9,
          source: 'user_input',
          references: recentMemories.map(m => m.id),
          metadata: {
            sessionId: this.context.sessionId,
            brandId: this.context.brandId
          }
        }
      );

      // Mark related memories as potentially incorrect
      for (const memory of recentMemories) {
        if (memory.confidence > 0.3) {
          memorySystem.update(memory.id, {
            confidence: memory.confidence - 0.2,
            references: [...(memory.references || []), correctionId]
          });
        }
      }

      console.log(`[Learning] Processed correction, updated ${recentMemories.length} memories`);
    }
  }

  /**
   * Contextual recall of relevant past interactions
   */
  private async contextualRecall(input: string): Promise<MemoryEntry[]> {
    // Search for relevant memories
    const relevantMemories = memorySystem.search(input, {
      limit: 5,
      minConfidence: 0.5,
      metadata: { brandId: this.context.brandId }
    });

    // Also get recent memories from this session
    const sessionMemories = memorySystem.getRecent(3, {
      metadata: { sessionId: this.context.sessionId }
    });

    // Combine and deduplicate
    const allRelevant = [...relevantMemories, ...sessionMemories];
    const unique = allRelevant.filter((memory, index, arr) => 
      arr.findIndex(m => m.id === memory.id) === index
    );

    return unique.slice(0, 5); // Limit to top 5 most relevant
  }

  /**
   * Generate contextual response using memory and enhanced service
   */
  private async generateContextualResponse(input: string, relevantMemories: MemoryEntry[]): Promise<string> {
    // Check if we have relevant memories to reference
    if (relevantMemories.length > 0) {
      const memoryContext = relevantMemories
        .map(m => m.content)
        .join(' | ');

      // Check if this relates to previous conversations
      const conversationMatch = relevantMemories.find(m => 
        m.type === 'business_data' || m.type === 'user_preference'
      );

      if (conversationMatch) {
        const baseResponse = await enhancedChatbotService.generateResponse(input, this.context.brandId);
        
        // Enhance response with memory context
        if (conversationMatch.type === 'business_data') {
          return `Based on what we discussed earlier about your business (${conversationMatch.content.substring(0, 100)}...), ${baseResponse}`;
        } else {
          return `Remembering your preference (${conversationMatch.content.substring(0, 100)}...), ${baseResponse}`;
        }
      }
    }

    // Fall back to enhanced chatbot service
    return await enhancedChatbotService.generateResponse(input, this.context.brandId);
  }

  /**
   * Generate follow-up suggestions
   */
  private async generateSuggestions(input: string, actionResult?: ActionResult): Promise<string[]> {
    const suggestions: string[] = [];
    
    if (actionResult?.success) {
      // Action-specific suggestions
      if (actionResult.data?.invoiceId) {
        suggestions.push("Send invoice via email");
        suggestions.push("Create payment link for this invoice");
        suggestions.push("Set payment reminders");
      } else if (actionResult.data?.orderId) {
        suggestions.push("Set up shipping for this order");
        suggestions.push("Process payment");
        suggestions.push("Send order confirmation");
      } else if (actionResult.data?.route) {
        suggestions.push("Show me key metrics on this page");
        suggestions.push("Help me with common tasks here");
      }
    } else {
      // General contextual suggestions
      const lower = input.toLowerCase();
      
      if (lower.includes('help') || lower.includes('what can')) {
        suggestions.push("Create a new invoice");
        suggestions.push("Add a customer");
        suggestions.push("Show business metrics");
        suggestions.push("Create payment link");
      } else if (lower.includes('business') || lower.includes('revenue')) {
        suggestions.push("Analyze this month's performance");
        suggestions.push("Compare with last month");
        suggestions.push("Export revenue data");
      }
    }

    return suggestions.slice(0, 3); // Limit to 3 suggestions
  }

  /**
   * Update conversation history
   */
  private updateConversationHistory(userInput: string, botResponse: string, memoryIds: number[]): void {
    this.context.conversationHistory.push({
      user: userInput,
      bot: botResponse,
      timestamp: new Date().toISOString(),
      memoryReferences: memoryIds
    });

    // Keep only last 20 interactions in memory
    if (this.context.conversationHistory.length > 20) {
      this.context.conversationHistory = this.context.conversationHistory.slice(-20);
    }
  }

  /**
   * Determine if learning summary should be generated
   */
  private shouldGenerateLearningSummary(): boolean {
    // Generate summary every 10 interactions or at session end
    return this.context.conversationHistory.length % 10 === 0;
  }

  /**
   * Error handling and recovery
   */
  async handleError(error: Error, input: string): Promise<ChatbotResponse> {
    console.error('[AdvancedBot] Error:', error);
    
    // Store error information
    const errorMemoryId = memorySystem.store(
      `Error processing: "${input}" - ${error.message}`,
      ['error', 'system'],
      'correction',
      {
        confidence: 0.5,
        source: 'system_inference',
        metadata: {
          sessionId: this.context.sessionId,
          context: 'error_handling'
        }
      }
    );

    return {
      message: `I apologize, but I encountered an issue processing your request. I've made a note of this for improvement. [Mem#${errorMemoryId}] Please try rephrasing or let me know if you need help with something else.`,
      memoryReferences: [errorMemoryId],
      confidence: 0.3,
      suggestions: [
        "Try asking in a different way",
        "Check your account status",
        "Contact support if this persists"
      ]
    };
  }

  /**
   * Get conversation statistics
   */
  getStats(): {
    memoryStats: any;
    conversationLength: number;
    sessionId: string;
    totalMemoryReferences: number;
  } {
    const totalMemoryRefs = this.context.conversationHistory.reduce(
      (sum, conv) => sum + (conv.memoryReferences?.length || 0), 0
    );

    return {
      memoryStats: memorySystem.getStats(),
      conversationLength: this.context.conversationHistory.length,
      sessionId: this.context.sessionId,
      totalMemoryReferences: totalMemoryRefs
    };
  }

  /**
   * Clear session data (for testing/reset)
   */
  clearSession(): void {
    this.context.conversationHistory = [];
    // Note: This doesn't clear persistent memory, only session data
  }
}

export default AdvancedAgenticChatbot;