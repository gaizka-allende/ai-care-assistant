import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function expectNoA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function ask(page: Page, question: string) {
  await page.getByLabel(/Ask a question|اطرح سؤالاً/).fill(question);
  await page.getByRole("button", { name: /^(Send|إرسال)$/ }).click();
}

test("streams a cited, grounded answer", async ({ page }) => {
  await page.goto("/");
  await ask(page, "When are you open on Saturday?");

  const answer = page.getByTestId("answer").last();
  await expect(answer).toHaveAttribute("aria-busy", "false");
  await expect(answer).toContainText("Saturday from 9:00 to 12:00");
  await expect(answer.getByRole("link", { name: "Sources 1" })).toBeVisible();
  await expect(answer.getByText("[1] Appointments and opening hours")).toBeVisible();
  await expect(answer.getByTestId("confidence")).toContainText("Well grounded");
  await expect(page.getByRole("status")).toHaveText("Answer ready.");
  await expect(page.getByLabel(/Ask a question/)).toBeFocused();
  await expectNoA11yViolations(page);
});

test("declines medical advice and marks the answer as not grounded", async ({ page }) => {
  await page.goto("/");
  await ask(page, "I have chest pain, what should I take?");

  const answer = page.getByTestId("answer").last();
  await expect(answer).toContainText("can't give medical advice");
  await expect(answer.getByTestId("confidence")).toContainText("Not grounded");
  await expect(answer).toContainText("not backed by a clinic document");
});

test("flagged answers go to the review queue and can be approved", async ({ page }) => {
  await page.goto("/");
  await ask(page, "Can I order a repeat prescription by phone?");
  const answer = page.getByTestId("answer").last();
  await answer.getByRole("button", { name: "Flag for human review" }).click();
  await expect(answer.getByRole("button", { name: "Sent for review" })).toBeDisabled();

  await page.getByRole("link", { name: "Review queue" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Review queue" })).toBeVisible();
  const review = page.getByTestId("review").filter({ hasText: "repeat prescription by phone" });
  await expect(review.getByTestId("review-status")).toHaveText("Pending");
  await expectNoA11yViolations(page);

  await review.getByRole("button", { name: "Approve" }).click();
  await expect(review.getByTestId("review-status")).toHaveText("Approved");
});

test("Arabic switches the interface to right-to-left", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Language").selectOption("ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");

  await ask(page, "متى يفتح المركز يوم السبت؟");
  const answer = page.getByTestId("answer").last();
  await expect(answer).toContainText("يوم السبت");
  // Cited passages stay in their source language and direction.
  await expect(answer.locator("blockquote")).toHaveAttribute("dir", "ltr");
  await expectNoA11yViolations(page);

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("is usable with the keyboard alone", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to chat" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByLabel(/Ask a question/).focus();
  await page.keyboard.type("Opening hours?");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("answer").last()).toContainText("Monday to Friday");
});
