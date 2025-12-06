import { apiClient } from './api';

// Types for API responses
export interface APIResponse<T = any> {
  success: boolean;
  data: T;
  error?: {
    message: string;
  };
}

export interface AIAnalysisRequest {
  planId: string;
  analysisType: 'full' | 'walls' | 'rooms' | 'elements' | 'custom';
  specifications?: {
    wallHeight?: number;
    bulkheadSize?: number;
    excludeAreas?: string[];
    paintTypes?: { [area: string]: string };
    materialPreferences?: string[];
  };
  customPrompt?: string;
}

export interface DetectedElement {
  id: string;
  type: 'wall' | 'door' | 'window' | 'room' | 'column' | 'opening' | 'fixture';
  category: 'structural' | 'architectural' | 'mechanical' | 'electrical' | 'plumbing' | 'finishes';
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
  relationships: {
    connectedTo: string[];
    contains: string[];
    adjacentTo: string[];
  };
}

export interface MaterialCalculation {
  material: string;
  category: string;
  quantity: number;
  unit: string;
  unitCost?: number;
  totalCost?: number;
  wasteFactor: number;
  specifications: {
    grade?: string;
    type?: string;
    finish?: string;
    application?: string;
  };
}

export interface AITakeoffResult {
  analysisId: string;
  planId: string;
  timestamp: Date;
  elements: DetectedElement[];
  materials: MaterialCalculation[];
  summary: {
    totalElements: number;
    totalArea: number;
    totalVolume: number;
    confidence: number;
    processingTime: number;
    model: string;
  };
  filters: {
    excluded: DetectedElement[];
    included: DetectedElement[];
    modified: DetectedElement[];
  };
}

export class AITakeoffService {
  private static instance: AITakeoffService;
  private defaultModel = 'claude-4-opus-20250514';  // Claude Opus 4

  constructor() {}

  static getInstance(): AITakeoffService {
    if (!AITakeoffService.instance) {
      AITakeoffService.instance = new AITakeoffService();
    }
    return AITakeoffService.instance;
  }

  // Main AI Analysis Function with Claude Opus 4
  async performAdvancedTakeoffAnalysis(request: AIAnalysisRequest): Promise<AITakeoffResult> {
    try {
      // Build enhanced analysis prompt for Claude Opus 4
      const enhancedPrompt = this.buildAdvancedAnalysisPrompt(request);
      
      // Use the existing API client with Claude Opus 4
      const response = await apiClient.request<any>('/ai/advanced-takeoff', {
        method: 'POST',
        body: JSON.stringify({
          planId: request.planId,
          prompt: enhancedPrompt,
          specifications: request.specifications,
          analysisType: request.analysisType,
          model: this.defaultModel  // Specify Claude Opus 4
        })
      });

      if (!response.success) {
        // Throw error instead of returning fallback
        throw new Error(response.error?.message || 'Claude Opus 4 analysis failed');
      }

      return this.processAIResponse(response.data, request);
    } catch (error) {
      console.error('Claude Opus 4 Advanced AI Takeoff Analysis Error:', error);
      // Re-throw error instead of returning fallback
      throw new Error(`Claude Opus 4 analysis failed: ${error.message}`);
    }
  }

