'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Send, Bot, User, Sparkles } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { SpensAIHelpers } from './SpensAIHelpers';
import { knowledgeBase } from './KnowledgeBase';
import { enhancedChatbotService } from './EnhancedChatbotService';
import AdvancedAgenticChatbot, { ConversationContext, ChatbotResponse } from './AdvancedAgenticChatbot';
import { memorySystem } from './MemorySystem';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

interface SpensAIProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Message {
  id: string;
  content: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  memoryReferences?: number[];
  confidence?: number;
  suggestions?: string[];
}

export function SpensAI({ isOpen, onClose }: SpensAIProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content: "Hi! I'm SpensAI, your advanced agentic assistant. I can help you analyze your finances, create invoices, manage orders, and perform various tasks. I also learn from our conversations to provide better assistance. What would you like to do?",
      sender: 'ai',
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [agenticBot, setAgenticBot] = useState<AdvancedAgenticChatbot | null>(null);
  const [sessionStats, setSessionStats] = useState<any>(null);
  const { user, brand, profile } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Initialize agentic bot when component mounts
  useEffect(() => {
    if (isOpen && !agenticBot && user && brand) {
      console.log('Initializing agentic bot...');
      try {
        const sessionId = `session_${Date.now()}`;
        const context: ConversationContext = {
          sessionId,
          userId: user.id,
          brandId: brand.id,
          currentRoute: typeof window !== 'undefined' ? window.location.pathname : '/',
          conversationHistory: []
        };
        
        const bot = new AdvancedAgenticChatbot(context);
        setAgenticBot(bot);
        console.log('Agentic bot initialized successfully');
      } catch (error) {
        console.error('Failed to initialize agentic bot:', error);
      }
    }
  }, [isOpen, agenticBot, user, brand]);

  // Separate effect for session stats updates
  useEffect(() => {
    if (agenticBot && isOpen) {
      const statsInterval = setInterval(() => {
        setSessionStats(agenticBot.getStats());
      }, 5000);

      return () => clearInterval(statsInterval);
    }
  }, [agenticBot, isOpen]);

  // Cleanup effect when component unmounts or chatbot closes
  useEffect(() => {
    return () => {
      if (agenticBot) {
        console.log('Cleaning up agentic bot...');
        // Clear the bot reference
        setAgenticBot(null);
        setSessionStats(null);
      }
    };
  }, []);

  // Reset bot when modal closes
  useEffect(() => {
    if (!isOpen && agenticBot) {
      console.log('Chatbot closed, cleaning up...');
      setAgenticBot(null);
      setSessionStats(null);
    }
  }, [isOpen, agenticBot]);

  // Subscribe to realtime messages for incoming agent responses
  useEffect(() => {
    if (!isOpen || !user || !profile?.brand_id) return;

    console.log('Setting up realtime subscription for messages...');
    
    const channel = supabase
      .channel('realtime_messaging')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'realtime_messaging',
          filter: `brand_id=eq.${String(profile.brand_id)}`,
        },
        (payload) => {
          console.log('Realtime message update:', payload);
          
          // Only process updates for the current user
          if (payload.new.user_id === String(user.id)) {
            // Check if this is an agent response (message_text_from_agent was updated)
            if (payload.new.message_text_from_agent && 
                (!payload.old || !payload.old.message_text_from_agent)) {
              
              // Use functional update to check if message already exists (using row id)
              setMessages(prev => {
                const messageExists = prev.some(
                  msg => msg.id === payload.new.id
                );
                
                if (!messageExists) {
                  // Add the agent message to the chat
                  const agentMessage: Message = {
                    id: payload.new.id,
                    content: payload.new.message_text_from_agent,
                    sender: 'ai',
                    timestamp: new Date(payload.new.updated_at || payload.new.created_at || Date.now())
                  };
                  
                  console.log('Added incoming agent message to chat. Row ID:', payload.new.id);
                  return [...prev, agentMessage];
                }
                
                return prev;
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      console.log('Cleaning up realtime subscription...');
      supabase.removeChannel(channel);
    };
  }, [isOpen, user, profile?.brand_id]);

  const handleSendMessage = useCallback(async (messageText?: string) => {
    const text = messageText || inputValue.trim();
    if (!text || isLoading) return;

    // Ensure we have user and brand from auth context
    if (!user || !profile?.brand_id) {
      console.error('User or brand not available. User:', user, 'Profile:', profile, 'Brand ID:', profile?.brand_id);
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      content: text,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);
    setShowSuggestions(false);

    // Insert user message into database with logged-in user's brand_id and user_id
    let insertedRowId: string | null = null;
    try {
      const messageData = {
        brand_id: String(profile.brand_id),
        user_id: String(user.id),
        message_text_from_user: text,
        message_text_from_agent: null
      };

      console.log('Inserting message with data:', messageData);

      const { data: insertedData, error: insertError } = await supabase
        .from('realtime_messaging')
        .insert([messageData])
        .select('id')
        .single();

      if (insertError) {
        console.error('Error inserting user message:', insertError);
        console.error('Error details:', {
          code: insertError.code,
          message: insertError.message,
          details: insertError.details,
          hint: insertError.hint
        });
        console.error('Insert data attempted:', messageData);
      } else {
        insertedRowId = insertedData?.id || null;
        console.log('✅ User message saved to database. Row ID:', insertedRowId);
      }
    } catch (error) {
      console.error('Exception saving user message to database:', error);
      if (error instanceof Error) {
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
      }
    }

    try {
      let aiMessage: Message;
      let aiResponseText: string;

      if (agenticBot) {
        // Use the advanced agentic chatbot
        const response: ChatbotResponse = await agenticBot.processMessage(text);
        aiResponseText = response.message;
        
        aiMessage = {
          id: (Date.now() + 1).toString(),
          content: aiResponseText,
          sender: 'ai',
          timestamp: new Date(),
          memoryReferences: response.memoryReferences,
          confidence: response.confidence,
          suggestions: response.suggestions
        };

        // Show learning summary if available
        if (response.learningSummary) {
          setTimeout(() => {
            const summaryMessage: Message = {
              id: (Date.now() + 2).toString(),
              content: `📚 **Learning Summary**: ${response.learningSummary}`,
              sender: 'ai',
              timestamp: new Date()
            };
            setMessages(prev => [...prev, summaryMessage]);
          }, 1000);
        }
      } else {
        // Fallback to enhanced chatbot service
        const response = await enhancedChatbotService.generateResponse(text, profile?.brand_id);
        aiResponseText = response;
        
        aiMessage = {
          id: (Date.now() + 1).toString(),
          content: aiResponseText,
          sender: 'ai',
          timestamp: new Date()
        };
      }

      setMessages(prev => [...prev, aiMessage]);

      // Update database with agent response using the row id
      if (insertedRowId) {
        try {
          const { error: updateError } = await supabase
            .from('realtime_messaging')
            .update({
              message_text_from_agent: aiResponseText
            })
            .eq('id', insertedRowId);

          if (updateError) {
            console.error('Error updating agent message:', updateError);
          } else {
            console.log('Agent message saved to database. Row ID:', insertedRowId);
          }
        } catch (error) {
          console.error('Error saving agent message to database:', error);
        }
      } else {
        console.warn('No row ID available to update agent message');
      }
    } catch (error) {
      console.error('Error generating AI response:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: "I apologize, but I'm having trouble processing your request right now. Please try again later.",
        sender: 'ai',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);

      // Update database with error message using the row id
      if (insertedRowId) {
        try {
          await supabase
            .from('realtime_messaging')
            .update({
              message_text_from_agent: errorMessage.content
            })
            .eq('id', insertedRowId);
        } catch (dbError) {
          console.error('Error saving error message to database:', dbError);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, [inputValue, isLoading, agenticBot, profile?.brand_id, user]);

  const generateAIResponse = async (query: string, brandId?: string): Promise<string> => {
    const lowerQuery = query.toLowerCase();

    // Check knowledge base for relevant information
    const searchResults = knowledgeBase.search(query, 1);
    
    if (searchResults.length > 0) {
      const relevantEntry = searchResults[0];
      return `Here's what I found about "${relevantEntry.title}": ${relevantEntry.description}. ${relevantEntry.actions ? 'You can: ' + relevantEntry.actions.join(', ') + '.' : ''}`;
    }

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

    // Default response
    return "I understand you're asking about: \"" + query + "\". While I can help with financial analysis, customer insights, and business reporting, I might need more specific information to give you the best answer. Try asking about revenue, customers, invoices, or payments for detailed assistance.";
  };

  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }, [handleSendMessage]);

  const handleSuggestionClick = useCallback((suggestion: string) => {
    handleSendMessage(suggestion);
  }, [handleSendMessage]);

  const conversationSuggestions = [
    "Create an invoice for John Doe $500",
    "Show me this month's metrics",
    "Create a new order for Jane Smith", 
    "What is bitcoin?",
    "Generate a payment link for $250",
    "Navigate to the dashboard",
    "Analyze my business performance",
    "Add a new customer Mike Johnson"
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl h-[600px] flex flex-col">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <CardTitle className="text-lg">SpensAI</CardTitle>
              <div className="flex items-center space-x-1">
                <Badge variant="secondary" className="text-xs">
                  <Sparkles className="w-3 h-3 mr-1" />
                  Agentic AI
                </Badge>
                <Badge variant="outline" className="text-xs text-green-600">
                  Online
                </Badge>
                {sessionStats && (
                  <Badge variant="outline" className="text-xs text-blue-600">
                    {sessionStats.memoryStats.totalMemories} memories
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </CardHeader>

        <CardContent className="flex flex-col flex-1 p-0">
          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "flex items-start space-x-3",
                  message.sender === 'user' && "flex-row-reverse space-x-reverse"
                )}
              >
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                  message.sender === 'ai' 
                    ? "bg-gradient-to-r from-blue-600 to-purple-600" 
                    : "bg-gray-200"
                )}>
                  {message.sender === 'ai' ? (
                    <Bot className="w-4 h-4 text-white" />
                  ) : (
                    <User className="w-4 h-4 text-gray-600" />
                  )}
                </div>
                <div className={cn(
                  "max-w-[70%] rounded-lg p-3",
                  message.sender === 'ai'
                    ? "bg-gray-100 text-gray-900"
                    : "bg-blue-600 text-white"
                )}>
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  
                  {/* Show confidence and memory references for AI messages */}
                  {message.sender === 'ai' && (message.confidence || message.memoryReferences) && (
                    <div className="mt-2 text-xs text-gray-500">
                      {message.confidence && (
                        <span className="inline-flex items-center mr-2">
                          <span className={cn(
                            "w-2 h-2 rounded-full mr-1",
                            message.confidence > 0.8 ? "bg-green-500" :
                            message.confidence > 0.6 ? "bg-yellow-500" : "bg-red-500"
                          )}></span>
                          {Math.round(message.confidence * 100)}% confident
                        </span>
                      )}
                      {message.memoryReferences && message.memoryReferences.length > 0 && (
                        <span className="text-blue-600">
                          {message.memoryReferences.length} memory refs
                        </span>
                      )}
                    </div>
                  )}

                  {/* Show suggestions for AI messages */}
                  {message.sender === 'ai' && message.suggestions && message.suggestions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {message.suggestions.map((suggestion, idx) => (
                        <Button
                          key={idx}
                          variant="outline"
                          size="sm"
                          onClick={() => handleSuggestionClick(suggestion)}
                          className="text-xs h-6 px-2"
                        >
                          {suggestion}
                        </Button>
                      ))}
                    </div>
                  )}
                  
                  <p className={cn(
                    "text-xs mt-1 opacity-70",
                    message.sender === 'ai' ? "text-gray-500" : "text-blue-100"
                  )}>
                    {message.timestamp.toLocaleTimeString([], { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="bg-gray-100 rounded-lg p-3">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Conversation Suggestions */}
          {showSuggestions && messages.length === 1 && (
            <div className="border-t border-b p-4">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Quick suggestions:</h4>
              <div className="flex flex-wrap gap-2">
                {conversationSuggestions.map((suggestion, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="text-xs"
                    disabled={isLoading}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Input Area */}
          <div className="border-t p-4">
            <div className="flex space-x-2">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask me about your finances, customers, or business insights..."
                disabled={isLoading}
                className="flex-1"
              />
                            <Button
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || isLoading}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}