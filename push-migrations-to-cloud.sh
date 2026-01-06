#!/bin/bash
# Script to push Supabase migrations to cloud
# Usage: ./push-migrations-to-cloud.sh <project-ref>

set -e

PROJECT_REF=${1:-""}

if [ -z "$PROJECT_REF" ]; then
  echo "Usage: ./push-migrations-to-cloud.sh <project-ref>"
  echo ""
  echo "Available projects:"
  supabase projects list
  exit 1
fi

echo "Linking to project: $PROJECT_REF"
supabase link --project-ref "$PROJECT_REF"

echo ""
echo "Pushing migrations to cloud..."
supabase db push

echo ""
echo "✅ Migrations pushed successfully!"
echo ""
echo "Verifying migration status..."
supabase migration list
