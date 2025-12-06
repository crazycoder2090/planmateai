# Claude Files API Integration

This enhancement adds powerful file-based AI chat capabilities to your PlanMate AI Architect application using Claude's Files API.

## 🆕 New Features

### **File-Based AI Chat**
- Chat directly with AI about specific uploaded plans
- AI can analyze and discuss the actual content of your files
- No need to re-upload files for each conversation
- Supports PDF, JPEG, PNG, and WebP formats

### **Automatic File Processing**
- Plans are automatically uploaded to Claude Files API after upload
- Background processing doesn't slow down your workflow
- Files are stored efficiently and reused across conversations

### **Enhanced User Experience**
- New "Chat about Plan" button in the canvas toolbar
- Plan-specific chat interface with file status indicators
- Suggested conversation starters for new chats
- Visual indicators for file processing status

## 🏗️ Technical Implementation

### **Backend Architecture**
- **`ClaudeFilesService`**: Handles all Claude Files API interactions
- **Automatic Upload**: Files uploaded to Claude API when plans are added
- **Database Integration**: Stores `anthropic_file_id` for efficient reuse
- **Error Handling**: Graceful fallbacks and status tracking

### **API Endpoints**
```
POST /api/ai/chat-with-plan/:planId     # Chat about specific plan
GET  /api/ai/plan-upload-status/:planId # Check if plan is ready for chat
POST /api/ai/bulk-upload-plans          # Upload existing plans to Claude
```

### **Database Changes**
- Added `anthropic_file_id` column to `plans` table
- Indexed for performance
- Stores Claude Files API file references

## 🚀 Getting Started

### **1. Setup**
```bash
# Run the setup script
chmod +x setup-claude-files.sh
./setup-claude-files.sh
```

### **2. Start Services**
```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend  
npm run dev
```

### **3. Use the Feature**
1. Upload a plan (PDF, JPEG, PNG, WebP)
2. Select the plan in the canvas
3. Click "Chat about Plan" button
4. Ask questions about the specific document

## 💬 Example Conversations

**"What type of building is shown in this plan?"**
> AI analyzes the actual plan document and identifies building type, layout, and key features.

**"Can you count the rooms and identify their purposes?"**
> AI examines the plan and provides detailed room analysis with counts and functions.

**"What are the approximate dimensions of the main living area?"**
> AI measures and estimates dimensions based on the plan's scale and layout.

**"Are there any potential design issues or improvements?"**
> AI provides architectural feedback and suggestions based on the plan content.

## 🔧 Configuration

### **Environment Variables**
Ensure your `backend/.env` has:
```env
CLAUDE_API_KEY=sk-ant-api03-your-key-here
CLAUDE_API_URL=https://api.anthropic.com/v1
```

### **Supported File Types**
- **PDF**: Architectural drawings, construction documents
- **JPEG/JPG**: Scanned plans, photographs of blueprints  
- **PNG**: Digital plan exports, screenshots
- **WebP**: Modern image format, optimized files

### **File Size Limits**
- Maximum: 50MB per file
- Recommended: Under 20MB for best performance
- Claude Files API has built-in optimization

## 🛠️ Troubleshooting

### **"Plan is not ready for AI chat"**
- File may still be uploading to Claude API (wait a moment)
- Check file format is supported (PDF, JPEG, PNG, WebP)
- Verify Claude API key is configured correctly

### **"Failed to upload to Claude Files API"**
- Check your Claude API key and credits
- Ensure file is under size limit (50MB)
- Check backend logs for detailed error messages

### **"Chat response failed"**
- Verify plan has been uploaded to Claude API
- Check internet connection and API status
- Try with a smaller or different file format

## 📊 Benefits

### **Efficiency**
- **One-time upload**: Files uploaded once, used many times
- **No Base64 bloat**: Cleaner API calls and faster responses
- **Background processing**: No delays in your workflow

### **Better AI Responses**
- **Document context**: AI sees actual file content, not descriptions
- **Accurate analysis**: Measurements, counts, and details from actual plans
- **Contextual understanding**: AI understands spatial relationships

### **Cost Optimization**
- **Reusable references**: No repeated upload costs
- **Efficient storage**: Claude Files API handles optimization
- **Token efficiency**: Document content doesn't count against message limits

## 🔮 Future Enhancements

- **Multi-file conversations**: Chat about multiple plans simultaneously
- **Plan comparison**: Compare different versions or similar projects
- **Automated insights**: AI-generated summaries for new uploads
- **Integration with takeoffs**: Link file chat with material calculations

## 📝 Technical Notes

### **Database Schema**
```sql
ALTER TABLE plans ADD COLUMN anthropic_file_id VARCHAR(255);
CREATE INDEX idx_plans_anthropic_file_id ON plans(anthropic_file_id);
```

### **File Upload Flow**
1. User uploads file to PlanMate
2. File saved to local storage
3. Background job uploads to Claude Files API
4. `anthropic_file_id` stored in database
5. File ready for AI conversations

### **Error Handling**
- Graceful degradation if Claude API unavailable
- Retry logic for failed uploads
- User-friendly error messages
- Background processing continues on failure

---

**Ready to have intelligent conversations about your architectural plans!** 🏗️✨
