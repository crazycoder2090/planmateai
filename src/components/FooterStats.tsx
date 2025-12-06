import { Clock, CheckCircle, DollarSign, Package, FileText } from "lucide-react";
import { useProject } from "@/contexts/ProjectContext";
import { formatCurrency } from "@/utils/apiHelpers";

export const FooterStats = () => {
  const { currentProject, selectedPlan, calculateTotalCost } = useProject();
  
  const totalElements = selectedPlan?.detectedElements?.length || 0;
  const totalPlans = currentProject?.plans.length || 0;
  const totalMaterials = currentProject?.materials.length || 0;
  const totalCost = calculateTotalCost();

  return (
    <footer className="bg-white/95 backdrop-blur-sm border-t border-blue-100 px-6 py-3 flex-shrink-0 h-16 flex items-center shadow-sm">
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-blue-50 to-blue-100/50 rounded-lg">
            <FileText className="w-4 h-4 text-[#053d7b]" />
            <span className="text-sm font-medium text-[#053d7b]">
              {totalPlans} plan{totalPlans !== 1 ? 's' : ''}
            </span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-[#053d7b]/10 to-[#053d7b]/20 rounded-lg">
            <CheckCircle className="w-4 h-4 text-[#053d7b]" />
            <span className="text-sm font-medium text-[#053d7b]">
              {totalElements} element{totalElements !== 1 ? 's' : ''} detected
            </span>
          </div>
          
          <div className="flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-[#053d7b]/10 to-[#053d7b]/20 rounded-lg">
            <Package className="w-4 h-4 text-[#053d7b]" />
            <span className="text-sm font-medium text-[#053d7b]">
              {totalMaterials} material{totalMaterials !== 1 ? 's' : ''} tracked
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#053d7b]/10 to-[#fdbd28]/10 rounded-lg ring-1 ring-[#053d7b]/20">
          <DollarSign className="w-4 h-4 text-[#053d7b]" />
          <span className="text-sm font-bold text-[#053d7b]">
            Total: {formatCurrency(totalCost)}
          </span>
        </div>
      </div>
    </footer>
  );
};
