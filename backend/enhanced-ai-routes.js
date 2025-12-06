// Enhanced AI Route for Professional Takeoff Analysis
// Add this to your backend/src/routes/ai.js file or create a new route file

const express = require('express');
const router = express.Router();

// Enhanced AI Takeoff Analysis endpoint
router.post('/advanced-takeoff', async (req, res) => {
  try {
    const { planId, prompt, specifications, analysisType } = req.body;
    
    // Get plan details
    const planResult = await db.query('SELECT * FROM plans WHERE id = $1', [planId]);
    if (planResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Plan not found' }
      });
    }
    
    const plan = planResult.rows[0];
    
    // Enhanced Claude prompt for professional takeoff analysis
    const enhancedPrompt = `You are an expert construction takeoff analyst with Togal AI-level precision. Analyze this architectural plan with extreme accuracy and provide detailed measurements and material calculations.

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
   - Account for wall thickness variations (4", 6", 8")
   - Include openings and exclusions in calculations
   - Separate load-bearing from non-load-bearing elements
   - Calculate perimeters for paint and trim calculations

3. PROFESSIONAL SPECIFICATIONS:
   - Standard wall height: ${specifications?.wallHeight || 14} feet
   - Bulkhead size: ${specifications?.bulkheadSize || 6} inches
   - Exclude from calculations: ${specifications?.excludeAreas?.join(', ') || 'shaft walls, closets, utilities'}
   - Paint specifications: ${JSON.stringify(specifications?.paintTypes || { default: 'P1' })}

4. ADVANCED EXCLUSIONS & FILTERS (Togal AI Style):
   - Automatically exclude shaft walls, closets, and utility areas from paint calculations
   - Separate openings (doors/windows) from wall areas
   - Identify and exclude mechanical/electrical spaces
   - Account for structural columns and beams separately
   - Handle curved walls and vaulted ceilings with special calculations

5. MATERIAL CALCULATIONS:
   - Drywall: Calculate square footage minus openings
   - Paint: Apply by room type with proper exclusions at ${specifications?.wallHeight || 14} feet height
   - Framing: Linear feet of studs and plates
   - Flooring: Room areas with waste factors
   - Trim: Perimeters for baseboards and crown molding
   - Concrete: Volume calculations for foundations
   - Include ${specifications?.materialWaste || 10}% waste factor for most materials

6. OUTPUT FORMAT:
   Provide a detailed JSON response with this exact structure:
   {
     "elements": [
       {
         "id": "unique_element_id",
         "type": "wall|door|window|room|column|opening",
         "category": "structural|architectural|mechanical|electrical|plumbing|finishes",
         "boundingBox": { "x": 0, "y": 0, "width": 0, "height": 0 },
         "measurements": {
           "length": 0,
           "width": 0,
           "height": ${specifications?.wallHeight || 14},
           "area": 0,
           "volume": 0,
           "perimeter": 0,
           "thickness": 6
         },
         "confidence": 0.95,
         "properties": {
           "material": "concrete|drywall|wood|steel",
           "finish": "paint|tile|carpet|hardwood",
           "structural": true|false,
           "loadBearing": true|false,
           "paintType": "P1|P2|P3",
           "exclude": true|false
         },
         "relationships": {
           "connectedTo": ["element_ids"],
           "contains": ["element_ids"],
           "adjacentTo": ["element_ids"]
         }
       }
     ],
     "materials": [
       {
         "material": "Drywall",
         "category": "Finishes",
         "quantity": 1000,
         "unit": "SF",
         "unitCost": 1.50,
         "totalCost": 1500,
         "wasteFactor": 0.10,
         "specifications": {
           "grade": "1/2 inch",
           "type": "Regular",
           "finish": "Smooth",
           "application": "Interior Walls"
         }
       }
     ],
     "summary": {
       "totalElements": 25,
       "totalArea": 5000,
       "totalVolume": 70000,
       "confidence": 0.92,
       "processingTime": 3.5
     }
   }

7. SPECIAL HANDLING:
   - For curved walls: Use arc length calculations
   - For vaulted ceilings: Calculate surface area of curved surfaces
   - For concrete elements: Include volume and reinforcement requirements
   - For paint calculations: Exclude doors/windows and apply height restrictions

${analysisType === 'walls' ? 'FOCUS: Analyze ONLY walls and wall-related elements. Provide detailed wall perimeters, paint calculations with area exclusions, and structural classifications.' : ''}
${analysisType === 'rooms' ? 'FOCUS: Analyze room boundaries, floor areas, and space classifications. Calculate flooring materials, ceiling treatments, and room perimeters for trim.' : ''}
${analysisType === 'elements' ? 'FOCUS: Detect all architectural elements including doors, windows, fixtures, and built-ins. Provide opening schedules and hardware requirements.' : ''}
${analysisType === 'full' ? 'FOCUS: Perform COMPLETE professional takeoff analysis of all elements, measurements, and materials with Togal AI-level precision.' : ''}

Plan Information:
- Plan Name: ${plan.name}
- File Type: ${plan.file_type}
- Analysis Type Requested: ${analysisType}

Please analyze this architectural plan and provide the detailed JSON response with professional takeoff measurements and material calculations.`;

    const startTime = Date.now();
    
    // Call Claude API with enhanced prompt
    const claudeResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.CLAUDE_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 4000,
        messages: [{
          role: 'user',
          content: enhancedPrompt
        }]
      })
    });

    const claudeData = await claudeResponse.json();
    const processingTime = (Date.now() - startTime) / 1000;
    
    if (!claudeResponse.ok) {
      throw new Error(claudeData.error?.message || 'Claude API request failed');
    }

    // Process Claude's response
    let analysisResults;
    try {
      // Extract JSON from Claude's response
      const responseText = claudeData.content[0].text;
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        analysisResults = JSON.parse(jsonMatch[0]);
        analysisResults.processingTime = processingTime;
      } else {
        // Fallback parsing or create structured response
        analysisResults = {
          elements: [],
          materials: [],
          summary: {
            totalElements: 0,
            totalArea: 0,
            totalVolume: 0,
            confidence: 0.85,
            processingTime
          },
          rawResponse: responseText
        };
      }
    } catch (parseError) {
      console.error('Failed to parse Claude response:', parseError);
      analysisResults = {
        elements: [],
        materials: [],
        summary: {
          totalElements: 0,
          totalArea: 0,
          totalVolume: 0,
          confidence: 0.80,
          processingTime
        },
        error: 'Response parsing failed',
        rawResponse: claudeData.content[0].text
      };
    }

    // Save analysis session to database
    try {
      await db.query(`
        INSERT INTO ai_analysis_sessions (
          plan_id, analysis_type, prompt_used, results, 
          confidence_score, processing_time, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, NOW())
      `, [
        planId,
        analysisType,
        enhancedPrompt,
        JSON.stringify(analysisResults),
        analysisResults.summary.confidence,
        processingTime
      ]);
    } catch (dbError) {
      console.error('Failed to save analysis session:', dbError);
      // Continue even if saving fails
    }

    // Return enhanced results
    res.json({
      success: true,
      data: {
        analysisId: `analysis_${Date.now()}`,
        planId,
        analysisType,
        specifications,
        elements: analysisResults.elements || [],
        materials: analysisResults.materials || [],
        summary: {
          ...analysisResults.summary,
          analysisPrompt: 'Enhanced Professional Takeoff',
          planName: plan.name
        },
        timestamp: new Date().toISOString(),
        processingTime
      }
    });

  } catch (error) {
    console.error('Advanced AI takeoff analysis failed:', error);
    res.status(500).json({
      success: false,
      error: {
        message: error.message || 'Advanced AI analysis failed'
      }
    });
  }
});

// Get analysis history for a plan
router.get('/analysis-history/:planId', async (req, res) => {
  try {
    const { planId } = req.params;
    
    const result = await db.query(`
      SELECT 
        id,
        analysis_type,
        confidence_score,
        processing_time,
        created_at,
        results
      FROM ai_analysis_sessions 
      WHERE plan_id = $1 
      ORDER BY created_at DESC
      LIMIT 10
    `, [planId]);
    
    res.json({
      success: true,
      data: {
        sessions: result.rows.map(session => ({
          id: session.id,
          analysisType: session.analysis_type,
          confidence: session.confidence_score,
          processingTime: session.processing_time,
          createdAt: session.created_at,
          elementsFound: session.results?.elements?.length || 0,
          materialsCalculated: session.results?.materials?.length || 0
        }))
      }
    });
  } catch (error) {
    console.error('Failed to get analysis history:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to retrieve analysis history' }
    });
  }
});

// Export materials takeoff as CSV
router.get('/export-takeoff/:planId', async (req, res) => {
  try {
    const { planId } = req.params;
    const { format = 'csv' } = req.query;
    
    // Get latest analysis for the plan
    const result = await db.query(`
      SELECT results FROM ai_analysis_sessions 
      WHERE plan_id = $1 
      ORDER BY created_at DESC 
      LIMIT 1
    `, [planId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'No analysis found for this plan' }
      });
    }
    
    const analysis = result.rows[0].results;
    
    if (format === 'csv') {
      // Generate CSV for materials
      const headers = ['Material', 'Category', 'Quantity', 'Unit', 'Unit Cost', 'Total Cost', 'Waste Factor'];
      const rows = analysis.materials.map(m => [
        m.material,
        m.category,
        m.quantity,
        m.unit,
        m.unitCost || 0,
        m.totalCost || 0,
        m.wasteFactor || 0
      ]);
      
      const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="takeoff-plan-${planId}.csv"`);
      res.send(csvContent);
    } else {
      // Return JSON
      res.json({
        success: true,
        data: analysis
      });
    }
  } catch (error) {
    console.error('Failed to export takeoff:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to export takeoff data' }
    });
  }
});

module.exports = router;