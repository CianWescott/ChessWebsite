import { connection } from "next/server"
import { readMeetingSchedule } from "@/club/server/meetings"
import HomePage from "@/home/components/HomePage"
import { getCloudflareVariable } from "@/shared/server/cloudflare"

export default async function Home() {
  await connection()
  const now = new Date()
  const schedule = await readMeetingSchedule(getCloudflareVariable("DB"), now).catch((error) => {
    console.error("Could not load the meeting schedule", error)
    return null
  })

  return <HomePage meetingReferenceTime={now.toISOString()} schedule={schedule} />
}
