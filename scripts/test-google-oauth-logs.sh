#!/bin/bash

# Test Google OAuth Logging
# This script helps verify that Google OAuth logging is working

echo "=========================================="
echo "Google OAuth Logging Test"
echo "=========================================="
echo ""

# Check if dev server is running
if ! pgrep -f "next dev" > /dev/null; then
    echo "❌ Dev server is not running"
    echo "   Start it with: npm run dev"
    exit 1
fi

echo "✅ Dev server is running"
echo ""

echo "📋 To test Google OAuth logging:"
echo ""
echo "1. Open your browser"
echo "2. Go to: http://localhost:3000/auth/login"
echo "3. Open DevTools Console (F12 or Cmd+Option+I)"
echo "4. Click 'Continue with Google'"
echo ""
echo "=========================================="
echo "What to Look For:"
echo "=========================================="
echo ""
echo "📱 Browser Console (Client-Side):"
echo "   [INFO] Google sign-in button clicked"
echo "   [INFO] Redirecting to Google OAuth"
echo ""
echo "🖥️  Server Terminal (where npm run dev is running):"
echo "   [INFO] Google OAuth initiation requested"
echo "   [DEBUG] Initiating OAuth flow"
echo "   [INFO] Google OAuth URL generated successfully"
echo "   [INFO] Google OAuth callback received"
echo "   [DEBUG] Exchanging OAuth code for session"
echo "   [INFO] User authenticated via Google OAuth"
echo ""
echo "=========================================="
echo "Troubleshooting:"
echo "=========================================="
echo ""
echo "If you don't see logs:"
echo "1. Make sure DevTools Console is open"
echo "2. Check the terminal where 'npm run dev' is running"
echo "3. Verify the button click is working (check Network tab)"
echo "4. Look for any errors in red"
echo ""
echo "=========================================="
echo "Quick Test:"
echo "=========================================="
echo ""
echo "Run this to test the API endpoint directly:"
echo "  curl -v http://localhost:3000/api/v2/auth/google"
echo ""
echo "This should redirect to Google OAuth and show logs in terminal"
echo ""

