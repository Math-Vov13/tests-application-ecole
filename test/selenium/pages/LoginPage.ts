import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage";
import { BASE_URL } from "../driver";

const emailField = By.name("email");
const passwordField = By.name("password");
const submitButton = By.css("form:not([action='/logout']) button[type='submit']");
const errorMessage = By.css("form p.text-app-danger");

export class LoginPage extends BasePage {
  async navigate(): Promise<void> {
    await this.navigateTo(`${BASE_URL}/login`, emailField);
  }

  async login(email: string, password: string): Promise<void> {
    await this.type(emailField, email);
    await this.type(passwordField, password);
    await this.click(submitButton);
  }

  async getErrorMessage(): Promise<string> {
    return this.getText(errorMessage);
  }
}
