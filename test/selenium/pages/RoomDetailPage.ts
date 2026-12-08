import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage";
import { BASE_URL } from "../driver";

const heading = By.css("h1");
const startTimeField = By.name("startTime");
const endTimeField = By.name("endTime");
const submitButton = By.css("form:not([action='/logout']) button[type='submit']");
const errorMessage = By.css("form p.text-app-danger");
const loginPrompt = By.css("a[href='/login']");

export class RoomDetailPage extends BasePage {
  async navigate(roomId: number): Promise<void> {
    await this.navigateTo(`${BASE_URL}/rooms/${roomId}`, heading);
  }

  async getRoomName(): Promise<string> {
    return this.getText(heading);
  }

  async isLoginPromptShown(): Promise<boolean> {
    return this.isPresent(loginPrompt);
  }

  /** startLocal/endLocal use the datetime-local format: YYYY-MM-DDTHH:mm */
  async book(startLocal: string, endLocal: string): Promise<void> {
    await this.setValueViaJs(startTimeField, startLocal);
    await this.setValueViaJs(endTimeField, endLocal);
    await this.click(submitButton);
  }

  async getErrorMessage(): Promise<string> {
    return this.getText(errorMessage);
  }
}
