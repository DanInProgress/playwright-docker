// Basic Playwright test script to verify Firefox is working
const { firefox } = require('@playwright/test');

(async () => {
  console.log('Starting Playwright test...');

  try {
    // Launch Firefox browser
    const browser = await firefox.launch({
      headless: false,  // Use headed mode with Xvfb
      args: ['--no-sandbox']
    });

    // Create a new page
    const page = await browser.newPage();

    // Navigate to example.com
    console.log('Navigating to example.com...');
    await page.goto('https://example.com');

    // Get the page title
    const title = await page.title();
    console.log(`Page title: ${title}`);

    // Take a screenshot
    await page.screenshot({ path: '/app/scripts/screenshot.png' });
    console.log('Screenshot saved to /app/scripts/screenshot.png');

    // Close the browser
    await browser.close();
    console.log('Test completed successfully!');
  } catch (error) {
    console.error('Error running Playwright test:', error);
  }
})();
