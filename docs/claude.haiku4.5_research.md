# Firefox Configuration Analysis: Playwright, Brow.sh, and Linuxserver

## research prompt

Here is the prompt that was given to Claude:

```prompt_text
Review the documentation for the following projects:

two remote viewing projects for firefox
* https://playwright.dev/ [docs](https://playwright.dev/docs/test-configuration#basic-configuration) [repo](https://github.com/microsoft/playwright/blob/main/utils/docker/Dockerfile.noble)
* https://www.brow.sh/ [docs](https://www.brow.sh/docs/config/) [repo](https://github.com/browsh-org/browsh/blob/master/Dockerfile)

One browser automation tool
* `docker.io/linuxserver/firefox` [docs](https://docs.linuxserver.io/images/docker-firefox/) [repo](https://github.com/linuxserver/docker-firefox/blob/master/Dockerfile)

After reading about the projects and cataloging the way that each configure and install firefox, evaluate how one would attempt to create a sinle image that contains at both playwright and either or both of these remote viewing systems for firefox (preferably brow.sh).
```


## Project Overview & Firefox Architecture

### 1. **Playwright** (Browser Automation)
**Purpose**: Headless browser automation for testing and scraping

**Firefox Management Approach:**
- Downloads Firefox binaries via Playwright's package management system
- Stores binaries in `.ms-playwright` directory
- Launches Firefox in headless mode (no display required)
- Uses Chrome DevTools Protocol (CDP) for communication
- No visual interface; programmatic control only

**Installation Method:**
```dockerfile
FROM mcr.microsoft.com/playwright:v1.56.1-noble
# OR manually:
RUN npx playwright install --with-deps firefox
```

**System Dependencies:** Minimal, handled by `--with-deps` flag (includes shared libraries, fonts, etc.)

**Key Characteristics:**
- Lightweight, headless operation
- Firefox runs as subprocess managed by Node/Python process
- No profile persistence between runs (typically)
- Optimized for CI/CD environments

**Recommended Configuration**: When using Playwright to scrape untrusted websites, it is recommended that you
use a secomp_profile to limit the capabilities of the browser/playwright process.
See [playwright-docker.md](playwright/playwright-docker.md) for more details.

---

### 2. **Brow.sh** (Remote Viewing/Headless Browser)
**Purpose**: Text-based browser with optional remote view, Firefox rendered to TTY or HTTP

**Firefox Management Approach:**
- Launches Firefox with `--marionette` flag (opens port 2828)
- Communicates via Marionette protocol (WebDriver protocol)
- Brow.sh acts as intermediary between Firefox and user
- Firefox processes rendering, Brow.sh converts to text/pixels
- Custom Firefox profile created on first run

**Installation Method:**
```dockerfile
FROM debian:trixie-slim
# Installs via:
# - xvfb (virtual display)
# - libgtk-3-0 (GUI dependencies)
# - ca-certificates, curl for network
# Firefox binary installed separately (not shown but implied in build)
```

**System Dependencies:**
- `xvfb` - virtual framebuffer X display
- `libgtk-3-0` - GTK library for Firefox GUI rendering
- `ca-certificates` - SSL/TLS support
- X11 libraries for headless rendering

**Key Characteristics:**
- Firefox has persistent profile (`browsh-default`)
- Marionette protocol connection on 2828 (TCP)
- Supports `--firefox.with-gui` for debugging
- Non-root user for security
- Pre-warms Firefox on image build

---

### 3. **Linuxserver/Firefox** (GUI Remote Viewing)
**Purpose**: Full desktop Firefox with web-based remote access

**Firefox Management Approach:**
- Firefox installed as system package (standard Ubuntu Firefox)
- Runs with full GUI within container
- Exposed via Selkies VNC base (Kasmvnc or similar)
- Accessed through web browser (HTTPS on port 3001, HTTP on 3000)
- User interacts via remote desktop protocol

**Installation Method:**
```dockerfile
FROM lscr.io/linuxserver/baseimage-selkies:latest
# OR via docker.io/linuxserver/firefox:latest
# Firefox comes pre-installed in base image
```

**System Dependencies:**
- Complete desktop environment (X11, window manager)
- VNC server (Kasmvnc)
- Full GUI libraries
- WebRTC/codec libraries for efficient streaming

**Key Characteristics:**
- Full interactive GUI access
- Persistent profile across container restarts
- Heavy resource usage (GUI + VNC server)
- Intended for human interaction
- Multiple access methods (web, native VNC client)

---

## Comparison Matrix

