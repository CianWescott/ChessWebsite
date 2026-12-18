-- Dates are local to Scranton, in YYYY-MM-DD format.
CREATE TABLE skipped_meetings (
  meeting_date TEXT PRIMARY KEY NOT NULL
    CHECK (date(meeting_date) IS meeting_date AND strftime('%w', meeting_date) = '2')
);
