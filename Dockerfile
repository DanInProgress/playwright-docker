FROM ubuntu:noble

# Environment variables
ENV DEBIAN_FRONTEND=noninteractive \
    DISPLAY=:99 \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    NODE_ENV=production \
    HOME=/home/appuser

# === Phase 1: System Setup ===
RUN apt-get update && apt-get install -y \
    # Display & rendering
    xvfb \
    x11-xserver-utils \
    # Network & certificates
    ca-certificates \
    curl \
    wget \
    # Build tools for Browsh
    golang-go \
    git \
    build-essential \
    # Runtime
    nodejs \
    npm \
    # Process management
    supervisor \
    dumb-init \
    # Utilities
    procps \
    vim \
    netcat-openbsd \
    && rm -rf /var/lib/apt/lists/*

# === Phase 2: User Setup (do early) ===
RUN useradd -m -s /bin/bash -u 1000 appuser && \
    mkdir -p /app/scripts /app/logs /app/configs && \
    chown -R appuser:appuser /app

# === Phase 3: Playwright Setup ===
# Install Playwright as appuser to get proper permissions
USER appuser
WORKDIR /home/appuser

# Install Playwright and Firefox browser
RUN npm install playwright@latest && \
    npx playwright install firefox && \
    npx playwright install-deps firefox

# === Phase 4: Browsh Build ===
USER root
WORKDIR /build
RUN git clone --depth 1 https://github.com/browsh-org/browsh.git . && \
    cd interfacer && \
    go build -o /usr/local/bin/browsh ./src && \
    chmod +x /usr/local/bin/browsh && \
    cd .. && \
    rm -rf /build

# === Phase 5: Copy Application Files ===
WORKDIR /app

# Copy scripts
COPY scripts/firefox-launcher.js /app/scripts/
COPY scripts/package.json /app/scripts/
COPY scripts/playwright-test.js /app/scripts/

# Copy configs
COPY configs/browsh-config.toml /app/configs/

# Copy supervisor and entrypoint
COPY supervisord.conf /etc/supervisor/conf.d/supervisord.conf
COPY entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

# Install Node.js dependencies
RUN cd /app/scripts && npm install && chown -R appuser:appuser /app

# === Phase 6: Setup Browsh Config ===
USER appuser
RUN mkdir -p /home/appuser/.config/browsh && \
    cp /app/configs/browsh-config.toml /home/appuser/.config/browsh/config.toml

USER root

# Expose ports
# 3000 - Playwright Juggler WebSocket (for external Playwright clients)
# 3334 - Browsh WebSocket
# 4333 - Browsh HTTP API
# Note: Port 2828 (Marionette) is NOT exposed - only used internally by Browsh
EXPOSE 3000 3334 4333

# Use dumb-init to handle signals properly
ENTRYPOINT ["/usr/bin/dumb-init", "--"]
CMD ["/usr/local/bin/entrypoint.sh"]