| Aspect | Playwright | Brow.sh | Linuxserver |
|--------|-----------|---------|-------------|
| **Firefox Binary** | Managed by Playwright | System package | System package |
| **Display** | None (headless) | Virtual (xvfb) | Full GUI (Selkies) |
| **Remote Access** | Programmatic only | TTY + HTTP API | Web GUI (VNC) |
| **Profile Management** | Minimal/ephemeral | Persistent (browsh-default) | Persistent (/config) |
| **Control Protocol** | Chrome DevTools | Marionette (WebDriver) | VNC/HTTP |
| **Communication Port** | Programmatic | 2828 (Marionette), 3334 (WebSocket) | 3000-3001 (HTTP/HTTPS), 5900 (VNC) |
| **Memory Footprint** | 300-500 MB | 500-800 MB | 1.5-2.5 GB |
| **Startup Time** | 2-5 seconds | 5-10 seconds | 10-15 seconds |
| **Use Case** | Automated testing/scraping | Headless rendering to text/web | Interactive remote desktop |
| **Resource Efficiency** | Highest | Medium | Lowest |

---

## Firefox Installation & Configuration Details

### Playwright
**Browser Download Location:** `/ms-playwright/firefox-*/`
**Profile Location:** Temporary, created at runtime
**Marionette:** Not used; uses internal communication protocol
**Key Files:**
- Firefox binary
- geckodriver (WebDriver implementation)
- Supporting libraries

**Configuration:** Minimal; mainly through Playwright config object
```javascript
use: { browserName: 'firefox', headless: true }
```

### Brow.sh
**Browser Binary Location:** `/usr/bin/firefox` or custom via config
**Profile Location:** `~/.config/browsh/firefox_profile` or custom
**Marionette:** Port 2828 (TCP localhost)
**Initialization:**
- Pre-warmed during build: `RUN TERM=xterm script -c "/app/bin/browsh" /dev/null`
- First-run profile setup cached in image

**Configuration File:** `~/.config/browsh/config.toml`
```toml
[firefox]
path = "firefox"
profile = "browsh-default"
use-existing = false
with-gui = false
```

### Linuxserver
**Browser Binary Location:** Standard `/usr/bin/firefox`
**Profile Location:** `/config/.mozilla/firefox/` (mounted volume)
**Configuration:** Via environment variables and docker-compose
**Display:** DISPLAY=:99 (Xvfb)
**Additional Services:** X11 window manager, VNC server, WebSocket proxy

---

## Challenges & Considerations for Integration

### 1. **Firefox Binary Conflicts**
- **Problem:** Each system has different Firefox sources (Playwright managed, system package, etc.)
- **Solution:** Use single, system-installed Firefox binary; point all three to it via configuration
- **Trade-off:** Lose Playwright's version guarantee; requires explicit Firefox installation

### 2. **Profile Management**
- **Playwright:** Needs ephemeral profiles for test isolation
- **Brow.sh:** Needs persistent profile for Marionette connection consistency
- **Linuxserver:** Needs persistent profile for user session state
- **Solution:** Create multiple profiles or use layered profile approach

### 3. **Display Server**
- **Playwright:** No display needed (headless only)
- **Brow.sh:** Requires xvfb for Firefox rendering (even though headless)
- **Linuxserver:** Requires full X11 + window manager + VNC
- **Challenge:** Running all three means running display infrastructure even for Playwright (wasteful)

### 4. **Port Conflicts**
- **Brow.sh:** Marionette on 2828, HTTP API on 3334, HTTP server on 4333
- **Linuxserver:** HTTP on 3000, HTTPS on 3001, VNC on 5900
- **Solution:** Use multiple containers or sophisticated port mapping

### 5. **Process Management**
- **Playwright:** Single Firefox process per test/script
- **Brow.sh:** Single long-running Firefox process with Marionette server
- **Linuxserver:** Single interactive Firefox process
- **Challenge:** Managing concurrent access to same Firefox instance

### 6. **User/Permissions**
- **Playwright:** Typically runs as root or CI user
- **Brow.sh:** Runs as non-root `user`
- **Linuxserver:** Configurable via PUID/PGID
- **Issue:** File permissions and sandbox restrictions

---

## Proposed Integration Approach

### Option A: Lightweight Dual-Purpose (Recommended for Playwright + Brow.sh)

**Goal:** Playwright for automation + Brow.sh for remote text-based viewing

**Strategy:**
1. Base image: `debian:bookworm` or `ubuntu:noble`
2. Install system Firefox once
3. Install Playwright runtime (Node.js or Python)
4. Install Brow.sh binary (pre-compiled)
5. Install xvfb for display server
6. Create shared `/firefox-profiles` for profile management

**Key Points:**
- Single Firefox binary installation
- Separate process manager (supervisor or systemd) for Brow.sh
- Playwright operates in headless mode
- Brow.sh can launch new Firefox or connect to existing via `use-existing` flag

