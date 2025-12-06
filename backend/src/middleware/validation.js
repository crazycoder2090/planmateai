import Joi from 'joi';

// Generic validation middleware
export const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    
    if (error) {
      const errorMessage = error.details.map(detail => detail.message).join(', ');
      return res.status(400).json({
        success: false,
        error: { message: errorMessage }
      });
    }
    
    next();
  };
};

// Validation schemas
export const schemas = {
  // User registration
  register: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).max(128).required()
  }),

  // User login
  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  // Project creation/update
  project: Joi.object({
    name: Joi.string().min(2).max(255).required(),
    description: Joi.string().max(1000).allow('', null)
  }),

  // Material creation/update
  material: Joi.object({
    name: Joi.string().min(2).max(255).required(),
    category: Joi.string().min(2).max(100).required(),
    unit: Joi.string().min(1).max(20).required(),
    unit_cost: Joi.number().min(0).max(999999.99).required(),
    quantity: Joi.number().min(0).max(999999.99).default(0),
    phase: Joi.string().max(100).allow('', null),
    supplier: Joi.string().max(255).allow('', null),
    notes: Joi.string().max(1000).allow('', null)
  }),

  // Chat message
  chatMessage: Joi.object({
    message: Joi.string().min(1).max(2000).required(),
    context: Joi.string().max(5000).allow('', null)
  }),

  // Plan update
  planUpdate: Joi.object({
    name: Joi.string().min(2).max(255).allow(null)
  })
};

// File validation middleware
export const validateFile = (options = {}) => {
  const {
    maxSize = 50 * 1024 * 1024, // 50MB default
    allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  } = options;

  return (req, res, next) => {
    if (!req.file && !req.files) {
      return res.status(400).json({
        success: false,
        error: { message: 'No file uploaded' }
      });
    }

    const file = req.file || (req.files && req.files[0]);

    // Check file size
    if (file.size > maxSize) {
      return res.status(400).json({
        success: false,
        error: { message: `File too large. Maximum size is ${maxSize / (1024 * 1024)}MB` }
      });
    }

    // Check file type
    if (!allowedTypes.includes(file.mimetype)) {
      return res.status(400).json({
        success: false,
        error: { message: `Invalid file type. Allowed types: ${allowedTypes.join(', ')}` }
      });
    }

    next();
  };
};

// UUID validation middleware
export const validateUUID = (paramName) => {
  return (req, res, next) => {
    const uuid = req.params[paramName];
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    
    if (!uuidRegex.test(uuid)) {
      return res.status(400).json({
        success: false,
        error: { message: `Invalid ${paramName} format` }
      });
    }
    
    next();
  };
};

// Geometry schema for different shape types
const geometrySchema = Joi.alternatives().try(
  // Rectangle
  Joi.object({
    type: Joi.string().valid('rectangle').required(),
    x: Joi.number().required(),
    y: Joi.number().required(), 
    width: Joi.number().positive().required(),
    height: Joi.number().positive().required()
  }),
  // Line
  Joi.object({
    type: Joi.string().valid('line').required(),
    x1: Joi.number().required(),
    y1: Joi.number().required(),
    x2: Joi.number().required(),
    y2: Joi.number().required()
  }),
  // Polygon
  Joi.object({
    type: Joi.string().valid('polygon').required(),
    points: Joi.array().items(
      Joi.object({
        x: Joi.number().required(),
        y: Joi.number().required()
      })
    ).min(3).required()
  }),
  // Circle
  Joi.object({
    type: Joi.string().valid('circle').required(),
    x: Joi.number().required(),
    y: Joi.number().required(),
    radius: Joi.number().positive().required()
  }),
  // Text annotation
  Joi.object({
    type: Joi.string().valid('text').required(),
    x: Joi.number().required(),
    y: Joi.number().required(),
    text: Joi.string().required(),
    fontSize: Joi.number().positive().default(14)
  })
);

// Measurements schema for different element types
const measurementsSchema = Joi.object({
  length: Joi.number().positive().optional(),
  width: Joi.number().positive().optional(), 
  height: Joi.number().positive().optional(),
  area: Joi.number().positive().optional(),
  perimeter: Joi.number().positive().optional(),
  volume: Joi.number().positive().optional(),
  quantity: Joi.number().positive().optional(),
  unit: Joi.string().valid('ft', 'in', 'cm', 'm', 'sf', 'sm', 'cf', 'cm', 'each').optional()
});

// Position schema
const positionSchema = Joi.object({
  x: Joi.number().required(),
  y: Joi.number().required()
});

// Style schema
const styleSchema = Joi.object({
  strokeColor: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).default('#000000'),
  fillColor: Joi.string().allow('transparent').pattern(/^(#[0-9A-Fa-f]{6}|transparent)$/).default('#ffffff'),
  strokeWidth: Joi.number().positive().default(2),
  opacity: Joi.number().min(0).max(1).default(1),
  dashArray: Joi.string().optional(), // e.g., "5,5" for dashed lines
  fontSize: Joi.number().positive().default(14)
}).optional();

// Manual element validation middleware
export const validateManualElement = (req, res, next) => {
  const manualElementSchema = Joi.object({
    elementType: Joi.string().valid(
      'wall', 'door', 'window', 'room', 'dimension', 
      'annotation', 'equipment', 'fixture', 'furniture',
      'rectangle', 'line', 'circle', 'text'
    ).required(),
    geometry: geometrySchema.required(),
    measurements: measurementsSchema.required(),
    position: positionSchema.required(),
    label: Joi.string().max(255).optional(),
    category: Joi.string().max(100).optional(),
    materialType: Joi.string().max(100).optional(),
    notes: Joi.string().max(1000).optional(),
    style: styleSchema,
    isOverride: Joi.boolean().default(false),
    overridesAiElementId: Joi.string().uuid().optional()
  });

  const { error, value } = manualElementSchema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message
    }));

    return res.status(400).json({
      success: false,
      error: { message: 'Validation failed', details: errors }
    });
  }

  // Add validated data back to request
  req.body = value;
  next();
};

// Validate coordinates are within reasonable bounds
export const validateCoordinates = (req, res, next) => {
  const { geometry, position } = req.body;
  
  const maxDimension = 10000; // pixels
  
  // Check position
  if (position.x < 0 || position.x > maxDimension || 
      position.y < 0 || position.y > maxDimension) {
    return res.status(400).json({
      success: false,
      error: { message: 'Coordinates must be within valid bounds (0-10000)' }
    });
  }
  
  // Check geometry bounds based on type
  if (geometry.type === 'rectangle') {
    if (geometry.width > maxDimension || geometry.height > maxDimension) {
      return res.status(400).json({
        success: false,
        error: { message: 'Rectangle dimensions exceed maximum allowed size' }
      });
    }
  }
  
  next();
};
