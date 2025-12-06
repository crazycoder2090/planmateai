import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
import { query } from '../config/database.js';
import { authenticate, authorizeProject } from '../middleware/auth.js';
import { validateUUID } from '../middleware/validation.js';
import { uploadSingle, uploadMultiple, handleUploadError, getFileUrl, getAbsolutePath } from '../middleware/upload.js';
import { claudeFilesService } from '../services/claudeFiles.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Function to generate thumbnail for uploaded plan
const generateThumbnail = async (filePath, fileName) => {
  try {
    const thumbnailPath = path.join(__dirname, '../../uploads/thumbnails', `thumb_${fileName}`);
    
    // Generate thumbnail (300x300 max, maintain aspect ratio)
    await sharp(filePath)
      .resize(300, 300, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .jpeg({ quality: 80 })
      .toFile(thumbnailPath);
      
    return getFileUrl(`thumb_${fileName}`, 'thumbnails');
  } catch (error) {
    console.error('Error generating thumbnail:', error);
    return null;
  }
};



// @route   POST /api/upload/plan/:projectId
// @desc    Upload a single plan to a project
// @access  Private
router.post('/plan/:projectId', 
  validateUUID('projectId'), 
  authorizeProject, 
  uploadSingle, 
  handleUploadError, 
  async (req, res, next) => {
    try {
      const projectId = req.params.projectId;
      const file = req.file;

      if (!file) {
        return res.status(400).json({
          success: false,
          error: { message: 'No file uploaded' }
        });
      }

      // Generate thumbnail if it's an image
      let thumbnailUrl = null;
      if (file.mimetype.startsWith('image/')) {
        thumbnailUrl = await generateThumbnail(file.path, file.filename);
      }

      // Save plan to database
      const result = await query(
        `INSERT INTO plans (project_id, name, file_path, file_size, file_type, thumbnail_path) 
         VALUES ($1, $2, $3, $4, $5, $6) 
         RETURNING *`,
        [
          projectId,
          file.originalname,
          getFileUrl(file.filename),
          file.size,
          file.mimetype,
          thumbnailUrl
        ]
      );

      const plan = result.rows[0];

      // Upload to Claude Files API in background (don't wait for completion)
      if (claudeFilesService) {
        claudeFilesService.uploadPlanFile(plan.id).catch(error => {
          console.error('Background Claude Files API upload failed:', error);
        });
      }

      // Add chat message about upload
      await query(
        `INSERT INTO chat_messages (project_id, role, content) 
         VALUES ($1, 'assistant', $2)`,
        [
          projectId,
          `📁 Plan "${file.originalname}" uploaded successfully! You can now analyze it to detect elements and calculate materials. The file is also being prepared for AI chat - you'll be able to ask questions about this specific plan soon!`
        ]
      );

      res.status(201).json({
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
  }
);

// @route   POST /api/upload/plans/:projectId
// @desc    Upload multiple plans to a project
// @access  Private
router.post('/plans/:projectId', 
  validateUUID('projectId'), 
  authorizeProject, 
  uploadMultiple, 
  handleUploadError, 
  async (req, res, next) => {
    try {
      const projectId = req.params.projectId;
      const files = req.files;

      if (!files || files.length === 0) {
        return res.status(400).json({
          success: false,
          error: { message: 'No files uploaded' }
        });
      }

      const uploadedPlans = [];

      // Process each file
      for (const file of files) {
        try {
          // Generate thumbnail if it's an image
          let thumbnailUrl = null;
          if (file.mimetype.startsWith('image/')) {
            thumbnailUrl = await generateThumbnail(file.path, file.filename);
          }

          // Save plan to database
          const result = await query(
            `INSERT INTO plans (project_id, name, file_path, file_size, file_type, thumbnail_path) 
             VALUES ($1, $2, $3, $4, $5, $6) 
             RETURNING *`,
            [
              projectId,
              file.originalname,
              getFileUrl(file.filename),
              file.size,
              file.mimetype,
              thumbnailUrl
            ]
          );

          const plan = result.rows[0];

          // Upload to Claude Files API in background
          if (claudeFilesService) {
            claudeFilesService.uploadPlanFile(plan.id).catch(error => {
              console.error('Background Claude Files API upload failed:', error);
            });
          }

          uploadedPlans.push({
            ...plan,
            fileUrl: plan.file_path,
            thumbnailUrl: plan.thumbnail_path
          });
        } catch (error) {
          console.error(`Error processing file ${file.originalname}:`, error);
          // Continue with other files
        }
      }

      // Add chat message about uploads
      await query(
        `INSERT INTO chat_messages (project_id, role, content) 
         VALUES ($1, 'assistant', $2)`,
        [
          projectId,
          `📁 Successfully uploaded ${uploadedPlans.length} plan(s)! You can now analyze them to detect elements and calculate materials. The files are also being prepared for AI chat - you'll be able to ask questions about these specific plans soon!`
        ]
      );

      res.status(201).json({
        success: true,
        data: { 
          plans: uploadedPlans,
          message: `Successfully uploaded ${uploadedPlans.length} plan(s)`
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// @route   GET /api/upload/progress/:sessionId
// @desc    Get upload progress (for future enhancement)
// @access  Private
router.get('/progress/:sessionId', (req, res) => {
  // This is a placeholder for future upload progress tracking
  res.json({
    success: true,
    data: {
      sessionId: req.params.sessionId,
      progress: 100,
      status: 'completed'
    }
  });
});

export default router;
