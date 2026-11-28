import type {
  AuthUser,
  CalendarEventType,
  CreateCalendarEventInput,
  CreateGoalInput,
  CreateMistakeNoteInput,
  CreateQuestionLogInput,
  CreateReviewInput,
  CreateStudyCycleInput,
  CreateSubjectInput,
  CreateTopicInput,
  GoalItem,
  OnboardingPayload,
  PauseInterval,
  QuestionFormat,
  ReviewStatus,
  StudyTimerMode,
  StudyType,
  SessionStatus,
  TopicItem,
  UpdateCalendarEventInput,
  UpdateGoalInput,
  UpdateMistakeNoteInput,
  UpdateStudyCycleInput,
  UpdateSubjectInput,
  UpdateTopicInput,
} from '@sinapse/shared';

export interface StoredUserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  avatarUrl: string | null;
  onboardingCompletedAt: Date | null;
  createdAt: Date;
  preferences: AuthUser['preferences'];
}

export interface StoredRefreshTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  familyId: string;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedBy: string | null;
  createdAt: Date;
}

export interface StoredSubjectRecord {
  id: string;
  userId: string;
  name: string;
  color: string;
  icon: string;
  priority: number;
  weight: number;
  isArchived: boolean;
  createdAt: Date;
}

export interface StoredTopicRecord {
  id: string;
  userId: string;
  subjectId: string;
  parentTopicId: string | null;
  title: string;
  orderIndex: number;
  isCompleted: boolean;
  completedAt: Date | null;
}

export interface StoredStudySessionRecord {
  id: string;
  userId: string;
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  topicId: string | null;
  topicTitle: string | null;
  studyType: StudyType;
  mode: StudyTimerMode;
  status: SessionStatus;
  startedAt: Date;
  endedAt: Date | null;
  pausedAt: Date | null;
  totalPausedSeconds: number;
  netDurationSeconds: number;
  pauseLog: PauseInterval[];
  notes: string | null;
  isManual: boolean;
}

export interface StoredGoalRecord {
  id: string;
  userId: string;
  subjectId: string | null;
  subjectName: string | null;
  subjectColor: string | null;
  title: string;
  periodType: GoalItem['periodType'];
  metricType: GoalItem['metricType'];
  targetValue: number;
  currentValue: number;
  startsAt: Date;
  endsAt: Date | null;
  isCompleted: boolean;
  createdAt: Date;
}

export interface StoredQuestionAggregate {
  subjectId: string;
  totalQuestions: number;
  correctCount: number;
  solvedAt: Date;
}

export interface StoredReviewRecord {
  id: string;
  subjectName: string;
  subjectColor: string;
  topicTitle: string;
  intervalDays: number;
  dueAt: Date;
  status: 'PENDING' | 'COMPLETED' | 'SKIPPED';
}

export interface StoredExamRecord {
  id: string;
  title: string;
  institution: string | null;
  targetDate: Date;
}

export interface StoredCalendarEventRecord {
  id: string;
  userId: string;
  subjectId: string | null;
  subjectName: string | null;
  subjectColor: string | null;
  topicId: string | null;
  topicTitle: string | null;
  title: string;
  description: string | null;
  eventType: CalendarEventType;
  startsAt: Date;
  endsAt: Date;
  isAllDay: boolean;
  rrule: string | null;
  reminderMinutes: number | null;
  isCompleted: boolean;
  externalProvider: string | null;
  externalEventId: string | null;
  externalEtag: string | null;
}

export interface StoredStudyCycleItemRecord {
  id: string;
  cycleId: string;
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  orderIndex: number;
  plannedMinutes: number;
  completedCycles: number;
  weight: number;
  priority: number;
}

export interface StoredStudyCycleRecord {
  id: string;
  userId: string;
  name: string;
  isActive: boolean;
  weeklyHoursTarget: number;
  currentItemIndex: number;
  items: StoredStudyCycleItemRecord[];
  createdAt: Date;
  updatedAt: Date;
}

export interface StoredReviewDetailRecord {
  id: string;
  userId: string;
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  topicId: string | null;
  topicTitle: string | null;
  intervalDays: number;
  dueAt: Date;
  completedAt: Date | null;
  status: ReviewStatus;
  difficulty: number | null;
  notes: string | null;
}

export interface StoredQuestionLogRecord {
  id: string;
  userId: string;
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  topicId: string | null;
  topicTitle: string | null;
  examBoard: string | null;
  format: QuestionFormat;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  penaltyPerWrong: number;
  netScore: number;
  durationSeconds: number;
  solvedAt: Date;
  notes: string | null;
}

