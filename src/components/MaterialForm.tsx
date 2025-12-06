import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Material } from "@/contexts/ProjectContext";

interface MaterialFormProps {
  material?: Material;
  onSave: (material: Omit<Material, 'id' | 'project_id' | 'created_at' | 'updated_at' | 'totalCost'>) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export const MaterialForm = ({ material, onSave, onCancel, isLoading = false }: MaterialFormProps) => {
  const [formData, setFormData] = useState({
    name: material?.name || '',
    category: material?.category || 'Framing',
    unit: material?.unit || 'LF',
    unitCost: material?.unitCost || 0,
    quantity: material?.quantity || 0,
    phase: material?.phase || 'Rough-in',
    supplier: material?.supplier || '',
    notes: material?.notes || ''
  });

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.name.trim()) {
      alert('Please enter a material name');
      return;
    }
    
    if (formData.unitCost < 0) {
      alert('Unit cost cannot be negative');
      return;
    }
    
    if (formData.quantity < 0) {
      alert('Quantity cannot be negative');
      return;
    }

    try {
      setSubmitting(true);
      await onSave({
        name: formData.name.trim(),
        category: formData.category,
        unit: formData.unit,
        unitCost: formData.unitCost,
        quantity: formData.quantity,
        phase: formData.phase || undefined,
        supplier: formData.supplier.trim() || undefined,
        notes: formData.notes.trim() || undefined
      });
    } catch (error) {
      // Error handling is done in the parent component
      console.error('Material form submission error:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const isProcessing = isLoading || submitting;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-semibold mb-4">
          {material ? 'Edit Material' : 'Add New Material'}
        </h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Material Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., 2x4 Lumber"
              required
              disabled={isProcessing}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Category *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={isProcessing}
              >
                <option value="Framing">Framing</option>
                <option value="Finishes">Finishes</option>
                <option value="Electrical">Electrical</option>
                <option value="Plumbing">Plumbing</option>
                <option value="HVAC">HVAC</option>
                <option value="Concrete">Concrete</option>
                <option value="Roofing">Roofing</option>
                <option value="Insulation">Insulation</option>
                <option value="Drywall">Drywall</option>
                <option value="Flooring">Flooring</option>
                <option value="Foundation">Foundation</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Unit *
              </label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData(prev => ({ ...prev, unit: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={isProcessing}
              >
                <option value="LF">Linear Feet (LF)</option>
                <option value="SF">Square Feet (SF)</option>
                <option value="CF">Cubic Feet (CF)</option>
                <option value="EA">Each (EA)</option>
                <option value="LB">Pounds (LB)</option>
                <option value="GAL">Gallons (GAL)</option>
                <option value="SY">Square Yards (SY)</option>
                <option value="CY">Cubic Yards (CY)</option>
                <option value="TON">Tons (TON)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Unit Cost ($) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.unitCost}
                onChange={(e) => setFormData(prev => ({ ...prev, unitCost: parseFloat(e.target.value) || 0 }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0.00"
                required
                disabled={isProcessing}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Quantity *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.quantity}
                onChange={(e) => setFormData(prev => ({ ...prev, quantity: parseFloat(e.target.value) || 0 }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0.00"
                required
                disabled={isProcessing}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Phase
            </label>
            <select
              value={formData.phase}
              onChange={(e) => setFormData(prev => ({ ...prev, phase: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isProcessing}
            >
              <option value="">Select Phase</option>
              <option value="Site Work">Site Work</option>
              <option value="Foundation">Foundation</option>
              <option value="Rough-in">Rough-in</option>
              <option value="Finish">Finish</option>
              <option value="Final">Final</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Supplier
            </label>
            <input
              type="text"
              value={formData.supplier}
              onChange={(e) => setFormData(prev => ({ ...prev, supplier: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Home Depot, Lowes"
              disabled={isProcessing}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="Additional notes or specifications..."
              disabled={isProcessing}
            />
          </div>

          {/* Calculate total cost preview */}
          {formData.unitCost > 0 && formData.quantity > 0 && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="text-sm text-green-700">
                <strong>Total Cost: ${(formData.unitCost * formData.quantity).toFixed(2)}</strong>
              </div>
              <div className="text-xs text-green-600 mt-1">
                {formData.quantity} {formData.unit} × ${formData.unitCost.toFixed(2)}
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button 
              type="submit" 
              className="flex-1"
              disabled={isProcessing}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {material ? 'Updating...' : 'Adding...'}
                </>
              ) : (
                <>
                  {material ? 'Update' : 'Add'} Material
                </>
              )}
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              onClick={onCancel}
              disabled={isProcessing}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
