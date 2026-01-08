
import React, { useState, useEffect, useRef } from 'react';
import { AppMode, VibeType, SessionMode, Question, Answer, VibeProfile, WingmanTip, UserProfile, Participant, ComparisonResult, GroupResult } from './types';
import { VIBE_OPTIONS, LEVEL_LABELS, DEEP_TOPIC_SUGGESTIONS, AVATAR_PRESETS, GENDER_OPTIONS, INTRO_TAGS, SESSION_MODES, MOCK_NAMES, MOCK_AVATARS } from './constants';
import { generateVibeProfile, getWingmanAdvice, generatePersonaAnswers, generateCompatibility, generateGroupAnalysis } from './services/geminiService';

import { createSession as createBackendSession, joinSession, getSessionStatus } from './services/apiService';
import { Button } from './components/Button';
import { VibeCard } from './components/VibeCard';
import { Lobby } from './components/Lobby';
import { JoiningScreen } from './components/JoiningScreen';
import { BackgroundEffects } from './components/BackgroundEffects';
import { Onboarding } from './components/Onboarding';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { Sparkles, ChevronRight, User, ArrowRight, BrainCircuit, Loader2, CheckCircle2, Lightbulb, Zap, HeartHandshake, Users, Plus, X, Copy, Activity, Edit2, Play } from 'lucide-react';

// --- STICKY IDENTITY HELPER ---
const getDeviceId = () => {
  let id = localStorage.getItem('vibelink_device_id');
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem('vibelink_device_id', id);
  }
  return id;
};

// --- API HELPERS (Moved to here or services/apiService) ---
const API_URL = import.meta.env.PROD
  ? 'https://vibelink-core-production.up.railway.app/api'
  : '/api';

const syncUserToCloud = async (profile: UserProfile, deviceId: string) => {
  try {
    await fetch(`${API_URL}/user`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deviceId,
        name: profile.name,
        age: profile.age,
        avatar: profile.avatar,
        gender: profile.gender,
        bio: profile.bio
      })
    });
  } catch (e) {
    console.error("Sync failed", e);
  }
};

