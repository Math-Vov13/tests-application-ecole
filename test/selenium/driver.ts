import { Builder, type ThenableWebDriver } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome";

export const BASE_URL = process.env.BASE_URL ?? "http://localhost:5173";
const HEADLESS = process.env.HEADLESS !== "false";

export function buildDriver(): ThenableWebDriver {
  const options = new chrome.Options();
  if (HEADLESS) options.addArguments("--headless=new");
  options.addArguments(
    "--window-size=1280,900",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu",
    "--disable-extensions",
    "--disable-background-networking",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows"
  );

  return new Builder().forBrowser("chrome").setChromeOptions(options).build();
}

export function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`;
}
