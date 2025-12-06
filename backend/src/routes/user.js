import express from 'express';
import { query } from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/user/settings
// @desc    Get user settings
// @access  Private
router.get('/settings', authenticate, async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Get user settings
    const result = await query(
      'SELECT profile, notifications, preferences FROM user_settings WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      // No settings exist yet, return null so frontend can use defaults
      return res.json({
        success: true,
        data: { settings: null }
      });
    }

    const settings = result.rows[0];

    res.json({
      success: true,
      data: { settings }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/user/settings
// @desc    Update user settings
// @access  Private
router.put('/settings', authenticate, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { profile, notifications, preferences } = req.body;

    // Validate required fields
    if (!profile || !notifications || !preferences) {
      return res.status(400).json({
        success: false,
        error: { message: 'Profile, notifications, and preferences are required' }
      });
    }

    // Use UPSERT to insert or update settings
    const result = await query(
      `INSERT INTO user_settings (user_id, profile, notifications, preferences, created_at, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), NOW())
       ON CONFLICT (user_id) 
       DO UPDATE SET 
         profile = EXCLUDED.profile,
         notifications = EXCLUDED.notifications,
         preferences = EXCLUDED.preferences,
         updated_at = NOW()
       RETURNING profile, notifications, preferences`,
      [userId, JSON.stringify(profile), JSON.stringify(notifications), JSON.stringify(preferences)]
    );

    const settings = result.rows[0];

    res.json({
      success: true,
      data: { settings }
    });
  } catch (error) {
    console.error('Error updating user settings:', error);
    next(error);
  }
});

export default router;
