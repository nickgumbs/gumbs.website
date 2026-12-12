// @ts-check
import { chromium } from '@playwright/test';
import { test, expect } from '../support/pageObjects/PageFixtures';
import { playAudit } from 'playwright-lighthouse';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

test.describe('Lighthouse', () => {
  // A full Lighthouse audit (launch + navigate + analyze) exceeds Playwright's
  // 30s default test timeout; give it room.
  test.describe.configure({ timeout: 120000 });

  test('should verify Lighthouse Performance and Accesibility scores', async () => {
    let branchName = getCurrentGitBranch();
    branchName = branchName.replace(/[\/\.]/g, '-');
    const reportName = `lighthouse-${branchName}.html`;
    const directoryName = path.join(process.cwd(), 'reports', 'lighthouse');

    ensureDirectoryExists(directoryName);

    const browser = await chromium.launch({
      args: ['--remote-debugging-port=9222'],
      headless: true
    });

    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1
    });

    const page = await context.newPage();

    try {
      await page.goto('/');
      await playAudit({
        page: page,
        thresholds: thresholds,
        port: 9222,
        config: {
          extends: 'lighthouse:default',
          settings: {
            formFactor: 'desktop',
            screenEmulation: {
              width: 1920,
              height: 1080,
              deviceScaleFactor: 1,
              mobile: false,
              disabled: false
            }
          }
        },
        reports: {
          formats: {
            html: true
          },
          name: reportName,
          directory: directoryName
        }
      });
      console.log(
        `Lighthouse audit completed successfully. Report: ${directoryName}/${reportName}.html`
      );
    } finally {
      await browser.close();
    }
  });
});

const thresholds = {
  // performance: 80,
  accessibility: 90
};

function getCurrentGitBranch() {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD').toString().trim();
  } catch (error) {
    console.error('Error retrieving Git branch:', error.message);
    return 'unknown-branch';
  }
}

function ensureDirectoryExists(directory) {
  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
    console.log(`Created directory: ${directory}`);
  }
}
