# PlanMate AI Architect - Backend

This is the backend API for PlanMate AI Architect, built with Node.js, Express, and PostgreSQL.

## Features

- **User Authentication**: JWT-based authentication with bcrypt password hashing
- **Project Management**: Create, update, delete projects with plans and materials
- **File Uploads**: Local file storage for architectural plans with thumbnail generation
- **AI Integration**: Claude API integration for plan analysis and chat assistance
- **Material Management**: Track materials, costs, and quantities
- **PostgreSQL Database**: Robust data persistence with proper relationships
- **RESTful API**: Clean API design with proper error handling

## Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for development)
- Bun or npm package manager

## Quick Start

### 1. Start Database with Docker

```bash
# Start PostgreSQL and pgAdmin
docker-compose up -d

# Check if containers are running
docker-compose ps
```

This will start:
- PostgreSQL on port 5432
- pgAdmin (optional) on port 8080

### 2. Install Dependencies

```bash
cd backend
bun install
# or
npm install
```

### 3. Environment Setup

The `.env` file is already configured for local development. Key settings:

```env
PORT=3001
DB_HOST=localhost
DB_PORT=5432
DB_NAME=planmate_dev
DB_USER=planmate_user
DB_PASSWORD=planmate_password
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
CLAUDE_API_KEY=your-claude-api-key
```

### 4. Start the Backend

```bash
bun run dev
# or
npm run dev
```

The backend will start on `http://localhost:3001`

## Database Setup

The database schema is automatically created when you start the PostgreSQL container. It includes:

- **users**: User accounts and authentication
- **projects**: User projects
- **plans**: Uploaded architectural plans
- **detected_elements**: AI-detected elements from plans
- **materials**: Project materials and costs
- **chat_messages**: AI chat history
- **analysis_sessions**: AI analysis tracking

### Default Admin Account

A default admin account is created:
- **Email**: admin@planmate.com
- **Password**: admin123

## API Endpoints

### Authentication
```
POST /api/auth/register    # Register new user
POST /api/auth/login       # Login user
GET  /api/auth/me         # Get current user
PUT  /api/auth/profile    # Update profile
```

### Projects
```
GET    /api/projects          # Get user projects
POST   /api/projects          # Create project
GET    /api/projects/:id      # Get project details
PUT    /api/projects/:id      # Update project
DELETE /api/projects/:id      # Delete project
```

### File Upload
```
POST /api/upload/plan/:projectId   # Upload single plan
POST /api/upload/plans/:projectId  # Upload multiple plans
```

### Plans
```
GET    /api/plans/:id              # Get plan details
PUT    /api/plans/:id              # Update plan
DELETE /api/plans/:id              # Delete plan
GET    /api/plans/:id/elements     # Get detected elements
POST   /api/plans/:id/elements     # Add element manually
```

### Materials
```
GET    /api/materials/project/:projectId     # Get project materials
POST   /api/materials/project/:projectId     # Add material
PUT    /api/materials/:id                    # Update material
DELETE /api/materials/:id                    # Delete material
```

### AI Services
```
POST /api/ai/analyze-plan/:planId    # Analyze plan with AI
POST /api/ai/chat/:projectId         # Chat with AI
GET  /api/ai/chat/:projectId         # Get chat history
```

## File Storage

Files are stored locally in the `uploads/` directory:

```
uploads/
├── plans/       # Original uploaded plans
└── thumbnails/  # Generated thumbnails
```

## Database Management

### Using Docker
```bash
# Start database
docker-compose up -d postgres

# Stop database
docker-compose down

# View logs
docker-compose logs postgres

# Connect to database
docker-compose exec postgres psql -U planmate_user -d planmate_dev
```

### Using pgAdmin (Optional)

Access pgAdmin at `http://localhost:8080`:
- **Email**: admin@planmate.com
- **Password**: admin123

Add server connection:
- **Host**: postgres (or localhost if connecting from outside Docker)
- **Port**: 5432
- **Database**: planmate_dev
- **Username**: planmate_user
- **Password**: planmate_password

## Development

### Project Structure

```
backend/
├── src/
│   ├── controllers/     # Route handlers (not used - logic in routes)
│   ├── services/        # Business logic (AI service)
│   ├── models/          # Database models (not used - using raw SQL)
│   ├── middleware/      # Custom middleware
│   ├── routes/          # API routes
│   ├── utils/           # Utility functions
│   ├── config/          # Configuration files
│   └── app.js          # Main application
├── database/
│   ├── init/           # Database initialization scripts
│   ├── migrations/     # Database migrations (future)
│   └── seeds/          # Seed data (future)
├── uploads/            # File storage
├── package.json
├── .env
└── README.md
```

### Scripts

```bash
bun run dev      # Start development server with nodemon
bun run start    # Start production server
bun run test     # Run tests (when implemented)
```

### Adding New Features

1. **New Route**: Add to `src/routes/`
2. **New Middleware**: Add to `src/middleware/`
3. **New Service**: Add to `src/services/`
4. **Database Changes**: Add migration script to `database/migrations/`

## Testing

### Manual Testing

Test the API using the health endpoint:

```bash
curl http://localhost:3001/health
```

Test authentication:

```bash
# Register
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'

# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

## Deployment

### Environment Variables

For production, update these environment variables:

```env
NODE_ENV=production
JWT_SECRET=very-secure-secret-key
DB_HOST=your-production-db-host
DB_PASSWORD=secure-database-password
CLAUDE_API_KEY=your-production-claude-key
```

### Docker Production

```bash
# Build production image
docker build -t planmate-backend .

# Run with environment file
docker run --env-file .env.production -p 3001:3001 planmate-backend
```

## Troubleshooting

### Database Connection Issues

```bash
# Check if PostgreSQL is running
docker-compose ps

# Check database logs
docker-compose logs postgres

# Restart database
docker-compose restart postgres
```

### File Upload Issues

```bash
# Check upload directory permissions
ls -la uploads/

# Recreate upload directories
mkdir -p uploads/plans uploads/thumbnails
```

### AI Service Issues

- Verify `CLAUDE_API_KEY` is set correctly
- Check Claude API quota and usage
- Review API error logs in console

## Security Notes

- Change default JWT secret in production
- Use environment variables for all secrets
- Implement rate limiting (already configured)
- Use HTTPS in production
- Regular security updates

## Performance

- Database connection pooling is configured
- File uploads are limited to 50MB
- Query logging is enabled for monitoring
- Indexes are created for frequently queried columns

## Support

For issues or questions:
1. Check the logs: `docker-compose logs`
2. Verify environment variables
3. Check database connection
4. Review API documentation above
