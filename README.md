# Browsh-Playwright Docker Image

This Docker image combines [Playwright](https://playwright.dev/) and [Browsh](https://www.brow.sh/) to provide a solution for:

- Running browser automation with Playwright
- Remotely viewing the browser over text interfaces via Browsh


## Goals

When running playwright locally, you are able to run UI mode. For complex workflows, this is the best of both worlds.
The power of automation with the flexibility of manual interaction. When running multiple instances of playwright on
a remote server, this can be a challenge. This image aims to provide a compromise by incorporating browsh into the
playwright environment. This allows you to run multiple instances of playwright on a remote server and still have
basic access to the browser to fix issues or debug.

## Features

- Playwright for automated browser testing and scraping
- Browsh HTTP/SSH server for remote text-based browser viewing and interaction
- Single active firefox browser instance for Browsh and Playwright


## Usage

### Building the Image

```bash
docker build -t browsh-playwright .
```

### Running the Container

```bash
# Run with default configuration
docker run -d --name browsh-playwright -p 3334:3334 -p 4333:4333 browsh-playwright

# Run with custom volume for persistent Firefox profiles
docker run -d --name browsh-playwright \
  -p 3334:3334 -p 4333:4333 \
  -v firefox-profiles:/firefox-profiles \
  browsh-playwright
```

### Accessing Browsh

- HTTP API: `http://localhost:4333/?url=https://example.com`
- WebSocket: `ws://localhost:3334`
- Terminal: Connect via SSH or use `docker exec -it browsh-playwright /usr/local/bin/browsh`

### Accessing Playwright

The container runs a Playwright server that exposes Firefox via WebSocket on port 3000. External Playwright scripts can connect:

```javascript
const { firefox } = require('playwright');

(async () => {
  const browser = await firefox.connect('ws://localhost:3000');
  const page = await browser.newPage();
  await page.goto('https://example.com');
  console.log(await page.title());
  // ...
  await browser.close();
})();
```

Note: The same Firefox instance is viewable via Browsh.


