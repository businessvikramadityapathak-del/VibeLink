
import { VibeType, SessionMode } from './types';

export const AVATAR_PRESETS = ['👽', '👻', '🤖', '🦊', '🦄', '🐯', '🐸', '🦁', '🐨', '🐼', '🐵', '🐱', '🐶', '🐭', '🐹', '🐰'];

export const GENDER_OPTIONS = [
  'Male',
  'Female',
  'Non-binary',
  'Write my own...'
];

export const INTRO_TAGS = [
  "Music Lover 🎵", "Foodie 🍕", "Gamer 🎮", "Traveler ✈️",
  "Artist 🎨", "Fitness 🏋️", "Reader 📚", "Techie 💻",
  "Night Owl 🦉", "Early Bird ☀️", "Movie Buff 🎬", "Pet Parent 🐾",
  "Creative ✨", "Chill ❄️", "Ambitious 🚀", "Dreamer 🌙",
  "Social 🦋", "Introvert 🏠", "Coffee ☕", "Tea 🍵"
];

export const VIBE_OPTIONS = [
  {
    type: VibeType.FRIENDSHIP,
    icon: '👋',
    desc: 'Build a friendly, comfortable connection.',
    color: 'from-blue-400 to-teal-400',
  },
  {
    type: VibeType.ROMANTIC,
    icon: '💘',
    desc: 'Reveal attraction styles & chemistry.',
    color: 'from-pink-500 to-rose-400',
  },
  {
    type: VibeType.DEEP,
    icon: '🌌',
    desc: 'Philosophical deep-dive into life topics.',
    color: 'from-indigo-500 to-purple-600',
  },
  {
    type: VibeType.FUN,
    icon: '🤪',
    desc: 'Chaotic, entertaining, random scenarios.',
    color: 'from-yellow-400 to-orange-500',
  },
  {
    type: VibeType.NETWORKING,
    icon: '🤝',
    desc: 'Professional bonding & career goals.',
    color: 'from-slate-600 to-slate-800',
  },
];

export const SESSION_MODES = [
  {
    id: SessionMode.SOLO,
    title: "Solo Journey",
    desc: "Discover your own vibe profile.",
    icon: "👤"
  },
  {
    id: SessionMode.DUAL,
    title: "Dual Mode",
    desc: "1-on-1 real-time sync with a partner.",
    icon: "💞"
  },
  {
    id: SessionMode.PARTY,
    title: "Party Mode",
    desc: "Group fun! Everyone answers together.",
    icon: "🎉"
  }
];

export const DEEP_TOPIC_SUGGESTIONS = [
  "Love & Marriage",
  "Life Philosophy",
  "Success & Ambition",
  "Trauma & Healing",
  "Spirituality",
  "Money Mindset",
  "Family Expectations",
  "Moral Dilemmas",
];

export const LEVEL_LABELS = {
  1: 'Warm Up',
  2: 'Perspective',
  3: 'Preferences',
  4: 'Core Values',
  5: 'The Deep Dive',
};

// Simulation Data
export const MOCK_NAMES = ['Alex', 'Jordan', 'Sam', 'Taylor', 'Casey', 'Riley'];
export const MOCK_AVATARS = ['🦊', '🦄', '🐸', '🐨', '🐯'];
