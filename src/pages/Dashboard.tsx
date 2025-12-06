import { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { Canvas } from "@/components/Canvas";
import { RightPanel } from "@/components/RightPanel";
import { Header } from "@/components/Header";
import { FooterStats } from "@/components/FooterStats";
import { ProjectProvider } from "@/contexts/ProjectContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { useBackendStatus } from "@/hooks/useBackendStatus";
import { useDemoNotifications } from "@/hooks/useDemoNotifications";

const Dashboard = () => {
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(false);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(false);
  const isMobile = useIsMobile();
  
  // Initialize backend status monitoring and notifications
  useBackendStatus();
  useDemoNotifications();

  return (
    <ProjectProvider>
      <div className="h-screen bg-slate-100 flex flex-col relative overflow-hidden">
        <Header 
          onLeftSidebarToggle={() => setLeftSidebarOpen(!leftSidebarOpen)}
          onRightSidebarToggle={() => setRightSidebarOpen(!rightSidebarOpen)}
          leftSidebarOpen={leftSidebarOpen}
          rightSidebarOpen={rightSidebarOpen}
        />
        
        <div className="flex flex-1 overflow-hidden relative min-h-0">
          {/* Left Sidebar - Responsive with Better Spacing */}
          <div className={`
            ${isMobile 
              ? `fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out ${
                  leftSidebarOpen ? 'translate-x-0' : '-translate-x-full'
                }`
              : 'relative'
            }
            ${isMobile ? 'w-80' : 'w-80'}
            bg-white border-r border-slate-200 shadow-sm
          `}>
            <Sidebar onClose={() => setLeftSidebarOpen(false)} isMobile={isMobile} />
          </div>

          {/* Main Content - Improved Layout */}
          <main className="flex-1 flex flex-col min-w-0 relative bg-slate-50">
            <Canvas />
            <div className="hidden md:block">
              <FooterStats />
            </div>
          </main>

          {/* Right Panel - Responsive with Better Design */}
          <div className={`
            ${isMobile 
              ? `fixed inset-y-0 right-0 z-50 transform transition-transform duration-300 ease-in-out ${
                  rightSidebarOpen ? 'translate-x-0' : 'translate-x-full'
                }`
              : 'relative'
            }
            ${isMobile ? 'w-80' : 'w-80'}
            bg-white border-l border-slate-200 shadow-sm
          `}>
            <RightPanel onClose={() => setRightSidebarOpen(false)} isMobile={isMobile} />
          </div>
        </div>

        {/* Mobile Overlay */}
        {isMobile && (leftSidebarOpen || rightSidebarOpen) && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={() => {
              setLeftSidebarOpen(false);
              setRightSidebarOpen(false);
            }}
          />
        )}
      </div>
    </ProjectProvider>
  );
};

export default Dashboard;