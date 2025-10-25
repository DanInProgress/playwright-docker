#!/usr/bin/env node

/**
 * Firefox Launcher with Dual Protocol Support
 *
 * This script launches Firefox via Playwright with both:
 * 1. Juggler protocol (Playwright's automation API)
 * 2. Marionette protocol (for Browsh to connect)
 *
 * The Firefox instance stays running until the process is terminated.
 */

const { firefox } = require('playwright');
const fs = require('fs');
const path = require('path');

let browser = null;

async function launchFirefox() {
  console.log('==============================================');
  console.log('  Firefox Launcher - Dual Protocol Mode');
  console.log('==============================================\n');

  try {
    console.log('Launching Firefox with Playwright server...');
    console.log('Protocols:');
    console.log('  - Juggler (Playwright) - WebSocket on port 3000');
    console.log('  - Marionette (Browsh) - Port 2828 (internal)\n');

    // Use launchServer() with a fixed port for external connections
    const browserServer = await firefox.launchServer({
      headless: false,  // Use Xvfb display
      args: [
        '--marionette',  // Enable Marionette protocol on port 2828
        '--no-remote',   // Don't use remote Firefox instances
      ],
      port: 3000,  // Fixed port for external Playwright clients
      host: '0.0.0.0',  // Listen on all interfaces
      timeout: 30000,  // 30 second timeout
    });

    const wsEndpoint = browserServer.wsEndpoint();
    console.log('✓ Firefox launched successfully!');
    console.log(`✓ Playwright WebSocket endpoint: ${wsEndpoint}`);
    console.log('\nProtocol Status:');
    console.log('  ✓ Juggler protocol: ACTIVE on port 3000');
    console.log('  ✓ Marionette protocol: ACTIVE on port 2828 (internal)');
    console.log('\nWaiting for Marionette to be ready on port 2828...');

    // Give Marionette a moment to fully initialize
    await new Promise(resolve => setTimeout(resolve, 3000));

    console.log('✓ Firefox is ready for connections\n');
    console.log('Connection Info:');
    console.log('  - Browsh: connects internally to localhost:2828 (Marionette)');
    console.log(`  - Playwright: connect externally to ${wsEndpoint} (Juggler)`);
    console.log('\nExternal Playwright clients can connect using:');
    console.log("  const browser = await firefox.connect('ws://localhost:3000');");
    console.log('\nPress Ctrl+C to shut down Firefox\n');

    // Create a marker file to signal Firefox is ready
    const readyFile = '/tmp/firefox-ready';
    fs.writeFileSync(readyFile, 'ready');
    console.log(`✓ Ready marker created: ${readyFile}\n`);

    // Store browserServer instead of browser
    browser = browserServer;

    // Keep the server running
    await new Promise(() => {});  // Infinite promise

  } catch (error) {
    console.error('✗ Failed to launch Firefox:', error);
    process.exit(1);
  }
}

async function shutdown() {
  console.log('\n\nShutting down Firefox...');

  if (browser) {
    try {
      await browser.close();
      console.log('✓ Firefox closed gracefully');
    } catch (error) {
      console.error('✗ Error closing Firefox:', error);
    }
  }

  process.exit(0);
}

// Handle shutdown signals
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Start Firefox
launchFirefox();
