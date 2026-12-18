import assert from "node:assert/strict"
import test from "node:test"
import {
  createMeetingCalendarHref,
  getMeetingDayDifference,
  getNextTuesday,
  meetingDetails,
} from "./meetingCalendar.js"

test("builds deterministic calendar links from an explicit render timestamp", () => {
  const renderedAt = new Date("2026-07-20T15:00:00.000Z")
  const meetingDate = getNextTuesday(renderedAt)
  const firstHref = createMeetingCalendarHref(meetingDate, renderedAt)
  const secondHref = createMeetingCalendarHref(meetingDate, renderedAt)
  const calendar = decodeURIComponent(firstHref.split(",")[1])

  assert.equal(firstHref, secondHref)
  assert.match(calendar, /DTSTAMP:20260720T150000Z/)
  assert.match(calendar, /DTSTART;TZID=America\/New_York:20260721T183000/)
})

test("calculates meeting dates relative to the same explicit snapshot", () => {
  const monday = new Date("2026-07-20T15:00:00.000Z")
  const tuesday = getNextTuesday(monday)

  assert.equal(getMeetingDayDifference(tuesday, monday), 1)
  assert.equal(getMeetingDayDifference(tuesday, tuesday), 0)
})

test("calendar starts on the next meeting and excludes later skips at Eastern meeting time", () => {
  const now = new Date("2026-10-19T15:00:00Z")
  const next = new Date("2026-10-27T12:00:00Z")
  const href = createMeetingCalendarHref(next, now, meetingDetails, ["2026-10-20", "2026-11-03"])
  const calendar = decodeURIComponent(href.split(",")[1])
  assert.match(calendar, /DTSTART;TZID=America\/New_York:20261027T183000/)
  assert.match(calendar, /RRULE:FREQ=WEEKLY;BYDAY=TU/)
  assert.match(calendar, /EXDATE;TZID=America\/New_York:20261103T183000/)
  assert.doesNotMatch(calendar, /20261020/)
})
