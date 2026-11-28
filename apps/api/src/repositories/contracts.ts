import type {
  AuthUser,
  CreateGoalInput,
  CreateSubjectInput,
  CreateTopicInput,
  GoalItem,
  OnboardingPayload,
  PauseInterval,
  StudyTimerMode,
  StudyType,
  SessionStatus,
  TopicItem,
  UpdateGoalInput,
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

export interface AppRepositories {
  auth: AuthRepository;
  subjects: SubjectRepository;
  sessions: StudySessionRepository;
  goals: GoalRepository;
  onboarding: OnboardingRepository;
  dashboard: DashboardRepository;
}
