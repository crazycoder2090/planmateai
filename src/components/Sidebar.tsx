import { useState } from "react";
import { FolderOpen, FileText, Package, Plus, ChevronRight, ChevronDown, Loader2, X, Trash2, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProject } from "@/contexts/ProjectContext";
import { MaterialManager } from "./MaterialManager";
import { FileUpload } from "./FileUpload";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface SidebarProps {
  onClose?: () => void;
  isMobile?: boolean;
}

export const Sidebar = ({ onClose, isMobile }: SidebarProps) => {
  const { currentProject, selectedPlan, setSelectedPlan, deletePlan, isProjectLoading } = useProject();
  const [activeTab, setActiveTab] = useState<'plans' | 'materials'>('plans');
  const [plansExpanded, setPlansExpanded] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [planToDelete, setPlanToDelete] = useState<string | null>(null);

  const handleDeletePlan = async (planId: string, planName: string) => {
    await deletePlan(planId);
    setPlanToDelete(null);
  };

  return (
    <TooltipProvider>
      <aside className="h-full bg-gradient-to-b from-white to-blue-50/30 flex flex-col overflow-hidden shadow-lg">
      {/* Mobile Header */}
      {isMobile && (
        <div className="flex items-center justify-between p-4 border-b border-blue-100 flex-shrink-0 bg-gradient-to-r from-blue-50/50 to-orange-50/30">
          <h2 className="font-semibold text-[#053d7b]">Project Workspace</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>
      )}
      
      <div className="p-6 border-b border-slate-200 flex-shrink-0 bg-gradient-to-r from-slate-50 to-blue-50">
        <div className="flex gap-2">
          <Button
            variant={activeTab === 'plans' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('plans')}
            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
              activeTab === 'plans' 
                ? 'bg-blue-600 text-white shadow-md hover:bg-blue-700' 
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4 mr-2" />
            Plans
          </Button>
          <Button
            variant={activeTab === 'materials' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('materials')}
            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
              activeTab === 'materials' 
                ? 'bg-amber-500 text-white shadow-md hover:bg-amber-600' 
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
            }`}
          >
            <Package className="w-4 h-4 mr-2" />
            Materials
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        {activeTab === 'plans' && (
          <div className="flex-1 overflow-hidden flex flex-col">
            <div className="p-6 flex-shrink-0">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setPlansExpanded(!plansExpanded)}
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    {plansExpanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-600" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-600" />
                    )}
                  </button>
                  <FolderOpen className="w-5 h-5 text-slate-600" />
                  <span className="font-semibold text-slate-800">Project Plans</span>
                </div>
                <Button 
                  size="sm" 
                  variant="ghost"
                  onClick={() => setShowUpload(true)}
                  disabled={!currentProject}
                  title={!currentProject ? "Create or select a project first" : "Upload new plan"}
                  className="p-2 hover:bg-blue-100 hover:text-blue-600 rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {plansExpanded && (
              <div className="flex-1 overflow-y-auto px-6 pb-6 custom-scrollbar">
                <div className="space-y-3">
                  {isProjectLoading ? (
                    <div className="text-center py-8">
                      <Loader2 className="w-8 h-8 mx-auto mb-3 text-slate-400 animate-spin" />
                      <p className="text-sm text-slate-500">Loading plans...</p>
                    </div>
                  ) : !currentProject || currentProject.plans.length === 0 ? (
                    <div className="text-center py-8 text-slate-500">
                      <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <FileText className="w-8 h-8 text-slate-400" />
                      </div>
                      <p className="text-sm font-medium text-slate-700 mb-2">No plans uploaded yet</p>
                      <p className="text-xs text-slate-500 mb-6">Upload your first plan to get started</p>
                      <Button
                        size="sm"
                        onClick={() => setShowUpload(true)}
                        disabled={!currentProject}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm hover:shadow-md transition-all"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Upload Plan
                      </Button>
                    </div>
                  ) : (
                    currentProject.plans.map((plan) => (
                      <div
                        key={plan.id}
                        className={`w-full p-3 rounded-lg border-2 transition-all hover:shadow-md ${
                          selectedPlan?.id === plan.id
                            ? 'border-[#053d7b] bg-gradient-to-r from-[#053d7b]/10 to-[#fdbd28]/5 shadow-md ring-1 ring-[#053d7b]/20'
                            : 'border-slate-200 hover:border-[#053d7b]/30 hover:bg-blue-50/30'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            onClick={() => setSelectedPlan(plan)}
                            className="flex items-center gap-3 flex-1 min-w-0 text-left"
                          >
                            {plan.thumbnailUrl ? (
                              <img 
                                src={plan.thumbnailUrl}
                                alt={plan.name}
                                className="w-12 h-12 object-cover rounded border flex-shrink-0"
                                onError={(e) => {
                                  // Fallback to file icon if thumbnail fails to load
                                  (e.target as HTMLImageElement).style.display = 'none';
                                }}
                              />
                            ) : (
                              <div className="w-12 h-12 bg-slate-100 rounded flex items-center justify-center flex-shrink-0">
                                <FileText className="w-6 h-6 text-slate-400" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <p className="font-medium text-slate-800 truncate cursor-default">{plan.name}</p>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="max-w-xs">
                                  <p className="text-sm">{plan.name}</p>
                                </TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <p className="text-xs text-slate-500 truncate cursor-default">
                                    {plan.detectedElements?.length || 0} elements detected
                                  </p>
                                </TooltipTrigger>
                                <TooltipContent side="top">
                                  <p className="text-sm">{plan.detectedElements?.length || 0} elements detected</p>
                                </TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <p className="text-xs text-slate-400 truncate cursor-default">
                                    {plan.file_type} • {Math.round((plan.file_size || 0) / 1024)}KB
                                  </p>
                                </TooltipTrigger>
                                <TooltipContent side="top">
                                  <p className="text-sm">
                                    File Type: {plan.file_type}<br/>
                                    File Size: {Math.round((plan.file_size || 0) / 1024)}KB
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          </button>
                          
                          {/* Always visible menu button */}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 hover:bg-slate-200 transition-colors flex-shrink-0"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MoreVertical className="w-4 h-4 text-slate-500" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPlanToDelete(plan.id);
                                }}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Delete Plan
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'materials' && (
          <div className="flex-1 overflow-hidden">
            <MaterialManager />
          </div>
        )}
      </div>
      
      {/* File Upload Modal */}
      {showUpload && (
        <FileUpload onClose={() => setShowUpload(false)} />
      )}
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!planToDelete} onOpenChange={() => setPlanToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Plan</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this plan? This action cannot be undone and will permanently remove the plan and all its associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (planToDelete) {
                  const plan = currentProject?.plans.find(p => p.id === planToDelete);
                  if (plan) {
                    handleDeletePlan(planToDelete, plan.name);
                  }
                }
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete Plan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </aside>
  </TooltipProvider>
  );
};
