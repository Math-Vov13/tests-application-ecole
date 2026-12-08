import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage";
import { BASE_URL } from "../driver";

const heading = By.css("h1");
const capacityFilter = By.name("capacity");
const equipmentFilter = By.name("equipment");
const filterSubmit = By.css("form:not([action='/logout']) button[type='submit']");
const roomCardHeadings = By.css("li h2");
const emptyMessage = By.xpath("//p[contains(text(),'Aucune chambre')]");

export class RoomsPage extends BasePage {
  async navigate(): Promise<void> {
    await this.navigateTo(`${BASE_URL}/`, heading);
  }

  async filterByCapacity(capacity: number): Promise<void> {
    await this.type(capacityFilter, String(capacity));
    await this.click(filterSubmit);
    await this.waitForUrlToContain("capacity=");
    await this.waitForResultsSettled();
  }

  async filterByEquipment(equipment: string): Promise<void> {
    await this.type(equipmentFilter, equipment);
    await this.click(filterSubmit);
    await this.waitForUrlToContain("equipment=");
    await this.waitForResultsSettled();
  }

  /** The filter form triggers a full navigation; wait for the new page's results (or its empty state) to actually be in the DOM before reading them. */
  private async waitForResultsSettled(timeoutMs = 15_000): Promise<void> {
    await this.driver.wait(async () => {
      const [cards, empty] = await Promise.all([
        this.driver.findElements(roomCardHeadings),
        this.driver.findElements(emptyMessage),
      ]);
      return cards.length > 0 || empty.length > 0;
    }, timeoutMs);
  }

  async getRoomNames(): Promise<string[]> {
    const elements = await this.driver.findElements(roomCardHeadings);
    return Promise.all(elements.map((el) => el.getText()));
  }

  async isEmptyStateShown(): Promise<boolean> {
    return this.isPresent(emptyMessage);
  }

  async openRoomByName(name: string): Promise<void> {
    const link = By.xpath(`//li[.//h2[normalize-space()='${name}']]//a[contains(@href,'/rooms/')]`);
    await this.click(link);
  }
}