  // Build sophisticated analysis prompt for Claude Opus 4
  private buildAdvancedAnalysisPrompt(request: AIAnalysisRequest): string {
    const basePrompt = `You are an expert international construction takeoff analyst using Claude Opus 4. Analyze this architectural plan with extreme accuracy and provide detailed measurements and material calculations for worldwide construction standards.

ANALYSIS REQUIREMENTS:

1. ELEMENT DETECTION & CLASSIFICATION:
   - Identify ALL walls, doors, windows, rooms, and structural elements
   - Classify each element by type (structural vs non-structural)
   - Measure dimensions with surveyor-level accuracy
   - Calculate areas, volumes, and linear measurements
   - Determine material requirements for each element
   - Assign confidence scores (0.0-1.0) for each detection

2. MEASUREMENT PRECISION:
   - Use precise scaling from plan dimensions and scale bars
   - Account for wall thickness variations (100mm, 150mm, 200mm)
   - Include openings and exclusions in calculations
   - Separate load-bearing from non-load-bearing elements
   - Calculate perimeters for finishes and trim calculations

3. INTERNATIONAL SPECIFICATIONS:
   ${request.specifications?.wallHeight ? `- Standard wall height: ${request.specifications.wallHeight} meters` : '- Standard wall height: 2.7 meters'}
   ${request.specifications?.bulkheadSize ? `- Bulkhead size: ${request.specifications.bulkheadSize} mm` : '- Bulkhead size: 150 mm'}
   ${request.specifications?.excludeAreas ? `- Exclude from calculations: ${request.specifications.excludeAreas.join(', ')}` : '- Exclude: utility rooms, shafts, storage'}

4. ADVANCED EXCLUSIONS & FILTERS:
   - Automatically exclude utility areas and service spaces
   - Separate openings (doors/windows) from wall areas
   - Identify and exclude mechanical/electrical spaces
   - Account for structural columns and beams separately
   - Handle curved walls and complex geometries

5. MATERIAL CALCULATIONS:
   - Drywall/Plasterboard: Calculate square footage minus openings
   - Finishes: Apply by room type with proper exclusions
   - Framing: Linear meters of studs and plates
   - Flooring: Room areas with waste factors
   - Trim: Perimeters for baseboards and moldings
   - Include 10-15% waste factor for most materials

6. OUTPUT FORMAT:
   Provide a detailed JSON response with this exact structure:
   {
     "elements": [...],
     "materials": [
       {
         "material": "Material Name",
         "category": "Category",
         "quantity": number,
         "unit": "sq.m|lin.m|cubic.m|EA|kg",
         "unitCost": number,
         "totalCost": number,
         "wasteFactor": 0.10,
         "specifications": {
           "grade": "specification",
           "type": "type",
           "finish": "finish",
           "application": "application"
         }
       }
     ],
     "summary": {
       "totalElements": number,
       "totalArea": number,
       "totalVolume": number,
       "confidence": number,
       "processingTime": number,
       "model": "claude-4-opus-20250514"
     }
   }

IMPORTANT: This analysis is powered by Claude Opus 4. Return ONLY valid JSON with comprehensive materials.`;

    // Add specific analysis focus based on type
    switch (request.analysisType) {
      case 'walls':
        return basePrompt + `\n\nFOCUS: Analyze ONLY walls and wall-related elements using Claude Opus 4 precision.`;
      
      case 'rooms':
        return basePrompt + `\n\nFOCUS: Analyze room boundaries and spaces with Claude Opus 4 accuracy.`;
      
      case 'elements':
        return basePrompt + `\n\nFOCUS: Detect all architectural elements with Claude Opus 4 precision.`;
      
      case 'custom':
        return basePrompt + `\n\nCUSTOM ANALYSIS: ${request.customPrompt || 'Perform comprehensive analysis with Claude Opus 4'}`;
      
      default:
        return basePrompt + `\n\nFOCUS: Perform COMPLETE professional takeoff analysis using Claude Opus 4 capabilities.`;
    }
  }

  // Process and enhance Claude Opus 4 response - NO FALLBACK
  private processAIResponse(aiResponse: any, request: AIAnalysisRequest): AITakeoffResult {
    // Validate Claude Opus 4 response
    if (!aiResponse.materials || !Array.isArray(aiResponse.materials) || aiResponse.materials.length === 0) {
      throw new Error('Claude Opus 4 returned no materials - plan may be unclear or incomplete');
    }

    const elements = this.enhanceDetectedElements(aiResponse.elements || [], request.specifications);
    const materials = this.validateMaterials(aiResponse.materials);
    
    return {
      analysisId: `opus4_analysis_${Date.now()}`,
      planId: request.planId,
      timestamp: new Date(),
      elements,
      materials,
      summary: {
        totalElements: elements.length,
        totalArea: elements.reduce((sum, el) => sum + (el.measurements.area || 0), 0),
        totalVolume: elements.reduce((sum, el) => sum + (el.measurements.volume || 0), 0),
        confidence: aiResponse.summary?.confidence || 0.9,
        processingTime: aiResponse.summary?.processingTime || 0,
        model: 'claude-4-opus-20250514'
      },
      filters: this.applyFiltersAndExclusions(elements, request.specifications)
    };
  }

