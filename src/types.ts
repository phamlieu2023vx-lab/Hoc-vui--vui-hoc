export type Subject = 'tieng_viet' | 'toan';
export type Grade = 1 | 2;
export type Difficulty = 'nhan_biet' | 'thong_hieu' | 'van_dung';
export type ExamMode = 'practice' | 'round' | 'mock' | 'contest' | 'daily';

export type VietnameseQuestionType =
  | 'mcq'
  | 'fill_phonics'
  | 'fill_word'
  | 'match_image'
  | 'match_pairs'
  | 'order_words'
  | 'odd_one_out'
  | 'reading_comp';

export type MathQuestionType =
  | 'math_mcq'
  | 'math_calc_input'
  | 'math_missing_num'
  | 'math_compare'
  | 'math_match'
  | 'math_order'
  | 'math_visual'
  | 'math_word_problem'
  | 'math_logic';

export type QuestionType = VietnameseQuestionType | MathQuestionType;

export interface MatchPair {
  id: string;
  left: string;
  right: string;
}

export interface QuestionOptions {
  choices?: string[];
  pairs?: MatchPair[];
  words?: string[];
  numbers?: number[];
  orderDirection?: 'asc' | 'desc';
  leftExpr?: string;
  rightExpr?: string;
  visualData?: {
    kind:
      | 'count_items'
      | 'shape_identify'
      | 'clock_read'
      | 'ruler_measure'
      | 'image_word';
    item?: string;
    count?: number;
    secondCount?: number;
    shape?: 'square' | 'circle' | 'triangle' | 'rectangle';
    hour?: number;
    minute?: number;
    cm?: number;
    imageKey?: string;
    caption?: string;
  };
}

export interface Question {
  id: number;
  subject: Subject;
  grade: Grade;
  topic: string;
  lesson: string;
  difficulty: Difficulty;
  question_type: QuestionType;
  prompt: string;
  passage?: string | null;
  image_svg?: string | null;
  audio_text?: string | null;
  options: QuestionOptions;
  correct_answer?: unknown; // Hidden from students during active exam
  explanation?: string; // Hidden from students during active exam
  points: number;
  status: 'approved' | 'pending_ai';
  source: 'seed' | 'teacher' | 'ai' | 'excel';
  created_at?: string;
}

export interface Student {
  id: number;
  student_code: string;
  full_name: string;
  grade: Grade;
  class_name: string;
  has_pin?: boolean;
  avatar_id: string;
  stars: number;
  xp: number;
  gold_medals: number;
  silver_medals: number;
  bronze_medals: number;
  created_at?: string;
}

export interface AuthUser {
  role: 'teacher' | 'student';
  id: number;
  displayName: string;
  studentCode?: string;
  grade?: Grade;
  className?: string;
  avatarId?: string;
  stars?: number;
  xp?: number;
  goldMedals?: number;
  silverMedals?: number;
  bronzeMedals?: number;
}

export interface RoundConfig {
  id: number;
  subject: Subject;
  grade: Grade;
  round_number: number;
  title: string;
  description: string;
  question_count: number;
  duration_minutes: number;
  difficulty_profile: string;
  unlock_condition: 'open' | 'prev_completed' | 'min_score';
  min_score_to_unlock: number;
  is_locked_override: number;
  unlocked?: boolean;
  best_score?: number | null;
  attempts_count?: number;
  adaptive_tier?: number;
  adaptive_label?: string;
  effective_question_count?: number;
  effective_difficulty_label?: string;
  bonus_star_percent?: number;
  streak_high?: number;
}

export interface CustomExam {
  id: number;
  title: string;
  subject: Subject;
  grade: Grade;
  mode: 'practice' | 'mock' | 'assigned';
  question_ids: number[];
  duration_minutes: number;
  variant_code: string;
  assigned_class: string;
  created_at: string;
}

export interface ContestRoom {
  id: number;
  room_code: string;
  title: string;
  subject: Subject;
  grade: Grade;
  question_ids: number[];
  duration_minutes: number;
  show_live_leaderboard: number;
  status: 'active' | 'ended';
  created_at: string;
}

export interface ExamSession {
  sessionId: string;
  mode: ExamMode;
  subject: Subject | 'mixed';
  grade: Grade;
  title: string;
  durationMinutes: number;
  startedAt: string;
  expiresAt: string;
  questions: Question[];
  instantFeedback: boolean;
}

export interface QuestionReviewItem {
  questionId: number;
  prompt: string;
  passage?: string | null;
  question_type: QuestionType;
  topic: string;
  options: QuestionOptions;
  userAnswer: unknown;
  correctAnswer: unknown;
  isCorrect: boolean;
  isUnanswered: boolean;
  explanation: string;
  pointsEarned: number;
  maxPoints: number;
}

export interface RoundUpgradeInfo {
  roundUpgraded: boolean;
  tierBefore: number;
  tierAfter: number;
  tierLabel: string;
  newRoundUnlocked?: {
    roundNumber: number;
    title: string;
    isNewlyCreated: boolean;
  } | null;
  supportNote?: string | null;
}

export interface AttemptResult {
  attemptId: number;
  sessionId: string;
  mode: ExamMode;
  subject: Subject | 'mixed';
  grade: Grade;
  title: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  score100: number;
  durationSeconds: number;
  earnedStars: number;
  earnedXp: number;
  medal: 'gold' | 'silver' | 'bronze' | 'none';
  details: QuestionReviewItem[];
  createdAt: string;
  upgradeInfo?: RoundUpgradeInfo | null;
}

export interface AttemptSummary {
  id: number;
  student_id: number;
  student_name?: string;
  student_code?: string;
  grade: Grade;
  class_name?: string;
  mode: ExamMode;
  subject: string;
  round_id?: number | null;
  contest_id?: number | null;
  title: string;
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  unanswered_count: number;
  score_100: number;
  duration_seconds: number;
  earned_stars: number;
  earned_xp: number;
  medal: 'gold' | 'silver' | 'bronze' | 'none';
  created_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  displayName: string;
  className: string;
  grade: Grade;
  totalScore: number;
  bestScore: number;
  totalCorrect: number;
  avgDurationSeconds: number;
  stars: number;
  goldMedals: number;
  silverMedals: number;
  bronzeMedals: number;
  attemptsCount: number;
  studentCode?: string; // Only included for teacher role
  studentId?: number;
}

export interface AppSettings {
  school_name: string;
  class_label: string;
  teacher_name: string;
  sound_default: string;
  daily_challenge_reward_stars: string;
  ai_guidelines: string;
  allow_student_leaderboard: string;
  auto_upgrade_rounds?: string;
}
