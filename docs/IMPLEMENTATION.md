# Implementation Summary

## What We Built

A Docker image that runs a single Firefox instance accessible by both:
1. **Playwright** via Juggler protocol (automation)
2. **Browsh** via Marionette protocol (text-based viewing)

## Architecture

```
Container
├── Xvfb (:99) - Virtual display
├── Firefox (Playwright's custom build)
│   ├── Juggler Protocol (WebSocket :3000) ← External Playwright clients
│   └── Marionette Protocol (Port 2828, internal) ← Browsh
└── Browsh Process
    ├── HTTP Server (:4333) ← External HTTP API
    └── WebSocket Server (:3334) ← External WebSocket API
```

## Key Technical Decisions

### 1. Use Playwright's Firefox Build
- **Why**: Playwright's Firefox includes the Juggler protocol patches
- **Not**: System Firefox (doesn't have Juggler)
- **Location**: `/home/appuser/node_modules/playwright/.local-browsers/firefox-*/`

### 2. Enable Marionette Alongside Juggler
- **How**: Pass `--marionette` flag when launching Firefox via Playwright
- **Result**: Both protocols active on same Firefox instance
- **Marionette Port**: 2828 (standard Firefox WebDriver port)

### 3. Startup Sequence via Supervisor
1. **Xvfb** (Priority 10) - Start virtual display
2. **Firefox** (Priority 20) - Launch via `firefox-launcher.js`
3. **Browsh** (Priority 30) - Connect to existing Firefox

### 4. Browsh Configuration
- `use-existing = true` - Don't launch new Firefox
- `path = ""` - Empty path means connect to existing
- Browsh connects to Marionette at `localhost:2828`

## Files Created

### Core Scripts
- `scripts/firefox-launcher.js` - Launches Firefox with both protocols
- `scripts/playwright-test.js` - Example Playwright test
- `configs/browsh-config.toml` - Browsh configuration

### Infrastructure
- `Dockerfile` - Image definition
- `docker-compose.yml` - Easy deployment
- `supervisord.conf` - Process management
- `entrypoint.sh` - Container startup

### Documentation
- `docs/ARCHITECTURE.md` - Technical design
- `docs/IMPLEMENTATION.md` - This file
- `README.md` - User documentation

## How It Works

### Firefox Launcher
The `firefox-launcher.js` script:
1. Imports Playwright's `firefox` module
2. Calls `firefox.launchServer()` with:
   - `args: ['--marionette']` to enable Marionette protocol
   - `port: 3000` for fixed Playwright WebSocket endpoint
   - `host: '0.0.0.0'` to accept external connections
3. Keeps the browserServer object alive (doesn't close)
4. Waits for SIGTERM/SIGINT to shut down gracefully
5. Creates `/tmp/firefox-ready` marker file
6. Logs the WebSocket endpoint for external clients

### Browsh Connection
When Browsh starts:
1. Reads config from `/home/appuser/.config/browsh/config.toml`
2. Sees `use-existing = true`
3. Attempts to connect to Marionette at `localhost:2828`
4. Once connected, can render pages to text/HTTP

### Concurrent Usage
- Playwright can automate the browser via Juggler
- Browsh can view the same browser via Marionette
- Both see the same Firefox instance, same tabs, same state

## Building & Running

### Build
```bash
docker-compose build
```

### Run
```bash
docker-compose up -d
```

### Check Logs
```bash
docker-compose logs -f
```

### Test Browsh
```bash
curl "http://localhost:4333/?url=https://example.com"
```

### Test Playwright
```bash
docker exec -it browsh-playwright node /app/scripts/playwright-test.js
```

## Port Mappings

| Port | Service | Exposure | Purpose |
|------|---------|----------|---------|
| 3000 | Playwright Juggler | External | WebSocket for external Playwright clients |
| 2828 | Marionette | Internal only | Browsh connects here (NOT exposed) |
| 3334 | Browsh WebSocket | External | External WebSocket API |
| 4333 | Browsh HTTP | External | External HTTP API |

## Troubleshooting

### Check if Firefox is running
```bash
docker exec -it browsh-playwright ps aux | grep firefox
```

### Check if Marionette is listening
```bash
docker exec -it browsh-playwright netstat -tlnp | grep 2828
```

### View Firefox logs
```bash
docker exec -it browsh-playwright cat /app/logs/firefox.log
```

### View Browsh logs
```bash
docker exec -it browsh-playwright cat /app/logs/browsh.log
```

## Limitations & Known Issues

### 1. Single Firefox Instance
- Only ONE Firefox process runs
- Multiple Playwright scripts share the same browser
- Race conditions possible if both Playwright and Browsh navigate simultaneously

### 2. Marionette Limitations
- Browsh uses Marionette (WebDriver protocol)
- Not as feature-rich as Juggler
- Primarily for viewing, not full automation

### 3. Resource Usage
- Xvfb requires memory for virtual display
- Firefox + Playwright + Browsh = ~1-2GB RAM
- CPU usage depends on page complexity

## Future Enhancements

### 1. Multiple Firefox Instances
- Run separate Firefox processes
- Each with own Marionette port
- Load balancer for Browsh connections

### 2. WebSocket Proxy
- Expose Juggler protocol externally
- Allow remote Playwright connections
- Add authentication layer

### 3. Profile Persistence
- Volume mount for Firefox profiles
- Session persistence across restarts
- Custom extensions/settings

## Testing Checklist

- [ ] Xvfb starts successfully
- [ ] Firefox launches with both protocols
- [ ] Marionette listening on port 2828
- [ ] Browsh connects to Firefox
- [ ] Browsh HTTP API responds
- [ ] Playwright can automate the browser
- [ ] Both can coexist without conflicts
- [ ] Graceful shutdown works
- [ ] Logs are readable and informative
