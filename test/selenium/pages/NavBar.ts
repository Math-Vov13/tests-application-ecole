import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage";

const loginLink = By.css("a[href='/login']");
const registerLink = By.css("a[href='/register']");
const bookingsLink = By.css("a[href='/bookings']");
const logoutButton = By.css("form[action='/logout'] button");

export class NavBar extends BasePage {
  async goToLogin(): Promise<void> {
    await this.click(loginLink);
  }

  async goToRegister(): Promise<void> {
    await this.click(registerLink);
  }

  async goToBookings(): Promise<void> {
    await this.click(bookingsLink);
  }

  async logout(): Promise<void> {
    await this.click(logoutButton);
  }

  async isLoggedIn(): Promise<boolean> {
    return this.isPresent(logoutButton);
  }

  /** Waits for the nav to actually reflect a logged-in session (post login/register redirect). */
  async waitUntilLoggedIn(): Promise<void> {
    await this.waitForVisible(logoutButton);
  }

  /** Waits for the nav to actually reflect a logged-out session (post logout redirect). */
  async waitUntilLoggedOut(): Promise<void> {
    await this.waitForVisible(loginLink);
  }
}
