import { isUpcomingTuesday, readMeetingSchedule, setMeetingSkipped } from "@/club/server/meetings"
import { withAdmin } from "@/shared/server/adminAuth"
import { jsonResponse, parseJsonRequest } from "@/shared/server/http"

const loadSchedule = async ({ db }) => {
  try {
    return jsonResponse(200, await readMeetingSchedule(db))
  } catch {
    return jsonResponse(500, { error: "Could not load the meeting schedule." })
  }
}

const updateSchedule = (skipped) => withAdmin(async ({ request, db }) => {
  let body
  try {
    body = await parseJsonRequest(request)
  } catch {
    return jsonResponse(400, { error: "Invalid JSON body." })
  }

  if (!isUpcomingTuesday(body?.date)) {
    return jsonResponse(400, { error: "Choose a Tuesday that hasn't passed in Scranton." })
  }

  try {
    await setMeetingSkipped(db, body.date, skipped)
  } catch {
    return jsonResponse(500, { error: "Could not update the meeting schedule." })
  }
  return loadSchedule({ db })
})

export const GET = withAdmin(loadSchedule)
export const POST = updateSchedule(true)
export const DELETE = updateSchedule(false)