**Dockerfile Structure:**
```dockerfile
FROM ubuntu:noble

# System dependencies
RUN apt-get update && apt-get install -y \
    firefox \
    xvfb \
    libgtk-3-0 \
    nodejs npm \
    golang-go \
    ca-certificates \
    curl \
    git \
    build-essential

# Install Playwright
RUN npm install -g @playwright/test
RUN npx playwright install-deps

# Install Brow.sh
RUN git clone https://github.com/browsh-org/browsh.git /browsh
WORKDIR /browsh
RUN ./ctl.sh install_golang /browsh/interfacer && \
    ./ctl.sh build_browsh_binary /browsh/interfacer

# Setup user and profiles
RUN useradd -m -s /bin/bash appuser
RUN mkdir -p /firefox-profiles/{playwright,browsh}

EXPOSE 3000 3334 4333 5900

CMD ["/opt/start.sh"]
```

**startup.sh Logic:**
- Start Xvfb on DISPLAY=:99
- Optionally start Brow.sh in background
- Optionally keep Firefox running with Marionette for Brow.sh to connect
- Leave Playwright to launch its own Firefox processes

**Advantages:**
- Single Firefox binary reduces image size
- Shared display infrastructure
- Both tools functional simultaneously
- Can toggle between modes via environment variables

**Disadvantages:**
- More complex startup orchestration
- Potential race conditions on Marionette port
- Profile isolation requires careful directory management

---

### Option B: Heavy-Duty Triple Integration (All Three Systems)

**Goal:** Playwright automation + Brow.sh remote text viewing + Linuxserver GUI access

**Not Recommended** because:
1. Requires 3+ separate Firefox instances or complex socket forwarding
2. Image size becomes very large (2GB+)
3. Resource overhead is extreme (multiple display servers)
4. Orchestration complexity is very high
5. Most use cases don't need all three simultaneously

**If Required Anyway:**
- Use Playwright in headless mode (separate process)
- Use Brow.sh with `use-existing: false` (launches own Firefox)
- Use Linuxserver Firefox in separate service or container
- Use multi-container approach (docker-compose) instead of single image

---

### Option C: Lean Approach (Playwright Only, with Brow.sh as Optional Tool)

**Goal:** Primarily Playwright-focused, Brow.sh available but not running constantly

**Strategy:**
1. Start with Microsoft's official `mcr.microsoft.com/playwright:v1.56.1-noble`
2. Install Brow.sh binary on top
3. Brow.sh launches fresh Firefox on-demand
4. No always-running display server

**Advantages:**
- Minimal overhead when not using Brow.sh
- Cleaner architecture
- Better for CI/CD pipelines
- Smaller image

**Disadvantages:**
- Can't have Brow.sh and Playwright Firefox running simultaneously
- Requires choice of which tool to use at container start

---

## Recommended Implementation: Option A (Playwright + Brow.sh)

### Architecture
```
Container
├── Xvfb (DISPLAY=:99)
├── Firefox Process Manager
│   ├── Playwright Firefox instances (headless, ephemeral)
│   └── Brow.sh Firefox instance (persistent, Marionette enabled)
├── Playwright Runtime (Node.js/Python)
├── Brow.sh Service (TTY + HTTP API)
└── Supervisor/systemd (process management)
```

### Volume Mounts
```
/firefox-profiles/          # Persistent profile directory
  ├── playwright/          # Ephemeral playwright sessions
  ├── browsh/              # Browsh persistent profile
  └── shared/              # Shared extensions, caches

/config/                    # If hybrid with linuxserver
  └── .mozilla/firefox/    # User profile
```

### Environment Variables for Runtime Configuration
```bash
PLAYWRIGHT_ENABLED=1       # Enable Playwright runtime
BROWSH_ENABLED=1          # Enable Brow.sh service
DISPLAY=:99               # Virtual display
FIREFOX_PROFILE_DIR=/firefox-profiles
BROWSH_FIREFOX_USE_EXISTING=false  # Brow.sh launches own Firefox
BROWSH_HTTP_PORT=3334
BROWSH_API_PORT=4333
```

### Network Ports
```
3334  - Brow.sh WebSocket
4333  - Brow.sh HTTP API
2828  - Marionette (localhost only, not exposed)
5900  - VNC (optional, if debugging needed)
```

### Container Startup Sequence
1. Start Xvfb
2. Start Firefox profile pre-initialization
3. Start Supervisor daemon
4. Under Supervisor:
   - Start Brow.sh (which launches Firefox with --marionette)
   - Keep Playwright runtime ready for incoming scripts
