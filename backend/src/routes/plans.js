import express from 'express';
import { query } from '../config/database.js';
import { authenticate, authorizeProject } from '../middleware/auth.js';
import { validate, schemas, validateUUID } from '../middleware/validation.js';
import { deleteFile, getAbsolutePath } from '../middleware/upload.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   GET /api/plans/:id
// @desc    Get a specific plan with detected elements
// @access  Private
router.get('/:id', validateUUID('id'), async (req, res, next) => {
  try {
    const planId = req.params.id;
    const userId = req.user.id;

    // Get plan with project verification
    const planResult = await query(`
      SELECT p.*, pr.user_id, pr.name as project_name
      FROM plans p
      JOIN projects pr ON p.project_id = pr.id
      WHERE p.id = $1 AND pr.user_id = $2
    `, [planId, userId]);

    if (planResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Plan not found or access denied' }
      });
    }

    const plan = planResult.rows[0];

    // Get detected elements
    const elementsResult = await query(
      'SELECT * FROM detected_elements WHERE plan_id = $1 ORDER BY created_at',
      [planId]
    );

    // Get analysis sessions
    const sessionsResult = await query(
      'SELECT * FROM analysis_sessions WHERE plan_id = $1 ORDER BY created_at DESC',
      [planId]
    );

    res.json({
      success: true,
      data: {
        plan: {
          ...plan,
          fileUrl: plan.file_path,
          thumbnailUrl: plan.thumbnail_path
        },
        detectedElements: elementsResult.rows,
        analysisSessions: sessionsResult.rows
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/plans/:id
// @desc    Update plan details
// @access  Private
router.put('/:id', validateUUID('id'), validate(schemas.planUpdate), async (req, res, next) => {
  try {
    const planId = req.params.id;
    const userId = req.user.id;
    const { name } = req.body;

    // Verify user access
    const accessResult = await query(`
      SELECT p.id
      FROM plans p
      JOIN projects pr ON p.project_id = pr.id
      WHERE p.id = $1 AND pr.user_id = $2
    `, [planId, userId]);

    if (accessResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Plan not found or access denied' }
      });
    }

    // Update plan
    const result = await query(
      `UPDATE plans 
       SET name = COALESCE($1, name), updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 
       RETURNING *`,
      [name, planId]
    );

    const plan = result.rows[0];

    res.json({
      success: true,
      data: {
        plan: {
          ...plan,
          fileUrl: plan.file_path,
          thumbnailUrl: plan.thumbnail_path
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/plans/:id
// @desc    Delete a plan and its associated data
// @access  Private
router.delete('/:id', validateUUID('id'), async (req, res, next) => {
  try {
    const planId = req.params.id;
    const userId = req.user.id;

    // Get plan details and verify access
    const planResult = await query(`
      SELECT p.*, pr.user_id
      FROM plans p
      JOIN projects pr ON p.project_id = pr.id
      WHERE p.id = $1 AND pr.user_id = $2
    `, [planId, userId]);

    if (planResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Plan not found or access denied' }
      });
    }

    const plan = planResult.rows[0];

    // Delete physical files
    const filePath = getAbsolutePath(plan.file_path.split('/').pop());
    deleteFile(filePath);

    if (plan.thumbnail_path) {
      const thumbnailPath = getAbsolutePath(plan.thumbnail_path.split('/').pop(), 'thumbnails');
      deleteFile(thumbnailPath);
    }

    // Delete plan from database (cascade will handle related records)
    await query('DELETE FROM plans WHERE id = $1', [planId]);

    res.json({
      success: true,
      data: { message: `Plan "${plan.name}" deleted successfully` }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/plans/:id/elements
// @desc    Get detected elements for a plan
// @access  Private
router.get('/:id/elements', validateUUID('id'), async (req, res, next) => {
  try {
    const planId = req.params.id;
    const userId = req.user.id;

    // Verify user access
    const accessResult = await query(`
      SELECT p.id
      FROM plans p
      JOIN projects pr ON p.project_id = pr.id
      WHERE p.id = $1 AND pr.user_id = $2
    `, [planId, userId]);

    if (accessResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Plan not found or access denied' }
      });
    }

    // Get detected elements grouped by type
    const result = await query(`
      SELECT 
        element_type,
        COUNT(*) as count,
        AVG(confidence) as avg_confidence,
        JSON_AGG(
          JSON_BUILD_OBJECT(
            'id', id,
            'measurements', measurements,
            'position', position,
            'confidence', confidence,
            'created_at', created_at
          )
        ) as elements
      FROM detected_elements 
      WHERE plan_id = $1
      GROUP BY element_type
      ORDER BY element_type
    `, [planId]);

    res.json({
      success: true,
      data: { elementGroups: result.rows }
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/plans/:id/elements
// @desc    Manually add detected element to a plan
// @access  Private
router.post('/:id/elements', validateUUID('id'), async (req, res, next) => {
  try {
    const planId = req.params.id;
    const userId = req.user.id;
    const { element_type, measurements, position, confidence } = req.body;

    // Validate input
    if (!element_type || !measurements || !position) {
      return res.status(400).json({
        success: false,
        error: { message: 'element_type, measurements, and position are required' }
      });
    }

    const validTypes = ['wall', 'door', 'window', 'room'];
    if (!validTypes.includes(element_type)) {
      return res.status(400).json({
        success: false,
        error: { message: `element_type must be one of: ${validTypes.join(', ')}` }
      });
    }

    // Verify user access
    const accessResult = await query(`
      SELECT p.id
      FROM plans p
      JOIN projects pr ON p.project_id = pr.id
      WHERE p.id = $1 AND pr.user_id = $2
    `, [planId, userId]);

    if (accessResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Plan not found or access denied' }
      });
    }

    // Add detected element
    const result = await query(
      `INSERT INTO detected_elements (plan_id, element_type, measurements, position, confidence)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        planId,
        element_type,
        JSON.stringify(measurements),
        JSON.stringify(position),
        confidence || 1.0
      ]
    );

    const element = result.rows[0];

    res.status(201).json({
      success: true,
      data: { element }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/plans/:planId/elements/:elementId
// @desc    Update a detected element
// @access  Private
router.put('/:planId/elements/:elementId', 
  validateUUID('planId'), 
  validateUUID('elementId'), 
  async (req, res, next) => {
    try {
      const { planId, elementId } = req.params;
      const userId = req.user.id;
      const { measurements, position, confidence } = req.body;

      // Verify user access
      const accessResult = await query(`
        SELECT de.id
        FROM detected_elements de
        JOIN plans p ON de.plan_id = p.id
        JOIN projects pr ON p.project_id = pr.id
        WHERE de.id = $1 AND p.id = $2 AND pr.user_id = $3
      `, [elementId, planId, userId]);

      if (accessResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: { message: 'Element not found or access denied' }
        });
      }

      // Update element
      const result = await query(
        `UPDATE detected_elements 
         SET 
           measurements = COALESCE($1, measurements),
           position = COALESCE($2, position),
           confidence = COALESCE($3, confidence)
         WHERE id = $4
         RETURNING *`,
        [
          measurements ? JSON.stringify(measurements) : null,
          position ? JSON.stringify(position) : null,
          confidence,
          elementId
        ]
      );

      const element = result.rows[0];

      res.json({
        success: true,
        data: { element }
      });
    } catch (error) {
      next(error);
    }
  }
);

// @route   DELETE /api/plans/:planId/elements/:elementId
// @desc    Delete a detected element
// @access  Private
router.delete('/:planId/elements/:elementId', 
  validateUUID('planId'), 
  validateUUID('elementId'), 
  async (req, res, next) => {
    try {
      const { planId, elementId } = req.params;
      const userId = req.user.id;

      // Verify user access and delete
      const result = await query(`
        DELETE FROM detected_elements 
        WHERE id = $1 
        AND plan_id = $2
        AND plan_id IN (
          SELECT p.id 
          FROM plans p 
          JOIN projects pr ON p.project_id = pr.id 
          WHERE pr.user_id = $3
        )
        RETURNING element_type
      `, [elementId, planId, userId]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: { message: 'Element not found or access denied' }
        });
      }

      res.json({
        success: true,
        data: { message: 'Element deleted successfully' }
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
