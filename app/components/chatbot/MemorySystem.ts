/**
 * Advanced Memory System for Agentic AI Chatbot
 * Implements persistent knowledge base with learning and recall capabilities
 */

export interface MemoryEntry {
  id: number;
  timestamp: string;
  content: string;
  tags: string[];
  type: 'fact' | 'correction' | 'user_preference' | 'business_data' | 'task_result';
  confidence: number; // 0-1 scale
  source: 'user_input' | 'system_inference' | 'api_response' | 'correction';
  references?: number[]; // IDs of related memory entries
  metadata?: {
    userId?: string;
    brandId?: string;
    sessionId?: string;
    context?: string;
  };
}

export interface LearningContext {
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

export class MemorySystem {
  private memories: Map<number, MemoryEntry> = new Map();
  private nextId = 1;
  private tagIndex: Map<string, Set<number>> = new Map();
  private contentIndex: Map<string, Set<number>> = new Map();
  private maxMemories = 10000; // Configurable limit

  constructor() {
    // Delay localStorage loading to avoid SSR issues
    if (typeof window !== 'undefined') {
      // Use setTimeout to avoid blocking the constructor
      setTimeout(() => {
        this.loadFromLocalStorage();
      }, 0);
    }
  }

  /**
   * Store a new memory entry
   */
  store(content: string, tags: string[], type: MemoryEntry['type'], options: {
    confidence?: number;
    source?: MemoryEntry['source'];
    metadata?: MemoryEntry['metadata'];
    references?: number[];
  } = {}): number {
    const memory: MemoryEntry = {
      id: this.nextId++,
      timestamp: new Date().toISOString(),
      content: content.trim(),
      tags: tags.map(tag => tag.toLowerCase()),
      type,
      confidence: options.confidence || 0.8,
      source: options.source || 'user_input',
      references: options.references,
      metadata: options.metadata
    };

    this.memories.set(memory.id, memory);
    this.updateIndexes(memory);
    this.enforceMemoryLimit();
    this.saveToLocalStorage();

    console.log(`[Memory] Stored entry #${memory.id}: ${content.substring(0, 50)}...`);
    return memory.id;
  }

  /**
   * Update an existing memory entry
   */
  update(id: number, updates: Partial<MemoryEntry>): boolean {
    const existing = this.memories.get(id);
    if (!existing) return false;

    // Remove from old indexes
    this.removeFromIndexes(existing);

    // Apply updates
    const updated = { ...existing, ...updates, id, timestamp: new Date().toISOString() };
    this.memories.set(id, updated);

    // Update indexes
    this.updateIndexes(updated);
    this.saveToLocalStorage();

    console.log(`[Memory] Updated entry #${id}`);
    return true;
  }

  /**
   * Search memories by content, tags, or type
   */
  search(query: string, options: {
    tags?: string[];
    type?: MemoryEntry['type'];
    minConfidence?: number;
    limit?: number;
    metadata?: Partial<MemoryEntry['metadata']>;
  } = {}): MemoryEntry[] {
    const results: MemoryEntry[] = [];
    const queryWords = query.toLowerCase().split(' ');

    for (const memory of Array.from(this.memories.values())) {
      // Filter by type
      if (options.type && memory.type !== options.type) continue;

      // Filter by confidence
      if (options.minConfidence && memory.confidence < options.minConfidence) continue;

      // Filter by metadata
      if (options.metadata) {
        const metadataMatch = Object.entries(options.metadata).every(([key, value]) => 
          memory.metadata?.[key as keyof MemoryEntry['metadata']] === value
        );
        if (!metadataMatch) continue;
      }

      // Check content relevance
      const contentMatch = queryWords.some(word => 
        memory.content.toLowerCase().includes(word) ||
        memory.tags.some(tag => tag.includes(word))
      );

      // Check tag match
      const tagMatch = !options.tags || options.tags.some(tag => 
        memory.tags.includes(tag.toLowerCase())
      );

      if (contentMatch && tagMatch) {
        results.push(memory);
      }
    }

    // Sort by relevance and confidence
    results.sort((a, b) => {
      const relevanceA = this.calculateRelevance(a, query);
      const relevanceB = this.calculateRelevance(b, query);
      return (relevanceB * b.confidence) - (relevanceA * a.confidence);
    });

    return results.slice(0, options.limit || 10);
  }

  /**
   * Get memories by IDs
   */
  getById(ids: number[]): MemoryEntry[] {
    return ids.map(id => this.memories.get(id)).filter(Boolean) as MemoryEntry[];
  }

  /**
   * Get all memories with specific tags
   */
  getByTags(tags: string[]): MemoryEntry[] {
    const tagSets = tags.map(tag => this.tagIndex.get(tag.toLowerCase()) || new Set<number>());
    const intersection = tagSets.reduce((acc, set) => 
      new Set(Array.from(acc).filter(id => set.has(id)))
    ) as Set<number>;
    
    return Array.from(intersection).map((id: number) => this.memories.get(id)).filter(Boolean) as MemoryEntry[];
  }