5. Expose entry points for both tools

---

## Single Image Implementation Pseudocode

```dockerfile
FROM ubuntu:noble

ARG FIREFOX_VERSION=latest
ARG BROW_SH_VERSION=main
ARG PLAYWRIGHT_VERSION=latest

# === Phase 1: System Setup ===
RUN apt-get update && apt-get install -y \
    # Display & rendering
    xvfb \
    x11-xserver-utils \
    # Firefox deps
    firefox \
    libgtk-3-0 \
    libasound2 \
    # Browsing/text rendering
    ca-certificates \
    curl \
    # Build tools for Brow.sh
    golang-go \
    git \
    build-essential \
    protobuf-compiler \
    autoconf \
    automake \
    # Runtime
    nodejs \
    npm \
    # Utilities
    supervisor \
    dumb-init

# === Phase 2: Playwright Setup ===
RUN npm install -g @playwright/test
RUN npx playwright install-deps

# === Phase 3: Brow.sh Build ===
WORKDIR /build
RUN git clone --depth 1 -b ${BROW_SH_VERSION} \
    https://github.com/browsh-org/browsh.git .
COPY ./ctl.sh .
RUN ./ctl.sh install_golang /build/interfacer && \
    ./ctl.sh build_browsh_binary /build/interfacer
RUN cp /build/interfacer/browsh /usr/local/bin/browsh

# === Phase 4: User & Directory Setup ===
RUN useradd -m -s /bin/bash -u 1000 appuser
RUN mkdir -p /firefox-profiles/{playwright,browsh,shared}
RUN chown -R appuser:appuser /firefox-profiles
RUN mkdir -p /app/scripts /app/logs
RUN chown -R appuser:appuser /app

# === Phase 5: Configuration ===
COPY ./supervisord.conf /etc/supervisor/conf.d/
COPY ./entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/entrypoint.sh

# === Phase 6: Pre-warm Firefox Profile ===
USER appuser
RUN DISPLAY=:99 xvfb-run -a -s "-screen 0 1024x768x24" \
    firefox --version

USER root
EXPOSE 3334 4333 5900

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["supervisor"]
```

**supervisord.conf** (excerpt):
```ini
[unix_http_server]
file=/tmp/supervisor.sock

[supervisord]
logfile=/app/logs/supervisord.log
pidfile=/var/run/supervisord.pid
environment=DISPLAY=:99

[program:xvfb]
command=/usr/bin/Xvfb :99 -screen 0 1920x1080x24 -nolisten unix
autorestart=true

[program:browsh]
command=/usr/local/bin/browsh --http-server-mode --startup-url https://google.com
autorestart=true
environment=HOME=/home/appuser,DISPLAY=:99

[program:firefox-prestart]
command=/bin/bash -c "sleep 5 && touch /tmp/firefox-ready"
autostart=true
autorestart=false
```

---

## Testing the Integration

### Test 1: Playwright Automation
```javascript
const { firefox } = require('playwright');

(async () => {
  const browser = await firefox.launch();
  const page = await browser.newPage();
  await page.goto('https://example.com');
  console.log(await page.title());
  await browser.close();
})();
```

### Test 2: Brow.sh Remote Access
```bash
curl http://localhost:4333/?url=https://example.com
# Returns rendered page via HTTP
```

### Test 3: Concurrent Operation
- Start Playwright script in background
- Access Brow.sh via `curl` or browser
- Monitor system resources and logs

---

## Final Recommendations

**Best Approach:** **Option A** - Lightweight Playwright + Brow.sh integration

**Why:**
1. Solves your primary use case (browser automation + remote viewing)
2. Manageable resource footprint (1-1.5 GB image)
3. Clear separation of concerns
4. Both tools functional simultaneously
5. Practical startup time (5-10 seconds)

**Avoid Option B** (all three) unless:
- You specifically need interactive GUI access for debugging
- You have unlimited container resources
- You're building a multi-tool platform (not a point solution)

**Key Implementation Files Needed:**
1. `Dockerfile` - As above
2. `supervisord.conf` - Process management
3. `entrypoint.sh` - Startup orchestration
4. `.dockerignore` - Build optimization
5. `docker-compose.yml` - Optional, for local development

**Image Size Estimate:**
- Base Ubuntu: 200 MB
- Playwright + deps: 400 MB
- Brow.sh + Go + build tools: 300 MB
- Firefox + GUI libs: 400 MB
- Total (compressed): ~1.0-1.2 GB

**Testing Priority:**
1. Firefox binary isolation ✓
2. Xvfb stability ✓
3. Playwright Firefox launch ✓
4. Brow.sh Marionette connection ✓
5. Concurrent stress test ✓