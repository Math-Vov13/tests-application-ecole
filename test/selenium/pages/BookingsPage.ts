import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage";
import { BASE_URL } from "../driver";

const heading = By.css("h1");
const bookingItems = By.css("ul li");
const emptyMessage = By.xpath("//p[contains(text(),\"n'avez aucune réservation\")]");

export class BookingsPage extends BasePage {
  async navigate(): Promise<void> {
    await this.navigateTo(`${BASE_URL}/bookings`, heading);
  }

  async isEmptyStateShown(): Promise<boolean> {
    return this.isPresent(emptyMessage);
  }

  async getBookingCount(): Promise<number> {
    const elements = await this.driver.findElements(bookingItems);
    return elements.length;
  }

  /**
   * Used inside driver.wait() predicates right after a navigation (e.g. post
   * cancel-submit), where <main> can be transiently absent mid-render —
   * findElements (unlike findElement) never throws, so a momentary "not
   * there yet" reads as false instead of aborting the wait.
   */
  async findBookingContaining(text: string): Promise<boolean> {
    try {
      const mainEls = await this.driver.findElements(By.css("main"));
      if (mainEls.length === 0) return false;
      const pageText = await mainEls[0]!.getText();
      return pageText.includes(text);
    } catch {
      return false;
    }
  }

  async cancelBookingContaining(roomName: string): Promise<void> {
    const cancelButton = By.xpath(
      `//li[contains(., '${roomName}')]//form[@action='?/cancel']//button`
    );
    await this.click(cancelButton);
  }
}