  /**
   * Get recent memories
   */
  getRecent(limit: number = 20, options: {
    type?: MemoryEntry['type'];
    metadata?: Partial<MemoryEntry['metadata']>;
  } = {}): MemoryEntry[] {
    const filtered = Array.from(this.memories.values()).filter(memory => {
      if (options.type && memory.type !== options.type) return false;
      if (options.metadata) {
        return Object.entries(options.metadata).every(([key, value]) => 
          memory.metadata?.[key as keyof MemoryEntry['metadata']] === value
        );
      }
      return true;
    });

    return filtered
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  /**
   * Extract and store key concepts from user input
   */
  extractAndStore(input: string, context: LearningContext): number[] {
    const memoryIds: number[] = [];
    const concepts = this.extractConcepts(input);

    for (const concept of concepts) {
      const existingMemories = this.search(concept.content, { 
        tags: concept.tags,
        minConfidence: 0.7 
      });

      if (existingMemories.length > 0) {
        // Update existing memory with higher confidence
        const existing = existingMemories[0];
        this.update(existing.id, {
          confidence: Math.min(existing.confidence + 0.1, 1.0),
          references: [...(existing.references || []), ...memoryIds]
        });
        memoryIds.push(existing.id);
      } else {
        // Store new memory
        const memoryId = this.store(
          concept.content,
          concept.tags,
          concept.type,
          {
            confidence: 0.8,
            source: 'user_input',
            metadata: {
              userId: context.userId,
              brandId: context.brandId,
              sessionId: context.sessionId,
              context: context.currentRoute
            }
          }
        );
        memoryIds.push(memoryId);
      }
    }

    return memoryIds;
  }

  /**
   * Generate learning summary for session
   */
  generateLearningSummary(sessionId: string): string {
    const sessionMemories = this.search('', {
      metadata: { sessionId },
      limit: 50
    });

    if (sessionMemories.length === 0) {
      return "No new learning entries for this session.";
    }

    const byType = sessionMemories.reduce((acc, memory) => {
      acc[memory.type] = (acc[memory.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const newFacts = sessionMemories.filter(m => m.type === 'fact').length;
    const corrections = sessionMemories.filter(m => m.type === 'correction').length;
    const businessData = sessionMemories.filter(m => m.type === 'business_data').length;

    return `Learning Summary: Absorbed ${sessionMemories.length} new entries - ${newFacts} facts, ${corrections} corrections, ${businessData} business insights. Memory entries: ${sessionMemories.map(m => `[Mem#${m.id}]`).join(', ')}`;
  }

  /**
   * Find contradictions and suggest corrections
   */
  findContradictions(): Array<{ original: MemoryEntry; conflicting: MemoryEntry }> {
    const contradictions: Array<{ original: MemoryEntry; conflicting: MemoryEntry }> = [];
    const memories = Array.from(this.memories.values());

    for (let i = 0; i < memories.length; i++) {
      for (let j = i + 1; j < memories.length; j++) {
        const memA = memories[i];
        const memB = memories[j];

        // Check for similar tags but different content
        const sharedTags = memA.tags.filter(tag => memB.tags.includes(tag));
        if (sharedTags.length >= 2) {
          const similarity = this.calculateSimilarity(memA.content, memB.content);
          if (similarity > 0.7 && memA.content !== memB.content) {
            contradictions.push({
              original: memA.confidence > memB.confidence ? memA : memB,
              conflicting: memA.confidence > memB.confidence ? memB : memA
            });
          }
        }
      }
    }

    return contradictions;
  }

  /**
   * Private helper methods
   */
  private extractConcepts(input: string): Array<{
    content: string;
    tags: string[];
    type: MemoryEntry['type'];
  }> {
    const concepts: Array<{ content: string; tags: string[]; type: MemoryEntry['type'] }> = [];
    const lower = input.toLowerCase();

    // Business/product launches
    if (lower.match(/\b(launch|launched|released)\b/)) {
      concepts.push({
        content: input,
        tags: ['product', 'launch', 'business'],
        type: 'business_data'
      });
    }

    // Pricing information
    if (lower.match(/\b(price|pricing|cost|plan|tier)\b/)) {
      concepts.push({
        content: input,
        tags: ['pricing', 'business', 'plan'],
        type: 'business_data'
      });
    }

    // Financial metrics
    if (lower.match(/\b(revenue|profit|sales|customers|growth)\b/)) {
      concepts.push({
        content: input,
        tags: ['metrics', 'financial', 'business'],
        type: 'business_data'
      });
    }

    // User corrections
    if (lower.match(/\b(actually|correction|wrong|mistake|correct)\b/)) {
      concepts.push({
        content: input,
        tags: ['correction'],
        type: 'correction'
      });
    }

    // User preferences
    if (lower.match(/\b(prefer|like|want|need|always|never)\b/)) {
      concepts.push({
        content: input,
        tags: ['preference', 'user'],
        type: 'user_preference'
      });
    }

    // Default to fact if no specific type detected
    if (concepts.length === 0) {
      concepts.push({
        content: input,
        tags: this.extractTags(input),
        type: 'fact'
      });
    }

    return concepts;
  }

  private extractTags(text: string): string[] {
    const commonWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'will', 'would', 'could', 'should'];
    
    return text.toLowerCase()
      .split(/\W+/)
      .filter(word => word.length > 2 && !commonWords.includes(word))
      .slice(0, 5); // Limit to 5 tags
  }

  private calculateRelevance(memory: MemoryEntry, query: string): number {
    const queryWords = query.toLowerCase().split(' ');
    const contentWords = memory.content.toLowerCase().split(' ');
    
    let matches = 0;
    for (const queryWord of queryWords) {
      if (contentWords.some(word => word.includes(queryWord))) {
        matches++;
      }
      if (memory.tags.some(tag => tag.includes(queryWord))) {
        matches += 0.5;
      }
    }
    
    return matches / queryWords.length;
  }

  private calculateSimilarity(text1: string, text2: string): number {
    const words1 = new Set(text1.toLowerCase().split(' '));
    const words2 = new Set(text2.toLowerCase().split(' '));
    
    const intersection = new Set(Array.from(words1).filter(word => words2.has(word)));
    const union = new Set([...Array.from(words1), ...Array.from(words2)]);
    
    return intersection.size / union.size;
  }

  private updateIndexes(memory: MemoryEntry): void {
    // Tag index
    for (const tag of memory.tags) {
      if (!this.tagIndex.has(tag)) {
        this.tagIndex.set(tag, new Set());
      }
      this.tagIndex.get(tag)!.add(memory.id);
    }

    // Content index (simple word-based)
    const words = memory.content.toLowerCase().split(/\W+/);
    for (const word of words) {
      if (word.length > 2) {
        if (!this.contentIndex.has(word)) {
          this.contentIndex.set(word, new Set());
        }
        this.contentIndex.get(word)!.add(memory.id);
      }
    }
  }

  private removeFromIndexes(memory: MemoryEntry): void {
    // Remove from tag index
    for (const tag of memory.tags) {
      this.tagIndex.get(tag)?.delete(memory.id);
    }

    // Remove from content index
    const words = memory.content.toLowerCase().split(/\W+/);
    for (const word of words) {
      this.contentIndex.get(word)?.delete(memory.id);
    }
  }

  private enforceMemoryLimit(): void {
    if (this.memories.size > this.maxMemories) {
      const oldest = Array.from(this.memories.values())
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
        .slice(0, this.memories.size - this.maxMemories);

      for (const memory of oldest) {
        this.removeFromIndexes(memory);
        this.memories.delete(memory.id);
      }
    }
  }

  private saveToLocalStorage(): void {
    if (typeof window === 'undefined') return; // Skip during SSR
    
    try {
      const data = {
        memories: Array.from(this.memories.entries()),
        nextId: this.nextId
      };
      localStorage.setItem('spensai-memory', JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save memory to localStorage:', error);
    }
  }

  private loadFromLocalStorage(): void {
    if (typeof window === 'undefined') return; // Skip during SSR
    
    try {
      const data = localStorage.getItem('spensai-memory');
      if (data) {
        const parsed = JSON.parse(data);
        this.memories = new Map(parsed.memories);
        this.nextId = parsed.nextId || 1;
        
        // Rebuild indexes
        for (const memory of Array.from(this.memories.values())) {
          this.updateIndexes(memory);
        }
      }
    } catch (error) {
      console.error('Failed to load memory from localStorage:', error);
    }
  }

  /**
   * Clear all memories (for testing/reset)
   */
  clear(): void {
    this.memories.clear();
    this.tagIndex.clear();
    this.contentIndex.clear();
    this.nextId = 1;
    localStorage.removeItem('spensai-memory');
  }

  /**
   * Get statistics about the memory system
   */
  getStats(): {
    totalMemories: number;
    memoryTypes: Record<string, number>;
    averageConfidence: number;
    oldestEntry: string;
    newestEntry: string;
  } {
    const memories = Array.from(this.memories.values());
    
    const memoryTypes = memories.reduce((acc, memory) => {
      acc[memory.type] = (acc[memory.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const averageConfidence = memories.length > 0 
      ? memories.reduce((sum, m) => sum + m.confidence, 0) / memories.length 
      : 0;

    const sortedByTime = memories.sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    return {
      totalMemories: memories.length,
      memoryTypes,
      averageConfidence,
      oldestEntry: sortedByTime[0]?.timestamp || 'None',
      newestEntry: sortedByTime[sortedByTime.length - 1]?.timestamp || 'None'
    };
  }
}

// Export singleton instance
export const memorySystem = new MemorySystem();