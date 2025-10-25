# Browsh-Playwright Architecture Design

## Problem Statement

We need to create a Docker image where **Browsh** and **Playwright** can **simultaneously access the same running Firefox instance**. This is challenging because:

1. **Playwright** uses a custom-patched Firefox build with the **Juggler protocol** (not CDP)
2. **Browsh** uses the **Marionette protocol** (WebDriver) to communicate with Firefox
3. Both tools need to control/observe the same browser instance concurrently

## Key Technical Facts

### Playwright's Firefox
- **Binary Location**: `/ms-playwright/firefox-<version>/`
- **Protocol**: Juggler (custom automation protocol built into Playwright's Firefox)
- **Communication**: WebSocket (Juggler JSON-RPC API)
- **Firefox Patches**: Heavily modified Firefox with 50+ interception points
- **Launch**: Uses `firefox.launch()` or `firefox.launchServer()`
- **NOT using CDP** - That's Chrome only

### Browsh's Firefox Requirements
- **Protocol**: Marionette (WebDriver protocol for Firefox)
- **Communication**: Port 2828 (TCP localhost)
- **Launch Flag**: Requires `--marionette` flag when starting Firefox
- **Config Option**: `use-existing = true` - Can connect to already-running Firefox
- **Profile**: Can use custom or existing profile

## Critical Question

**Does Playwright's custom Firefox build support Marionette protocol?**

Research from firefox-patches-overview.md shows:
- Playwright's Firefox is heavily patched for the Juggler protocol
- The patches modify Firefox's bootstrap to enable Juggler
- Marionette is Firefox's native WebDriver implementation (not Playwright-specific)

**Answer**: YES - Marionette is a standard Firefox feature. Playwright's Firefox patches add Juggler *on top of* standard Firefox, they don't remove Marionette.

## Proposed Architecture

### Single Firefox Instance Approach

```
Container
├── Xvfb (Virtual Display :99)
├── Single Firefox Instance (Playwright's custom build)
│   ├── Juggler Protocol (WebSocket :3000) → External Playwright clients
│   └── Marionette Protocol (Port 2828, internal) → Browsh
├── Browsh Process (connects to Marionette at 2828)
│   ├── HTTP Server (Port 4333) → External HTTP API
│   └── WebSocket Server (Port 3334) → External WebSocket
└── firefox-launcher.js (Node.js)
    └── Calls firefox.launchServer() with fixed port 3000
```

### Launch Sequence

1. **Start Xvfb** on DISPLAY=:99

2. **Launch Firefox via Playwright** with:
   ```javascript
   const browser = await firefox.launch({
     headless: false,  // Use Xvfb display
     args: ['--marionette']  // Enable Marionette on port 2828
   });
   // Juggler is automatically enabled (Playwright's Firefox build)
   ```

3. **Wait for Firefox to be ready**
   - Juggler WebSocket endpoint available (from Playwright)
   - Marionette listening on port 2828

4. **Start Browsh** with:
   ```toml
   [firefox]
   use-existing = true
   # Browsh will connect to Marionette at localhost:2828
   ```

5. **Expose Ports**:
   - 3000: Playwright Juggler WebSocket (external, for remote Playwright clients)
   - 3334: Browsh WebSocket (external access)
   - 4333: Browsh HTTP API (external access)
   - 2828: Marionette (internal only, NOT exposed - used by Browsh)

## Key Implementation Details

### 1. Playwright's Firefox Launch

Playwright's Firefox is patched to include the Juggler protocol. When you call `firefox.launch()` or `firefox.launchServer()`:
- Firefox starts with Juggler protocol enabled
- Juggler listens on a WebSocket endpoint
- Marionette is NOT enabled by default
- We need to add `--marionette` to the args

### 2. Enabling Both Protocols

To enable both Juggler and Marionette on the same Firefox instance with external access:
```javascript
const browserServer = await firefox.launchServer({
  headless: false,  // Use Xvfb
  args: ['--marionette'],  // Enable Marionette on port 2828
  port: 3000,  // Fixed port for Juggler WebSocket
  host: '0.0.0.0',  // Listen on all interfaces
});
// browserServer.wsEndpoint() returns 'ws://0.0.0.0:3000'
```

Key facts:
- Juggler protocol is built into Playwright's Firefox (always active)
- `launchServer()` exposes Juggler on a WebSocket for external clients
- Fixed port (3000) instead of dynamic port for predictable connections
- Marionette is a standard Firefox feature (needs `--marionette` flag)
- Both protocols can coexist on the same Firefox instance
- They use different ports/endpoints (no conflict)

### 3. Browsh Connection

Browsh config (`~/.config/browsh/config.toml`):
```toml
[firefox]
path = ""  # Empty = don't launch Firefox
use-existing = true  # Connect to existing Firefox
with-gui = false  # Don't show GUI
```

Browsh will:
1. Look for Marionette at `localhost:2828`
2. Connect to the existing Firefox process
3. Send commands via Marionette protocol
4. Receive rendered frames for text conversion

### 4. Process Management Challenge

The tricky part is the startup order:
1. Start Xvfb
2. Launch Firefox via Playwright (with `--marionette`)
3. Keep Firefox running (don't close the browser object)
4. Start Browsh (which connects to the running Firefox)
5. Keep both running concurrently

**Solution**: Use a Node.js script that:
- Launches Firefox via Playwright
- Doesn't close the browser
- Waits for signals (SIGINT/SIGTERM) to shut down gracefully

## Testing Strategy

### Test 1: Verify Marionette in Playwright's Firefox
```bash
# Launch Playwright Firefox with Marionette
# Check if port 2828 is listening
netstat -tulpn | grep 2828
```

### Test 2: Browsh Connection to Existing Firefox
```bash
# With Firefox running (Playwright-launched)
# Start Browsh with use-existing=true
# Verify Browsh can connect and render pages
```

### Test 3: Concurrent Operation
```bash
# Playwright script navigates to Page A
# Browsh connects and views same page
# Verify both can observe the same browser state
```

## Risks & Mitigations

### Risk 1: Protocol Conflicts
**Risk**: Juggler and Marionette might interfere with each other
**Mitigation**: Both are designed to coexist (Marionette is standard, Juggler is additive)

### Risk 2: Browsh Can't Connect
**Risk**: Browsh might require specific Firefox build
**Mitigation**: Marionette is a standard protocol, should work with any Firefox

### Risk 3: Separate Browser States
**Risk**: Browsh and Playwright might see different states
**Mitigation**: They're connecting to the same process, should see same DOM/state

## Next Steps

1. Research Playwright's launchServer() API and Marionette flag support
2. Test if Marionette can be enabled in Playwright's Firefox
3. Test Browsh connection to Playwright-launched Firefox
4. Document the working configuration
5. Build the Docker image with validated architecture
