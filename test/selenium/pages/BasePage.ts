import { error, until, type Locator, type WebDriver, type WebElement } from "selenium-webdriver";

// Generous: the frontend's dev-mode SSR and the Railway-hosted Redis both add
// real, variable latency beyond local/CI norms.
const DEFAULT_TIMEOUT_MS = 15_000;

export abstract class BasePage {
  protected driver: WebDriver;

  constructor(driver: WebDriver) {
    this.driver = driver;
  }

  /**
   * Retries the whole locate-and-act cycle on a stale element reference
   * instead of holding one element across several awaited steps — any
   * reactive re-render elsewhere on the page (e.g. the nav) is otherwise a
   * window for the DOM node we're holding to be swapped out from under us.
   */
  private async withStaleRetry<T>(action: (timeoutMs: number) => Promise<T>, timeoutMs: number): Promise<T> {
    const deadline = Date.now() + timeoutMs;

    while (true) {
      try {
        return await action(Math.max(1, deadline - Date.now()));
      } catch (err) {
        if (err instanceof error.StaleElementReferenceError && Date.now() < deadline) continue;
        throw err;
      }
    }
  }

  protected async waitForVisible(locator: Locator, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<WebElement> {
    return this.withStaleRetry(async (budget) => {
      const element = await this.driver.wait(until.elementLocated(locator), budget);
      await this.driver.wait(until.elementIsVisible(element), budget);
      return element;
    }, timeoutMs);
  }

  /**
   * Against the Vite dev server, client-side hydration can swap out a
   * server-rendered input shortly after it becomes visible/interactable,
   * silently discarding whatever was just typed into the pre-hydration node.
   * Retyping until the value actually sticks makes this self-healing instead
   * of relying on a timing guess.
   */
  protected async type(locator: Locator, text: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<void> {
    await this.driver.wait(async () => {
      const element = await this.waitForVisible(locator, timeoutMs);
      await element.clear();
      await element.sendKeys(text);
      return (await element.getAttribute("value")) === text;
    }, timeoutMs);
  }

  protected async click(locator: Locator, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<void> {
    await this.withStaleRetry(async (budget) => {
      const element = await this.waitForVisible(locator, budget);
      await this.driver.wait(until.elementIsEnabled(element), budget);
      await element.click();
    }, timeoutMs);
  }

  protected async getText(locator: Locator): Promise<string> {
    return this.withStaleRetry(async (budget) => {
      const element = await this.waitForVisible(locator, budget);
      return element.getText();
    }, DEFAULT_TIMEOUT_MS);
  }

  protected async isPresent(locator: Locator): Promise<boolean> {
    const elements = await this.driver.findElements(locator);
    return elements.length > 0;
  }

  /**
   * Native date/datetime-local pickers are inconsistent across browsers with
   * sendKeys; setting the value via JS and firing input/change is the
   * reliable cross-browser way to drive them.
   */
  protected async setValueViaJs(locator: Locator, value: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<void> {
    await this.driver.wait(async () => {
      const element = await this.waitForVisible(locator, timeoutMs);
      await this.driver.executeScript(
        `arguments[0].value = arguments[1];
         arguments[0].dispatchEvent(new Event('input', { bubbles: true }));
         arguments[0].dispatchEvent(new Event('change', { bubbles: true }));`,
        element,
        value
      );
      return (await element.getAttribute("value")) === value;
    }, timeoutMs);
  }

  /**
   * A fresh navigation against the dev server occasionally doesn't render in
   * time (cold Vite compile, a slow round trip to the Railway-hosted Redis);
   * one retry of the whole get()+wait cycle absorbs that without masking a
   * real, consistently-failing bug (which would still fail on the retry too).
   */
  protected async navigateTo(url: string, readyLocator: Locator, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<void> {
    try {
      await this.driver.get(url);
      await this.waitForVisible(readyLocator, timeoutMs);
    } catch (err) {
      if (!(err instanceof error.TimeoutError)) throw err;
      await this.driver.get(url);
      await this.waitForVisible(readyLocator, timeoutMs);
    }
  }

  async waitForUrlToContain(fragment: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<void> {
    await this.driver.wait(until.urlContains(fragment), timeoutMs);
  }

  async currentUrl(): Promise<string> {
    return this.driver.getCurrentUrl();
  }
}
