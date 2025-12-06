#!/bin/bash

# User Settings Database Migration Script
# This script creates the user_settings table and related functions

echo "🗄️ Setting up user settings database schema..."

# Read database credentials from .env file
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
else
    echo "❌ .env file not found. Please run this from the backend directory."
    exit 1
fi

# Check if database variables are set
if [ -z "$DB_HOST" ] || [ -z "$DB_USER" ] || [ -z "$DB_NAME" ]; then
    echo "❌ Database configuration not found in .env file"
    exit 1
fi

echo "📊 Connecting to database: $DB_NAME@$DB_HOST as $DB_USER"

# Set password for psql (if needed)
export PGPASSWORD="$DB_PASSWORD"

# Run the migration
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f user-settings-schema.sql

# Check if the migration was successful
if [ $? -eq 0 ]; then
    echo "✅ User settings schema created successfully!"
    echo "🚀 You can now restart your backend server."
else
    echo "❌ Migration failed. Please check the error messages above."
    exit 1
fi

# Clean up
unset PGPASSWORD
