import React, { useState, useCallback } from 'react';
import { 
  Zap, Calculator, Save, Download, ZoomIn, ZoomOut, TestTube, RefreshCw, ChevronDown, Settings
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from '@/components/ui/button';
import { useProject } from '@/contexts/ProjectContext';
import { Plan } from '@/contexts/ProjectContext';
import { toast } from 'sonner';
import { EnhancedPlanViewer } from '../EnhancedPlanViewer';
import { apiClient } from '@/services/api';
import {
  AlertDialog,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// Material and Element Categories
export const ELEMENT_CATEGORIES = {
  structural: { color: '#ef4444', label: 'Structural' },
  architectural: { color: '#3b82f6', label: 'Architectural' },
  mechanical: { color: '#10b981', label: 'Mechanical' },
  electrical: { color: '#f59e0b', label: 'Electrical' },
  plumbing: { color: '#8b5cf6', label: 'Plumbing' },
  finishes: { color: '#ec4899', label: 'Finishes' },
  walls: { label: 'Walls', color: 'rgba(255, 159, 64, 0.7)' },
};

export interface MeasurementElement {
  id: string;
  type: string;
  category: keyof typeof ELEMENT_CATEGORIES | 'manual';
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  measurements: {
    length?: number;
    width?: number;
    height?: number;
    area?: number;
    volume?: number;
    perimeter?: number;
    thickness?: number;
  };
  confidence: number;
  properties: {
    material?: string;
    finish?: string;
    structural?: boolean;
    loadBearing?: boolean;
    paintType?: string;
    exclude?: boolean;
  };
  style: {
    strokeColor: string;
    fillColor: string;
    strokeWidth: number;
    opacity: number;
  };
  timestamp: Date;
}

export interface CustomSpecifications {
  wallHeight: number;
  bulkheadSize: number;
  ceilingHeight: number;
  floorThickness: number;
  wallThickness: number;
  doorHeight: number;
  windowSillHeight: number;
  paintCoverage: number; // SF per gallon
  excludeAreas: string[]; // Areas to exclude from calculations
  materialWaste: number; // Percentage waste factor
  defaultUnit: 'ft' | 'in' | 'm' | 'cm';
}

interface ProfessionalTakeoffSystemProps {
  plan: Plan;
}

// Helper to find the root cause of an error
const getErrorMessage = (error: any): string => {
  if (error?.response?.data?.error?.message) {
    return error.response.data.error.message;
  }
  if (error?.message) {
    return error.message;
  }
  return 'An unknown error occurred';
};

export const ProfessionalTakeoffSystem: React.FC<ProfessionalTakeoffSystemProps> = ({ plan }) => {
  const { 
    analyzePlan, 
    isDetecting, 
    currentProject, 
    addMaterial, 
    addMaterialsBulk,
    deleteMaterial,
    updateMaterial,
    refreshCurrentProject,
    isMaterialsLoading 
  } = useProject();
  
  // Core State
  const [zoom, setZoom] = useState(100);
  const [aiAnalysisResults, setAiAnalysisResults] = useState<MeasurementElement[]>([]);
  const [showMaterialsPanel, setShowMaterialsPanel] = useState(false);
  const [isAddingMaterials, setIsAddingMaterials] = useState(false);
  const [lastAnalysisInfo, setLastAnalysisInfo] = useState<{
    materialsAdded: number;
    confidence: number;
    model: string;
    timestamp: Date;
  } | null>(null);
  
  // Advanced Features State
  const [customSpecs, setCustomSpecs] = useState<CustomSpecifications>({
    wallHeight: 14, // feet
    bulkheadSize: 6, // inches
    ceilingHeight: 9, // feet
    floorThickness: 1, // feet
    wallThickness: 6, // inches
    doorHeight: 7, // feet
    windowSillHeight: 3, // feet
    paintCoverage: 350, // SF per gallon
    excludeAreas: ['shaft', 'utility', 'closet', 'mechanical'],
    materialWaste: 10, // percentage
    defaultUnit: 'ft'
  });
  
  const [filters, setFilters] = useState({
    showAI: true,
    showManual: true,
    categories: Object.keys(ELEMENT_CATEGORIES)
  });

  // Enhanced AI Analysis Function with Claude 4 Sonnet
  const runAdvancedAITakeoff = async () => {
    if (!plan || !currentProject) {
      toast.error("Please select a plan and project first");
      return;
    }

    try {
      // Show initial progress
      toast.info('🤖 Starting Claude 4 Sonnet analysis...', {
        description: 'Analyzing plan and detecting materials...',
        duration: 3000
      });

      // Call the original analyzePlan function (keeps original AI response unchanged)
      await analyzePlan(plan.id);
      
      // Make a separate request to analyze materials with Claude 4 Sonnet
      await analyzePlanForMaterials();
      
    } catch (error) {
      console.error('Advanced Claude 4 Sonnet takeoff failed:', error);
      toast.error('Advanced Claude 4 Sonnet takeoff analysis failed', {
        description: 'Please try again or check plan quality.',
        duration: 5000
      });
    }
  };

  // Smart update materials - updates existing or adds new ones
  const smartUpdateMaterials = async () => {
    if (!plan || !currentProject) {
      toast.error("Please select a plan and project first");
      return;
    }

    try {
      setIsAddingMaterials(true);
      
      // Show progress
      toast.info('🤖 Running smart material update...', {
        description: 'Adding new materials and updating existing ones',
        duration: 3000
      });

      // Get AI materials
      const response = await apiClient.analyzePlanForMaterials(plan.id);
      
      if (response.success && response.data.materials && response.data.materials.length > 0) {
        const aiMaterials = response.data.materials;
        console.log('📦 AI detected materials for smart update:', aiMaterials);
        
        await smartAddOrUpdateMaterials(aiMaterials, response.data.confidence);
        
      } else {
        toast.error('No materials detected for update');
      }
      
    } catch (error) {
      console.error('❌ Smart update failed:', error);
      toast.error('Smart update failed', {
        description: 'Please try again or update materials manually.',
        duration: 5000
      });
    } finally {
      setIsAddingMaterials(false);
    }
  };

  // Smart add or update materials function
  const smartAddOrUpdateMaterials = async (materials: any[], confidence?: number) => {
    if (!currentProject || !materials || materials.length === 0) return;

    console.log('🔄 Smart processing materials:', materials.length);
    
    // Create a map of existing materials by name (case-insensitive)
    const existingMaterialsMap = new Map<string, any>();
    currentProject.materials.forEach(material => {
      existingMaterialsMap.set(material.name.toLowerCase().trim(), material);
    });
    
    const addedMaterials: string[] = [];
    const updatedMaterials: string[] = [];
    const failedMaterials: string[] = [];
    let processedCount = 0;
    
    // Process each material
    for (let i = 0; i < materials.length; i++) {
      const material = materials[i];
      processedCount++;
      
      try {
        const materialName = (material.name || material.material || `Material ${i + 1}`).toString().trim();
        const materialNameLower = materialName.toLowerCase();
        
        console.log(`🔄 Processing material ${processedCount}/${materials.length}: "${materialName}"`);
        
        // Clean material data
        const cleanMaterial = {
          name: materialName,
          category: normalizeCategory(material.category || 'Other'),
          quantity: Math.max(0, parseFloat(material.quantity) || 1),
          unit: (material.unit || 'EA').toString().trim(),
          unitCost: Math.max(0, parseFloat(material.unitCost) || parseFloat(material.unit_cost) || 0),
          phase: (material.phase || 'AI Smart Update').toString().trim(),
          supplier: (material.supplier || '').toString().trim(),
          notes: buildMaterialNotes(material, confidence)
        };
        
        // Check if material exists
        const existingMaterial = existingMaterialsMap.get(materialNameLower);
        
        if (existingMaterial) {
          // Update existing material with new AI data
          console.log(`🔄 Updating existing material: "${materialName}"`);
          
          const updatedData = {
            ...cleanMaterial,
            // Keep some original data but update with AI findings
            quantity: cleanMaterial.quantity, // Use AI quantity
            unitCost: cleanMaterial.unitCost || existingMaterial.unitCost, // Use AI cost if available, otherwise keep existing
            notes: `${existingMaterial.notes || ''} | Updated: ${cleanMaterial.notes}`.trim().replace(/^\|\s*/, '')
          };
          
          await updateMaterial(existingMaterial.id, updatedData);
          updatedMaterials.push(materialName);
          console.log(`✅ Updated: "${materialName}"`);
        } else {
          // Add new material
          console.log(`➕ Adding new material: "${materialName}"`);
          
          await addMaterial(cleanMaterial);
          addedMaterials.push(materialName);
          console.log(`✅ Added: "${materialName}"`);
        }
        
        // Small delay to prevent API overload
        await new Promise(resolve => setTimeout(resolve, 50));
        
      } catch (materialError) {
        console.error(`❌ Failed to process material ${processedCount}:`, material.name || `Material ${i + 1}`, materialError);
        failedMaterials.push(material.name || `Material ${i + 1}`);
      }
    }
    
    console.log('\n📊 Smart Update Summary:');
    console.log(`➕ Added: ${addedMaterials.length}`);
    console.log(`🔄 Updated: ${updatedMaterials.length}`);
    console.log(`❌ Failed: ${failedMaterials.length}`);
    
    // Refresh project data
    await refreshProjectData();
    
    // Show results
    if (addedMaterials.length > 0 || updatedMaterials.length > 0) {
      const totalChanges = addedMaterials.length + updatedMaterials.length;
      toast.success(`🎉 Smart update complete!`, {
        description: `Added ${addedMaterials.length}, Updated ${updatedMaterials.length} materials`,
        duration: 6000
      });
    } else if (failedMaterials.length > 0) {
      toast.error(`❌ Smart update failed`, {
        description: `Failed to process ${failedMaterials.length} materials`,
        duration: 6000
      });
    } else {
      toast.info('ℹ️ No changes made during smart update');
    }
  };

  // Clear all materials and re-analyze
  const clearAndReanalyze = async () => {
    if (!plan || !currentProject) {
      toast.error("Please select a plan and project first");
      return;
    }

    // Confirm with user
    const confirmed = window.confirm(
      `This will remove all ${currentProject.materials.length} existing materials and run a fresh AI analysis. Continue?`
    );
    
    if (!confirmed) return;

    try {
      setIsAddingMaterials(true);
      
      // Show progress
      toast.info('🧹 Clearing existing materials...', {
        description: `Removing ${currentProject.materials.length} materials`,
        duration: 2000
      });

      // Delete all existing materials
      const deletePromises = currentProject.materials.map(material => 
        deleteMaterial(material.id)
      );
      
      await Promise.all(deletePromises);
      
      toast.success(`✅ Cleared ${currentProject.materials.length} materials`);
      
      // Wait a moment for the deletion to process
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Refresh project data
      await refreshCurrentProject();
      
      // Now run fresh AI analysis
      toast.info('🤖 Running fresh AI analysis...', {
        description: 'Analyzing plan for new materials...',
        duration: 3000
      });
      
      // Run the AI analysis
      await analyzePlan(plan.id);
      await analyzePlanForMaterials();
      
    } catch (error) {
      console.error('Clear and re-analyze failed:', error);
      toast.error('Failed to clear and re-analyze', {
        description: 'Please try again or clear materials manually.',
        duration: 5000
      });
    } finally {
      setIsAddingMaterials(false);
    }
  };

  // Claude 4 Sonnet powered material analysis and automatic addition
  const analyzePlanForMaterials = async () => {
    if (!plan || !currentProject) return;

    console.log('🔍 Starting Claude 4 Sonnet materials analysis for plan:', plan.id);
    console.log('📋 Current project materials before:', currentProject.materials.length);
    console.log('📋 Current project ID:', currentProject.id);
    
    setIsAddingMaterials(true);
    
    try {
      // Call the Claude 4 Sonnet service to analyze the plan for materials
      console.log('🤖 Calling Claude 4 Sonnet material analysis service...');
      
      const response = await apiClient.analyzePlanForMaterials(plan.id);
      
      console.log('🔍 Claude 4 Sonnet material analysis response:', response);
      
      if (response.success && response.data.materials && response.data.materials.length > 0) {
        const aiMaterials = response.data.materials;
        console.log('📦 Claude 4 Sonnet detected materials:', aiMaterials);
        
        // Show progress toast
        toast.info(`🎯 Found ${aiMaterials.length} potential materials`, {
          description: 'Adding new materials to your project...',
          duration: 2000
        });
        
        await addMaterialsToProject(aiMaterials, response.data.confidence);
        
        // Store analysis info for display
        setLastAnalysisInfo({
          materialsAdded: aiMaterials.length,
          confidence: response.data.confidence,
          model: 'Claude 4 Sonnet',
          timestamp: new Date()
        });
        
      } else {
        console.log('⚠️ No materials detected by Claude 4 Sonnet');
        
        // Show detailed error instead of adding fallback materials
        toast.error('No Materials Detected', {
          description: 'Claude 4 Sonnet could not identify materials in this plan. Try uploading a clearer architectural drawing.',
          duration: 8000,
          action: {
            label: 'Add Manually',
            onClick: () => {
              toast.info('Add materials manually using the "Add" button in the materials panel on the left.');
            }
          }
        });
      }
      
    } catch (error) {
      console.error('❌ Claude 4 Sonnet material analysis failed:', error);
      
      // Parse error details if available
      let errorMessage = 'Claude 4 Sonnet material analysis failed';
      let errorDetails = 'Please try again with a clearer architectural plan.';
      
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error.message;
        errorDetails = error.response.data.error.details?.suggestion || errorDetails;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      // Show detailed error to user
      toast.error(errorMessage, {
        description: errorDetails,
        duration: 10000,
        action: {
          label: 'Try Again',
          onClick: () => analyzePlanForMaterials()
        }
      });
      
      // Don't add any fallback materials - let user know they need to add manually or fix the plan
      setTimeout(() => {
        toast.info('Manual Alternative', {
          description: 'You can manually add materials using the "Add" button in the materials panel.',
          duration: 8000
        });
      }, 1000);
    } finally {
      setIsAddingMaterials(false);
    }
  };

  // Enhanced function to add ALL materials to project - no filtering out
  const addMaterialsToProject = async (materials: any[], confidence?: number) => {
    if (!currentProject || !materials || materials.length === 0) return;

    console.log('📦 Processing ALL materials from AI response:', materials.length);
    
    // Get existing material names for duplicate detection (case-insensitive)
    const existingMaterialNames = new Set(
      currentProject.materials.map(m => m.name.toLowerCase().trim())
    );
    
    const newMaterials: any[] = [];
    const skippedMaterials: string[] = [];
    
    console.log('📦 Existing materials:', Array.from(existingMaterialNames));
    
    // 1. Filter out duplicates and prepare the new materials array
    for (const material of materials) {
      const materialName = (material.name || material.material || 'Unnamed Material').toString().trim();
      const materialNameLower = materialName.toLowerCase();
      
      if (existingMaterialNames.has(materialNameLower)) {
        skippedMaterials.push(materialName);
        continue;
      }

      if (!materialName || materialName === 'Unnamed Material') {
        console.warn('Skipping material with empty or default name:', material);
        continue;
      }
      
      const cleanMaterial = {
        name: materialName,
        category: normalizeCategory(material.category || 'Other'),
        quantity: Math.max(0, parseFloat(material.quantity) || 1),
        unit: (material.unit || 'EA').toString().trim(),
        unitCost: Math.max(0, parseFloat(material.unitCost) || parseFloat(material.unit_cost) || 0),
        phase: (material.phase || 'AI Materials Analysis').toString().trim(),
        supplier: (material.supplier || '').toString().trim(),
        notes: buildMaterialNotes(material, confidence)
      };
      
      newMaterials.push(cleanMaterial);
      existingMaterialNames.add(materialNameLower); // Prevent duplicates in the same batch
    }
    
    console.log(`\n📊 Material Processing Summary:`);
    console.log(`➕ Found ${newMaterials.length} new materials to add.`);
    console.log(`⚠️ Skipped ${skippedMaterials.length} duplicate materials.`);

    // 2. If there are new materials, add them in a single bulk operation
    if (newMaterials.length > 0) {
      try {
        console.log(`🚀 Sending ${newMaterials.length} new materials to the backend in one batch...`);
        const result = await addMaterialsBulk(newMaterials);
        console.log('✅ Bulk add successful. Backend response:', result);

        toast.success(`🎉 Successfully added ${result.addedCount} new materials!`, {
          description: `Skipped ${skippedMaterials.length} duplicates.`,
          duration: 6000,
          action: {
            label: 'View Materials',
            onClick: () => setShowMaterialsPanel(true)
          }
        });

        if (result.errorCount > 0) {
          toast.warning(`⚠️ ${result.errorCount} materials failed to add.`, {
            description: 'Check the console for details.',
            duration: 8000
          });
        }
      } catch (error) {
        console.error('❌ Bulk add operation failed:', error);
        toast.error('Failed to add new materials', {
          description: getErrorMessage(error),
          duration: 8000
        });
      }
    } else {
      toast.info('ℹ️ No new materials to add.', {
        description: `All ${skippedMaterials.length} detected materials already exist in the project.`,
        duration: 5000
      });
    }

    // 3. Refresh project data to show new materials
    console.log('🔄 Refreshing project data after processing...');
    await refreshProjectData();
  };

  // Helper function to normalize categories - always return a valid category
  const normalizeCategory = (category: any): string => {
    if (!category) return 'Other';
    
    const categoryStr = category.toString().trim();
    if (!categoryStr) return 'Other';
    
    // Common category mappings
    const categoryMappings: Record<string, string> = {
      'foundation & structure': 'Foundation',
      'foundation': 'Foundation',
      'structural systems': 'Structure',
      'structural': 'Structure',
      'structure': 'Structure',
      'building envelope': 'Envelope',
      'envelope': 'Envelope',
      'roofing systems': 'Roofing',
      'roofing': 'Roofing',
      'interior systems': 'Interior',
      'interior finishes': 'Interior Finishes',
      'interior': 'Interior',
      'finishes': 'Interior Finishes',
      'doors & windows': 'Doors & Windows',
      'windows': 'Doors & Windows',
      'doors': 'Doors & Windows',
      'kitchen systems': 'Kitchen',
      'kitchen': 'Kitchen',
      'electrical systems': 'Electrical',
      'electrical': 'Electrical',
      'plumbing & mechanical': 'Plumbing',
      'plumbing': 'Plumbing',
      'mechanical': 'HVAC',
      'hvac systems': 'HVAC',
      'hvac': 'HVAC',
      'insulation & protection': 'Insulation',
      'insulation': 'Insulation',
      'hardware & fasteners': 'Hardware',
      'hardware': 'Hardware',
      'fasteners': 'Hardware',
      'site work & exteriors': 'Site Work',
      'site work': 'Site Work',
      'exteriors': 'Exterior',
      'flooring': 'Flooring'
    };
    
    const lowerCategory = categoryStr.toLowerCase();
    return categoryMappings[lowerCategory] || categoryStr || 'Other';
  };

  // Helper function to build comprehensive material notes
  const buildMaterialNotes = (material: any, confidence?: number): string => {
    const notes: string[] = [];
    
    // Add confidence info if available
    if (confidence) {
      notes.push(`AI Analysis: ${Math.round(confidence * 100)}% confidence`);
    }
    
    // Add description if available
    if (material.description && material.description !== material.notes) {
      notes.push(material.description.toString().trim());
    }
    
    // Add original notes if available
    if (material.notes) {
      notes.push(material.notes.toString().trim());
    }
    
    // Add specifications if available
    if (material.specifications) {
      const specs = material.specifications;
      const specParts: string[] = [];
      
      if (specs.grade) specParts.push(`Grade: ${specs.grade}`);
      if (specs.type) specParts.push(`Type: ${specs.type}`);
      if (specs.finish) specParts.push(`Finish: ${specs.finish}`);
      if (specs.application) specParts.push(`Application: ${specs.application}`);
      
      if (specParts.length > 0) {
        notes.push(specParts.join(', '));
      }
    }
    
    // Default note if nothing else
    if (notes.length === 0) {
      notes.push('Detected by Claude 4 Sonnet analysis');
    }
    
    return notes.join(' | ');
  };

  // Robust project data refresh function
  const refreshProjectData = async () => {
    try {
      // Wait a moment for the database to update
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Force refresh the current project
      if (currentProject?.id) {
        await refreshCurrentProject();
        console.log('✅ Project data refreshed successfully');
        
        // Trigger a small state update to force re-render
        setShowMaterialsPanel(prev => {
          const newState = !prev;
          setTimeout(() => setShowMaterialsPanel(!newState), 100);
          return newState;
        });
      }
    } catch (refreshError) {
      console.error('❌ Failed to refresh project data:', refreshError);
      toast.warning('Materials added but display may not be up to date. Please refresh the page.');
    }
  };

  // Simple test function for debugging Claude 4 Sonnet
  const testMaterialAddition = async () => {
    if (!currentProject) {
      toast.error("No project selected");
      return;
    }

    console.log('🧪 Testing material addition...');
    setIsAddingMaterials(true);
    
    try {
      const testMaterial = {
        name: `Test Material ${Date.now()}`,
        category: 'Testing',
        quantity: 100,
        unit: 'SF',
        unitCost: 1.50,
        phase: 'Test Phase',
        supplier: 'Test Supplier',
        notes: 'This is a test material to verify the system works'
      };

      console.log('➕ Adding test material:', testMaterial);
      
      await addMaterial(testMaterial);
      
      console.log('✅ Test material added successfully');
      
      // Refresh and show success
      await refreshProjectData();
      toast.success('✅ Test material added successfully! Check the materials panel.');
      
    } catch (error) {
      console.error('❌ Test material addition failed:', error);
      toast.error(`❌ Test failed: ${error.message}`);
    } finally {
      setIsAddingMaterials(false);
    }
  };

  // Force refresh materials
  const forceRefresh = async () => {
    try {
      await refreshCurrentProject();
      toast.success('✅ Materials refreshed');
    } catch (error) {
      toast.error('❌ Failed to refresh materials');
    }
  };

  // Calculate materials from current project for display
  const calculateMaterials = useCallback(() => {
    if (!currentProject) return {};
    
    const materialSummary: Record<string, { quantity: number; unit: string; cost: number }> = {};
    
    currentProject.materials.forEach(material => {
      const key = material.name;
      const totalCost = material.quantity * material.unitCost;
      
      if (materialSummary[key]) {
        materialSummary[key].quantity += material.quantity;
        materialSummary[key].cost += totalCost;
      } else {
        materialSummary[key] = {
          quantity: material.quantity,
          unit: material.unit,
          cost: totalCost
        };
      }
    });
    
    return materialSummary;
  }, [currentProject?.materials]);

  // Debug function
  const debugCurrentState = () => {
    console.log('🔍 DEBUG - Current state:');
    console.log('- Current project:', currentProject?.id);
    console.log('- Current project materials:', currentProject?.materials?.length);
    console.log('- Current project materials data:', currentProject?.materials);
    console.log('- Existing material names:');
    if (currentProject?.materials) {
      currentProject.materials.forEach((material, index) => {
        console.log(`  ${index + 1}. "${material.name}" (${material.category})`);
      });
    }
    console.log('- Selected plan:', plan?.id);
    console.log('- Is detecting:', isDetecting);
    console.log('- Is materials loading:', isMaterialsLoading);
    console.log('- Is adding materials:', isAddingMaterials);
    console.log('- Add material function:', typeof addMaterial);
    console.log('- Refresh function:', typeof refreshCurrentProject);
    
    toast.info('Debug info logged to console', {
      description: `Found ${currentProject?.materials?.length || 0} existing materials. Check console for details.`
    });
  };

  const materials = calculateMaterials();
  const totalCost = Object.values(materials).reduce((sum, material) => sum + material.cost, 0);
  const totalElements = aiAnalysisResults.length;

  return (
    <div className="w-full h-full bg-gray-100 flex flex-col">
      {/* Simplified Professional Toolbar - Following "Less is More" Principle */}
      <div className="bg-white border-b border-slate-200 p-6">
        <div className="flex items-center justify-between">
          {/* Primary Action - Most Prominent (Hierarchy is Everything) */}
          <div className="flex items-center gap-4">
            <Button
              onClick={runAdvancedAITakeoff}
              disabled={isDetecting || isAddingMaterials}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all transform hover:scale-105"
            >
              {isDetecting || isAddingMaterials ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>{isAddingMaterials ? 'Adding Materials...' : 'Analyzing Plan...'}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5" />
                  <span>Analyze with AI</span>
                </div>
              )}
            </Button>

            {/* Secondary Actions - De-emphasized and Grouped */}
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="px-4 py-2 text-slate-600 border-slate-300 hover:bg-slate-50"
                    disabled={isDetecting || isAddingMaterials}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    More Options
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuItem onClick={smartUpdateMaterials}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Smart Update Materials
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={clearAndReanalyze}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Clear & Re-analyze
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={testMaterialAddition}>
                    <TestTube className="w-4 h-4 mr-2" />
                    Test Material Addition
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={forceRefresh}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Force Refresh
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={debugCurrentState}>
                    <Settings className="w-4 h-4 mr-2" />
                    Debug Info
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Zoom and Actions - Grouped by Similarity (Ample Spacing) */}
          <div className="flex items-center gap-6">
            {/* Zoom Controls - Grouped in Card */}
            <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1">
              <Button
                onClick={() => setZoom(Math.max(25, zoom - 25))}
                variant="ghost"
                size="sm"
                className="p-2 hover:bg-white rounded-md transition-colors"
              >
                <ZoomOut className="w-4 h-4 text-slate-600" />
              </Button>
              <span className="px-3 py-1 text-sm font-medium text-slate-700 min-w-[60px] text-center">
                {zoom}%
              </span>
              <Button
                onClick={() => setZoom(Math.min(300, zoom + 25))}
                variant="ghost"
                size="sm"
                className="p-2 hover:bg-white rounded-md transition-colors"
              >
                <ZoomIn className="w-4 h-4 text-slate-600" />
              </Button>
            </div>

            {/* Action Buttons - De-emphasized */}
            <div className="flex items-center gap-2">
              <Button 
                variant="ghost" 
                size="sm"
                className="p-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Save className="w-4 h-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="sm"
                className="p-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" />
              </Button>
              <Button
                onClick={() => setShowMaterialsPanel(!showMaterialsPanel)}
                variant="ghost"
                size="sm"
                className={`p-2 rounded-lg transition-colors ${
                  showMaterialsPanel 
                    ? 'bg-blue-100 text-blue-600' 
                    : 'text-slate-600 hover:text-slate-800 hover:bg-slate-100'
                }`}
              >
                <Calculator className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Contextual Help - Only Show When Relevant (Progressive Disclosure) */}
        {!isDetecting && !isAddingMaterials && (!currentProject?.materials?.length || currentProject.materials.length === 0) && (
          <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
            <p className="text-sm text-blue-800">
              <strong>Get started:</strong> Click "Analyze with AI" to automatically detect materials, calculate quantities, and estimate costs from your uploaded plan.
            </p>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex">
        {/* Enhanced Plan Viewer */}
        <div className="flex-1 relative overflow-hidden">
          <EnhancedPlanViewer 
            plan={plan} 
            zoom={zoom} 
            onZoomChange={setZoom}
          />

          {/* Analysis Overlay */}
          {(isDetecting || isAddingMaterials) && (
            <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-xl p-8 text-center max-w-sm mx-4">
                <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <div className="w-8 h-8 border-3 border-white border-t-transparent rounded-full animate-spin" />
                </div>
                <h3 className="text-lg font-semibold text-slate-800 mb-2">
                  {isAddingMaterials ? 'Adding ALL Materials' : 'AI Takeoff in Progress'}
                </h3>
                <p className="text-slate-600 text-sm">
                  {isAddingMaterials 
                    ? 'Adding ALL detected materials to your project...'
                    : 'Claude 4 Sonnet analyzing plan elements and detecting materials...'
                  }
                </p>
                <div className="mt-4">
                  <p className="text-xs text-slate-500">
                    Processing every material found - no filtering
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Materials Panel */}
        {showMaterialsPanel && (
          <div className="w-80 bg-white border-l shadow-lg overflow-y-auto">
            <div className="p-4 border-b">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Calculator className="w-5 h-5" />
                Professional Takeoff
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Materials: {Object.keys(materials).length} | Total: ${totalCost.toLocaleString()}
              </p>
              {lastAnalysisInfo && (
                <p className="text-xs text-green-600 mt-1">
                  Last analysis: {lastAnalysisInfo.materialsAdded} materials found, {Math.round(lastAnalysisInfo.confidence * 100)}% confidence
                </p>
              )}
            </div>
            
            <div className="p-4 space-y-4">
              {/* Summary Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-blue-50 p-3 rounded">
                  <div className="text-sm text-blue-600">Total Elements</div>
                  <div className="text-xl font-bold">{totalElements}</div>
                </div>
                <div className="bg-green-50 p-3 rounded">
                  <div className="text-sm text-green-600">Materials</div>
                  <div className="text-xl font-bold">{Object.keys(materials).length}</div>
                </div>
                <div className="bg-orange-50 p-3 rounded col-span-2">
                  <div className="text-sm text-orange-600">Total Cost</div>
                  <div className="text-xl font-bold">${totalCost.toLocaleString()}</div>
                </div>
              </div>

              {/* Material List */}
              <div>
                <h4 className="font-medium mb-3">Material Quantities</h4>
                <div className="space-y-2">
                  {Object.keys(materials).length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Calculator className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                      <p className="text-sm font-medium">No materials detected yet</p>
                      <p className="text-xs">Click "Advanced AI Takeoff" to analyze</p>
                      <p className="text-xs mt-2">Claude 4 Sonnet will find ALL available materials</p>
                      <p className="text-xs mt-2 text-blue-600">💡 If materials already exist, use "Smart Update" button</p>
                      <p className="text-xs mt-2 text-orange-600">If analysis fails, manually add materials using the "Add" button in the left panel</p>
                    </div>
                  ) : (
                    Object.entries(materials).map(([materialName, data]) => (
                      <div key={materialName} className="flex justify-between items-center p-3 bg-gray-50 rounded border">
                        <div className="flex-1">
                          <div className="font-medium text-sm">{materialName}</div>
                          <div className="text-xs text-gray-500">${data.cost.toFixed(2)} total</div>
                        </div>
                        <div className="text-right">
                          <span className="text-blue-600 font-medium">{Math.round(data.quantity)} {data.unit}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* AI Analysis Results */}
              {aiAnalysisResults.length > 0 && (
                <div>
                  <h4 className="font-medium mb-3">Analysis Results</h4>
                  <div className="space-y-2">
                    {aiAnalysisResults.slice(0, 5).map(result => (
                      <div key={result.id} className="p-3 border rounded-lg">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-medium capitalize">{result.type}</span>
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                            {Math.round(result.confidence * 100)}%
                          </span>
                        </div>
                        {result.measurements && (
                          <div className="text-sm text-gray-600 space-y-1">
                            {result.measurements.area && (
                              <div>Area: {result.measurements.area.toLocaleString()} SF</div>
                            )}
                            {result.measurements.length && (
                              <div>Length: {result.measurements.length} ft</div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                    {aiAnalysisResults.length > 5 && (
                      <div className="text-sm text-gray-500 text-center">
                        +{aiAnalysisResults.length - 5} more elements...
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="border-t pt-4 space-y-2">
                <Button className="w-full bg-blue-500 hover:bg-blue-600 text-white">
                  <Download className="w-4 h-4 mr-2" />
                  Export Takeoff
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};