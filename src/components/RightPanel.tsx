
import { useState } from "react";
import { MessageSquare, BarChart3, Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatInterface } from "./ChatInterface";
import { TakeoffSummary } from "./TakeoffSummary";

interface RightPanelProps {
  onClose?: () => void;
  isMobile?: boolean;
}

export const RightPanel = ({ onClose, isMobile }: RightPanelProps) => {
  const [activeTab, setActiveTab] = useState<'chat' | 'summary'>('chat');

  return (
    <aside className="h-full bg-gradient-to-b from-white to-blue-50/30 flex flex-col overflow-hidden shadow-lg">
      {/* Mobile Header */}
      {isMobile && (
        <div className="flex items-center justify-between p-4 border-b border-blue-100 flex-shrink-0 bg-gradient-to-r from-blue-50/50 to-orange-50/30">
          <h2 className="font-semibold text-[#053d7b]">AI Assistant</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>
      )}
      
      <div className="p-4 border-b border-blue-100 flex-shrink-0 bg-gradient-to-r from-blue-50/30 to-orange-50/20">
        <div className="flex gap-2">
          <Button
            variant={activeTab === 'chat' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('chat')}
            className={`flex-1 transition-all ${
              activeTab === 'chat' 
                ? 'bg-gradient-to-r from-[#053d7b] to-[#074a8f] hover:from-[#042f5e] hover:to-[#053d7b] shadow-md' 
                : 'hover:bg-blue-50 text-slate-600 hover:text-[#053d7b]'
            }`}
          >
            <MessageSquare className="w-4 h-4 mr-2" />
            AI Chat
          </Button>
          <Button
            variant={activeTab === 'summary' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('summary')}
            className={`flex-1 transition-all ${
              activeTab === 'summary' 
                ? 'bg-gradient-to-r from-[#fdbd28] to-[#d9a100] hover:from-[#d9a100] hover:to-[#fdbd28] text-white shadow-md' 
                : 'hover:bg-orange-50 text-slate-600 hover:text-[#fdbd28]'
            }`}
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Summary
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {activeTab === 'chat' && <ChatInterface />}
        {activeTab === 'summary' && <TakeoffSummary />}
      </div>

      <div className="p-4 border-t border-blue-100 flex-shrink-0 bg-gradient-to-r from-green-50 to-emerald-50/50">
        <Button className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-lg hover:shadow-xl transition-all transform hover:scale-105">
          <Download className="w-4 h-4 mr-2" />
          Export to Excel
        </Button>
      </div>
    </aside>
  );
};
