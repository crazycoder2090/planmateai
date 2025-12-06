import { useState } from "react";
import { Search, User, LogOut, Settings, ChevronDown, FolderOpen, Plus, Menu, MessageSquare, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useProject } from "@/contexts/ProjectContext";
import { useAuth } from "@/contexts/AuthContext";
import { ProjectSelector } from "@/components/ProjectSelector";
import { NotificationDropdown } from "@/components/NotificationDropdown";
import { useIsMobile } from "@/hooks/use-mobile";
import { useNavigate } from "react-router-dom";

interface HeaderProps {
  onLeftSidebarToggle?: () => void;
  onRightSidebarToggle?: () => void;
  leftSidebarOpen?: boolean;
  rightSidebarOpen?: boolean;
}

export const Header = ({ 
  onLeftSidebarToggle, 
  onRightSidebarToggle, 
  leftSidebarOpen, 
  rightSidebarOpen 
}: HeaderProps = {}) => {
  const { currentProject, projects, selectProject } = useProject();
  const { user, logout } = useAuth();
  const [showProjectSelector, setShowProjectSelector] = useState(false);
  const isMobile = useIsMobile();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
  };

  const truncateProjectName = (name: string, maxLength: number = 25) => {
    return name.length > maxLength ? name.substring(0, maxLength) + '...' : name;
  };

  return (
    <>
      <header className="bg-white/95 backdrop-blur-sm border-b border-blue-100 px-4 sm:px-6 py-4 flex items-center justify-between flex-shrink-0 h-16 shadow-sm">
        <div className="flex items-center gap-6">
          {/* Mobile Menu Buttons */}
          {isMobile && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onLeftSidebarToggle}
              className="p-2"
            >
              <FileText className="w-5 h-5 text-slate-600" />
            </Button>
          )}
          
          {/* Logo and Branding - Grouped for Better Hierarchy */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-10 h-10 flex items-center justify-center bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
              <img 
                src="/logo.png" 
                alt="PlanMate AI Logo" 
                className="w-6 h-6 object-contain"
              />
            </div>
            <h1 className="text-xl font-bold text-slate-800 hover:text-blue-600 transition-colors">
              <span className="text-blue-600">PlanMate</span>
              <span className="text-amber-500 ml-1">AI</span>
            </h1>
          </div>
          
          {/* Project Selector - Simplified Design */}
          {!isMobile && (
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2 px-4 py-2 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors">
                    <FolderOpen className="w-4 h-4 text-slate-600" />
                    <span className="text-sm font-medium text-slate-700 truncate">
                      {currentProject ? truncateProjectName(currentProject.name) : 'Select Project'}
                    </span>
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  </Button>
                </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                <div className="px-3 py-2 border-b">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                    Projects
                  </p>
                </div>
                
                {projects.slice(0, 5).map((project) => (
                  <DropdownMenuItem
                    key={project.id}
                    onClick={() => selectProject(project.id)}
                    className={`cursor-pointer hover:bg-blue-50 transition-colors ${
                      currentProject?.id === project.id ? 'bg-gradient-to-r from-[#053d7b]/10 to-[#fdbd28]/5 border-l-2 border-[#053d7b]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 w-full">
                      <div className={`w-2 h-2 rounded-full ${
                        currentProject?.id === project.id ? 'bg-gradient-to-r from-[#053d7b] to-[#fdbd28]' : 'bg-slate-300'
                      }`} />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">
                          {project.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {project.plans.length} plans • {project.materials.length} materials
                        </div>
                      </div>
                    </div>
                  </DropdownMenuItem>
                ))}
                
                {projects.length > 5 && (
                  <DropdownMenuItem
                    onClick={() => setShowProjectSelector(true)}
                    className="cursor-pointer text-slate-600"
                  >
                    <span className="text-sm">View all projects ({projects.length})</span>
                  </DropdownMenuItem>
                )}
                
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => setShowProjectSelector(true)}
                  className="cursor-pointer"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  <span className="text-sm">New Project</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            </div>
          )}
          
          {/* Backend status indicator removed - now part of notifications */}
        </div>

        <div className="flex items-center gap-4">
          {/* Search - Simplified */}
          {!isMobile && (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search..."
                className="pl-10 pr-4 py-2 bg-slate-50 border-0 rounded-lg text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 w-64 transition-all"
              />
            </div>
          )}
          
          {/* Notifications - Simplified */}
          <button className="p-2 hover:bg-slate-100 rounded-lg transition-colors relative">
            <NotificationDropdown />
          </button>
          
          {/* Mobile Chat Button */}
          {isMobile && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onRightSidebarToggle}
              className="p-2"
            >
              <MessageSquare className="w-5 h-5 text-slate-600" />
            </Button>
          )}
          
          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-[#053d7b]/10 to-[#fdbd28]/10 rounded-full flex items-center justify-center ring-2 ring-[#053d7b]/20">
                  <User className="w-4 h-4 text-[#053d7b]" />
                </div>
                <span className="text-sm font-medium text-slate-700 hidden md:block">
                  {user?.name}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-3 py-2">
                <p className="text-sm font-medium">{user?.name}</p>
                <p className="text-xs text-slate-500">{user?.email}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/settings')}>
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Project Selector Modal */}
      {showProjectSelector && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <ProjectSelector onClose={() => setShowProjectSelector(false)} />
          </div>
        </div>
      )}
    </>
  );
};
