import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"
import { isUpcomingTuesday, readMeetingSchedule, setMeetingSkipped } from "./meetings.js"

const createDatabase = (t) => {
  const sqlite = new DatabaseSync(":memory:")
  t.after(() => sqlite.close())
  sqlite.exec(readFileSync(new URL("../../../migrations/0009_skipped_meetings.sql", import.meta.url), "utf8"))
  return {
    prepare(sql) {
      const statement = sqlite.prepare(sql)
      return {
        bind: (date) => ({
          all: () => ({ success: true, results: statement.all(date) }),
          run: () => ({ success: true, ...statement.run(date) }),
        }),
      }
    },
  }
}

test("only real Tuesdays on or after today in Scranton can be skipped", () => {
  const tuesdayNight = new Date("2026-07-22T03:59:00Z")
  assert.equal(isUpcomingTuesday("2026-07-21", tuesdayNight), true)
  assert.equal(isUpcomingTuesday("2026-07-21", new Date("2026-07-22T04:00:00Z")), false)
  for (const invalid of ["2026-07-20", "2026-07-22", "2027-02-30", "2026-13-01", "2026-7-28", null]) {
    assert.equal(isUpcomingTuesday(invalid, tuesdayNight), false)
  }
})

test("skips consecutive Tuesdays across New Year and restores a date without affecting later skips", async (t) => {
  const db = createDatabase(t)
  const now = new Date("2026-12-22T19:30:00Z")
  for (const date of ["2027-01-12", "2026-12-29", "2026-12-22", "2026-12-22"]) {
    await setMeetingSkipped(db, date, true)
  }
  assert.deepEqual(await readMeetingSchedule(db, now), {
    firstTuesday: "2026-12-22",
    nextMeeting: "2027-01-05",
    skippedDates: ["2026-12-22", "2026-12-29", "2027-01-12"],
  })
  await setMeetingSkipped(db, "2026-12-29", false)
  assert.equal((await readMeetingSchedule(db, now)).nextMeeting, "2026-12-29")
  assert.deepEqual(await readMeetingSchedule(db, new Date("2026-12-23T05:00:00Z")), {
    firstTuesday: "2026-12-29",
    nextMeeting: "2026-12-29",
    skippedDates: ["2027-01-12"],
  })
})
