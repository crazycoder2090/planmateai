#!/bin/bash

# Claude Opus 4 Database Update Script
# This script updates the database schema to support Claude Opus 4 model tracking

echo "🔄 Updating database schema for Claude Opus 4..."

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Run this script from the project root directory"
    exit 1
fi

# Navigate to backend directory
cd backend

# Check if database schema update file exists
if [ ! -f "../claude-opus4-schema-update.sql" ]; then
    echo "❌ Error: claude-opus4-schema-update.sql not found"
    exit 1
fi

# Load environment variables
if [ -f ".env" ]; then
    export $(cat .env | grep -v '^#' | xargs)
    echo "✅ Loaded environment variables"
else
    echo "❌ Error: .env file not found in backend directory"
    exit 1
fi

# Check if database connection variables are set
if [ -z "$DATABASE_URL" ] && [ -z "$DB_HOST" ]; then
    echo "❌ Error: Database connection not configured"
    echo "Please set DATABASE_URL or DB_HOST, DB_USER, DB_PASSWORD, DB_NAME in .env"
    exit 1
fi

# Try to connect to database and run update
echo "🗄️ Connecting to database..."

if [ ! -z "$DATABASE_URL" ]; then
    # Use DATABASE_URL if available
    echo "📡 Using DATABASE_URL connection..."
    psql "$DATABASE_URL" -f "../claude-opus4-schema-update.sql"
else
    # Use individual connection parameters
    echo "📡 Using individual connection parameters..."
    PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -f "../claude-opus4-schema-update.sql"
fi

# Check if the update was successful
if [ $? -eq 0 ]; then
    echo "✅ Database schema updated successfully for Claude Opus 4!"
    echo ""
    echo "📊 Database changes made:"
    echo "  • Added model_used column to ai_analysis_sessions table"
    echo "  • Created index for model queries"
    echo "  • Created view for Claude Opus 4 statistics"
    echo "  • Added function to get usage statistics"
    echo ""
    echo "🚀 Your database is now ready for Claude Opus 4!"
else
    echo "❌ Database update failed"
    echo "Please check your database connection and try again"
    exit 1
fi

# Return to project root
cd ..

echo "✅ Database update completed successfully!"