export interface StoredMistakeNoteRecord {
  id: string;
  userId: string;
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  topicId: string | null;
  topicTitle: string | null;
  questionLogId: string | null;
  title: string;
  errorReason: string;
  correction: string;
  isResolved: boolean;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthRepository {
  findUserByEmail(email: string): Promise<StoredUserRecord | null>;
  findUserById(id: string): Promise<StoredUserRecord | null>;
  createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<StoredUserRecord>;
  createRefreshToken(input: {
    userId: string;
    tokenHash: string;
    familyId: string;
    userAgent: string | null;
    ipAddress: string | null;
    expiresAt: Date;
  }): Promise<StoredRefreshTokenRecord>;
  findRefreshTokenByHash(tokenHash: string): Promise<StoredRefreshTokenRecord | null>;
  rotateRefreshToken(input: {
    oldTokenId: string;
    userId: string;
    newTokenHash: string;
    familyId: string;
    userAgent: string | null;
    ipAddress: string | null;
    expiresAt: Date;
  }): Promise<void>;
  revokeRefreshTokenByHash(tokenHash: string): Promise<void>;
  revokeTokenFamily(familyId: string): Promise<void>;
}

export interface SubjectRepository {
  listSubjects(userId: string): Promise<StoredSubjectRecord[]>;
  findSubjectById(userId: string, subjectId: string): Promise<StoredSubjectRecord | null>;
  findSubjectByName(userId: string, name: string): Promise<StoredSubjectRecord | null>;
  createSubject(userId: string, input: CreateSubjectInput): Promise<StoredSubjectRecord>;
  updateSubject(
    userId: string,
    subjectId: string,
    input: UpdateSubjectInput,
  ): Promise<StoredSubjectRecord | null>;
  deleteSubject(userId: string, subjectId: string): Promise<boolean>;
  listTopics(userId: string, subjectId?: string): Promise<StoredTopicRecord[]>;
  findTopicById(userId: string, topicId: string): Promise<StoredTopicRecord | null>;
  createTopic(
    userId: string,
    subjectId: string,
    input: CreateTopicInput,
  ): Promise<TopicItem>;
  updateTopic(
    userId: string,
    topicId: string,
    input: UpdateTopicInput,
  ): Promise<TopicItem | null>;
  deleteTopic(userId: string, topicId: string): Promise<boolean>;
}

export interface StudySessionRepository {
  findActiveSession(userId: string): Promise<StoredStudySessionRecord | null>;
  findSessionById(userId: string, sessionId: string): Promise<StoredStudySessionRecord | null>;
  listSessions(
    userId: string,
    filters: { subjectId?: string; studyType?: StudyType; limit: number },
  ): Promise<StoredStudySessionRecord[]>;
  listCompletedSessionsSince(userId: string, since: Date): Promise<StoredStudySessionRecord[]>;
  createRunningSession(
    userId: string,
    input: {
      subjectId: string;
      topicId: string | null;
      studyType: StudyType;
      mode: StudyTimerMode;
      startedAt: Date;
      notes: string | null;
    },
  ): Promise<StoredStudySessionRecord>;
  createManualSession(
    userId: string,
    input: {
      subjectId: string;
      topicId: string | null;
      studyType: StudyType;
      startedAt: Date;
      endedAt: Date;
      totalPausedSeconds: number;
      netDurationSeconds: number;
      notes: string | null;
    },
  ): Promise<StoredStudySessionRecord>;
  updateSession(
    userId: string,
    sessionId: string,
    patch: {
      status?: SessionStatus;
      endedAt?: Date | null;
      pausedAt?: Date | null;
      totalPausedSeconds?: number;
      netDurationSeconds?: number;
      pauseLog?: PauseInterval[];
      notes?: string | null;
    },
  ): Promise<StoredStudySessionRecord | null>;
  deleteSession(userId: string, sessionId: string): Promise<boolean>;
}

export interface GoalRepository {
  listGoals(userId: string): Promise<StoredGoalRecord[]>;
  findGoalById(userId: string, goalId: string): Promise<StoredGoalRecord | null>;
  createGoal(userId: string, input: CreateGoalInput): Promise<StoredGoalRecord>;
  updateGoal(
    userId: string,
    goalId: string,
    input: UpdateGoalInput,
  ): Promise<StoredGoalRecord | null>;
  deleteGoal(userId: string, goalId: string): Promise<boolean>;
}

export interface OnboardingRepository {
  saveCompletedOnboarding(userId: string, payload: OnboardingPayload): Promise<void>;
}

export interface DashboardRepository {
  getPrimaryExam(userId: string): Promise<StoredExamRecord | null>;
  listQuestionAggregates(userId: string): Promise<StoredQuestionAggregate[]>;
  listPendingReviews(userId: string, limit: number): Promise<StoredReviewRecord[]>;
}

export interface CalendarRepository {
  listEvents(
    userId: string,
    filters: { from?: Date; to?: Date; eventType?: CalendarEventType },
  ): Promise<StoredCalendarEventRecord[]>;
  findEventById(userId: string, eventId: string): Promise<StoredCalendarEventRecord | null>;
  createEvent(
    userId: string,
    input: CreateCalendarEventInput,
  ): Promise<StoredCalendarEventRecord>;
  updateEvent(
    userId: string,
    eventId: string,
    input: UpdateCalendarEventInput,
  ): Promise<StoredCalendarEventRecord | null>;
  deleteEvent(userId: string, eventId: string): Promise<boolean>;
}

export interface StudyCycleRepository {
  listCycles(userId: string): Promise<StoredStudyCycleRecord[]>;
  findCycleById(userId: string, cycleId: string): Promise<StoredStudyCycleRecord | null>;
  createCycle(
    userId: string,
    input: CreateStudyCycleInput & { computedMinutes: number[] },
  ): Promise<StoredStudyCycleRecord>;
  updateCycle(
    userId: string,
    cycleId: string,
    input: UpdateStudyCycleInput & { computedMinutes?: number[] },
  ): Promise<StoredStudyCycleRecord | null>;
  advanceCycle(
    userId: string,
    cycleId: string,
    targetIndex?: number,
  ): Promise<StoredStudyCycleRecord | null>;
  deleteCycle(userId: string, cycleId: string): Promise<boolean>;
}

export interface ReviewRepository {
  listReviews(
    userId: string,
    filters: { status?: ReviewStatus; subjectId?: string },
  ): Promise<StoredReviewDetailRecord[]>;
  findReviewById(userId: string, reviewId: string): Promise<StoredReviewDetailRecord | null>;
  listPendingByTopic(userId: string, topicId: string): Promise<StoredReviewDetailRecord[]>;
  createReview(userId: string, input: CreateReviewInput): Promise<StoredReviewDetailRecord>;
  createManyReviews(
    userId: string,
    items: CreateReviewInput[],
  ): Promise<StoredReviewDetailRecord[]>;
  completeReview(
    userId: string,
    reviewId: string,
    input: { difficulty: number; notes?: string | null },
  ): Promise<StoredReviewDetailRecord | null>;
  skipReview(userId: string, reviewId: string): Promise<StoredReviewDetailRecord | null>;
  rescheduleReview(
    userId: string,
    reviewId: string,
    dueAt: Date,
  ): Promise<StoredReviewDetailRecord | null>;
  deleteReview(userId: string, reviewId: string): Promise<boolean>;
  getReviewIntervals(userId: string): Promise<number[]>;
  updateReviewIntervals(userId: string, intervalsDays: number[]): Promise<number[]>;
}

export interface QuestionRepository {
  listQuestionLogs(
    userId: string,
    filters?: { subjectId?: string; examBoard?: string },
  ): Promise<StoredQuestionLogRecord[]>;
  findQuestionLogById(userId: string, logId: string): Promise<StoredQuestionLogRecord | null>;
  createQuestionLog(
    userId: string,
    input: CreateQuestionLogInput & { netScore: number },
  ): Promise<StoredQuestionLogRecord>;
  deleteQuestionLog(userId: string, logId: string): Promise<boolean>;
}

export interface MistakeRepository {
  listMistakeNotes(
    userId: string,
    filters?: { subjectId?: string; isResolved?: boolean },
  ): Promise<StoredMistakeNoteRecord[]>;
  findMistakeNoteById(userId: string, noteId: string): Promise<StoredMistakeNoteRecord | null>;
  createMistakeNote(
    userId: string,
    input: CreateMistakeNoteInput,
  ): Promise<StoredMistakeNoteRecord>;
  updateMistakeNote(
    userId: string,
    noteId: string,
    input: UpdateMistakeNoteInput,
  ): Promise<StoredMistakeNoteRecord | null>;
  deleteMistakeNote(userId: string, noteId: string): Promise<boolean>;
}

export interface AppRepositories {
  auth: AuthRepository;
  subjects: SubjectRepository;
  sessions: StudySessionRepository;
  goals: GoalRepository;
  onboarding: OnboardingRepository;
  dashboard: DashboardRepository;
  calendar: CalendarRepository;
  cycles: StudyCycleRepository;
  reviews: ReviewRepository;
  questions: QuestionRepository;
  mistakes: MistakeRepository;
}
