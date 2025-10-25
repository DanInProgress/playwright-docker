# Documentation Table of Contents

This document provides an overview of the documentation for the `playwright-browsh` project.

## `docs/`

- **`claude.haiku4.5_research.md`** [¶](./claude.haiku4.5_research.md)\
      Compares Playwright, Brow.sh, and LinuxServer/Firefox to design a combined image. Recommends a lightweight Playwright + Brow.sh approach with one system Firefox and Xvfb.

- **`ARCHITECTURE.md`** [¶](./ARCHITECTURE.md)\
      Technical architecture design document explaining the dual-protocol approach: Playwright's Juggler protocol and Browsh's Marionette protocol running on the same Firefox instance.

- **`IMPLEMENTATION.md`** [¶](./IMPLEMENTATION.md)\
      Implementation summary including file structure, startup sequence, port mappings, troubleshooting guide, and testing checklist.

- **`browsh/`**
  - **`browsh.Dockerfile`** [¶](./browsh/browsh.Dockerfile)\
        Dockerfile for running terminal‑rendered browsing over Firefox. Defines runtime requirements and integration hooks for Brow.sh.
  - **`browsh-readme.md`** [¶](./browsh/browsh-readme.md)\
        High‑level README for terminal‑based rendering via Firefox. Outlines use cases, display requirements, and integration surface.
  - **`01-intro.md`** [¶](./browsh/01-intro.md)\
        Introduction to Brow.sh and its architecture. Explains core concepts and how it renders pages in terminals.
  - **`01-config.md`** [¶](./browsh/01-config.md)\
        Configuration guide for tuning rendering, fonts, and performance. Covers environment variables and typical setups.
  - **`02-keybindings.md`** [¶](./browsh/02-keybindings.md)\
        Reference for navigation and interaction keybindings. Focused on speed and discoverability in terminal workflows.
  - **`03-terminals.md`** [¶](./browsh/03-terminals.md)\
        Compatibility and tips for popular terminals and multiplexers. Notes rendering quirks and recommended options.
  - **`03-mosh.md`** [¶](./browsh/03-mosh.md)\
        Using Brow.sh over Mosh for high‑latency connections. Describes configuration and caveats.
  - **`03-extensions.md`** [¶](./browsh/03-extensions.md)\
        Guidance on browser extensions with Brow.sh. What works well and patterns to avoid.
  - **`04-installation.md`** [¶](./browsh/04-installation.md)\
        Installation instructions for various platforms. Includes dependencies and verification steps.
  - **`05-in-browser-usage.md`** [¶](./browsh/05-in-browser-usage.md)\
        How to use Brow.sh within a regular browser. Explains workflows and limitations.

- **`firefox-vnc-linuxserverio/`**
  - **`linuxserver-firefox.Dockerfile`** [¶](./firefox-vnc-linuxserverio/linuxserver-firefox.Dockerfile)\
        Dockerfile for the LinuxServer.io Firefox image. Provides a web‑accessible desktop Firefox via Selkies/KasmVNC.
  - **`docker-readme.md`** [¶](./firefox-vnc-linuxserverio/docker-readme.md)\
        GUI Firefox over HTTPS with optional auth and GPU acceleration. Includes security notes and docker‑compose examples.

- **`playwright/`**
  - **`playwright-browsers.md`** [¶](./playwright/playwright-browsers.md)\
        Explains installing, updating, and configuring Playwright browsers (Chromium, Firefox, WebKit) and branded channels. Covers proxies/artifact mirrors and managing browser caches across OSes.
  - **`playwright-docker.md`** [¶](./playwright/playwright-docker.md)\
        Official images, recommended flags, and remote server mode (connect via WebSocket). Shows E2E vs scraping setups and how to build minimal custom images.
  - **`firefox-patches-overview.md`** [¶](./playwright/firefox-patches-overview.md)\
        Deep‑dive into Playwright’s Firefox bootstrap patch and the Juggler protocol. Details hooks across network, DOM, security, accessibility, and rendering for deterministic automation.
  - **`ci.md`** [¶](./playwright/ci.md)\
        Ready‑to‑use CI workflows for GitHub Actions, Azure Pipelines, GitLab, and more. Covers workers, sharding, Docker usage, reports, and debugging failed launches.
  - **`playwright-CONTRIBUTING.md`** [¶](./playwright/playwright-CONTRIBUTING.md)\
        Contribution guide: repo setup, build/lint, tests, commit style, and PR process. Includes notes on custom browser builds and docs rolling.
  - **`playwright.noble.Dockerfile`** [¶](./playwright/playwright.noble.Dockerfile)\
        Dockerfile reference for Playwright base images on Ubuntu Noble. Used to derive images with preinstalled browsers and dependencies.
  - **`playright_docker_seccomp_profile.json`** [¶](./playwright/playright_docker_seccomp_profile.json)\
        Seccomp profile enabling Chromium sandbox under Docker. Based on Docker’s default profile with user namespace permissions.
  - **`playwright-package.json`** [¶](./playwright/playwright-package.json)\
        Package manifest for Playwright image builds and tooling.
