#!/usr/bin/env node

/**
 * Playwright Server
 *
 * Starts a Playwright server that exposes Firefox via WebSocket on port 2828.
 * Clients can connect to this server and control the browser remotely.
 *
 * Usage:
 *   node playwright-server.js
 *
 * Connect from client:
 *   const { firefox } = require('playwright');
 *   const browser = await firefox.connect('ws://localhost:2828');
 */

const { firefox } = require('playwright');

async function startServer() {
  console.log('Starting Playwright server...');

  try {
    // Launch Firefox in server mode
    const browserServer = await firefox.launchServer({
      headless: false,  // Use headed mode with Xvfb
      args: [
        '--no-sandbox',
        '--disable-dev-shm-usage'
      ],
      port: 2828,
      host: '0.0.0.0',  // Listen on all interfaces
    });

    const wsEndpoint = browserServer.wsEndpoint();
    console.log('Playwright server started successfully!');
    console.log(`WebSocket endpoint: ${wsEndpoint}`);
    console.log('Clients can connect using:');
    console.log('  const browser = await firefox.connect(\'ws://localhost:2828\');');
    console.log('');
    console.log('Server is running. Press Ctrl+C to stop.');

    // Keep the process alive
    process.on('SIGINT', async () => {
      console.log('\nShutting down Playwright server...');
      await browserServer.close();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      console.log('\nShutting down Playwright server...');
      await browserServer.close();
      process.exit(0);
    });

  } catch (error) {
    console.error('Failed to start Playwright server:', error);
    process.exit(1);
  }
}

// Start the server
startServer();
