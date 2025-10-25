#!/bin/bash
set -e

echo "=========================================================="
echo "  Browsh-Playwright Docker Container"
echo "  Single Firefox Instance - Dual Protocol Support"
echo "=========================================================="
echo ""

# Create log directory if it doesn't exist
mkdir -p /app/logs
chown -R appuser:appuser /app/logs

echo "Architecture:"
echo "  ┌─ Xvfb (Virtual Display :99)"
echo "  ├─ Firefox (Playwright's Custom Build)"
echo "  │  ├─ Juggler Protocol (WebSocket) ← Playwright clients"
echo "  │  └─ Marionette Protocol (Port 2828) ← Browsh"
echo "  └─ Browsh (Text Renderer + HTTP API)"
echo ""

echo "Environment Configuration:"
echo "  DISPLAY: ${DISPLAY}"
echo "  HOME: /home/appuser"
echo "  NODE_PATH: /home/appuser/node_modules"
echo ""

echo "Startup Sequence:"
echo "  1. Xvfb (Priority 10)"
echo "  2. Firefox with Juggler + Marionette (Priority 20)"
echo "  3. Browsh connects to Marionette (Priority 30)"
echo ""

echo "Exposed Ports:"
echo "  - 3000: Playwright Juggler WebSocket (external)"
echo "  - 3334: Browsh WebSocket (external)"
echo "  - 4333: Browsh HTTP API (external)"
echo "  - 2828: Marionette (internal only, Browsh connects here)"
echo ""

echo "Usage:"
echo "  Browsh HTTP:  curl http://localhost:4333/?url=https://example.com"
echo "  Browsh Term:  docker exec -it <container> /usr/local/bin/browsh"
echo "  Playwright:   const browser = await firefox.connect('ws://localhost:3000');"
echo ""

echo "=========================================================="
echo "Starting services with supervisord..."
echo "=========================================================="
echo ""

# Start supervisord
exec /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf
