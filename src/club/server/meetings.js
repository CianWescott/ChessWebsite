import { getNextTuesday, meetingDateFromKey } from "../../home/meetingCalendar.js"
import { allRows, runStatement } from "../../shared/server/database.js"

const dateKey = (date) => date.toISOString().slice(0, 10)

export const readMeetingSchedule = async (db, now = new Date()) => {
  const next = getNextTuesday(now)
  const firstTuesday = dateKey(next)
  const rows = db ? await allRows(db.prepare(`
    SELECT meeting_date FROM skipped_meetings
    WHERE meeting_date >= ? ORDER BY meeting_date
  `).bind(firstTuesday)) : []
  const skippedDates = rows.map((row) => row.meeting_date)

  for (const date of skippedDates) {
    if (date !== dateKey(next)) break
    next.setUTCDate(next.getUTCDate() + 7)
  }

  return { firstTuesday, nextMeeting: dateKey(next), skippedDates }
}

export const isUpcomingTuesday = (date, now = new Date()) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const day = meetingDateFromKey(date)
  return day.getUTCDay() === 2 && dateKey(day) === date && date >= dateKey(getNextTuesday(now))
}

export const setMeetingSkipped = async (db, date, skipped) => {
  const sql = skipped
    ? "INSERT INTO skipped_meetings (meeting_date) VALUES (?) ON CONFLICT DO NOTHING"
    : "DELETE FROM skipped_meetings WHERE meeting_date = ?"
  await runStatement(db.prepare(sql).bind(date))
}