const fetchUserFromCloud = async (deviceId: string) => {
  try {
    const res = await fetch(`${API_URL}/user?deviceId=${deviceId}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.user;
  } catch (e) {
    return null; // Silent fail
  }
};

const App: React.FC = () => {
  // --- STATE ---
  const [mode, setMode] = useState<AppMode>(() => {
    // Secret Analytics Route
    if (window.location.hash === '#admin') return AppMode.ANALYTICS;

    // Check for deep links: /duel/:code or /group/:code
    const path = window.location.pathname;
    if (path.startsWith('/duel/') || path.startsWith('/group/')) {
      return AppMode.HYDRATING;
    }

    // Lazy init: Check URL for join code to start in JOINING mode immediately
    const params = new URLSearchParams(window.location.search);
    if (params.get('join')) return AppMode.JOINING;

    // Check if onboarded
    const hasOnboarded = localStorage.getItem('vibelink_onboarded');
    return hasOnboarded ? AppMode.PROFILE_SETUP : AppMode.ONBOARDING;
  });
  const [sessionMode, setSessionMode] = useState<SessionMode>(SessionMode.SOLO);

  // User Profile
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: '', age: '', gender: 'Male', location: '', avatar: '👽', bio: ''
  });
  const [isCreatingProfile, setIsCreatingProfile] = useState(false);

  // Sticky Identity State
  const [identityState, setIdentityState] = useState<'loading' | 'found' | 'new'>('loading');
  const [deviceId] = useState(getDeviceId());

  // Initialize Identity and Session Hydration
  useEffect(() => {
    const initIdentity = async () => {
      // 1. Resolve Session Intent from URL Path
      const path = window.location.pathname;
      let sessionIntentCode = null;
      let sessionIntentType: SessionMode | null = null;

      if (path.startsWith('/duel/')) {
        sessionIntentCode = path.split('/')[2]?.replace(/[#?].*$/, '').toUpperCase();
        sessionIntentType = SessionMode.DUAL;
      } else if (path.startsWith('/group/')) {
        sessionIntentCode = path.split('/')[2]?.replace(/[#?].*$/, '').toUpperCase();
        sessionIntentType = SessionMode.PARTY;
      }


      // 2. Fetch User Profile
      const cloudUser = await fetchUserFromCloud(deviceId);
      let existingProfile = null;

      if (cloudUser) {
        existingProfile = {
          name: cloudUser.name,
          age: String(cloudUser.age),
          gender: cloudUser.gender || 'Male',
          avatar: cloudUser.avatar || '👽',
          bio: cloudUser.one_liner || ''
        };
        setUserProfile(existingProfile);
        setIdentityState('found');
      } else {
        setIdentityState('new');
      }

      // 3. Hydrate Session if code exists
      if (sessionIntentCode) {
        setMode(AppMode.HYDRATING);
        setJoinSlug(sessionIntentCode);

        // Try to join/fetch session
        if (existingProfile) {
          // Auto-join if profile exists
          await executeJoin(sessionIntentCode, existingProfile.name, existingProfile.avatar);
        } else {
          // Ask for profile first if none exists
          setMode(AppMode.PROFILE_SETUP);
        }
        return;
      }

      // Normal flow if no session intent
      if (mode === AppMode.HYDRATING) {
        setMode(AppMode.HOME);
      }
    };
    initIdentity();
  }, []);

  // Profile Form States
  const [customGender, setCustomGender] = useState('');
  const [isCustomGender, setIsCustomGender] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');

  // Session Config
  const [selectedVibe, setSelectedVibe] = useState<VibeType | null>(null);
  const [deepTopic, setDeepTopic] = useState('');

  // Game State
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]); // User's answers
  const [currentAnswer, setCurrentAnswer] = useState('');

  // Multiplayer State (Simulated)
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [botAnswers, setBotAnswers] = useState<Answer[]>([]); // Pre-generated bot answers
  const [revealedBotAnswers, setRevealedBotAnswers] = useState<Answer[]>([]); // Answers revealed in chat so far
  const [isWaitingForOthers, setIsWaitingForOthers] = useState(false);

  // Results
  const [profile, setProfile] = useState<VibeProfile | null>(null); // Solo Result
  const [comparison, setComparison] = useState<ComparisonResult | null>(null); // Dual Result
  const [groupResult, setGroupResult] = useState<GroupResult | null>(null); // Party Result
  const [wingman, setWingman] = useState<WingmanTip | null>(null);

  // Loading
  const [isWingmanThinking, setIsWingmanThinking] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [answers, revealedBotAnswers, currentQIndex, wingman]);

  // --- BACKGROUND ---

  // --- ACTIONS ---

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const addCustomTag = () => {
    if (customTagInput.trim() && !selectedTags.includes(customTagInput.trim())) {
      setSelectedTags([...selectedTags, customTagInput.trim()]);
      setCustomTagInput('');
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalGender = isCustomGender ? customGender : userProfile.gender;

    if (!userProfile.name || !userProfile.age || !finalGender) {
      alert("Please fill in all details.");
      return;
    }

    if (selectedTags.length < 3 && !userProfile.bio) { // Allow if bio already exists (from cloud)
      alert("Please select at least 3 vibe tags to describe yourself!");
      return;
    }

    const finalBio = selectedTags.length > 0 ? selectedTags.join(" | ") : userProfile.bio;

    const updatedProfile = { ...userProfile, gender: finalGender, bio: finalBio };
    setUserProfile(updatedProfile);
    setIsCreatingProfile(true);

    // Sync to Cloud
    await syncUserToCloud(updatedProfile, deviceId);

    // Mark as onboarded locally too
    localStorage.setItem('vibelink_onboarded', 'true');

    await new Promise(resolve => setTimeout(resolve, 800)); // Shorter delay
    setIsCreatingProfile(false);

    if (joinSlug) {
      await executeJoin(joinSlug, updatedProfile.name, updatedProfile.avatar);
    } else {
      setMode(AppMode.HOME);
    }
  };

  const continueAsUser = async () => {
    localStorage.setItem('vibelink_onboarded', 'true');
    if (joinSlug) {
      await executeJoin(joinSlug, userProfile.name, userProfile.avatar);
    } else {
      setMode(AppMode.HOME);
    }
  };

  const handleVibeSelection = (vibe: VibeType) => {
    setSelectedVibe(vibe);
    setMode(AppMode.MODE_SELECTION);
  };

  const handleModeSelection = (sMode: SessionMode) => {
    setSessionMode(sMode);
    if (selectedVibe === VibeType.DEEP) {
      setMode(AppMode.TOPIC_SELECTION);
    } else {
      if (sMode === SessionMode.SOLO) {
        startSession(selectedVibe!, undefined, sMode);
      } else {
        // For multiplayer, create session first to get a slug for sharing
        startSession(selectedVibe!, undefined, sMode);
      }
    }
  };

  const handleLobbyStart = async () => {
    // If we already have a session (multisession), we just need to transition to SESSION mode.
    // Ideally, we'd also call a backend API to set the session state to 'active' here.
    if (sessionId) {
      // For now, since we can't PATCH the backend easily without an endpoint, 
      // we'll just start the session locally. 
      // In a real app, this would be: await updateSessionStatus(sessionId, 'active');
      setMode(AppMode.SESSION);
    } else {
      await startSession(selectedVibe!, deepTopic || undefined, sessionMode);
    }
  };

  const [joinSlug, setJoinSlug] = useState<string | null>(() => {
    // Lazy init slug from URL
    const params = new URLSearchParams(window.location.search);
    return params.get('join') || null;
  });
  const [sessionId, setSessionId] = useState<string | null>(null); // Real backend ID

  const executeJoin = async (slug: string, name: string, avatar: string) => {
    setIsCreatingProfile(true);
    const res = await joinSession(slug, name, avatar);
    setIsCreatingProfile(false);

    if (res.success) {
      setSessionId(res.session.id);
      setQuestions(res.questions);
      setSessionMode(res.session.type === 'dual' ? SessionMode.DUAL : SessionMode.PARTY);
      setSelectedVibe(res.session.mode.toUpperCase() as VibeType); // Rough mapping

      // Set self
      const self: Participant = {
        id: res.participantId,
        name: name,
        avatar: avatar,
        isUser: true,
        status: 'waiting'
      };
      setParticipants([self]);

      setMode(AppMode.LOBBY);
    } else {
      alert("Failed to join: " + (res.error || "Unknown error"));
      setMode(AppMode.HOME);
      setJoinSlug(null);
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile.name || !userProfile.avatar) {
      alert("Enter name and pick avatar!");
      return;
    }
    await executeJoin(joinSlug!, userProfile.name, userProfile.avatar);
  };

  const startSession = async (vibe: VibeType, topic?: string, sMode?: SessionMode) => {
    setMode(AppMode.SETUP);

    // Call backend API to create session and get questions
    const sessionData = await createBackendSession(
      vibe,
      sMode === SessionMode.SOLO ? 'solo' : sMode === SessionMode.DUAL ? 'dual' : 'group',
      userProfile.name,
      topic
    );

    setSessionId(sessionData.sessionId); // Store ID
    setJoinSlug(sessionData.slug); // Set slug so we can share it

    const qs = sessionData.questions;
    setQuestions(qs);

    // Initialize Participants
    const self: Participant = { id: 'me', name: userProfile.name, avatar: userProfile.avatar, isUser: true, status: 'typing' };

    // For SOLO, we just start. For Multiplayer, we go to LOBBY first (handled by caller usually, but if here...)
    if (sMode === SessionMode.SOLO) {
      setParticipants([self]);
      setMode(AppMode.SESSION);
    } else {
      // Host enters lobby immediately
      setParticipants([self]);
      setMode(AppMode.LOBBY);
    }
  };

  const handleNextQuestion = async (overrideAnswer?: string) => {
    const answerToSubmit = typeof overrideAnswer === 'string' ? overrideAnswer : currentAnswer; // Handle event object if passed by onClick without args
    // Check if event object (synthetic event) passed by accident, treat as strings only
    const finalAnswer = typeof answerToSubmit === 'string' ? answerToSubmit : currentAnswer;

    if (!finalAnswer.trim() || !questions[currentQIndex]) return;

    const newAnswer: Answer = {
      questionId: questions[currentQIndex].id,
      questionText: questions[currentQIndex].text,
      answerText: finalAnswer,
      participantId: 'me'
    };

    setAnswers(prev => [...prev, newAnswer]);
    setCurrentAnswer('');

    // --- MULTIPLAYER LOGIC ---
    if (sessionMode !== SessionMode.SOLO) {
      setIsWaitingForOthers(true);

      // Simulate Bot Delay
      const delay = 1500 + Math.random() * 2000;
      await new Promise(resolve => setTimeout(resolve, delay));

      // Reveal Bot Answer (Dual Mode)
      if (sessionMode === SessionMode.DUAL) {
        const qId = questions[currentQIndex].id;
        const botAns = botAnswers.find(a => a.questionId === qId);
        if (botAns) {
          setRevealedBotAnswers(prev => [...prev, { ...botAns, participantId: participants[1].id }]);
        }
      }
      setIsWaitingForOthers(false);
    }

    // --- PROGRESSION ---
    if (currentQIndex >= questions.length - 1) {
      finishSession();
    } else {
      // Wingman (Solo/Dual Only)
      if (sessionMode !== SessionMode.PARTY) {
        setIsWingmanThinking(true);
        const advice = await getWingmanAdvice(questions[currentQIndex].text, newAnswer.answerText);
        setWingman(advice);
        setIsWingmanThinking(false);
        setTimeout(() => {
          setWingman(null);
          setCurrentQIndex(prev => prev + 1);
        }, 4000);
      } else {
        // Party Mode: Immediate next
        setCurrentQIndex(prev => prev + 1);
      }
    }
  };

  const finishSession = async () => {
    setMode(AppMode.ANALYZING);
    if (sessionMode === SessionMode.SOLO) {
      const res = await generateVibeProfile(answers, selectedVibe!);
      setProfile(res);
    } else if (sessionMode === SessionMode.DUAL) {
      const partner = participants.find(p => !p.isUser)!;
      const partnerAns = botAnswers; // All pre-gen answers
      const res = await generateCompatibility(answers, partnerAns, partner.name);
      setComparison(res);
    } else {
      // Party
      const res = await generateGroupAnalysis(answers);
      setGroupResult(res);
    }
    setMode(AppMode.RESULT);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleNextQuestion();
    }
  };

  // --- RENDERERS ---

  if (isCreatingProfile) return <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 p-6 relative overflow-hidden"><BackgroundEffects /><div className="relative z-10 animate-pulse text-white text-xl font-bold flex flex-col items-center gap-4"><Loader2 className="w-12 h-12 animate-spin text-violet-500" />Minting your identity...</div></div>;

  const renderProfileSetup = () => {
    if (identityState === 'loading') return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <Loader2 className="w-8 h-8 text-violet-500 animate-spin" />
      </div>
    );

    if (identityState === 'found' && !isCreatingProfile) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen p-6 max-w-md mx-auto relative z-10 animate-fade-in">
          <BackgroundEffects />
          <div className="text-center mb-8">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-5xl border-4 border-slate-900 shadow-xl mb-4 mx-auto">
              {userProfile.avatar}
            </div>
            <h2 className="text-2xl font-bold text-white">Welcome back, {userProfile.name}!</h2>
            <p className="text-slate-400 text-sm mt-1">Ready to vibe?</p>
          </div>

          <div className="flex flex-col gap-3 w-full">
            <Button onClick={continueAsUser} className="w-full py-4 text-lg">
              <Play className="w-5 h-5 mr-2 fill-current" /> Continue as {userProfile.name.split(' ')[0]}
            </Button>
            <button onClick={() => setIdentityState('new')} className="text-slate-500 text-sm hover:text-white transition-colors flex items-center justify-center gap-1 py-2">
              <Edit2 className="w-3 h-3" /> Edit Profile / Use Different ID
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 max-w-xl mx-auto relative z-10">
        <BackgroundEffects />
        <div className="w-full glass-panel rounded-[2.5rem] p-8 md:p-10 shadow-2xl border-white/10 animate-fade-in-up my-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-violet-600 to-indigo-600 rounded-3xl mb-6 shadow-2xl shadow-violet-500/20 animate-float transform rotate-3">
              <User className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-4xl font-extrabold text-white mb-2 tracking-tight">Create Your ID</h1>
            <p className="text-slate-400">Build your card to start connecting.</p>
          </div>
          <form onSubmit={handleProfileSubmit} className="space-y-6">
            {/* Avatar */}
            <div className="space-y-3">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest pl-1">Select Avatar</label>
              <div className="flex gap-4 overflow-x-auto pb-4 pt-2 px-1 scrollbar-hide mask-fade-sides snap-x">
                {AVATAR_PRESETS.map((emoji, i) => (
                  <button key={emoji} type="button" onClick={() => setUserProfile({ ...userProfile, avatar: emoji })} className={`snap-center flex-shrink-0 w-16 h-16 rounded-2xl text-3xl flex items-center justify-center transition-all duration-300 transform ${userProfile.avatar === emoji ? 'bg-violet-600 shadow-lg shadow-violet-500/50 scale-110 -translate-y-2 ring-2 ring-white/20' : 'bg-white/5 hover:bg-white/10 hover:scale-105'}`}>{emoji}</button>
                ))}
              </div>
            </div>

            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-5">
              <input required type="text" value={userProfile.name} onChange={e => setUserProfile({ ...userProfile, name: e.target.value })} className="w-full bg-black/20 border border-white/10 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-violet-500/50" placeholder="Name" />
              <input required type="number" value={userProfile.age} onChange={e => setUserProfile({ ...userProfile, age: e.target.value })} className="w-full bg-black/20 border border-white/10 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-violet-500/50" placeholder="Age" />
            </div>

            {/* Gender */}
            <select required value={isCustomGender ? 'Write my own...' : userProfile.gender} onChange={(e) => { const val = e.target.value; if (val === 'Write my own...') { setIsCustomGender(true); setCustomGender(''); } else { setIsCustomGender(false); setUserProfile({ ...userProfile, gender: val }); } }} className="w-full bg-black/20 border border-white/10 rounded-2xl px-5 py-4 text-white appearance-none cursor-pointer"><option disabled>Select Gender</option>{GENDER_OPTIONS.map(opt => <option key={opt} value={opt} className="bg-slate-900">{opt}</option>)}</select>
            {isCustomGender && <input autoFocus required type="text" value={customGender} onChange={e => setCustomGender(e.target.value)} className="w-full bg-violet-500/10 border border-violet-500/20 rounded-2xl px-5 py-3 text-white focus:outline-none animate-fade-in-up mt-2" placeholder="Type gender..." />}

            {/* Tag Cloud Intro */}
            <div className="space-y-3">
              <div className="flex justify-between items-end">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest pl-1">Describe Your Vibe (Select 3+)</label>
                <span className={`text-[10px] font-bold ${selectedTags.length >= 3 ? 'text-emerald-400' : 'text-slate-500'}`}>{selectedTags.length} Selected</span>
              </div>
              <div className="flex flex-wrap gap-2.5 max-h-60 overflow-y-auto scrollbar-hide pr-1">
                {INTRO_TAGS.map((tag) => {
                  const isSelected = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 border ${isSelected ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-500/30' : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'}`}
                    >
                      {tag}
                    </button>
                  );
                })}
                {/* Custom Tag Input */}
                <div className="flex items-center gap-2 bg-black/30 border border-white/10 rounded-xl px-2 focus-within:border-indigo-500/50 focus-within:ring-1 focus-within:ring-indigo-500/50 transition-all">
                  <input
                    type="text"
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomTag())}
                    className="bg-transparent text-sm text-white px-2 py-2.5 w-24 focus:outline-none placeholder:text-slate-600"
                    placeholder="Custom..."
                  />
                  <button type="button" onClick={addCustomTag} className="w-6 h-6 flex items-center justify-center bg-white/10 rounded-lg text-white hover:bg-indigo-500 transition-colors"><Plus className="w-3.5 h-3.5" /></button>
                </div>
              </div>

              {/* Selected Tag Preview */}
              {selectedTags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4 p-3 bg-black/20 rounded-2xl border border-white/5">
                  {selectedTags.map(tag => (
                    <span key={tag} className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/20 text-indigo-200 text-xs rounded-lg border border-indigo-500/20">
                      {tag}
                      <button type="button" onClick={() => toggleTag(tag)} className="hover:text-white"><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <Button type="submit" className="w-full mt-4 text-base shadow-xl shadow-violet-500/20">Create My Vibe Link <ArrowRight className="w-5 h-5 ml-2" /></Button>
          </form>
        </div>
      </div>
    );
  };

  const renderHome = () => (
    <div className="flex flex-col items-center min-h-screen p-6 max-w-6xl mx-auto relative z-10">
      <BackgroundEffects />
      <div className="w-full max-w-3xl mb-12 mt-8 animate-fade-in-up">
        <div className="relative glass-panel p-8 rounded-[2.5rem] flex flex-col md:flex-row items-center gap-8 shadow-2xl">
          <div className="w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-[2rem] flex items-center justify-center text-5xl shadow-2xl">{userProfile.avatar}</div>
          <div className="text-center md:text-left flex-1">
            <h2 className="text-3xl font-extrabold text-white">{userProfile.name}</h2>
            <div className="flex flex-wrap gap-2 mt-3 justify-center md:justify-start">
              {userProfile.bio.split(' | ').map((tag, i) => (
                <span key={i} className="px-3 py-1 bg-white/5 rounded-full text-xs font-medium text-indigo-200 border border-white/10">{tag}</span>
              ))}
            </div>
          </div>
          <div className="md:text-right"><Button variant="outline" className="text-xs" onClick={() => { setIsCreatingProfile(false); setMode(AppMode.PROFILE_SETUP); }}>Edit ID</Button></div>
        </div>
      </div>
      <h3 className="text-3xl font-extrabold text-white mb-6 animate-fade-in">Select a Vibe Context</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full mb-12">
        {VIBE_OPTIONS.map((vibe, index) => (
          <button key={vibe.type} onClick={() => handleVibeSelection(vibe.type)} className="group relative p-8 glass-panel hover:bg-slate-800/80 rounded-[2rem] transition-all duration-500 text-left flex flex-col gap-6 overflow-hidden hover:-translate-y-2 hover:shadow-2xl animate-fade-in-up" style={{ animationDelay: `${0.1 + (index * 0.1)}s` }}>
            <div className={`absolute inset-0 bg-gradient-to-br ${vibe.color} opacity-0 group-hover:opacity-15 transition-opacity duration-700`} />
            <span className="text-5xl">{vibe.icon}</span>
            <div><h3 className="text-xl font-bold text-white mb-2">{vibe.type}</h3><p className="text-sm text-slate-400 font-medium">{vibe.desc}</p></div>
          </button>
        ))}
      </div>
    </div>
  );

  const renderModeSelection = () => (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 max-w-4xl mx-auto relative z-10">
      <BackgroundEffects />
      <div className="text-center mb-12 animate-fade-in-up">
        <span className="text-violet-400 font-bold uppercase tracking-widest text-xs mb-4 block">Selected Context: {selectedVibe}</span>
        <h2 className="text-4xl font-extrabold text-white">Choose Experience</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
        {SESSION_MODES.map((sMode, i) => (
          <button key={sMode.id} onClick={() => handleModeSelection(sMode.id)} className="glass-panel p-8 rounded-[2rem] text-center hover:bg-white/5 hover:scale-105 transition-all duration-300 group animate-scale-in" style={{ animationDelay: `${i * 100}ms` }}>
            <div className="text-5xl mb-6 group-hover:scale-110 transition-transform duration-300">{sMode.icon}</div>
            <h3 className="text-xl font-bold text-white mb-2">{sMode.title}</h3>
            <p className="text-slate-400 text-sm">{sMode.desc}</p>
          </button>
        ))}
      </div>
      <button onClick={() => setMode(AppMode.HOME)} className="mt-12 text-slate-500 hover:text-white transition-colors">Back to Vibe Selection</button>
    </div>
  );

  const renderTopicSelection = () => (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 max-w-2xl mx-auto relative z-10">
      <BackgroundEffects />
      <div className="w-full text-center space-y-8 glass-panel p-12 rounded-[3rem] shadow-2xl animate-scale-in border-white/10">
        <BrainCircuit className="w-12 h-12 text-indigo-400 mx-auto" />
        <h2 className="text-4xl font-extrabold text-white">Deep Dive Topic</h2>
        <input type="text" value={deepTopic} onChange={(e) => setDeepTopic(e.target.value)} placeholder="E.g., The Future, Trust..." className="w-full bg-black/30 border border-white/10 rounded-2xl px-6 py-5 text-white text-lg focus:outline-none focus:border-indigo-500/50" onKeyDown={(e) => e.key === 'Enter' && deepTopic && (sessionMode === SessionMode.SOLO ? startSession(VibeType.DEEP, deepTopic, SessionMode.SOLO) : setMode(AppMode.LOBBY))} autoFocus />
        <Button onClick={() => deepTopic && (sessionMode === SessionMode.SOLO ? startSession(VibeType.DEEP, deepTopic, SessionMode.SOLO) : setMode(AppMode.LOBBY))}>Continue</Button>
        <div className="flex flex-wrap justify-center gap-3">{DEEP_TOPIC_SUGGESTIONS.map(t => <button key={t} onClick={() => { setDeepTopic(t); if (sessionMode === SessionMode.SOLO) startSession(VibeType.DEEP, t, SessionMode.SOLO); else { setDeepTopic(t); setMode(AppMode.LOBBY); } }} className="px-4 py-2 bg-slate-800/40 rounded-xl text-sm text-slate-300 hover:bg-indigo-600 hover:text-white transition-colors">{t}</button>)}</div>
      </div>
    </div>
  );



  const renderSession = () => {
    const currentQ = questions[currentQIndex];
    if (!currentQ) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-white" /></div>;

    // Filter relevant answers (chat history)
    const chatHistory = [...answers, ...revealedBotAnswers]
      .filter(a => questions.findIndex(q => q.id === a.questionId) < currentQIndex)
      .sort((a, b) => {
        const qIndexA = questions.findIndex(q => q.id === a.questionId);
        const qIndexB = questions.findIndex(q => q.id === b.questionId);
        if (qIndexA !== qIndexB) return qIndexA - qIndexB;
        return a.participantId === 'me' ? -1 : 1; // Group by question roughly
      });

    return (
      <div className="flex flex-col h-screen max-w-3xl mx-auto relative bg-slate-950 md:bg-transparent overflow-hidden">
        <header className="px-6 py-6 flex items-center justify-between border-b border-white/5 bg-slate-900/60 backdrop-blur-xl sticky top-0 z-20">
          <button onClick={() => setMode(AppMode.HOME)} className="text-xs font-bold uppercase text-slate-400 hover:text-white bg-white/5 px-4 py-2 rounded-lg">Exit</button>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">{sessionMode} • {selectedVibe}</span>
          </div>
          <div className="w-12" />
        </header>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 scroll-smooth pb-40 scrollbar-hide flex flex-col gap-6">
          {chatHistory.map((ans, idx) => {
            const participant = participants.find(p => p.id === ans.participantId) || participants[0];
            const isMe = ans.participantId === 'me';
            return (
              <div key={idx} className={`flex flex-col gap-1 animate-fade-in-up ${isMe ? 'items-end' : 'items-start'}`}>
                {/* Question Header (Only show if new question block) */}
                {(idx === 0 || chatHistory[idx - 1].questionId !== ans.questionId) && (
                  <div className="w-full text-center text-[10px] text-slate-500 uppercase tracking-widest my-4 border-b border-white/5 leading-[0.1em]"><span className="bg-slate-950 px-2">{ans.questionText.substring(0, 30)}...</span></div>
                )}
                <div className={`flex items-end gap-3 max-w-[85%] ${isMe ? 'flex-row' : 'flex-row-reverse'}`}>
                  <div className={`px-5 py-3 rounded-2xl text-sm leading-relaxed shadow-lg ${isMe ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-white/10 text-slate-200 rounded-bl-none'}`}>
                    {ans.answerText}
                  </div>
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-xs shadow-lg border border-white/10" title={participant.name}>
                    {participant.avatar}
                  </div>
                </div>
                <span className="text-[10px] text-slate-500 px-12">{participant.name}</span>
              </div>
            );
          })}

          {/* Active Question */}
          <div className="flex flex-col gap-4 animate-slide-in-right mt-8" key={currentQ.id}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-violet-600 flex items-center justify-center text-lg shadow-lg flex-shrink-0">🤖</div>
              <div className="flex flex-col gap-2 max-w-[90%]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-violet-400">Level {currentQ.level} • {LEVEL_LABELS[currentQ.level as keyof typeof LEVEL_LABELS]}</span>
                <div className="bg-white/10 backdrop-blur-md text-white px-6 py-5 rounded-[1.5rem] rounded-tl-none border border-white/10 shadow-xl text-xl font-medium leading-relaxed">
                  {currentQ.text}
                </div>
                {currentQ.hint && <div className="flex items-start gap-2 ml-2 mt-1 animate-fade-in"><Lightbulb className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" /><p className="text-slate-400 text-sm italic">Hint: <span className="text-slate-300">{currentQ.hint}</span></p></div>}
              </div>
            </div>
          </div>

          {/* Wingman */}
          {wingman && (
            <div className="p-5 mx-auto w-full max-w-lg bg-gradient-to-br from-indigo-900/80 to-violet-900/80 border border-violet-500/30 rounded-2xl animate-scale-in backdrop-blur-md">
              <div className="flex items-center gap-2 mb-2 text-yellow-300 font-bold text-xs uppercase"><Sparkles className="w-3 h-3" /> Insight</div>
              <p className="text-indigo-100 italic text-base mb-2">"{wingman.insight}"</p>
              <p className="text-white font-bold text-sm">Ask: "{wingman.followUp}"</p>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 md:p-6 bg-slate-900/90 backdrop-blur-2xl border-t border-white/5 sticky bottom-0 z-30">
          {isWaitingForOthers ? (
            <div className="h-16 flex flex-col items-center justify-center gap-2 animate-pulse">
              <div className="flex items-center gap-2">
                {participants.filter(p => !p.isUser).map(p => <span key={p.id} className="text-2xl animate-bounce">{p.avatar}</span>)}
              </div>
              <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">{sessionMode === SessionMode.DUAL ? 'Partner is typing...' : 'Group is answering...'}</span>
            </div>
          ) : (
            <div className="group animate-fade-in-up max-w-4xl mx-auto flex flex-col gap-4">
              {/* Rich Input Types */}
              {currentQ.type === 'scale' ? (
                <div className="flex flex-col gap-4 bg-slate-900/80 p-6 rounded-[2rem] border border-white/10">
                  <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-widest">
                    <span>Nope (1)</span>
                    <span>Very Much (10)</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={currentAnswer || '5'}
                    onChange={(e) => setCurrentAnswer(e.target.value)}
                    className="w-full accent-violet-500 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="text-center font-black text-4xl text-white">{currentAnswer || '5'}</div>
                  <Button onClick={handleNextQuestion} className="w-full mt-2">Submit Rating</Button>
                </div>
              ) : currentQ.type === 'mcq' || currentQ.type === 'boolean' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(currentQ.options || (currentQ.type === 'boolean' ? ['Yes', 'No'] : [])).map((opt) => (
                    <button
                      key={opt}
                      onClick={() => { setCurrentAnswer(opt); handleNextQuestion(opt); }}
                      className="p-4 bg-white/5 hover:bg-violet-600 border border-white/10 rounded-xl text-left font-medium text-white transition-all active:scale-95"
                    >{opt}</button>
                  ))}
                </div>
              ) : (
                // Text Input with Suggestions
                <div className="flex flex-col gap-3">
                  {/* Suggestions Chips */}
                  {currentQ.options && currentQ.options.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-1">
                      {currentQ.options.map(s => (
                        <button key={s} onClick={() => setCurrentAnswer(s)} className="text-xs px-3 py-1.5 bg-indigo-500/20 border border-indigo-500/30 rounded-full text-indigo-200 hover:bg-indigo-500 hover:text-white transition-colors">
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex items-end gap-2">
                    <textarea value={currentAnswer} onChange={(e) => setCurrentAnswer(e.target.value)} onKeyDown={handleKeyDown} placeholder="Type your answer..." className="flex-1 bg-slate-950/80 border border-white/10 rounded-[1.5rem] px-5 py-4 text-white focus:outline-none focus:border-violet-500/50 resize-none h-[60px] shadow-inner scrollbar-hide" autoFocus />
                    <button onClick={handleNextQuestion} disabled={!currentAnswer.trim()} className="h-[60px] w-[60px] flex items-center justify-center bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white rounded-2xl transition-all shadow-lg"><ChevronRight className="w-6 h-6" /></button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderResult = () => {
    return (
      <div className="min-h-screen relative overflow-hidden flex flex-col items-center p-6 bg-slate-950">
        <BackgroundEffects />
        <div className="w-full max-w-4xl relative z-10 my-auto">
          <div className="text-center mb-10 animate-fade-in-up">
            <h1 className="text-4xl font-extrabold text-white mb-2">{sessionMode === SessionMode.DUAL ? 'Compatibility Report' : sessionMode === SessionMode.PARTY ? 'Group Vibe Wall' : 'Your Vibe Profile'}</h1>
            <p className="text-slate-400">Analysis complete based on {answers.length} interactions.</p>
          </div>

          {/* SOLO RESULT */}
          {sessionMode === SessionMode.SOLO && profile && (
            <div className="flex flex-col gap-6">
              <VibeCard profile={profile} vibeType={selectedVibe!} age={userProfile.age} onReset={() => setMode(AppMode.HOME)} />
              {(profile.datingStyle || profile.relationshipGoals) && (
                <div className="glass-panel p-6 rounded-3xl animate-fade-in-up delay-100 border-white/10">
                  <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><HeartHandshake className="text-pink-500" /> Dating Analysis</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="bg-white/5 p-4 rounded-xl">
                      <div className="text-xs font-bold text-pink-300 uppercase mb-1">Dating Style</div>
                      <div className="text-white">{profile.datingStyle}</div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-xl">
                      <div className="text-xs font-bold text-pink-300 uppercase mb-1">Relationship Goals</div>
                      <div className="text-white">{profile.relationshipGoals}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* DUAL RESULT */}
          {sessionMode === SessionMode.DUAL && comparison && (
            <div className="glass-panel p-8 rounded-[2.5rem] border-white/10 animate-scale-in">
              <div className="flex flex-col items-center mb-8">
                <div className="flex items-center -space-x-4 mb-4">
                  <div className="w-20 h-20 rounded-full bg-indigo-500 flex items-center justify-center text-4xl border-4 border-slate-900 shadow-xl z-10">{userProfile.avatar}</div>
                  <div className="w-20 h-20 rounded-full bg-rose-500 flex items-center justify-center text-4xl border-4 border-slate-900 shadow-xl">{participants[1].avatar}</div>
                </div>
                <div className="text-center">
                  <div className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-violet-500 mb-2">{comparison.score}% Match</div>
                  <div className="px-4 py-1 bg-white/10 rounded-full text-white font-bold uppercase tracking-widest text-sm inline-block">{comparison.dynamicLabel}</div>
                </div>
              </div>

              {/* New Fields for Dual Mode */}
              {(comparison.loveLanguage || comparison.communicationStyle) && (
                <div className="grid md:grid-cols-2 gap-4 mb-6">
                  {comparison.loveLanguage && (
                    <div className="bg-pink-500/10 border border-pink-500/20 p-4 rounded-2xl text-center">
                      <div className="text-pink-300 font-bold uppercase text-xs mb-1">Love Language</div>
                      <div className="text-white font-medium">{comparison.loveLanguage}</div>
                    </div>
                  )}
                  {comparison.communicationStyle && (
                    <div className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-2xl text-center">
                      <div className="text-indigo-300 font-bold uppercase text-xs mb-1">Communication Style</div>
                      <div className="text-white font-medium">{comparison.communicationStyle}</div>
                    </div>
                  )}
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-6 mb-8">
                <div className="bg-white/5 p-6 rounded-3xl">
                  <h4 className="text-emerald-400 font-bold uppercase text-xs mb-3 flex items-center gap-2"><Zap className="w-4 h-4" /> Shared Vibes</h4>
                  <ul className="space-y-2">{comparison.commonInterests.map(i => <li key={i} className="text-slate-300 text-sm flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-emerald-500" /> {i}</li>)}</ul>
                </div>
                <div className="bg-white/5 p-6 rounded-3xl">
                  <h4 className="text-orange-400 font-bold uppercase text-xs mb-3 flex items-center gap-2"><BrainCircuit className="w-4 h-4" /> Fun Differences</h4>
                  <ul className="space-y-2">{comparison.differences.map(i => <li key={i} className="text-slate-300 text-sm flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-orange-400" /> {i}</li>)}</ul>
                </div>
              </div>
              <div className="text-center p-6 bg-gradient-to-r from-violet-900/50 to-indigo-900/50 rounded-2xl border border-white/5">
                <p className="text-indigo-200 italic mb-4">"{comparison.summary}"</p>
                <p className="text-xs font-bold text-slate-500 uppercase">Discuss Now</p>
                <p className="text-white font-medium">{comparison.discussionPoints[0]}</p>
              </div>
              <Button onClick={() => setMode(AppMode.HOME)} className="w-full mt-6" variant="secondary">Start New Vibe</Button>
            </div>
          )}

          {/* PARTY RESULT */}
          {sessionMode === SessionMode.PARTY && groupResult && (
            <div className="space-y-6 animate-scale-in">
              <div className="glass-panel p-8 rounded-[2rem] border-white/10 text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500"></div>
                <h2 className="text-3xl font-extrabold text-white mb-2">The Group Vibe: "{groupResult.groupVibe}"</h2>
                <div className="flex flex-wrap justify-center gap-2 mb-6">
                  {groupResult.sharedInterests.map(si => <span key={si} className="text-xs px-2 py-1 bg-white/10 rounded-full text-white">{si}</span>)}
                </div>

                <div className="flex flex-wrap justify-center gap-4 mb-6">
                  {groupResult.mostLikelyTo.map((ml, i) => (
                    <div key={i} className="bg-white/5 px-4 py-2 rounded-xl text-sm text-yellow-200 border border-yellow-500/20">🏆 {ml}</div>
                  ))}
                </div>

                <div className="bg-white/5 rounded-xl p-4 text-left">
                  <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Icebreakers</h4>
                  <ul className="list-disc pl-4 text-slate-300 italic text-sm space-y-1">
                    {groupResult.icebreakers.map((ib, i) => <li key={i}>{ib}</li>)}
                  </ul>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {participants.map((p, i) => {
                  const vibe = groupResult.participantVibes.find(pv => pv.name === p.name)?.vibe || (i === 0 ? 'Leader' : 'Viber');
                  return (
                    <div key={p.id} className="bg-white/5 p-4 rounded-2xl border border-white/5 text-center hover:bg-white/10 transition-colors">
                      <div className="text-4xl mb-2 filter drop-shadow-lg">{p.avatar}</div>
                      <div className="font-bold text-white text-sm">{p.name}</div>
                      <div className="text-[10px] text-indigo-300 font-bold uppercase mt-1 bg-indigo-900/40 px-2 py-0.5 rounded-full inline-block">{vibe}</div>
                    </div>
                  );
                })}
              </div>
              <Button onClick={() => setMode(AppMode.HOME)} className="w-full" variant="outline">End Party</Button>
            </div>
          )}
        </div>
      </div>
    );
  };

  switch (mode) {
    case AppMode.PROFILE_SETUP: return renderProfileSetup();
    case AppMode.JOINING: return (
      <JoiningScreen
        userProfile={userProfile}
        setUserProfile={setUserProfile}
        onSubmit={handleJoinSubmit}
      />
    );
    case AppMode.MODE_SELECTION: return renderModeSelection();
    case AppMode.TOPIC_SELECTION: return renderTopicSelection();
    case AppMode.LOBBY: return (
      <Lobby
        joinSlug={joinSlug}
        sessionMode={sessionMode}
        userProfile={userProfile}
        participants={participants}
        setParticipants={setParticipants}
        onStart={handleLobbyStart}
      />
    );
    case AppMode.SETUP: return <div className="min-h-screen flex items-center justify-center text-white font-bold"><Loader2 className="animate-spin mr-2" /> Preparing Vibe Session...</div>;
    case AppMode.SESSION: return renderSession();
    case AppMode.ANALYZING: return <div className="min-h-screen flex items-center justify-center text-white font-bold"><Sparkles className="animate-pulse mr-2 text-yellow-400" /> Analyzing Chemistry...</div>;
    case AppMode.RESULT: return renderResult();
    case AppMode.ONBOARDING: return <Onboarding onComplete={() => { localStorage.setItem('vibelink_onboarded', 'true'); setMode(AppMode.PROFILE_SETUP); }} />;
    case AppMode.ANALYTICS: return <AnalyticsDashboard />;
    case AppMode.HYDRATING: return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 p-6 relative overflow-hidden">
        <BackgroundEffects />
        <div className="relative z-10 animate-pulse text-white text-xl font-bold flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 animate-spin text-violet-500" />
          Finding your session...
        </div>
      </div>
    );
    default: return renderHome();
  }
};

export default App;
