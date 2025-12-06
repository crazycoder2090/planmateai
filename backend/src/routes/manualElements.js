// Manual Elements API Routes
import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateManualElement, validateCoordinates, validateUUID } from '../middleware/validation.js';
import { query } from '../config/database.js';

const router = express.Router();

// GET /api/manual-elements/:planId - Get all manual elements for a plan
router.get('/:planId', 
  validateUUID('planId'),
  authenticate, 
  async (req, res) => {
    try {
      const { planId } = req.params;
      const userId = req.user.id;

      // Verify user has access to this plan
      const planCheck = await query(`
        SELECT p.id FROM plans p 
        JOIN projects pr ON p.project_id = pr.id 
        WHERE p.id = $1 AND pr.user_id = $2
      `, [planId, userId]);

      if (planCheck.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: { message: 'Plan not found or access denied' }
        });
      }

      const result = await query(`
        SELECT 
          id,
          element_type,
          geometry,
          measurements,
          position,
          label,
          category,
          material_type,
          notes,
          style,
          is_override,
          overrides_ai_element_id,
          confidence,
          created_at,
          updated_at
        FROM manual_elements 
        WHERE plan_id = $1 
        ORDER BY created_at ASC
      `, [planId]);

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      console.error('Error fetching manual elements:', error);
      res.status(500).json({ 
        success: false,
        error: { message: 'Failed to fetch manual elements' }
      });
    }
  }
);

// POST /api/manual-elements/:planId - Create new manual element
router.post('/:planId', 
  validateUUID('planId'),
  authenticate, 
  validateManualElement,
  validateCoordinates,
  async (req, res) => {
    try {
      const { planId } = req.params;
      const userId = req.user.id;
      const {
        elementType,
        geometry,
        measurements,
        position,
        label,
        category,
        materialType,
        notes,
        style,
        isOverride,
        overridesAiElementId
      } = req.body;

      // Verify user has access to this plan
      const planCheck = await query(`
        SELECT p.id FROM plans p 
        JOIN projects pr ON p.project_id = pr.id 
        WHERE p.id = $1 AND pr.user_id = $2
      `, [planId, userId]);

      if (planCheck.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: { message: 'Plan not found or access denied' }
        });
      }

      // If this is an override, mark the AI element as overridden
      if (isOverride && overridesAiElementId) {
        await query(`
          UPDATE detected_elements 
          SET is_overridden = TRUE 
          WHERE id = $1
        `, [overridesAiElementId]);
      }

      const result = await query(`
        INSERT INTO manual_elements (
          plan_id, user_id, element_type, geometry, measurements, position,
          label, category, material_type, notes, style, is_override, overrides_ai_element_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING *
      `, [
        planId, userId, elementType, JSON.stringify(geometry), 
        JSON.stringify(measurements), JSON.stringify(position),
        label, category, materialType, notes, JSON.stringify(style || {}),
        isOverride || false, overridesAiElementId
      ]);

      // Update the manual element with the overridden_by_manual_id
      if (isOverride && overridesAiElementId) {
        await query(`
          UPDATE detected_elements 
          SET overridden_by_manual_id = $1 
          WHERE id = $2
        `, [result.rows[0].id, overridesAiElementId]);
      }

      res.status(201).json({
        success: true,
        data: result.rows[0]
      });
    } catch (error) {
      console.error('Error creating manual element:', error);
      res.status(500).json({ 
        success: false,
        error: { message: 'Failed to create manual element' }
      });
    }
  }
);

