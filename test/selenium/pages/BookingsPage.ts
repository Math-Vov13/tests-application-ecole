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

  async findBookingContaining(text: string): Promise<boolean> {
    const pageText = await this.driver.findElement(By.css("main")).getText();
    return pageText.includes(text);
  }

  async cancelBookingContaining(roomName: string): Promise<void> {
    const cancelButton = By.xpath(
      `//li[contains(., '${roomName}')]//form[@action='?/cancel']//button`
    );
    await this.click(cancelButton);
  }
}
