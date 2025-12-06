import express from 'express';
import { query } from '../config/database.js';
import { authenticate, authorizeProject } from '../middleware/auth.js';
import { validate, schemas, validateUUID } from '../middleware/validation.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   GET /api/projects
// @desc    Get all projects for the authenticated user
// @access  Private
router.get('/', async (req, res, next) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Get projects with plan count and total cost
    const result = await query(`
      SELECT 
        p.*,
        COUNT(pl.id) as plan_count,
        COALESCE(SUM(m.unit_cost * m.quantity), 0) as calculated_total_cost
      FROM projects p
      LEFT JOIN plans pl ON p.id = pl.project_id
      LEFT JOIN materials m ON p.id = m.project_id
      WHERE p.user_id = $1
      GROUP BY p.id
      ORDER BY p.updated_at DESC
      LIMIT $2 OFFSET $3
    `, [userId, limit, offset]);

    // Get total count for pagination
    const countResult = await query(
      'SELECT COUNT(*) FROM projects WHERE user_id = $1',
      [userId]
    );

    const totalProjects = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(totalProjects / limit);

    res.json({
      success: true,
      data: {
        projects: result.rows,
        pagination: {
          currentPage: page,
          totalPages,
          totalProjects,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/projects/:id
// @desc    Get a specific project with details
// @access  Private
router.get('/:id', validateUUID('id'), authorizeProject, async (req, res, next) => {
  try {
    const projectId = req.params.id;

    // Get project details
    const projectResult = await query(
      'SELECT * FROM projects WHERE id = $1',
      [projectId]
    );

    if (projectResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Project not found' }
      });
    }

    const project = projectResult.rows[0];

    // Get plans
    const plansResult = await query(`
      SELECT 
        p.*,
        COUNT(de.id) as detected_elements_count
      FROM plans p
      LEFT JOIN detected_elements de ON p.id = de.plan_id
      WHERE p.project_id = $1
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `, [projectId]);

    // Get materials
    const materialsResult = await query(
      'SELECT * FROM materials WHERE project_id = $1 ORDER BY category, name',
      [projectId]
    );

    // Get recent chat messages
    const chatResult = await query(
      'SELECT * FROM chat_messages WHERE project_id = $1 ORDER BY created_at DESC LIMIT 20',
      [projectId]
    );

    // Calculate total cost
    const totalCost = materialsResult.rows.reduce((sum, material) => {
      return sum + (parseFloat(material.unit_cost) * parseFloat(material.quantity));
    }, 0);

    res.json({
      success: true,
      data: {
        project: {
          ...project,
          calculated_total_cost: totalCost
        },
        plans: plansResult.rows,
        materials: materialsResult.rows,
        recentChatMessages: chatResult.rows.reverse() // Reverse to show oldest first
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/projects
// @desc    Create a new project
// @access  Private
router.post('/', validate(schemas.project), async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const userId = req.user.id;

    const result = await query(
      `INSERT INTO projects (user_id, name, description) 
       VALUES ($1, $2, $3) 
       RETURNING *`,
      [userId, name, description || '']
    );

    const project = result.rows[0];

    // Add initial welcome chat message
    await query(
      `INSERT INTO chat_messages (project_id, role, content) 
       VALUES ($1, 'assistant', $2)`,
      [
        project.id,
        `Welcome to your new project "${name}"! Upload some plans and I'll help you analyze them and calculate material takeoffs.`
      ]
    );

    res.status(201).json({
      success: true,
      data: { project }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/projects/:id
// @desc    Update a project
// @access  Private
router.put('/:id', validateUUID('id'), authorizeProject, validate(schemas.project), async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const projectId = req.params.id;

    const result = await query(
      `UPDATE projects 
       SET name = $1, description = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3 
       RETURNING *`,
      [name, description || '', projectId]
    );

    const project = result.rows[0];

    res.json({
      success: true,
      data: { project }
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/projects/:id
// @desc    Delete a project
// @access  Private
router.delete('/:id', validateUUID('id'), authorizeProject, async (req, res, next) => {
  try {
    const projectId = req.params.id;

    // Delete project (cascade will handle related records)
    const result = await query(
      'DELETE FROM projects WHERE id = $1 RETURNING name',
      [projectId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Project not found' }
      });
    }

    res.json({
      success: true,
      data: { message: `Project "${result.rows[0].name}" deleted successfully` }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/projects/:id/stats
// @desc    Get project statistics
// @access  Private
router.get('/:id/stats', validateUUID('id'), authorizeProject, async (req, res, next) => {
  try {
    const projectId = req.params.id;

    // Get various statistics
    const statsResult = await query(`
      SELECT 
        COUNT(DISTINCT pl.id) as total_plans,
        COUNT(DISTINCT de.id) as total_detected_elements,
        COUNT(DISTINCT m.id) as total_materials,
        COUNT(DISTINCT cm.id) as total_chat_messages,
        COALESCE(SUM(m.unit_cost * m.quantity), 0) as total_cost,
        COUNT(DISTINCT as_session.id) as analysis_sessions
      FROM projects p
      LEFT JOIN plans pl ON p.id = pl.project_id
      LEFT JOIN detected_elements de ON pl.id = de.plan_id
      LEFT JOIN materials m ON p.id = m.project_id
      LEFT JOIN chat_messages cm ON p.id = cm.project_id
      LEFT JOIN analysis_sessions as_session ON pl.id = as_session.plan_id
      WHERE p.id = $1
      GROUP BY p.id
    `, [projectId]);

    // Get material breakdown by category
    const materialBreakdownResult = await query(`
      SELECT 
        category,
        COUNT(*) as item_count,
        SUM(unit_cost * quantity) as category_cost
      FROM materials 
      WHERE project_id = $1
      GROUP BY category
      ORDER BY category_cost DESC
    `, [projectId]);

    // Get recent activity
    const recentActivityResult = await query(`
      (SELECT 'plan_upload' as activity_type, name as item_name, created_at as activity_date
       FROM plans WHERE project_id = $1)
      UNION ALL
      (SELECT 'material_add' as activity_type, name as item_name, created_at as activity_date
       FROM materials WHERE project_id = $1)
      UNION ALL
      (SELECT 'chat_message' as activity_type, LEFT(content, 50) as item_name, created_at as activity_date
       FROM chat_messages WHERE project_id = $1 AND role = 'user')
      ORDER BY activity_date DESC
      LIMIT 10
    `, [projectId]);

    const stats = statsResult.rows[0];

    res.json({
      success: true,
      data: {
        overview: {
          totalPlans: parseInt(stats.total_plans),
          totalDetectedElements: parseInt(stats.total_detected_elements),
          totalMaterials: parseInt(stats.total_materials),
          totalChatMessages: parseInt(stats.total_chat_messages),
          totalCost: parseFloat(stats.total_cost),
          analysisSessions: parseInt(stats.analysis_sessions)
        },
        materialBreakdown: materialBreakdownResult.rows,
        recentActivity: recentActivityResult.rows
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
