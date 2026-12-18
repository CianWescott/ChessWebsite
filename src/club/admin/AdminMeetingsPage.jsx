"use client"

import { useEffect, useState } from "react"
import { meetingDateFromKey, meetingDetails } from "@/home/meetingCalendar"
import { adminRequest } from "@/tournaments/admin/client"

const formatDate = (date) => meetingDateFromKey(date).toLocaleDateString("en-US", {
  timeZone: meetingDetails.timezone,
  dateStyle: "full",
})

export default function AdminMeetingsPage() {
  const [schedule, setSchedule] = useState(null)
  const [date, setDate] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  useEffect(() => {
    const controller = new AbortController()
    adminRequest("meetings", { signal: controller.signal })
      .then((result) => {
        setSchedule(result)
        setDate(result.nextMeeting)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message)
      })
    return () => controller.abort()
  }, [])

  const updateMeeting = async (meetingDate, skip) => {
    setSaving(true)
    setError("")
    setMessage("")
    try {
      const result = await adminRequest("meetings", {
        method: skip ? "POST" : "DELETE",
        body: { date: meetingDate },
      })
      setSchedule(result)
      setDate(skip ? "" : result.nextMeeting)
      setMessage(`${skip ? "Skipped" : "Restored"} the meeting on ${formatDate(meetingDate)}.`)
    } catch (error) {
      setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="admin-section admin-meetings">
      <div className="admin-section-header">
        <h2>Meetings</h2>
        <a href="/" target="_blank" rel="noreferrer">View homepage</a>
      </div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      {!schedule && !error && <p className="admin-muted">Loading meetings…</p>}
      {schedule && (
        <>
          <p>Next meeting on <strong>{formatDate(schedule.nextMeeting)}</strong></p>
          <form className="admin-editor" onSubmit={(event) => {
            event.preventDefault()
            updateMeeting(date, true)
          }}>
            <fieldset className="admin-fieldset" disabled={saving}>
              <legend>Skip a meeting</legend>
              <p className="admin-field-help">
                Choose a Tuesday to mark as “No meeting” on the homepage and remove from new calendar downloads.
              </p>
              <div className="admin-meeting-controls">
                <label>
                  Tuesday to skip
                  <input
                    type="date"
                    required
                    min={schedule.firstTuesday}
                    step="7"
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                  />
                </label>
                <button type="submit" className="button" disabled={!date || schedule.skippedDates.includes(date)}>
                  Skip meeting
                </button>
              </div>
            </fieldset>
          </form>
          <p role="status">{saving ? "Saving…" : message}</p>
          <h3>Skipped Tuesdays</h3>
          {schedule.skippedDates.length ? (
            <ul className="admin-meeting-list">
              {schedule.skippedDates.map((skipped) => (
                <li key={skipped}>
                  <time dateTime={skipped}>{formatDate(skipped)}</time>
                  <button
                    className="admin-link-button"
                    type="button"
                    disabled={saving}
                    aria-label={`Restore meeting on ${formatDate(skipped)}`}
                    onClick={() => updateMeeting(skipped, false)}
                  >
                    Restore
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="admin-muted">No upcoming meetings are skipped.</p>
          )}
        </>
      )}
    </section>
  )
}