  // Validate materials from Claude Opus 4 - throw error if invalid
  private validateMaterials(materials: any[]): MaterialCalculation[] {
    if (!materials || !Array.isArray(materials)) {
      throw new Error('Invalid materials array from Claude Opus 4');
    }

    const validated = materials.map(material => {
      if (!material.name || !material.category || typeof material.quantity !== 'number') {
        throw new Error(`Invalid material data from Claude Opus 4: ${JSON.stringify(material)}`);
      }

      return {
        material: material.material || material.name,
        category: material.category,
        quantity: material.quantity,
        unit: material.unit || 'EA',
        unitCost: material.unitCost || 0,
        totalCost: (material.quantity * (material.unitCost || 0)),
        wasteFactor: material.wasteFactor || 0.10,
        specifications: material.specifications || {}
      };
    });

    if (validated.length === 0) {
      throw new Error('No valid materials found in Claude Opus 4 response');
    }

    return validated;
  }

  // Enhanced element detection with Claude Opus 4
  private enhanceDetectedElements(elements: any[], specifications?: any): DetectedElement[] {
    return elements.map(element => {
      const enhanced: DetectedElement = {
        ...element,
        measurements: this.calculateEnhancedMeasurements(element, specifications),
        properties: this.enhanceElementProperties(element),
        relationships: this.calculateElementRelationships(element, elements)
      };

      return enhanced;
    });
  }

  // Calculate enhanced measurements based on specifications
  private calculateEnhancedMeasurements(element: any, specifications?: any): DetectedElement['measurements'] {
    const base = element.measurements || {};
    const wallHeight = specifications?.wallHeight || 2.7; // meters
    const thickness = element.properties?.thickness || 150; // mm

    switch (element.type) {
      case 'wall':
        const length = base.length || base.width || 0;
        const height = wallHeight;
        const area = length * height;
        const volume = area * (thickness / 1000); // Convert mm to meters
        
        return {
          length,
          height,
          thickness: thickness / 1000, // Convert to meters
          area,
          volume,
          perimeter: length * 2 + height * 2
        };

      case 'room':
        const roomArea = base.area || (base.width * base.length);
        const roomPerimeter = base.perimeter || (2 * (base.width + base.length));
        
        return {
          width: base.width,
          length: base.length,
          height: wallHeight,
          area: roomArea,
          volume: roomArea * wallHeight,
          perimeter: roomPerimeter
        };

      case 'door':
      case 'window':
        return {
          width: base.width || 1,
          height: base.height || 2.1,
          area: (base.width || 1) * (base.height || 2.1),
          thickness: base.thickness || 0.04 // 40mm
        };

      default:
        return base;
    }
  }

  // Enhance element properties with material and structural information
  private enhanceElementProperties(element: any): DetectedElement['properties'] {
    const base = element.properties || {};
    
    switch (element.type) {
      case 'wall':
        return {
          ...base,
          material: base.material || 'drywall',
          structural: base.structural !== false, // Default to true
          loadBearing: this.determineLoadBearing(element),
          paintType: base.paintType || 'P1',
          exclude: this.shouldExcludeFromCalculations(element)
        };

      case 'room':
        return {
          ...base,
          finish: base.finish || 'paint',
          exclude: element.category === 'mechanical' || element.category === 'electrical'
        };

      default:
        return base;
    }
  }

  // Determine if wall is load-bearing (simplified logic)
  private determineLoadBearing(element: any): boolean {
    // Simple heuristics - in real implementation, this would be more sophisticated
    const length = element.measurements?.length || 0;
    const isExterior = element.properties?.exterior || false;
    const thickness = element.properties?.thickness || 150;
    
    return isExterior || length > 6 || thickness > 150; // meters and mm
  }

  // Determine if element should be excluded from calculations
  private shouldExcludeFromCalculations(element: any): boolean {
    const excludeTypes = ['shaft', 'utility', 'mechanical', 'electrical'];
    return excludeTypes.some(type => 
      element.category?.toLowerCase().includes(type) ||
      element.properties?.roomType?.toLowerCase().includes(type)
    );
  }

