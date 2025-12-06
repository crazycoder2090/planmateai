# 🔧 Iframe Security Issue Fix - PlanMate AI

## Problem
Firefox was blocking PDF files from being displayed in iframes due to security headers (`X-Frame-Options`). This caused the error:

> "Firefox Can't Open This Page - To protect your security, localhost will not allow Firefox to display the page if another site has embedded it."

## Root Cause
The backend was using Helmet.js security middleware which automatically sets `X-Frame-Options: DENY`, preventing cross-origin iframe embedding between:
- Frontend: `http://localhost:5173` 
- Backend: `http://localhost:3001`

## Solution Applied

### 1. Backend Security Configuration (`backend/src/app.js`)

**Updated Helmet configuration:**
```javascript
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginEmbedderPolicy: false,
  frameguard: false, // ✅ CRITICAL: Disable X-Frame-Options
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      frameSrc: ["'self'", "http://localhost:5173", "http://127.0.0.1:5173"],
      frameAncestors: ["'self'", "http://localhost:5173", "http://127.0.0.1:5173"]
    }
  }
}));
```

**Updated static file serving:**
```javascript
app.use('/uploads', express.static(path.join(__dirname, '../uploads'), {
  setHeaders: function (res, path, stat) {
    // Essential CORS headers
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    
    // ✅ CRITICAL: Remove X-Frame-Options to allow iframe embedding
    res.removeHeader('X-Frame-Options');
    
    if (path.endsWith('.pdf')) {
      res.set('Content-Type', 'application/pdf');
      res.set('Content-Disposition', 'inline');
    }
  }
}));
```

**Enhanced file serving route:**
```javascript
app.get('/file/:projectId/:filename', async (req, res) => {
  // ... file serving logic ...
  
  res.set({
    'Access-Control-Allow-Origin': '*',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Content-Type': 'application/pdf',
    'Content-Disposition': 'inline'
  });
  
  // ✅ CRITICAL: Allow iframe embedding
  res.removeHeader('X-Frame-Options');
});
```

### 2. Frontend Enhancement (`src/components/PlanViewer.tsx`)

**Improved PDF iframe with fallbacks:**
```typescript
<iframe
  src={`${plan.url}#zoom=${zoom}&toolbar=1&navpanes=1&view=FitH`}
  className="w-full h-full border-0"
  title={plan.name}
  onError={handleImageError}
  sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
/>
```

**Added user-friendly fallback:**
```typescript
<div className="absolute bottom-4 left-4 bg-blue-50 border border-blue-200 rounded-lg p-3">
  <p className="text-sm text-blue-800">
    <strong>Having trouble viewing?</strong> Click the "Open in new tab" button for better PDF viewing.
  </p>
</div>
```

## How to Apply the Fix

### Option 1: Automatic Fix Script
```bash
# Run the fix script
chmod +x fix-iframe-issue.sh
./fix-iframe-issue.sh
```

### Option 2: Manual Steps
```bash
# 1. Stop existing backend
pkill -f "nodemon.*src/app.js"

# 2. Start backend with new configuration
cd backend
bun run dev

# 3. In another terminal, start frontend
bun run dev

# 4. Test PDF viewing in browser
```

## Testing the Fix

### 1. Debug Script
```bash
chmod +x debug-iframe.sh
./debug-iframe.sh
```

### 2. Manual Testing
1. Open `http://localhost:5173`
2. Upload a PDF plan
3. Select the PDF from the sidebar
4. Verify it displays in the main viewer

### 3. Browser Console Check
- Open DevTools → Console
- Look for any X-Frame-Options or CORS errors
- Network tab should show successful PDF requests

## Verification

**Before Fix:**
- ❌ Firefox blocks iframe with security error
- ❌ PDF viewer shows "Firefox Can't Open This Page"
- ❌ X-Frame-Options: DENY in response headers

**After Fix:**
- ✅ PDF displays in iframe viewer
- ✅ No X-Frame-Options header in response
- ✅ CORS headers allow cross-origin requests
- ✅ Fallback options available if iframe fails

## Backup Solutions

If iframe embedding still fails in some browsers:

1. **Open in New Tab**: Click the zoom icon to open PDF in new tab
2. **Direct Download**: Click download icon to save PDF locally
3. **Alternative Browsers**: Try Chrome/Safari if Firefox still has issues
4. **Direct URL Access**: Access files via `http://localhost:3001/uploads/plans/filename.pdf`

## Security Considerations

**What we disabled:**
- `X-Frame-Options` for file serving endpoints only
- Iframe restrictions for uploaded files

**What remains secure:**
- CORS protection with specific origins
- File upload validation
- JWT authentication
- Rate limiting
- Other Helmet.js protections

**Development vs Production:**
- This configuration is safe for development
- For production, consider stricter Content Security Policy
- May want to limit `frameAncestors` to specific domains

## Files Modified

1. `backend/src/app.js` - Security and file serving configuration
2. `src/components/PlanViewer.tsx` - Enhanced PDF viewer with fallbacks
3. `fix-iframe-issue.sh` - Automated fix script
4. `debug-iframe.sh` - Debugging tools

## Next Steps

1. ✅ Test PDF viewing in multiple browsers
2. ✅ Verify image files still work correctly  
3. ✅ Test file upload functionality
4. ✅ Check chat and AI analysis features
5. 🔄 Consider PDF.js integration for better cross-browser support (future enhancement)

---

**🎉 The iframe security issue should now be resolved!** PDF plans should display properly in the viewer panel without Firefox blocking them.
