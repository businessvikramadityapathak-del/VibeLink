
export enum AppMode {
  PROFILE_SETUP = 'PROFILE_SETUP',
  JOINING = 'JOINING',
  HOME = 'HOME',
  MODE_SELECTION = 'MODE_SELECTION', // New: Choose Solo/Dual/Party
  TOPIC_SELECTION = 'TOPIC_SELECTION',
  LOBBY = 'LOBBY', // New: Waiting room
  SETUP = 'SETUP',
  SESSION = 'SESSION',
  ANALYZING = 'ANALYZING',
  RESULT = 'RESULT',
  ONBOARDING = 'ONBOARDING', // New: First time flow
  ANALYTICS = 'ANALYTICS', // Admin stats
  HYDRATING = 'HYDRATING', // Loading session data
}

export enum VibeType {
  FRIENDSHIP = 'Friendship Starter',
  ROMANTIC = 'Romantic Mode',
  DEEP = 'Deep Connection',
  FUN = 'Fun & Random',
  NETWORKING = 'Networking',
}

export enum SessionMode {
  SOLO = 'SOLO',
  DUAL = 'DUAL',
  PARTY = 'PARTY'
}

export interface UserProfile {
  name: string;
  age: string;
  gender: string;
  location: string;
  avatar: string;
  bio: string;
}

export interface Participant {
  id: string | number;
  name: string;
  avatar: string;
  isUser: boolean;
  status: 'waiting' | 'typing' | 'answered';
}

export interface Question {
  id: string | number;
  text: string;
  level: number;
  category: string;
  type?: 'text' | 'mcq' | 'scale' | 'boolean';
  hint?: string;
  options?: string[]; // For MCQs
}

export interface Answer {
  questionId: string | number;
  questionText: string;
  answerText: string;
  participantId: string; // New: track who answered
}

export interface WingmanTip {
  followUp: string;
  insight: string;
}

export interface VibeProfile {
  summary: string;
  threeAdjectives: string[];
  strengths: string[];
  interests: string[];
  conversationStarters: string[];
  greenFlag: string;
  matchVibe: string;
  datingStyle?: string;
  relationshipGoals?: string;
}

export interface ComparisonResult {
  score: number; // 0-100
  summary: string;
  commonInterests: string[];
  differences: string[];
  discussionPoints: string[];
  dynamicLabel: string; // e.g., "Power Couple" or "Chaotic Duo"
  loveLanguage?: string;
  communicationStyle?: string;
}

export interface GroupResult {
  groupVibe: string;
  funFacts: string[];
  mostLikelyTo: string[];
  commonGround: string;
  sharedInterests: string[];
  icebreakers: string[];
  participantVibes: { name: string; vibe: string }[];
}
