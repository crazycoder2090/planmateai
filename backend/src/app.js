import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Import routes
import authRoutes from './routes/auth.js';
import userRoutes from './routes/user.js';
import projectRoutes from './routes/projects.js';
import planRoutes from './routes/plans.js';
import materialRoutes from './routes/materials.js';
import aiRoutes from './routes/ai.js';
import uploadRoutes from './routes/upload.js';
import manualElementRoutes from './routes/manualElements.js';

// Import middleware
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Security middleware with CORS-friendly settings and iframe support
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginEmbedderPolicy: false, // Allow cross-origin embedding
  frameguard: false, // Disable X-Frame-Options to allow iframe embedding
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      frameSrc: ["'self'", "http://localhost:5173", "http://127.0.0.1:5173"],
      frameAncestors: ["'self'", "http://localhost:5173", "http://127.0.0.1:5173"]
    }
  }
}));

// Enhanced CORS configuration
const corsOptions = {
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:3000'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With',
    'Accept',
    'Origin'
  ],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 86400 // 24 hours
};

app.use(cors(corsOptions));

// Handle preflight requests for all routes
app.options('*', cors(corsOptions));

// General middleware
app.use(compression());
app.use(morgan('combined'));

// API Routes that handle file uploads should come before general body parsers
app.use('/api/upload', uploadRoutes);

// General body parsers
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Apply rate limiting
app.use(limiter);

// Enhanced static file serving with CORS headers and PDF support
app.use('/uploads', express.static(path.join(__dirname, '../uploads'), {
  setHeaders: function (res, path, stat) {
    // Essential CORS headers for all static files
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Range, Content-Type, Authorization');
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    
    // CRITICAL: Allow iframe embedding by removing X-Frame-Options
    res.removeHeader('X-Frame-Options');
    
    // Essential headers for PDF and range request support
    res.set('Accept-Ranges', 'bytes');
    res.set('Access-Control-Expose-Headers', 'Accept-Ranges, Content-Encoding, Content-Length, Content-Range');
    
    // Set appropriate content types and disposition for different file types
    if (path.endsWith('.pdf')) {
      res.set('Content-Type', 'application/pdf');
      res.set('Content-Disposition', 'inline'); // Show in browser, not download
      // DON'T set X-Frame-Options for PDFs to allow cross-origin iframe embedding
    } else if (path.endsWith('.jpg') || path.endsWith('.jpeg')) {
      res.set('Content-Type', 'image/jpeg');
      res.set('Content-Disposition', 'inline');
    } else if (path.endsWith('.png')) {
      res.set('Content-Type', 'image/png');
      res.set('Content-Disposition', 'inline');
    } else if (path.endsWith('.webp')) {
      res.set('Content-Type', 'image/webp');
      res.set('Content-Disposition', 'inline');
    }
    
    // Cache control for better performance
    res.set('Cache-Control', 'public, max-age=31536000'); // 1 year cache
  }
}));

// Handle OPTIONS requests for static files (preflight)
app.options('/uploads/*', (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Range, Content-Type, Authorization');
  res.set('Access-Control-Max-Age', '86400'); // 24 hours
  res.status(204).send();
});

// Health check endpoints
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'PlanMate Backend is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'PlanMate API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/manual-elements', manualElementRoutes);

// Enhanced file serving route with range request support
app.get('/file/:projectId/:filename', async (req, res) => {
  try {
    const { projectId, filename } = req.params;
    const filePath = path.join(__dirname, '../uploads/plans', filename);
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers.range;
    
    // Set comprehensive CORS and file headers
    res.set({
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Range, Content-Type, Authorization',
      'Access-Control-Expose-Headers': 'Accept-Ranges, Content-Encoding, Content-Length, Content-Range',
      'Accept-Ranges': 'bytes',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Content-Type': filename.endsWith('.pdf') ? 'application/pdf' : 
                      filename.endsWith('.jpg') || filename.endsWith('.jpeg') ? 'image/jpeg' :
                      filename.endsWith('.png') ? 'image/png' :
                      filename.endsWith('.webp') ? 'image/webp' : 'application/octet-stream',
      'Content-Disposition': 'inline',
      'Cache-Control': 'public, max-age=31536000'
    });
    
    // CRITICAL: Allow iframe embedding for all files by not setting X-Frame-Options
    res.removeHeader('X-Frame-Options');
    
    // Handle range requests (crucial for PDF viewing)
    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunkSize = (end - start) + 1;
      
      res.set({
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Content-Length': chunkSize.toString()
      });
      
      res.status(206); // Partial Content
      const stream = fs.createReadStream(filePath, { start, end });
      stream.pipe(res);
    } else {
      // Serve full file
      res.set('Content-Length', fileSize.toString());
      const stream = fs.createReadStream(filePath);
      stream.pipe(res);
    }
  } catch (error) {
    console.error('File serving error:', error);
    res.status(500).json({ error: 'Failed to serve file' });
  }
});

// Test route to verify file serving
app.get('/test-file-serving', (req, res) => {
  res.json({
    message: 'File serving is configured',
    features: [
      'CORS enabled for all origins',
      'Range request support for PDFs',
      'Proper content-type headers',
      'Content-Disposition: inline for browser viewing',
      'Cache-Control for performance'
    ],
    usage: {
      'static': '/uploads/plans/filename.pdf',
      'enhanced': '/file/projectId/filename.pdf'
    }
  });
});

// Error handling middleware (must be last)
app.use(notFound);
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 PlanMate Backend running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🗄️ Database: ${process.env.DB_NAME}@${process.env.DB_HOST}:${process.env.DB_PORT}`);
  console.log(`📁 Upload directory: ${process.env.UPLOAD_DIR || 'uploads'}`);
  console.log(`🌐 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
  console.log(`🔧 Enhanced CORS and file serving enabled`);
  console.log(`📄 PDF range request support: ENABLED`);
  console.log(`🧪 Test file serving at: http://localhost:${PORT}/test-file-serving`);
});

export default app;
