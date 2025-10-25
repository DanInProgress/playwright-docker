#!/bin/bash

# Create directories
mkdir -p scripts logs

# Make script executable
chmod +x scripts/playwright-test.js

echo "Setup complete. You can now build the Docker image with:"
echo "docker-compose build"
echo
echo "And run it with:"
echo "docker-compose up -d"
echo
echo "To test Browsh HTTP API:"
echo "curl http://localhost:4333/?url=https://example.com"
echo
echo "To run the Playwright test script:"
echo "docker exec -it browsh-playwright node /app/scripts/playwright-test.js"
