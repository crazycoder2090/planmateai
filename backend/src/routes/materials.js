import express from 'express';
import { query } from '../config/database.js';
import { authenticate, authorizeProject } from '../middleware/auth.js';
import { validate, schemas, validateUUID } from '../middleware/validation.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   GET /api/materials/project/:projectId
// @desc    Get all materials for a project
// @access  Private
router.get('/project/:projectId', validateUUID('projectId'), authorizeProject, async (req, res, next) => {
  try {
    const projectId = req.params.projectId;
    const category = req.query.category;
    const phase = req.query.phase;

    let queryText = 'SELECT * FROM materials WHERE project_id = $1';
    let queryParams = [projectId];

    // Add filters
    if (category) {
      queryText += ' AND category = $2';
      queryParams.push(category);
    }

    if (phase) {
      const paramIndex = queryParams.length + 1;
      queryText += ` AND phase = $${paramIndex}`;
      queryParams.push(phase);
    }

    queryText += ' ORDER BY category, name';

    const result = await query(queryText, queryParams);

    // Calculate totals by category
    const categoryTotals = await query(`
      SELECT 
        category,
        COUNT(*) as item_count,
        SUM(unit_cost * quantity) as total_cost,
        SUM(quantity) as total_quantity
      FROM materials 
      WHERE project_id = $1
      GROUP BY category
      ORDER BY total_cost DESC
    `, [projectId]);

    // Calculate overall totals
    const overallTotal = await query(`
      SELECT 
        COUNT(*) as total_items,
        SUM(unit_cost * quantity) as total_cost,
        SUM(quantity) as total_quantity
      FROM materials 
      WHERE project_id = $1
    `, [projectId]);

    res.json({
      success: true,
      data: {
        materials: result.rows,
        categoryTotals: categoryTotals.rows,
        overallTotal: overallTotal.rows[0]
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/materials/:id
// @desc    Get a specific material
// @access  Private
router.get('/:id', validateUUID('id'), async (req, res, next) => {
  try {
    const materialId = req.params.id;
    const userId = req.user.id;

    // Get material with project verification
    const result = await query(`
      SELECT m.*, p.name as project_name
      FROM materials m
      JOIN projects p ON m.project_id = p.id
      WHERE m.id = $1 AND p.user_id = $2
    `, [materialId, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Material not found or access denied' }
      });
    }

    const material = result.rows[0];

    res.json({
      success: true,
      data: { material }
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/materials/project/:projectId
// @desc    Add a new material to a project
// @access  Private
router.post('/project/:projectId', 
  validateUUID('projectId'), 
  authorizeProject, 
  validate(schemas.material), 
  async (req, res, next) => {
    try {
      const projectId = req.params.projectId;
      const { name, category, unit, unit_cost, quantity, phase, supplier, notes } = req.body;

      const result = await query(
        `INSERT INTO materials (project_id, name, category, unit, unit_cost, quantity, phase, supplier, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [projectId, name, category, unit, unit_cost, quantity || 0, phase, supplier, notes]
      );

      const material = result.rows[0];

      res.status(201).json({
        success: true,
        data: { material }
      });
    } catch (error) {
      next(error);
    }
  }
);

// @route   PUT /api/materials/:id
// @desc    Update a material
// @access  Private
router.put('/:id', validateUUID('id'), validate(schemas.material), async (req, res, next) => {
  try {
    const materialId = req.params.id;
    const userId = req.user.id;
    const { name, category, unit, unit_cost, quantity, phase, supplier, notes } = req.body;

    // Verify user access
    const accessResult = await query(`
      SELECT m.id
      FROM materials m
      JOIN projects p ON m.project_id = p.id
      WHERE m.id = $1 AND p.user_id = $2
    `, [materialId, userId]);

    if (accessResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Material not found or access denied' }
      });
    }

    // Update material
    const result = await query(
      `UPDATE materials 
       SET name = $1, category = $2, unit = $3, unit_cost = $4, quantity = $5, 
           phase = $6, supplier = $7, notes = $8, updated_at = CURRENT_TIMESTAMP
       WHERE id = $9
       RETURNING *`,
      [name, category, unit, unit_cost, quantity, phase, supplier, notes, materialId]
    );

    const material = result.rows[0];

    res.json({
      success: true,
      data: { material }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PATCH /api/materials/:id/quantity
// @desc    Update only the quantity of a material (for quick updates)
// @access  Private
router.patch('/:id/quantity', validateUUID('id'), async (req, res, next) => {
  try {
    const materialId = req.params.id;
    const userId = req.user.id;
    const { quantity } = req.body;

    if (quantity === undefined || quantity < 0) {
      return res.status(400).json({
        success: false,
        error: { message: 'Valid quantity is required' }
      });
    }

    // Verify user access and update
    const result = await query(`
      UPDATE materials 
      SET quantity = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 
      AND project_id IN (SELECT id FROM projects WHERE user_id = $3)
      RETURNING *
    `, [quantity, materialId, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Material not found or access denied' }
      });
    }

    const material = result.rows[0];

    res.json({
      success: true,
      data: { material }
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/materials/:id
// @desc    Delete a material
// @access  Private
router.delete('/:id', validateUUID('id'), async (req, res, next) => {
  try {
    const materialId = req.params.id;
    const userId = req.user.id;

    // Verify user access and delete
    const result = await query(`
      DELETE FROM materials 
      WHERE id = $1 
      AND project_id IN (SELECT id FROM projects WHERE user_id = $2)
      RETURNING name
    `, [materialId, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Material not found or access denied' }
      });
    }

    res.json({
      success: true,
      data: { message: `Material "${result.rows[0].name}" deleted successfully` }
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/materials/project/:projectId/bulk
// @desc    Add multiple materials to a project at once
// @access  Private
router.post('/project/:projectId/bulk', 
  validateUUID('projectId'), 
  authorizeProject, 
  async (req, res, next) => {
    try {
      const projectId = req.params.projectId;
      const { materials } = req.body;

      if (!Array.isArray(materials) || materials.length === 0) {
        return res.status(400).json({
          success: false,
          error: { message: 'Materials array is required' }
        });
      }

      const addedMaterials = [];
      const errors = [];

      // Process each material
      for (let i = 0; i < materials.length; i++) {
        try {
          const material = materials[i];
          
          // Validate required fields
          if (!material.name || !material.category || !material.unit || material.unit_cost === undefined) {
            errors.push({
              index: i,
              error: 'Missing required fields: name, category, unit, unit_cost'
            });
            continue;
          }

          const result = await query(
            `INSERT INTO materials (project_id, name, category, unit, unit_cost, quantity, phase, supplier, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING *`,
            [
              projectId,
              material.name,
              material.category,
              material.unit,
              material.unit_cost,
              material.quantity || 0,
              material.phase || null,
              material.supplier || null,
              material.notes || null
            ]
          );

          addedMaterials.push(result.rows[0]);
        } catch (error) {
          errors.push({
            index: i,
            error: error.message
          });
        }
      }

      res.status(201).json({
        success: true,
        data: {
          addedMaterials,
          addedCount: addedMaterials.length,
          errors,
          errorCount: errors.length
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// @route   GET /api/materials/project/:projectId/export
// @desc    Export materials to CSV format
// @access  Private
router.get('/project/:projectId/export', validateUUID('projectId'), authorizeProject, async (req, res, next) => {
  try {
    const projectId = req.params.projectId;

    const result = await query(`
      SELECT 
        name,
        category,
        unit,
        unit_cost,
        quantity,
        (unit_cost * quantity) as total_cost,
        phase,
        supplier,
        notes,
        created_at,
        updated_at
      FROM materials 
      WHERE project_id = $1
      ORDER BY category, name
    `, [projectId]);

    // Convert to CSV format
    const materials = result.rows;
    
    if (materials.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'No materials found for export' }
      });
    }

    // Create CSV header
    const headers = [
      'Name', 'Category', 'Unit', 'Unit Cost', 'Quantity', 'Total Cost',
      'Phase', 'Supplier', 'Notes', 'Created At', 'Updated At'
    ];

    // Create CSV rows
    const csvRows = [headers.join(',')];
    
    materials.forEach(material => {
      const row = [
        `"${material.name}"`,
        `"${material.category}"`,
        `"${material.unit}"`,
        material.unit_cost,
        material.quantity,
        material.total_cost,
        `"${material.phase || ''}"`,
        `"${material.supplier || ''}"`,
        `"${material.notes || ''}"`,
        `"${material.created_at}"`,
        `"${material.updated_at}"`
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = csvRows.join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="materials-export.csv"');
    res.send(csvContent);
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/materials/categories
// @desc    Get list of material categories for autocomplete
// @access  Private
router.get('/categories', async (req, res, next) => {
  try {
    const userId = req.user.id;

    const result = await query(`
      SELECT DISTINCT category, COUNT(*) as usage_count
      FROM materials m
      JOIN projects p ON m.project_id = p.id
      WHERE p.user_id = $1
      GROUP BY category
      ORDER BY usage_count DESC, category
    `, [userId]);

    // Also include common categories
    const commonCategories = [
      'Framing', 'Finishes', 'Electrical', 'Plumbing', 'HVAC',
      'Roofing', 'Foundation', 'Insulation', 'Drywall', 'Flooring'
    ];

    const userCategories = result.rows.map(row => row.category);
    const allCategories = [...new Set([...userCategories, ...commonCategories])];

    res.json({
      success: true,
      data: { 
        categories: allCategories,
        userCategories: result.rows
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
