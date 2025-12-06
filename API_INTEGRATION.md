# API Integration Guide

This document explains how the frontend now integrates with the backend APIs.

## Overview

The frontend has been updated to use a backend API instead of calling external services directly. This provides:

- **Security**: API keys are stored securely on the backend
- **Data Persistence**: All data is saved to PostgreSQL database
- **Authentication**: JWT-based user authentication
- **File Storage**: Local file storage with thumbnails
- **Multi-user Support**: Each user has their own projects and data

## Architecture

```
Frontend (React) → Backend API (Node.js) → Database (PostgreSQL) + External APIs (Claude)
```

## New Services

### 1. API Client (`src/services/api.ts`)

The main API client handles all backend communication:

```typescript
import { apiClient } from '@/services/api';

// Example usage
const projects = await apiClient.getProjects();
const newProject = await apiClient.createProject({ name: 'My Project' });
```

### 2. AI Service (`src/services/ai.ts`)

Updated to use backend APIs instead of direct Claude calls:

```typescript
import { aiService } from '@/services/ai';

// Analyze a plan (now goes through backend)
const analysis = await aiService.analyzePlan(planId);

// Chat with AI (now goes through backend)
const response = await aiService.chat(projectId, message);
```

## Custom Hooks

### Authentication
```typescript
import { useAuth } from '@/hooks';

const { user, login, logout, isAuthenticated } = useAuth();
```

### API Operations
```typescript
import { useProjects, useProject, useMaterials } from '@/hooks';

const { data: projects, loading, error } = useProjects();
const { data: project } = useProject(projectId);
const { data: materials } = useMaterials(projectId);
```

### File Upload
```typescript
import { useFileUpload } from '@/hooks';

const { uploadSingle, uploading, uploadProgress } = useFileUpload(projectId);
const plan = await uploadSingle(file);
```

### AI Operations
```typescript
import { useAIOperations } from '@/hooks';

const { analyzePlan, chatWithAI } = useAIOperations();
const analysis = await analyzePlan.execute(planId);
const response = await chatWithAI.execute(projectId, message);
```

## Configuration

### Environment Variables
```env
# .env
VITE_API_BASE_URL=http://localhost:3001/api
VITE_NODE_ENV=development
```

### Config Usage
```typescript
import { config, getApiUrl } from '@/config';

console.log(config.api.baseUrl); // http://localhost:3001/api
const url = getApiUrl('/projects'); // http://localhost:3001/api/projects
```

## Error Handling

### Automatic Error Handling
```typescript
import { handleAPIError } from '@/utils/apiHelpers';

try {
  const result = await apiClient.getProjects();
} catch (error) {
  handleAPIError(error, 'Failed to load projects');
}
```

### Error Boundary
```typescript
import { ErrorBoundary } from '@/components/ErrorBoundary';

<ErrorBoundary>
  <MyComponent />
</ErrorBoundary>
```

## Development Tools

### Backend Status
The app includes development tools to monitor backend connection:

- **Floating Status**: Shows connection status in bottom-right corner
- **Header Indicator**: Small indicator in header showing API status
- **Health Checks**: Automatic backend health monitoring

### Debug Mode
```typescript
import { isDevelopment } from '@/config';

if (isDevelopment()) {
  console.log('Debug info:', data);
}
```

## Migration from Old System

### Before (Direct API Calls)
```typescript
// Old way - direct Claude API call
const response = await fetch('https://api.anthropic.com/v1/messages', {
  headers: { 'x-api-key': process.env.CLAUDE_API_KEY },
  body: JSON.stringify(...)
});
```

### After (Backend API)
```typescript
// New way - through backend
const response = await apiClient.chatWithAI(projectId, message);
```

## Best Practices

### 1. Use Custom Hooks
```typescript
// ✅ Good
const { data, loading, error } = useProjects();

// ❌ Avoid
const [projects, setProjects] = useState([]);
useEffect(() => {
  apiClient.getProjects().then(setProjects);
}, []);
```

### 2. Handle Loading States
```typescript
const { loading } = useProjects();

if (loading) return <LoadingSpinner />;
```

### 3. Use Error Boundaries
```typescript
<ErrorBoundary fallback={<ErrorMessage />}>
  <ProjectList />
</ErrorBoundary>
```

### 4. Validate Environment
```typescript
import { getConfigSummary } from '@/config';

// Check configuration in development
console.log(getConfigSummary());
```

## Testing Backend Integration

### 1. Check Backend Health
```bash
curl http://localhost:3001/health
```

### 2. Test Authentication
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@planmate.com","password":"admin123"}'
```

### 3. Frontend Development
```bash
# Start backend
cd backend && bun run dev

# Start frontend
bun run dev
```

## Troubleshooting

### Common Issues

1. **Backend not running**: Check if `http://localhost:3001/health` responds
2. **CORS errors**: Ensure backend CORS is configured for frontend URL
3. **Auth errors**: Check if JWT token is valid and not expired
4. **File uploads**: Verify upload directory permissions

### Debug Tools

- **Browser DevTools**: Network tab shows API calls
- **Backend Logs**: Check backend console for errors
- **Floating Status**: Shows real-time connection status
- **Config Summary**: `getConfigSummary()` in console

## Next Steps

With Phase 2 complete, the frontend now:

- ✅ Has complete API client integration
- ✅ Uses backend instead of direct external APIs
- ✅ Includes proper error handling
- ✅ Has development debugging tools
- ✅ Supports authentication with JWT tokens

**Phase 3** will update the ProjectContext to use these new APIs for data persistence.
