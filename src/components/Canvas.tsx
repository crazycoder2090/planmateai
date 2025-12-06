import { useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProject } from "@/contexts/ProjectContext";
import { FileUpload } from "./FileUpload";
import { ProfessionalTakeoffSystem } from "./measurement/ProfessionalTakeoffSystem";
import { PlanChat } from "./PlanChat";

export const Canvas = () => {
  const { selectedPlan, currentProject } = useProject();
  const [showUpload, setShowUpload] = useState(false);
  const [showPlanChat, setShowPlanChat] = useState(false);

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden">
      {/* Main Content */}
      {selectedPlan && currentProject ? (
        // Use the new Professional Takeoff System
        <div className="flex-1 overflow-hidden">
          <ProfessionalTakeoffSystem plan={selectedPlan} />
        </div>
      ) : (
        // Welcome screen - Improved Design
        <div className="flex items-center justify-center flex-1 p-8 overflow-y-auto">
          <div className="text-center max-w-2xl mx-auto">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-3xl flex items-center justify-center mb-8 mx-auto shadow-lg">
              <Upload className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-4">
              Ready for AI-Powered Analysis
            </h3>
            <p className="text-lg text-slate-600 mb-8 leading-relaxed">
              Upload your construction plans and let AI automatically detect materials, calculate quantities, and estimate costs.
            </p>
            <Button
              onClick={() => setShowUpload(true)}
              size="lg"
              className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-lg hover:shadow-xl transition-all transform hover:scale-105 text-lg font-medium"
              disabled={!currentProject}
            >
              <Upload className="w-5 h-5 mr-3" />
              Upload Your First Plan
            </Button>
            {!currentProject && (
              <div className="mt-6 p-4 bg-orange-50 rounded-xl border border-orange-200">
                <p className="text-sm text-orange-700 font-medium">
                  Create or select a project to get started
                </p>
              </div>
            )}
              
            {/* Key Features - Simplified */}
            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 hover:border-blue-300 transition-all group">
                <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <svg className="w-6 h-6 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 12l2 2 4-4"/>
                    <path d="M21 12c-1 0-3-1-3-3s2-3 3-3 3 1 3 3-2 3-3 3"/>
                    <path d="M3 12c1 0 3-1 3-3s-2-3-3-3-3 1-3 3 2 3 3 3"/>
                  </svg>
                </div>
                <h4 className="font-semibold text-slate-800 mb-2">AI Analysis</h4>
                <p className="text-slate-600 text-sm leading-relaxed">Automatically detect materials and calculate quantities from your plans</p>
              </div>
              
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 hover:border-amber-300 transition-all group">
                <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <svg className="w-6 h-6 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
                    <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
                    <path d="M9 14l2 2 4-4"/>
                  </svg>
                </div>
                <h4 className="font-semibold text-slate-800 mb-2">Material Tracking</h4>
                <p className="text-slate-600 text-sm leading-relaxed">Organize materials by category with cost tracking and calculations</p>
              </div>
              
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 hover:border-green-300 transition-all group">
                <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <svg className="w-6 h-6 text-green-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    <path d="M13 8H7"/>
                    <path d="M17 12H7"/>
                  </svg>
                </div>
                <h4 className="font-semibold text-slate-800 mb-2">AI Assistant</h4>
                <p className="text-slate-600 text-sm leading-relaxed">Chat with AI about your project for instant insights and recommendations</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* File Upload Modal */}
      {showUpload && (
        <FileUpload onClose={() => setShowUpload(false)} />
      )}
      
      {/* Plan Chat Modal */}
      {showPlanChat && selectedPlan && (
        <PlanChat 
          planId={selectedPlan.id}
          planName={selectedPlan.name}
          onClose={() => setShowPlanChat(false)}
        />
      )}
    </div>
  );
};
