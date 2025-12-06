import { useState } from "react";
import { Plus, Edit, Trash2, Package, DollarSign, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProject } from "@/contexts/ProjectContext";
import { MaterialForm } from "./MaterialForm";
import { formatCurrency } from "@/utils/apiHelpers";
import { toast } from 'sonner';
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

export const MaterialManager = () => {
  const { 
    currentProject, 
    addMaterial, 
    updateMaterial, 
    deleteMaterial, 
    clearAllMaterials,
    clearAllMaterialsUIOnly,
    isMaterialsLoading,
    isProjectLoading,
    refreshCurrentProject 
  } = useProject();
  
  const [showForm, setShowForm] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<string | null>(null);
  const [materialToDelete, setMaterialToDelete] = useState<{ id: string; name: string } | null>(null);
  const [isClearAllConfirmOpen, setIsClearAllConfirmOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const materials = currentProject?.materials || [];
  const categories = [...new Set(materials.map(m => m.category))];

  // DEBUG: Log materials state
  console.log('📋 MaterialManager - currentProject:', currentProject?.id);
  console.log('📋 MaterialManager - materials count:', materials.length);
  console.log('📋 MaterialManager - materials:', materials);
  console.log('📋 MaterialManager - categories:', categories);

  const totalValue = materials.reduce((sum, material) => 
    sum + (material.quantity * material.unitCost), 0
  );

  const handleSaveMaterial = async (material: any) => {
    try {
      if (editingMaterial) {
        await updateMaterial(editingMaterial, material);
        toast.success('Material updated successfully!');
      } else {
        await addMaterial(material);
        toast.success('Material added successfully!');
      }
      setShowForm(false);
      setEditingMaterial(null);
    } catch (error) {
      console.error('Failed to save material:', error);
      toast.error('Failed to save material. Please try again.');
    }
  };

  const handleClearAllMaterials = async () => {
    console.log('🔄 MaterialManager - handleClearAllMaterials called');
    console.log('🔄 MaterialManager - current materials count:', materials.length);
    console.log('🔄 MaterialManager - currentProject:', currentProject?.id);
    console.log('🔄 MaterialManager - clearAllMaterials function available:', typeof clearAllMaterials);
    
    if (!currentProject) {
      console.error('❌ MaterialManager - No current project');
      toast.error('No project selected');
      setIsClearAllConfirmOpen(false);
      return;
    }
    
    if (materials.length === 0) {
      console.log('ℹ️ MaterialManager - No materials to clear');
      toast.info('No materials to clear');
      setIsClearAllConfirmOpen(false);
      return;
    }
    
    try {
      console.log('🔄 MaterialManager - calling clearAllMaterials...');
      await clearAllMaterials();
      console.log('✅ MaterialManager - clearAllMaterials completed');
      setIsClearAllConfirmOpen(false);
      // Note: Don't show success toast here since clearAllMaterials already handles it
    } catch (error: any) {
      console.error('❌ MaterialManager - Error in handleClearAllMaterials:', {
        error: error.message || error,
        stack: error.stack,
        type: typeof error
      });
      setIsClearAllConfirmOpen(false);
      // Don't show additional error toast since clearAllMaterials already handles it
    }
  };

  const handleDeleteMaterial = async (materialId: string, materialName: string) => {
    try {
      await deleteMaterial(materialId);
      setMaterialToDelete(null);
      toast.success(`"${materialName}" deleted successfully!`);
    } catch (error) {
      console.error('Failed to delete material:', error);
      toast.error('Failed to delete material. Please try again.');
    }
  };

  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      await refreshCurrentProject();
      toast.success('Materials refreshed successfully!');
    } catch (error) {
      console.error('Failed to refresh materials:', error);
      toast.error('Failed to refresh materials.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const addTestMaterial = async () => {
    try {
      const testMaterial = {
        name: `Test Material ${Date.now()}`,
        category: 'Testing',
        quantity: 1,
        unit: 'EA',
        unitCost: 10.00,
        phase: 'Test',
        supplier: '',
        notes: 'Test material to verify system functionality'
      };

      await addMaterial(testMaterial);
      toast.success('Test material added successfully!');
    } catch (error) {
      console.error('Failed to add test material:', error);
      toast.error('Failed to add test material.');
    }
  };

  if (isProjectLoading) {
    return (
      <div className="p-4">
        <div className="text-center py-8">
          <Loader2 className="w-8 h-8 mx-auto mb-3 text-slate-400 animate-spin" />
          <p className="text-sm text-slate-500">Loading materials...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="p-4 flex-shrink-0">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-slate-600" />
            <span className="font-medium text-slate-800">Materials</span>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              size="sm" 
              onClick={() => setShowForm(true)}
              className="bg-green-500 hover:bg-green-600"
              disabled={isMaterialsLoading}
            >
              {isMaterialsLoading ? (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              ) : (
                <Plus className="w-4 h-4 mr-1" />
              )}
              Add
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsClearAllConfirmOpen(true)}
              disabled={isMaterialsLoading || materials.length === 0}
              className="text-red-600 border-red-300 hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Clear All
            </Button>
            {/* Temporary debug button */}
            {clearAllMaterialsUIOnly && materials.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={clearAllMaterialsUIOnly}
                disabled={isMaterialsLoading}
                className="text-orange-600 border-orange-300 hover:bg-orange-50"
                title="Test: Clear from UI only (no API call)"
              >
                <RefreshCw className="w-4 h-4 mr-1" />
                Test Clear
              </Button>
            )}
          </div>
        </div>

        <div className="mb-4 p-3 bg-slate-50 rounded-lg">
          <div className="flex items-center gap-2 text-sm text-slate-600 mb-1">
            <DollarSign className="w-4 h-4" />
            Total Material Value
          </div>
          <div className="text-xl font-bold text-slate-800">
            {formatCurrency(totalValue)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {materials.length} material{materials.length !== 1 ? 's' : ''} across {categories.length} categor{categories.length !== 1 ? 'ies' : 'y'}
          </div>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto px-4 pb-4 custom-scrollbar">
        {categories.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <Package className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-medium">No materials added yet</p>
            <p className="text-xs mt-1">Add materials to track costs and quantities</p>
            <div className="mt-4 space-y-2">
              <p className="text-xs text-slate-400">You can:</p>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => setShowForm(true)}
                className="text-green-600 border-green-300"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Manually
              </Button>
              <span className="text-xs text-slate-400 mx-2">or</span>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={addTestMaterial}
                className="text-blue-600 border-blue-300"
                disabled={isMaterialsLoading}
              >
                <Package className="w-4 h-4 mr-1" />
                Add Test Material
              </Button>
            </div>
            <p className="text-xs text-slate-400 mt-4">
              Or use "Advanced AI Takeoff" in the main canvas to automatically detect materials from your plans
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {categories.map(category => {
              const categoryMaterials = materials.filter(m => m.category === category);
              const categoryTotal = categoryMaterials.reduce((sum, m) => sum + (m.quantity * m.unitCost), 0);
            
              return (
                <div key={category} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-slate-700 flex items-center gap-2">
                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                      {category}
                    </h3>
                    <div className="text-sm font-medium text-slate-600">
                      {formatCurrency(categoryTotal)}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    {categoryMaterials.map(material => (
                      <div
                        key={material.id}
                        className="p-3 bg-white border border-slate-200 rounded-lg hover:shadow-sm transition-shadow"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-slate-800">{material.name}</h4>
                            <div className="text-sm text-slate-500 mt-1">
                              {material.quantity} {material.unit} × {formatCurrency(material.unitCost)}
                            </div>
                            {material.phase && (
                              <div className="text-xs text-slate-400 mt-1">
                                Phase: {material.phase}
                              </div>
                            )}
                            {material.notes && (
                              <div className="text-xs text-slate-400 mt-1 line-clamp-2">
                                {material.notes}
                              </div>
                            )}
                            <div className="text-sm font-medium text-green-600 mt-1">
                              Total: {formatCurrency(material.quantity * material.unitCost)}
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingMaterial(material.id)}
                              disabled={isMaterialsLoading}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setMaterialToDelete({ id: material.id, name: material.name })}
                              className="text-red-500 hover:text-red-700"
                              disabled={isMaterialsLoading}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {(showForm || editingMaterial) && (
        <MaterialForm
          material={editingMaterial ? materials.find(m => m.id === editingMaterial) : undefined}
          onSave={handleSaveMaterial}
          onCancel={() => {
            setShowForm(false);
            setEditingMaterial(null);
          }}
          isLoading={isMaterialsLoading}
        />
      )}
      
      <AlertDialog open={isClearAllConfirmOpen} onOpenChange={setIsClearAllConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete all
              {materials.length > 0 && ` ${materials.length}`} materials from this project.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleClearAllMaterials}
              className="bg-red-600 hover:bg-red-700"
              disabled={isMaterialsLoading}
            >
              {isMaterialsLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Yes, clear all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!materialToDelete} onOpenChange={() => setMaterialToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Material</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{materialToDelete?.name}"? This action cannot be undone and will permanently remove this material from your project.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (materialToDelete) {
                  handleDeleteMaterial(materialToDelete.id, materialToDelete.name);
                }
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete Material
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};