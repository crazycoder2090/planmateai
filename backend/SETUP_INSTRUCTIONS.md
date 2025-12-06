# Backend Setup for Database Settings

## Step 1: Add Database Schema
Run this SQL in your PostgreSQL database:

```bash
# Navigate to backend directory
cd backend

# Run the schema file
psql -h localhost -U your_username -d your_database_name -f user-settings-schema.sql
```

Or copy/paste the SQL from `user-settings-schema.sql` into your database client.

## Step 2: Fix Auth Profile Endpoint
In `backend/src/routes/auth.js`, replace the existing `/profile` endpoint with the code from `auth-profile-fix.js`.

The key fix is changing:
```javascript
updates.push(`name = ${paramCount}`);  // WRONG
```
To:
```javascript
updates.push(`name = $${paramCount}`); // CORRECT (with $ prefix)
```

## Step 3: Verify Routes are Registered
The user routes should now be imported and registered in `app.js`. Check that you have:

```javascript
// In imports section
import userRoutes from './routes/user.js';

// In API routes section
app.use('/api/user', userRoutes);
```

## Step 4: Restart Backend Server
```bash
# Stop your current backend server (Ctrl+C)
# Then restart it
npm start
# or
node src/app.js
```

## Step 5: Test the Endpoints
You can test the new endpoints:

### Test Settings Load:
```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" http://localhost:3001/api/user/settings
```

### Test Settings Save:
```bash
curl -X PUT -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"profile":{"name":"Test","email":"test@example.com","company":"","phone":""},"notifications":{"emailNotifications":true,"pushNotifications":true,"projectUpdates":true,"takeoffCompletion":true,"systemMaintenance":false},"preferences":{"theme":"light","language":"en","defaultMeasurementUnit":"imperial","autoSaveInterval":"5"}}' \
     http://localhost:3001/api/user/settings
```

## Troubleshooting

### If you get "Route not found" errors:
1. Check that `user.js` exists in `backend/src/routes/`
2. Verify the import is added to `app.js`
3. Restart the backend server

### If you get database errors:
1. Run the schema file to create the `user_settings` table
2. Check your database connection in `.env`
3. Verify the table was created: `\dt user_settings` in psql

### If authentication fails:
1. Make sure you're logged in and have a valid JWT token
2. Check that the `authenticate` middleware is working

## Expected Behavior After Setup:
✅ Settings load from database on login
✅ Settings save to database (not just localStorage)
✅ Profile changes update throughout the app
✅ Settings persist across devices/browsers
✅ No more error toast messages