  // Calculate element relationships
  private calculateElementRelationships(element: any, allElements: any[]): DetectedElement['relationships'] {
    // Simplified relationship calculation
    // In real implementation, this would use spatial analysis
    return {
      connectedTo: [],
      contains: [],
      adjacentTo: []
    };
  }

  // Apply filters and exclusions
  private applyFiltersAndExclusions(elements: DetectedElement[], specifications?: any): AITakeoffResult['filters'] {
    const excluded: DetectedElement[] = [];
    const included: DetectedElement[] = [];
    const modified: DetectedElement[] = [];

    elements.forEach(element => {
      if (element.properties.exclude || this.shouldExcludeElement(element, specifications)) {
        excluded.push(element);
      } else {
        included.push(element);
      }
    });

    return { excluded, included, modified };
  }

  // Determine if element should be excluded based on specifications
  private shouldExcludeElement(element: DetectedElement, specifications?: any): boolean {
    if (!specifications?.excludeAreas) return false;
    
    return specifications.excludeAreas.some((area: string) =>
      element.category?.toLowerCase().includes(area.toLowerCase()) ||
      element.type?.toLowerCase().includes(area.toLowerCase())
    );
  }

  // Separate and categorize elements (like Togal AI with Claude Opus 4)
  async categorizeElements(elements: DetectedElement[]): Promise<{
    walls: DetectedElement[];
    rooms: DetectedElement[];
    openings: DetectedElement[];
    structural: DetectedElement[];
    mechanical: DetectedElement[];
  }> {
    return {
      walls: elements.filter(e => e.type === 'wall'),
      rooms: elements.filter(e => e.type === 'room'),
      openings: elements.filter(e => ['door', 'window', 'opening'].includes(e.type)),
      structural: elements.filter(e => e.properties.structural),
      mechanical: elements.filter(e => e.category === 'mechanical')
    };
  }

  // Apply specific paint types to different areas (Claude Opus 4 feature)
  async applyPaintSpecifications(
    elements: DetectedElement[],
    paintSpecs: { [area: string]: string }
  ): Promise<DetectedElement[]> {
    return elements.map(element => {
      if (element.type === 'wall' || element.type === 'room') {
        const area = element.properties.material || element.category || 'default';
        const paintType = paintSpecs[area] || paintSpecs.default || 'P1';
        
        return {
          ...element,
          properties: {
            ...element.properties,
            paintType,
            paintHeight: element.measurements.height || 2.7
          }
        };
      }
      return element;
    });
  }

  // Export takeoff results
  async exportTakeoff(result: AITakeoffResult, format: 'json' | 'csv' | 'pdf' = 'json'): Promise<Blob> {
    switch (format) {
      case 'csv':
        return this.exportToCSV(result);
      case 'pdf':
        return this.exportToPDF(result);
      default:
        return new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    }
  }

  private exportToCSV(result: AITakeoffResult): Blob {
    const headers = ['Material', 'Category', 'Quantity', 'Unit', 'Unit Cost', 'Total Cost'];
    const rows = result.materials.map(m => [
      m.material,
      m.category,
      m.quantity.toString(),
      m.unit,
      (m.unitCost || 0).toFixed(2),
      (m.totalCost || 0).toFixed(2)
    ]);
    
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    return new Blob([csvContent], { type: 'text/csv' });
  }

  private exportToPDF(result: AITakeoffResult): Blob {
    const content = `Claude Opus 4 Professional Takeoff Report\n\nGenerated: ${result.timestamp}\nModel: ${result.summary.model || 'claude-4-opus-20250514'}\nTotal Materials: ${result.materials.length}\nTotal Elements: ${result.summary.totalElements}\nConfidence: ${Math.round((result.summary.confidence || 0) * 100)}%\nTotal Cost: $${result.materials.reduce((sum, m) => sum + (m.totalCost || 0), 0).toLocaleString()}`;
    return new Blob([content], { type: 'text/plain' });
  }
}

// Export singleton instance
export const aiTakeoffService = AITakeoffService.getInstance();
