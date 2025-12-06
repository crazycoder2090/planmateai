import { BarChart3, DollarSign, Ruler, Package, FileText, Download, Loader2 } from "lucide-react";
import { useProject } from "@/contexts/ProjectContext";
import { formatCurrency } from "@/utils/apiHelpers";
import { Button } from "@/components/ui/button";

export const TakeoffSummary = () => {
  const { currentProject, selectedPlan, calculateTotalCost, isProjectLoading } = useProject();

  const materials = currentProject?.materials || [];
  const totalMaterialCost = calculateTotalCost();
  const plans = currentProject?.plans || [];
  
  // Calculate summary from detected elements
  const detectedElements = selectedPlan?.detectedElements || [];
  const elementCounts = detectedElements.reduce((acc, element) => {
    acc[element.element_type] = (acc[element.element_type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Calculate total area from room elements
  const totalArea = detectedElements
    .filter(el => el.element_type === 'room')
    .reduce((sum, room) => sum + (room.measurements.area || 0), 0);

  // Calculate wall length
  const wallLength = detectedElements
    .filter(el => el.element_type === 'wall')
    .reduce((sum, wall) => sum + (wall.measurements.length || 0), 0);

  const summaryItems = [
    {
      label: "Total Area",
      value: totalArea > 0 ? `${Math.round(totalArea).toLocaleString()} SF` : "Not calculated",
      icon: Ruler,
      color: "text-blue-500"
    },
    {
      label: "Wall Length",
      value: wallLength > 0 ? `${Math.round(wallLength)} LF` : "Not calculated",
      icon: BarChart3,
      color: "text-green-500"
    },
    {
      label: "Doors",
      value: (elementCounts.door || 0).toString(),
      icon: Package,
      color: "text-orange-500"
    },
    {
      label: "Windows",
      value: (elementCounts.window || 0).toString(),
      icon: Package,
      color: "text-purple-500"
    }
  ];

  // Group materials by category for better display
  const materialsByCategory = materials.reduce((acc, material) => {
    if (!acc[material.category]) {
      acc[material.category] = [];
    }
    acc[material.category].push(material);
    return acc;
  }, {} as Record<string, typeof materials>);

  const handleExportReport = () => {
    // Create a simple CSV export
    if (materials.length === 0) {
      alert('No materials to export');
      return;
    }

    const csvHeaders = ['Name', 'Category', 'Quantity', 'Unit', 'Unit Cost', 'Total Cost'];
    const csvRows = materials.map(m => [
      m.name,
      m.category,
      m.quantity,
      m.unit,
      m.unitCost,
      m.quantity * m.unitCost
    ]);

    const csvContent = [csvHeaders, ...csvRows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentProject?.name || 'project'}-materials.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (isProjectLoading) {
    return (
      <div className="p-4">
        <div className="text-center py-8">
          <Loader2 className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading summary...</p>
        </div>
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="p-4">
        <div className="text-center py-8 text-slate-500">
          <BarChart3 className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p className="text-sm">Select a project to view summary</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6">
      {/* Project Overview */}
      <div>
        <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Project Overview
        </h3>
        <div className="bg-slate-50 rounded-lg p-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-slate-600">Plans:</span>
              <span className="ml-2 font-medium">{plans.length}</span>
            </div>
            <div>
              <span className="text-slate-600">Materials:</span>
              <span className="ml-2 font-medium">{materials.length}</span>
            </div>
            <div>
              <span className="text-slate-600">Elements:</span>
              <span className="ml-2 font-medium">{detectedElements.length}</span>
            </div>
            <div>
              <span className="text-slate-600">Categories:</span>
              <span className="ml-2 font-medium">{Object.keys(materialsByCategory).length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Takeoff Summary */}
      <div>
        <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5" />
          Takeoff Summary
        </h3>

        {!selectedPlan ? (
          <div className="text-center py-6 text-slate-500">
            <BarChart3 className="w-10 h-10 mx-auto mb-3 text-slate-300" />
            <p className="text-sm">Select a plan to view takeoff details</p>
          </div>
        ) : detectedElements.length === 0 ? (
          <div className="text-center py-6 text-slate-500">
            <Package className="w-10 h-10 mx-auto mb-3 text-slate-300" />
            <p className="text-sm">No elements detected yet</p>
            <p className="text-xs mt-1">Run AI analysis to detect elements</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {summaryItems.map((item) => (
              <div key={item.label} className="bg-slate-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <item.icon className={`w-4 h-4 ${item.color}`} />
                  <span className="text-xs font-medium text-slate-600">
                    {item.label}
                  </span>
                </div>
                <div className="text-lg font-bold text-slate-800">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cost Summary */}
      <div>
        <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <DollarSign className="w-5 h-5" />
          Cost Summary
        </h3>

        <div className="space-y-3">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="text-sm text-green-700 mb-1">Total Materials</div>
            <div className="text-2xl font-bold text-green-800">
              {formatCurrency(totalMaterialCost)}
            </div>
            <div className="text-xs text-green-600 mt-1">
              {materials.length} item{materials.length !== 1 ? 's' : ''} across {Object.keys(materialsByCategory).length} categor{Object.keys(materialsByCategory).length !== 1 ? 'ies' : 'y'}
            </div>
          </div>

          {materials.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-slate-700">Cost Breakdown by Category</h4>
              {Object.entries(materialsByCategory)
                .map(([category, categoryMaterials]) => {
                  const categoryTotal = categoryMaterials.reduce(
                    (sum, m) => sum + (m.quantity * m.unitCost), 0
                  );
                  return { category, total: categoryTotal, count: categoryMaterials.length };
                })
                .sort((a, b) => b.total - a.total)
                .slice(0, 5)
                .map(({ category, total, count }) => (
                  <div key={category} className="flex justify-between items-center py-2 border-b border-slate-100 last:border-b-0">
                    <div>
                      <div className="text-sm font-medium text-slate-800">
                        {category}
                      </div>
                      <div className="text-xs text-slate-500">
                        {count} item{count !== 1 ? 's' : ''}
                      </div>
                    </div>
                    <div className="text-sm font-medium text-slate-800">
                      {formatCurrency(total)}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="font-semibold text-slate-800 mb-4">Quick Actions</h3>
        <div className="space-y-2">
          <Button
            variant="outline"
            className="w-full justify-start h-auto p-3"
            onClick={handleExportReport}
            disabled={materials.length === 0}
          >
            <div className="flex items-center gap-3">
              <Download className="w-4 h-4 text-green-600" />
              <div className="text-left">
                <div className="text-sm font-medium text-slate-800">
                  Export Materials
                </div>
                <div className="text-xs text-slate-600">
                  Download CSV with all materials
                </div>
              </div>
            </div>
          </Button>
          
          <Button
            variant="outline"
            className="w-full justify-start h-auto p-3"
            disabled={!selectedPlan || detectedElements.length === 0}
          >
            <div className="flex items-center gap-3">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              <div className="text-left">
                <div className="text-sm font-medium text-slate-800">
                  Detailed Takeoff
                </div>
                <div className="text-xs text-slate-600">
                  View element-by-element breakdown
                </div>
              </div>
            </div>
          </Button>
          
          <Button
            variant="outline"
            className="w-full justify-start h-auto p-3"
            disabled={materials.length === 0}
          >
            <div className="flex items-center gap-3">
              <Package className="w-4 h-4 text-purple-600" />
              <div className="text-left">
                <div className="text-sm font-medium text-slate-800">
                  Material Report
                </div>
                <div className="text-xs text-slate-600">
                  Generate comprehensive report
                </div>
              </div>
            </div>
          </Button>
        </div>
      </div>
    </div>
  );
};
