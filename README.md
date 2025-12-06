# PlanMate AI Architect - Complete Setup Guide

PlanMate AI Architect is now fully separated into backend and frontend components for better scalability and maintainability.

## 🏗️ Architecture Overview

```
Frontend (React/Vite) ↔ Backend API (Node.js/Express) ↔ Database (PostgreSQL) ↔ AI Services (Claude)
     Port 5173              Port 3001                    Port 5432
```

## 📋 Prerequisites

**Required:**
- Docker Desktop
- Node.js 18+
- Bun (recommended) or npm

**Installation:**
```bash
# Install Docker Desktop
brew install --cask docker

# Install Bun (if not already installed)
curl -fsSL https://bun.sh/install | bash
```

## 🚀 Quick Start (Both Frontend & Backend)

### 1. Start the Database

```bash
# From project root
docker-compose up -d

# Verify containers are running
docker-compose ps
```

### 2. Start the Backend

```bash
# Open new terminal
cd backend

# Install dependencies
bun install

# Start backend server
bun run dev
```

Backend will be running on `http://localhost:3001`

### 3. Start the Frontend

```bash
# Open new terminal (keep backend running)
cd ..  # back to project root

# Install frontend dependencies (if needed)
bun install

# Start frontend development server
bun run dev
```

Frontend will be running on `http://localhost:5173`

### 4. Test the Application

1. Open `http://localhost:5173` in your browser
2. Login with default account:
   - **Email**: admin@planmate.com
   - **Password**: admin123
3. Create a new project and upload plans!

## 📁 Project Structure

```
planmate-ai-architect-main/
├── frontend/                 # React frontend (existing code)
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
├── backend/                  # New Node.js backend
│   ├── src/
│   │   ├── routes/          # API endpoints
│   │   ├── services/        # Business logic
│   │   ├── middleware/      # Authentication, validation
│   │   └── config/          # Database config
│   ├── uploads/             # Local file storage
│   ├── database/            # Database schema & migrations
│   └── package.json
├── docker-compose.yml        # PostgreSQL + pgAdmin
└── README.md                # This file
```

## 🗄️ Database

**PostgreSQL** runs in Docker with the following setup:
- **Host**: localhost:5432
- **Database**: planmate_dev
- **Username**: planmate_user
- **Password**: planmate_password

**pgAdmin** (optional) runs on `http://localhost:8080`:
- **Email**: admin@planmate.com
- **Password**: admin123

## 🔑 Default Accounts

**Application Login:**
- Email: admin@planmate.com
- Password: admin123

## 🌐 API Endpoints

The backend provides RESTful APIs:

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Projects
- `GET /api/projects` - List projects
- `POST /api/projects` - Create project
- `GET /api/projects/:id` - Get project details

### File Upload
- `POST /api/upload/plan/:projectId` - Upload plan
- `POST /api/upload/plans/:projectId` - Upload multiple plans

### AI Services
- `POST /api/ai/analyze-plan/:planId` - Analyze with AI
- `POST /api/ai/chat/:projectId` - Chat with AI

[See backend/README.md for complete API documentation]

## 📊 What's New (Backend-Frontend Separation)

### ✅ Benefits Gained

1. **Data Persistence**: Projects, plans, and materials are now saved to database
2. **User Management**: Multiple users with authentication
3. **File Storage**: Uploaded plans are stored locally with thumbnails
4. **Scalability**: Backend can serve multiple frontend clients
5. **Security**: API keys are server-side only
6. **Multi-user**: Support for multiple users and project sharing

### 🔄 Migration from Old System

**Before (Frontend Only):**
- All data in React state (lost on refresh)
- Direct API calls to Claude from browser
- No user accounts
- No file persistence

**After (Backend + Frontend):**
- Database persistence
- Server-side API integration
- User authentication
- File upload and storage
- Chat history saved
- Material libraries persist

## 🛠️ Development

### Backend Development

```bash
cd backend

# Start with auto-reload
bun run dev

# View logs
docker-compose logs postgres

# Database management
docker-compose exec postgres psql -U planmate_user -d planmate_dev
```

### Frontend Development

```bash
# From project root
bun run dev

# The frontend now calls backend APIs instead of direct Claude API
```

### Adding New Features

1. **Backend**: Add routes in `backend/src/routes/`
2. **Frontend**: Update API calls in `src/services/`
3. **Database**: Add migrations in `backend/database/migrations/`

## 🧪 Testing

### Backend Health Check
```bash
curl http://localhost:3001/health
```

### Authentication Test
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@planmate.com","password":"admin123"}'
```

## 🔧 Troubleshooting

### Database Issues
```bash
# Restart database
docker-compose restart postgres

# Check database logs
docker-compose logs postgres
```

### Backend Issues
```bash
# Check backend logs
cd backend
bun run dev
# Look for connection errors
```

### Frontend Issues
```bash
# Check if backend is running
curl http://localhost:3001/health

# Restart frontend
bun run dev
```

### Port Conflicts
- Backend: 3001
- Frontend: 5173
- PostgreSQL: 5432
- pgAdmin: 8080

## 🚀 Deployment

### Development
- Frontend: Vite dev server
- Backend: Nodemon with auto-reload
- Database: Docker PostgreSQL

### Production Ready
- Frontend: Build with `bun run build`
- Backend: PM2 or Docker
- Database: Managed PostgreSQL (AWS RDS, Railway, etc.)

## 📈 Next Steps

With the backend-frontend separation complete, you can now easily add:

1. **Team Collaboration**: Multiple users per project
2. **Advanced AI Features**: More sophisticated plan analysis
3. **Mobile App**: React Native app using the same backend
4. **Integrations**: Connect to construction software APIs
5. **Real-time Features**: WebSocket for live collaboration
6. **File Processing**: PDF to image conversion, OCR
7. **Reporting**: Advanced cost reports and analytics

## 💡 Tips

- Keep both backend and frontend running during development
- Use pgAdmin to view database contents
- Check backend logs for API errors
- Frontend still has hot reload for fast development
- Database changes persist between restarts

---

**🎉 You now have a fully separated, scalable PlanMate AI Architect application!**

The system is production-ready and can easily scale to support multiple users, teams, and advanced features.
