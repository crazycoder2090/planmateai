import React, { useState, useEffect } from 'react';
import { MessageSquare, FileText, Loader2, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MarkdownRenderer } from '@/components/ui/MarkdownRenderer';
import { apiClient } from '@/services/api';
import { toast } from 'sonner';
import { useProject } from '@/contexts/ProjectContext';

interface PlanChatProps {
  planId: string;
  planName: string;
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  metadata?: {
    planId?: string;
    planName?: string;
    fileBasedChat?: boolean;
    usage?: any;
  };
}

export const PlanChat: React.FC<PlanChatProps> = ({ planId, planName, onClose }) => {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [planStatus, setPlanStatus] = useState<{
    isReady: boolean;
    isSupported: boolean;
    message: string;
  } | null>(null);
  const { currentProject } = useProject();

  // Check plan upload status
  useEffect(() => {
    const checkPlanStatus = async () => {
      try {
        const response = await apiClient.getPlanUploadStatus(planId);
        if (response.success) {
          setPlanStatus(response.data);
        }
      } catch (error) {
        console.error('Failed to check plan status:', error);
      }
    };

    checkPlanStatus();
  }, [planId]);

  // Load existing chat messages for this plan
  useEffect(() => {
    const loadPlanMessages = async () => {
      if (!currentProject) return;

      try {
        const response = await apiClient.getChatHistory(currentProject.id);
        if (response.success) {
          // Filter messages related to this plan
          const planMessages = response.data.messages
            .filter((msg: any) => {
              const metadata = typeof msg.metadata === 'string' 
                ? JSON.parse(msg.metadata) 
                : msg.metadata;
              return metadata?.planId === planId;
            })
            .map((msg: any) => ({
              ...msg,
              timestamp: new Date(msg.created_at),
              metadata: typeof msg.metadata === 'string' 
                ? JSON.parse(msg.metadata) 
                : msg.metadata
            }));
          
          setMessages(planMessages);
        }
      } catch (error) {
        console.error('Failed to load plan messages:', error);
      }
    };

    loadPlanMessages();
  }, [planId, currentProject]);

  const handleSendMessage = async () => {
    if (!message.trim() || isLoading) return;

    if (!planStatus?.isReady) {
      toast.error('Plan is not ready for AI chat yet. Please wait a moment and try again.');
      return;
    }

    const userMessage = message.trim();
    setMessage('');
    setIsLoading(true);

    // Add user message to UI immediately
    const newUserMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
      metadata: { planId, planName }
    };
    setMessages(prev => [...prev, newUserMessage]);

    try {
      const response = await apiClient.chatWithPlan(planId, userMessage);

      if (response.success) {
        const aiMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: response.data.message,
          timestamp: new Date(),
          metadata: {
            planId,
            planName,
            fileBasedChat: true,
            usage: response.data.usage
          }
        };
        setMessages(prev => [...prev, aiMessage]);
        toast.success('AI analyzed your plan!');
      } else {
        throw new Error(response.error?.message || 'Failed to send message');
      }
    } catch (error) {
      console.error('Chat error:', error);
      toast.error('Failed to get AI response. Please try again.');
      
      // Remove the user message from UI since it failed
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getStatusIcon = () => {
    if (!planStatus) return <Loader2 className="w-4 h-4 animate-spin" />;
    
    if (planStatus.isReady) {
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    } else if (planStatus.isSupported) {
      return <Clock className="w-4 h-4 text-yellow-500" />;
    } else {
      return <AlertTriangle className="w-4 h-4 text-red-500" />;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl h-[80vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-800">Chat about Plan</h2>
                <p className="text-sm text-slate-600">{planName}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm">
                {getStatusIcon()}
                <span className={`${
                  planStatus?.isReady 
                    ? 'text-green-600' 
                    : planStatus?.isSupported 
                      ? 'text-yellow-600' 
                      : 'text-red-600'
                }`}>
                  {planStatus?.message || 'Checking...'}
                </span>
              </div>
              <Button variant="ghost" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-600 mb-2">Start a conversation</h3>
              <p className="text-slate-500">
                Ask questions about this plan, request analysis, or get insights from AI.
              </p>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-2 max-w-2xl mx-auto">
                <button
                  onClick={() => setMessage("What type of building is shown in this plan?")}
                  className="p-3 text-left text-sm bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  📋 What type of building is this?
                </button>
                <button
                  onClick={() => setMessage("Can you identify and count the rooms in this plan?")}
                  className="p-3 text-left text-sm bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  🏠 Count the rooms
                </button>
                <button
                  onClick={() => setMessage("What are the approximate dimensions of this space?")}
                  className="p-3 text-left text-sm bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  📏 Measure dimensions
                </button>
                <button
                  onClick={() => setMessage("Are there any potential issues or improvements you can suggest?")}
                  className="p-3 text-left text-sm bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  💡 Suggest improvements
                </button>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-4 rounded-2xl ${
                    msg.role === 'user'
                      ? 'bg-blue-500 text-white'
                      : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  ) : (
                    <MarkdownRenderer 
                      content={msg.content} 
                      className="text-slate-800"
                    />
                  )}
                  {msg.metadata?.fileBasedChat && (
                    <div className="text-xs opacity-75 mt-2">
                      📄 File-based analysis
                    </div>
                  )}
                  <div className="text-xs opacity-75 mt-1">
                    {msg.timestamp.toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))
          )}
          
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-slate-100 p-4 rounded-2xl">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-slate-600">AI is analyzing the plan...</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-6 border-t border-slate-200">
          <div className="flex gap-3">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={`Ask questions about ${planName}...`}
              className="flex-1 p-3 border border-slate-300 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              disabled={isLoading || !planStatus?.isReady}
            />
            <Button
              onClick={handleSendMessage}
              disabled={!message.trim() || isLoading || !planStatus?.isReady}
              className="px-6"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MessageSquare className="w-4 h-4" />
              )}
            </Button>
          </div>
          
          {!planStatus?.isSupported && planStatus && (
            <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                <AlertTriangle className="w-4 h-4 inline mr-1" />
                This file type doesn't support AI chat. Supported formats: PDF, JPEG, PNG, WebP
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
