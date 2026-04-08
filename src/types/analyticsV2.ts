// V2 Analytics Types — Pure computation layer contracts
// R13.1 Clock-In Punctuality, R13.2 Task Duration, R13.3 Who-Did-What

// R13.1 — Clock-In Punctuality
export interface PunctualityRecord {
  eventId: string;
  eventTitle: string;
  userId: string;
  memberName: string;
  expectedTime: string; // clock_in_time or starts_at
  actualTime: string; // clocked_in_at
  diffMinutes: number; // negative = early, positive = late
}

export interface PunctualityStats {
  memberId: string;
  memberName: string;
  avgDiffMinutes: number; // average across events
  onTimeCount: number; // within 5 min threshold
  lateCount: number;
  earlyCount: number;
  totalEvents: number;
  records: PunctualityRecord[];
}

export interface PunctualitySummary {
  overallAvgMinutes: number;
  memberStats: PunctualityStats[];
  perEventAvg: {
    eventId: string;
    eventTitle: string;
    avgDiffMinutes: number;
  }[];
}

// R13.2 — Task Duration Analytics
export interface TaskDurationStats {
  taskType: string; // required_skill or 'General'
  avgActualMinutes: number;
  avgEstimatedMinutes: number;
  estimateAccuracyPct: number; // 0-100, where 100 = perfect match
  sampleCount: number;
}

// R13.3 — Who-Did-What History
export interface WhoDidWhatEntry {
  taskId: string;
  taskTitle: string;
  eventId: string;
  eventTitle: string;
  eventDate: string; // starts_at of event
  durationMinutes: number | null; // actual_minutes
  status: string;
}

export interface WhoDidWhatMember {
  memberId: string;
  memberName: string;
  tasks: WhoDidWhatEntry[];
  totalTasks: number;
  totalMinutes: number;
}

export interface WhoDidWhatEvent {
  eventId: string;
  eventTitle: string;
  eventDate: string;
  assignments: {
    taskTitle: string;
    memberId: string;
    memberName: string;
    durationMinutes: number | null;
    status: string;
  }[];
}