// PUT /api/manual-elements/:elementId - Update manual element
router.put('/:elementId', 
  validateUUID('elementId'),
  authenticate, 
  validateManualElement,
  validateCoordinates,
  async (req, res) => {
    try {
      const { elementId } = req.params;
      const userId = req.user.id;
      const {
        elementType,
        geometry,
        measurements,
        position,
        label,
        category,
        materialType,
        notes,
        style
      } = req.body;

      // Verify user owns this element
      const elementCheck = await query(`
        SELECT me.id FROM manual_elements me
        JOIN plans p ON me.plan_id = p.id
        JOIN projects pr ON p.project_id = pr.id
        WHERE me.id = $1 AND pr.user_id = $2
      `, [elementId, userId]);

      if (elementCheck.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: { message: 'Element not found or access denied' }
        });
      }

      const result = await query(`
        UPDATE manual_elements SET
          element_type = $1,
          geometry = $2,
          measurements = $3,
          position = $4,
          label = $5,
          category = $6,
          material_type = $7,
          notes = $8,
          style = $9,
          updated_at = NOW()
        WHERE id = $10
        RETURNING *
      `, [
        elementType,
        JSON.stringify(geometry),
        JSON.stringify(measurements),
        JSON.stringify(position),
        label,
        category,
        materialType,
        notes,
        JSON.stringify(style || {}),
        elementId
      ]);

      res.json({
        success: true,
        data: result.rows[0]
      });
    } catch (error) {
      console.error('Error updating manual element:', error);
      res.status(500).json({ 
        success: false,
        error: { message: 'Failed to update manual element' }
      });
    }
  }
);

// DELETE /api/manual-elements/:elementId - Delete manual element
router.delete('/:elementId', 
  validateUUID('elementId'),
  authenticate, 
  async (req, res) => {
    try {
      const { elementId } = req.params;
      const userId = req.user.id;

      // Get element details and verify ownership
      const elementResult = await query(`
        SELECT me.*, p.project_id FROM manual_elements me
        JOIN plans p ON me.plan_id = p.id
        JOIN projects pr ON p.project_id = pr.id
        WHERE me.id = $1 AND pr.user_id = $2
      `, [elementId, userId]);

      if (elementResult.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: { message: 'Element not found or access denied' }
        });
      }

      const element = elementResult.rows[0];

      // If this was an override, restore the AI element
      if (element.is_override && element.overrides_ai_element_id) {
        await query(`
          UPDATE detected_elements 
          SET is_overridden = FALSE, overridden_by_manual_id = NULL
          WHERE id = $1
        `, [element.overrides_ai_element_id]);
      }

      // Delete the manual element
      await query('DELETE FROM manual_elements WHERE id = $1', [elementId]);

      res.json({
        success: true,
        message: 'Manual element deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting manual element:', error);
      res.status(500).json({ 
        success: false,
        error: { message: 'Failed to delete manual element' }
      });
    }
  }
);

// GET /api/manual-elements/:planId/combined - Get AI + Manual elements combined
router.get('/:planId/combined', 
  validateUUID('planId'),
  authenticate, 
  async (req, res) => {
    try {
      const { planId } = req.params;
      const userId = req.user.id;

      // Verify user has access to this plan
      const planCheck = await query(`
        SELECT p.id FROM plans p 
        JOIN projects pr ON p.project_id = pr.id 
        WHERE p.id = $1 AND pr.user_id = $2
      `, [planId, userId]);

      if (planCheck.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: { message: 'Plan not found or access denied' }
        });
      }

      // Get AI elements that haven't been overridden
      const aiElements = await query(`
        SELECT 
          id,
          'ai' as source,
          element_type,
          measurements,
          position,
          confidence,
          created_at,
          NULL as geometry,
          NULL as label,
          NULL as category,
          NULL as material_type,
          NULL as notes,
          '{}' as style
        FROM detected_elements 
        WHERE plan_id = $1 AND is_overridden = FALSE
      `, [planId]);

      // Get manual elements
      const manualElements = await query(`
        SELECT 
          id,
          'manual' as source,
          element_type,
          measurements,
          position,
          confidence,
          created_at,
          geometry,
          label,
          category,
          material_type,
          notes,
          style
        FROM manual_elements 
        WHERE plan_id = $1
      `, [planId]);

      const combined = [
        ...aiElements.rows,
        ...manualElements.rows
      ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

      res.json({
        success: true,
        data: {
          elements: combined,
          stats: {
            aiElements: aiElements.rows.length,
            manualElements: manualElements.rows.length,
            total: combined.length
          }
        }
      });
    } catch (error) {
      console.error('Error fetching combined elements:', error);
      res.status(500).json({ 
        success: false,
        error: { message: 'Failed to fetch combined elements' }
      });
    }
  }
);

export default router;
