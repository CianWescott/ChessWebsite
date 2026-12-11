import assert from "node:assert/strict"
import test from "node:test"
import {
  formatMailingAddress,
  formatUscfId,
  formatZipCode,
  hasCompleteAddress,
  isValidPhoneNumber,
  isValidStateCode,
  isValidUscfId,
  isValidZipCode,
  resolveStateCode,
} from "./validation.js"

test("formats and validates eight-digit USCF IDs", () => {
  assert.equal(formatUscfId("1234 56ab78"), "12345678")
  assert.equal(formatUscfId("123456789"), "12345678")
  assert.equal(isValidUscfId("12345678"), true)
  assert.equal(isValidUscfId("1234567"), false)
  assert.equal(isValidUscfId("1234A678"), false)
})

test("accepts US and international phone numbers with optional extensions", () => {
  assert.equal(isValidPhoneNumber("(570) 604-2461"), true)
  assert.equal(isValidPhoneNumber("+1 570-604-2461"), true)
  assert.equal(isValidPhoneNumber("570-604-246"), false)
  assert.equal(isValidPhoneNumber("(570) 604-2461 ext. 123"), true)
  assert.equal(isValidPhoneNumber("+44 20 7946 0123"), true)
  assert.equal(isValidPhoneNumber("+1 (570) 604-2461 x12"), true)
  assert.equal(isValidPhoneNumber("+1 570-604-246"), false)
  assert.equal(isValidPhoneNumber("570-604-2461 ext."), false)
  assert.equal(isValidPhoneNumber("call 570-604-2461"), false)
})

test("state entries resolve from either the code or the full name", () => {
  assert.equal(resolveStateCode("pa"), "PA")
  assert.equal(resolveStateCode("Pennsylvania"), "PA")
  assert.equal(resolveStateCode("  new york "), "NY")
  assert.equal(resolveStateCode("P.A."), "PA")
  assert.equal(resolveStateCode("New   York"), "NY")
  assert.equal(resolveStateCode("Penn"), "")
  assert.equal(isValidStateCode("Pennsylvania"), true)
  assert.equal(isValidStateCode("ZZ"), false)
})

test("ZIP codes keep five digits or the hyphenated plus-four form", () => {
  assert.equal(formatZipCode("18509"), "18509")
  assert.equal(formatZipCode("185091234"), "18509-1234")
  assert.equal(formatZipCode("18509 1234"), "18509-1234")
  assert.equal(formatZipCode("1850912345"), "1850912345")
  assert.equal(isValidZipCode("18509"), true)
  assert.equal(isValidZipCode("18509-1234"), true)
  assert.equal(isValidZipCode("185091234"), true)
  assert.equal(isValidZipCode("18509 1234"), true)
  assert.equal(isValidZipCode("abc18509xyz"), false)
  assert.equal(isValidZipCode("1850912345"), false)
  assert.equal(isValidZipCode("185"), false)
})

test("membership addresses are joined into one mailing line", () => {
  assert.equal(
    formatMailingAddress({ street: "1 Main St", unit: "Apt 2", city: "Scranton", state: "PA", zip: "18509" }),
    "1 Main St Apt 2, Scranton, PA 18509",
  )
  assert.equal(
    formatMailingAddress({ street: "1 Main St", city: "Scranton", state: "PA", zip: "18509" }),
    "1 Main St, Scranton, PA 18509",
  )
  assert.equal(hasCompleteAddress({ street: "1 Main St", city: "Scranton", state: "PA", zip: "" }), false)
})
