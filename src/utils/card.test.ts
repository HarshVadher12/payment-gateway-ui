import { describe, expect, it } from "vitest";
import { detectCardType, formatCardNumber, formatExpiry, passesLuhn } from "./card";
import { validateAmount, validateCardNumber, validateCvv, validateExpiry, validateHolderName } from "./validation";

describe("detectCardType", () => {
  it.each([
    ["4242", "visa"],
    ["5555", "mastercard"],
    ["2221", "mastercard"],
    ["2720", "mastercard"],
    ["34", "amex"],
    ["37", "amex"],
    ["6011", "unknown"],
    ["", "unknown"],
  ])("%s -> %s", (input, expected) => {
    expect(detectCardType(input)).toBe(expected);
  });
});

describe("formatCardNumber", () => {
  it("adds a space every 4 digits", () => {
    expect(formatCardNumber("4242424242424242")).toBe("4242 4242 4242 4242");
  });
  it("removes non-digits and caps length for the card type", () => {
    expect(formatCardNumber("3782-8224-6310-0059999")).toBe("3782 8224 6310 005");
  });
});

describe("passesLuhn", () => {
  it("accepts valid test numbers", () => {
    expect(passesLuhn("4242424242424242")).toBe(true);
    expect(passesLuhn("5555555555554444")).toBe(true);
    expect(passesLuhn("378282246310005")).toBe(true);
  });
  it("rejects a typo", () => {
    expect(passesLuhn("4242424242424241")).toBe(false);
  });
});

describe("formatExpiry", () => {
  it("adds the slash", () => expect(formatExpiry("1228")).toBe("12/28"));
  it("pads a single month digit above 1 and adds the slash", () => expect(formatExpiry("4")).toBe("04/"));
  it("lets the user delete the slash", () => expect(formatExpiry("12", "12/")).toBe("12"));
});

describe("validation", () => {
  const now = new Date(2026, 11, 16); // 16 Dec 2026

  it("rejects past expiry and accepts the current month", () => {
    expect(validateExpiry("11/26", now)).toBe("This card has expired");
    expect(validateExpiry("12/26", now)).toBeUndefined();
    expect(validateExpiry("13/27", now)).toMatch(/Month/);
  });

  it("needs 4-digit CVV for Amex and 3 for others", () => {
    expect(validateCvv("123", "378282246310005")).toMatch(/4 digits/);
    expect(validateCvv("1234", "378282246310005")).toBeUndefined();
    expect(validateCvv("1234", "4242424242424242")).toMatch(/3 digits/);
    expect(validateCvv("123", "4242424242424242")).toBeUndefined();
  });

  it("validates card number length and checksum", () => {
    expect(validateCardNumber("4242 4242 4242 4242")).toBeUndefined();
    expect(validateCardNumber("4242 4242 4242")).toMatch(/digits/);
    expect(validateCardNumber("4242 4242 4242 4241")).toMatch(/not valid/);
    expect(validateCardNumber("6011 1111 1111 1117")).toMatch(/accept/);
  });

  it("validates name and amount", () => {
    expect(validateHolderName("Harsh Vadher")).toBeUndefined();
    expect(validateHolderName("H4rsh")).toMatch(/letters/);
    expect(validateAmount("499.99")).toBeUndefined();
    expect(validateAmount("0")).toMatch(/Minimum/);
    expect(validateAmount("12.345")).toMatch(/2 decimals/);
  });
});
