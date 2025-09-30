const express = require('express');
const puppeteer = require('puppeteer');
const TurndownService = require('turndown');

const app = express();
const PORT = process.env.PORT || 9000;
const turndownService = new TurndownService();

app.use(express.json());

let browser = null;

async function initBrowser() {
  if (browser) return browser;
  console.log('Launching browser...');
  browser = await puppeteer.launch({ headless: true }); // Default to headless for automation
  console.log('Browser launched successfully');
  return browser;
}

// Endpoint to list available tools
app.get('/tools', (req, res) => {
  res.json([
    {
      name: 'google_search',
      description: 'Performs a Google search and returns a list of results (title, url, snippet).',
      inputSchema: { properties: { query: { type: 'string' } } }
    },
    {
      name: 'navigate_and_read',
      description: 'Navigates to a URL and returns the page content as clean Markdown.',
      inputSchema: { properties: { url: { type: 'string' } } }
    },
    {
      name: 'interact_with_element',
      description: 'Performs an action on a web element. Ideal for clicking, typing, or scraping.',
      inputSchema: {
        properties: {
          url: { type: 'string' },
          selector: { type: 'string' },
          action: { type: 'string', enum: ['click', 'type', 'scrape_text'] },
          value: { type: 'string' }
        }
      }
    }
  ]);
});

// Main endpoint to call tools
app.post('/call', async (req, res) => {
  const { tool, arguments: args } = req.body;
  if (!tool || !args) {
    return res.status(400).json({ error: 'tool and arguments are required' });
  }

  try {
    await initBrowser();
    let result;
    switch (tool) {
      case 'google_search':
        result = await google_search(args);
        break;
      case 'navigate_and_read':
        result = await navigate_and_read(args);
        break;
      case 'interact_with_element':
        result = await interact_with_element(args);
        break;
      default:
        return res.status(400).json({ error: `Unsupported tool: ${tool}` });
    }
    res.json({ success: true, result });
  } catch (error) {
    console.error(`Error processing tool '${tool}':`, error);
    res.status(500).json({ error: error.message });
  }
});

// --- Tool Implementations ---

async function google_search({ query }) {
  if (!query) throw new Error('query is required for google_search');
  const page = await browser.newPage();
  try {
    await page.goto(`https://www.google.com/search?q=${encodeURIComponent(query)}`);
    // Wait for the search results container to be visible
    await page.waitForSelector('#search', { timeout: 5000 });

    const results = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div.g')).slice(0, 5).map(el => {
        const titleEl = el.querySelector('h3');
        const linkEl = el.querySelector('a');
        const snippetEl = el.querySelector('div[data-sncf="2"]');
        return {
          title: titleEl ? titleEl.innerText : null,
          url: linkEl ? linkEl.href : null,
          snippet: snippetEl ? snippetEl.innerText : null
        };
      }).filter(r => r.title && r.url);
    });
    return results;
  } finally {
    await page.close();
  }
}

async function navigate_and_read({ url }) {
  if (!url) throw new Error('url is required for navigate_and_read');
  const page = await browser.newPage();
  try {
    await page.goto(url, { waitUntil: 'networkidle2' });
    const html = await page.content();
    const markdown = turndownService.turndown(html);
    return markdown;
  } finally {
    await page.close();
  }
}

async function interact_with_element({ url, selector, action, value }) {
  if (!url || !selector || !action) {
    throw new Error('url, selector, and action are required for interact_with_element');
  }
  const page = await browser.newPage();
  try {
    await page.goto(url, { waitUntil: 'networkidle2' });
    await page.waitForSelector(selector, { timeout: 10000 });

    switch (action) {
      case 'click':
        await page.click(selector);
        return { status: 'clicked', selector };
      case 'type':
        if (value === undefined) throw new Error('value is required for type action');
        await page.type(selector, value);
        return { status: 'typed', selector };
      case 'scrape_text':
        const text = await page.$eval(selector, el => el.textContent.trim());
        return { status: 'scraped', selector, text };
      default:
        throw new Error(`Unsupported action: ${action}`);
    }
  } finally {
    await page.close();
  }
}

app.listen(PORT, () => {
  console.log(`MCP service listening at http://localhost:${PORT}`);
});

process.on('SIGINT', async () => {
  if (browser) await browser.close();
  process.exit(0);
});
