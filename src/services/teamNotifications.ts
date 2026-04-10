import * as Notifications from 'expo-notifications';

/**
 * Sends a local notification when a team member clocks in.
 *
 * The optional `selfieUrl` is included in the notification's data payload
 * (not the body) so a downstream notification handler can render the
 * selfie thumbnail in a rich notification UI without bloating the
 * default body text.
 */
export async function notifyClockIn(
  memberName: string,
  eventTitle: string,
  isLate: boolean,
  selfieUrl?: string
): Promise<string> {
  try {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Team Member Clocked In',
        body: `${memberName} clocked in${isLate ? ' (late)' : ''} for ${eventTitle}`,
        data: { type: 'clock_in', selfie_url: selfieUrl ?? null },
        sound: true,
      },
      trigger: null,
    });
    return identifier;
  } catch {
    return '';
  }
}

/**
 * Sends a local notification when a team member starts a task.
 */
export async function notifyTaskStarted(
  memberName: string,
  taskTitle: string,
  eventTitle: string
): Promise<string> {
  try {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Task Started',
        body: `${memberName} started "${taskTitle}" for ${eventTitle}`,
        data: { type: 'task_started' },
        sound: true,
      },
      trigger: null,
    });
    return identifier;
  } catch {
    return '';
  }
}

/**
 * Sends a local notification when a team member completes a task.
 */
export async function notifyTaskCompleted(
  memberName: string,
  taskTitle: string,
  actualMinutes: number,
  eventTitle: string
): Promise<string> {
  try {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Task Completed',
        body: `${memberName} completed "${taskTitle}" in ${actualMinutes} min`,
        data: { type: 'task_completed' },
        sound: true,
      },
      trigger: null,
    });
    return identifier;
  } catch {
    return '';
  }
}

/**
 * Sends a local notification when a task is assigned to the current user.
 */
export async function notifyAssignment(
  taskTitle: string,
  eventTitle: string
): Promise<string> {
  try {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Task Assigned',
        body: `You've been assigned "${taskTitle}" for ${eventTitle}`,
        data: { type: 'task_assigned' },
        sound: true,
      },
      trigger: null,
    });
    return identifier;
  } catch {
    return '';
  }
}

/**
 * Sends a local notification when admin approves or denies a late request.
 */
export async function notifyLateDecision(
  eventTitle: string,
  approved: boolean
): Promise<string> {
  try {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: approved ? 'Late Request Approved' : 'Late Request Denied',
        body: `Your late request for "${eventTitle}" was ${approved ? 'approved' : 'denied'}`,
        data: { type: 'late_decision' },
        sound: true,
      },
      trigger: null,
    });
    return identifier;
  } catch {
    return '';
  }
}

/**
 * Sends a local notification when a new event is created.
 */
export async function notifyNewEvent(
  eventTitle: string,
  startsAt: string
): Promise<string> {
  try {
    const date = new Date(startsAt);
    const dateStr = date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    const timeStr = date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'New Event',
        body: `New event: "${eventTitle}" on ${dateStr} at ${timeStr}`,
        data: { type: 'new_event' },
        sound: true,
      },
      trigger: null,
    });
    return identifier;
  } catch {
    return '';
  }
}

/**
 * Sends a local notification warning about a skill gap for a task.
 */
export async function notifySkillGap(
  taskTitle: string,
  eventTitle: string
): Promise<string> {
  try {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Skill Gap Warning',
        body: `No one available can do "${taskTitle}" for ${eventTitle}. Consider cross-training.`,
        data: { type: 'skill_gap' },
        sound: true,
      },
      trigger: null,
    });
    return identifier;
  } catch {
    return '';
  }
}

/**
 * Sends a local notification when someone joins an in-progress task late.
 */
export async function notifyLateJoiner(
  memberName: string,
  taskTitle: string
): Promise<string> {
  try {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Late Joiner',
        body: `${memberName} joined "${taskTitle}" (in progress)`,
        data: { type: 'late_joiner' },
        sound: true,
      },
      trigger: null,
    });
    return identifier;
  } catch {
    return '';
  }
}
