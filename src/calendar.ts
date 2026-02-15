import { google, calendar_v3, Auth } from 'googleapis';
import { DateTime, Interval } from 'luxon';

const TIMEZONE = 'Europe/Rome';

export interface TimeSlot {
  start: DateTime;
  end: DateTime;
}

export interface WorkHours {
  start: string; // "09:00"
  end: string;   // "18:00"
}

/**
 * Parses work hours string "09:00-18:00" into WorkHours object.
 */
export function parseWorkHours(workHoursStr: string): WorkHours {
  const parts = workHoursStr.split('-');
  const start = parts[0];
  const end = parts[1];
  if (!start || !end) {
    throw new Error('Invalid work hours format. Expected format: "09:00-18:00"');
  }
  return { start: start.trim(), end: end.trim() };
}

/**
 * Interprets window description and returns start/end DateTime.
 */
export function interpretWindow(windowDesc: string): { start: DateTime; end: DateTime } {
  const now = DateTime.now().setZone(TIMEZONE);
  const lowerWindow = windowDesc.toLowerCase();

  let start: DateTime;
  let end: DateTime;

  if (lowerWindow.includes('next week')) {
    // Next week: from next Monday to next Sunday
    start = now.plus({ weeks: 1 }).startOf('week');
    end = start.endOf('week');
  } else if (lowerWindow.includes('this week')) {
    // This week: from today to end of week
    start = now.startOf('day');
    end = now.endOf('week');
  } else {
    // Default: next 7 days
    start = now.startOf('day');
    end = now.plus({ days: 7 }).endOf('day');
  }

  return { start, end };
}

/**
 * Filters time slots to only include specified hours (e.g., mornings or afternoons).
 */
export function filterByTimeOfDay(slots: TimeSlot[], windowDesc: string): TimeSlot[] {
  const lowerWindow = windowDesc.toLowerCase();

  if (lowerWindow.includes('morning')) {
    // Mornings: before 12:00
    return slots.filter(slot => slot.start.hour < 12);
  } else if (lowerWindow.includes('afternoon')) {
    // Afternoons: 12:00 to 18:00
    return slots.filter(slot => slot.start.hour >= 12 && slot.start.hour < 18);
  }

  return slots;
}

/**
 * Gets free/busy information from Google Calendar.
 */
export async function getFreeBusy(
  auth: Auth.OAuth2Client,
  timeMin: DateTime,
  timeMax: DateTime
): Promise<calendar_v3.Schema$TimePeriod[]> {
  const calendar = google.calendar({ version: 'v3', auth });

  const response = await calendar.freebusy.query({
    requestBody: {
      timeMin: timeMin.toISO(),
      timeMax: timeMax.toISO(),
      timeZone: TIMEZONE,
      items: [{ id: 'primary' }],
    },
  });

  const busyPeriods = response.data.calendars?.primary?.busy || [];
  return busyPeriods;
}

/**
 * Finds available time slots based on free/busy data and work hours.
 */
export function findAvailableSlots(
  busyPeriods: calendar_v3.Schema$TimePeriod[],
  timeMin: DateTime,
  timeMax: DateTime,
  durationMinutes: number,
  workHours: WorkHours
): TimeSlot[] {
  const slots: TimeSlot[] = [];
  const [workStartHour, workStartMinute] = workHours.start.split(':').map(Number);
  const [workEndHour, workEndMinute] = workHours.end.split(':').map(Number);

  // Iterate through each day
  let currentDay = timeMin.startOf('day');

  while (currentDay <= timeMax) {
    // Skip weekends
    if (currentDay.weekday === 6 || currentDay.weekday === 7) {
      currentDay = currentDay.plus({ days: 1 });
      continue;
    }

    // Define work day start and end
    const dayStart = currentDay.set({ hour: workStartHour, minute: workStartMinute, second: 0, millisecond: 0 });
    const dayEnd = currentDay.set({ hour: workEndHour, minute: workEndMinute, second: 0, millisecond: 0 });

    // Find free slots in this day
    let searchStart = dayStart;

    while (searchStart < dayEnd) {
      const slotEnd = searchStart.plus({ minutes: durationMinutes });

      if (slotEnd > dayEnd) {
        break;
      }

      // Check if this slot overlaps with any busy period
      const interval = Interval.fromDateTimes(searchStart.toJSDate(), slotEnd.toJSDate());
      const isOverlapping = busyPeriods.some(busy => {
        if (!busy.start || !busy.end) return false;
        const busyInterval = Interval.fromDateTimes(
          DateTime.fromISO(busy.start).toJSDate(),
          DateTime.fromISO(busy.end).toJSDate()
        );
        return interval.overlaps(busyInterval);
      });

      if (!isOverlapping) {
        slots.push({ start: searchStart, end: slotEnd });
      }

      // Move to next potential slot (30 min intervals)
      searchStart = searchStart.plus({ minutes: 30 });
    }

    currentDay = currentDay.plus({ days: 1 });
  }

  return slots;
}

/**
 * Creates a calendar event with an attendee.
 */
export async function createCalendarEvent(
  auth: Auth.OAuth2Client,
  title: string,
  start: DateTime,
  durationMinutes: number,
  attendeeEmail: string
): Promise<calendar_v3.Schema$Event> {
  const calendar = google.calendar({ version: 'v3', auth });

  const end = start.plus({ minutes: durationMinutes });

  const event: calendar_v3.Schema$Event = {
    summary: title,
    start: {
      dateTime: start.toISO(),
      timeZone: TIMEZONE,
    },
    end: {
      dateTime: end.toISO(),
      timeZone: TIMEZONE,
    },
    attendees: [
      { email: attendeeEmail },
    ],
  };

  const response = await calendar.events.insert({
    calendarId: 'primary',
    requestBody: event,
    sendUpdates: 'all', // Send email invitations
  });

  return response.data;
}
