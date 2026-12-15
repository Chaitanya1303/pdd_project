import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { gsap } from "gsap";
import {
  Home, ScanLine, BarChart2, Leaf, UserCircle, Bell, Camera, Scan,
  Droplets, Zap, Moon, Wind, Thermometer, AlertCircle, Apple, Activity,
  CheckCircle, XCircle, Lightbulb, AlertTriangle, Salad, Fish, Plus, X,
  Package, Flame, Clock, Shield, HelpCircle, LogOut, ChevronRight, Star,
  GlassWater, Minus, FileText, Menu, Sparkles, TrendingUp, Brain,
  Heart, Dna, ArrowRight, Play, ChevronDown, Lock, Mail, Eye, EyeOff,
  User, Instagram, Twitter, Facebook, Youtube, Check, Upload, RotateCcw,
} from "lucide-react";

const BACKEND_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

// ─── Color System ────────────────────────────────────────────────────────────
const C = {
  bg: "#0A0D14",
  surface: "#10141F",
  tint: "#1A2030",
  teal: "#1A9E8F",
  tealDark: "#0D7A6F",
  amber: "#D4860B",
  coral: "#D95F5F",
  green: "#2BAD6A",
  muted: "#7C8BA1",
  body: "#E2E8F0",
  dark: "#FFFFFF",
  darkBg: "#06080C",
  border: "rgba(255, 255, 255, 0.08)",
  tealTint: "rgba(26, 158, 143, 0.12)",
  amberTint: "rgba(212, 134, 11, 0.12)",
  coralTint: "rgba(217, 95, 95, 0.12)",
  greenTint: "rgba(43, 173, 106, 0.12)",
  glass: "rgba(16, 20, 31, 0.75)",
  glassBorder: "rgba(255, 255, 255, 0.08)",
};

const AppCtx = createContext(null);
const useApp = () => useContext(AppCtx);

const STORAGE_KEY = "glowtics_web_v2";
const emptyData = {
  user: { name: "", memberSince: "", streak: 0 },
  analysisResults: { skinAnalysis: null, hairAnalysis: null, lastAnalyzedAt: null, skinAnswers: [], hairAnswers: [] },
  nutritionLog: { breakfast: [], lunch: [], dinner: [], snacks: [] },
  nutritionInsights: null,
  reports: { glowScoreHistory: [], triggerHistory: [], productLog: [], savedReports: [] },
  products: [],
  dailyLog: { sleep: 7, stress: 2, water: 4, food: [], productsUsed: [] },
  activity: [],
  achievements: [],
  logDays: [],
};

// ─── Global Styles ────────────────────────────────────────────────────────────
const globalStyles = `
  *, *::before, *::after { box-sizing: border-box; }
  html { scroll-behavior: smooth; overflow-x: hidden; }
  body { margin: 0; background: ${C.bg}; color: ${C.body}; overflow-x: hidden; }
  .gw-root, .gw-root * {
    font-family: 'Inter', system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
  .gw-root h1, .gw-root h2, .gw-root h3, .gw-root h4 {
    font-family: 'Outfit', 'Inter', system-ui, sans-serif;
    letter-spacing: -0.03em;
    margin: 0;
  }
  .gw-root p { margin: 0; }
  .gw-root button { cursor: pointer; border: none; background: none; font-family: inherit; }
  .gw-root input, .gw-root textarea { font-family: inherit; }
  .gw-root a { text-decoration: none; }

  @keyframes gw-fadeUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes gw-fadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes gw-shimmer { 0% { background-position: -600px 0; } 100% { background-position: 600px 0; } }
  @keyframes gw-float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-16px); } }
  @keyframes gw-float2 { 0%, 100% { transform: translateY(0px) scale(1); } 50% { transform: translateY(-24px) scale(1.04); } }
  @keyframes gw-spin { to { transform: rotate(360deg); } }
  @keyframes gw-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }
  @keyframes gw-gradientShift { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
  @keyframes gw-slideIn { from { transform: translateX(-20px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
  @keyframes gw-scaleIn { from { transform: scale(0.94); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  @keyframes gw-ringDraw { to { stroke-dashoffset: 0; } }
  @keyframes gw-marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
  @keyframes gw-cardPop { 0% { transform: translateY(0) scale(1); box-shadow: 0 4px 20px rgba(0,0,0,0.04); } 100% { transform: translateY(-6px) scale(1.02); box-shadow: 0 24px 56px rgba(26,158,143,0.18), 0 8px 24px rgba(0,0,0,0.08); } }
  @keyframes gw-statGlow { 0% { box-shadow: 0 4px 20px rgba(0,0,0,0.04); } 100% { box-shadow: 0 0 0 3px rgba(26,158,143,0.15), 0 16px 40px rgba(26,158,143,0.14); } }

  .gw-fadeup { animation: gw-fadeUp 0.55s cubic-bezier(0.16,1,0.3,1) both; }
  .gw-fadein { animation: gw-fadeIn 0.35s ease-out both; }
  .gw-float { animation: gw-float 6s ease-in-out infinite; }
  .gw-float2 { animation: gw-float2 8s ease-in-out infinite; }
  .gw-pulse { animation: gw-pulse 2s ease-in-out infinite; }
  .gw-gradientshift { animation: gw-gradientShift 8s ease infinite; background-size: 200% 200%; }
  .gw-scalein { animation: gw-scaleIn 0.3s ease-out both; }

  /* Marquee */
  .gw-marquee-track { display: flex; width: max-content; animation: gw-marquee 32s linear infinite; }
  .gw-marquee-track:hover { animation-play-state: paused; }
  .gw-marquee-wrap { overflow: hidden; position: relative; }
  .gw-marquee-wrap::before, .gw-marquee-wrap::after { content: ''; position: absolute; top: 0; bottom: 0; width: 80px; z-index: 2; pointer-events: none; }
  .gw-marquee-wrap::before { left: 0; background: linear-gradient(to right, ${C.bg}, transparent); }
  .gw-marquee-wrap::after { right: 0; background: linear-gradient(to left, ${C.bg}, transparent); }

  .gw-tap { transition: transform 0.15s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.2s; }
  .gw-tap:hover { transform: translateY(-2px) scale(1.01); }
  .gw-tap:active { transform: scale(0.96); }

  /* GSAP-style card hover styles */
  .gw-card-hover {
    transition:
      transform 0.35s cubic-bezier(0.34,1.56,0.64,1),
      box-shadow 0.35s ease,
      border-color 0.3s ease;
    will-change: transform;
  }
  .gw-card-hover:hover {
    transform: translateY(-8px) scale(1.015);
    box-shadow: 0 28px 60px rgba(26,158,143,0.16), 0 8px 24px rgba(0,0,0,0.08) !important;
    border-color: rgba(26,158,143,0.25) !important;
  }

  /* Stat card hover with glow ring styles */
  .gw-stat-card {
    transition:
      transform 0.3s cubic-bezier(0.34,1.56,0.64,1),
      box-shadow 0.3s ease;
    will-change: transform;
  }
  .gw-stat-card:hover {
    transform: translateY(-6px) scale(1.03);
    box-shadow: 0 0 0 2px rgba(26,158,143,0.25), 0 20px 48px rgba(26,158,143,0.15) !important;
  }
  .gw-stat-card:hover .gw-stat-value {
    background: linear-gradient(135deg, #1A9E8F, #2BAD6A);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .gw-scroll-x { overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; padding-bottom: 4px; }
  .gw-scroll-x::-webkit-scrollbar { display: none; }

  /* Dark nav links */
  .gw-nav-link { position: relative; padding: 8px 0; color: rgba(255,255,255,0.65); font-size: 14px; font-weight: 500; transition: color 0.2s; background: none; border: none; }
  .gw-nav-link::after { content: ''; position: absolute; bottom: -2px; left: 0; right: 0; height: 2px; background: ${C.teal}; border-radius: 2px; transform: scaleX(0); transition: transform 0.25s cubic-bezier(0.34,1.56,0.64,1); }
  .gw-nav-link:hover::after, .gw-nav-link.active::after { transform: scaleX(1); }
  .gw-nav-link:hover, .gw-nav-link.active { color: #fff; }

  /* Buttons */
  .gw-btn-primary { display: inline-flex; align-items: center; gap: 8px; padding: 12px 24px; background: ${C.teal}; color: #fff; border-radius: 12px; font-weight: 600; font-size: 15px; transition: all 0.25s; box-shadow: 0 4px 14px rgba(26,158,143,0.35); border: 1.5px solid transparent; }
  .gw-btn-primary:hover { background: ${C.tealDark}; box-shadow: 0 8px 24px rgba(26,158,143,0.45); transform: translateY(-2px); }
  /* Nav ghost button (dark bg) */
  .gw-btn-ghost-dark { display: inline-flex; align-items: center; gap: 8px; padding: 8px 18px; border: 1.5px solid rgba(255,255,255,0.25); color: rgba(255,255,255,0.85); border-radius: 10px; font-weight: 600; font-size: 14px; transition: all 0.2s; }
  .gw-btn-ghost-dark:hover { border-color: rgba(255,255,255,0.5); background: rgba(255,255,255,0.08); color: #fff; transform: translateY(-1px); }
  .gw-btn-teal-dark { display: inline-flex; align-items: center; gap: 8px; padding: 8px 18px; background: ${C.teal}; color: #fff; border-radius: 10px; font-weight: 700; font-size: 14px; transition: all 0.2s; box-shadow: 0 3px 12px rgba(26,158,143,0.25); }
  .gw-btn-teal-dark:hover { background: ${C.tealDark}; color: #fff; box-shadow: 0 6px 20px rgba(26,158,143,0.4); transform: translateY(-1px); }
  /* Light outline (used on white bg) */
  .gw-btn-outline { display: inline-flex; align-items: center; gap: 8px; padding: 11px 24px; border: 1.5px solid ${C.teal}; color: ${C.teal}; border-radius: 12px; font-weight: 600; font-size: 15px; transition: all 0.2s; }
  .gw-btn-outline:hover { background: ${C.tealTint}; transform: translateY(-1px); }

  .gw-modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.65); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; backdrop-filter: blur(12px); animation: gw-fadeIn 0.2s ease-out; }
  .gw-modal { background: ${C.surface}; border: 1px solid ${C.border}; border-radius: 24px; padding: 32px; max-width: 440px; width: 100%; box-shadow: 0 40px 100px rgba(0,0,0,0.5); animation: gw-scaleIn 0.3s ease-out; position: relative; }

  .gw-shimmer { background: linear-gradient(90deg, #1A2030 25%, #222B3C 50%, #1A2030 75%); background-size: 600px 100%; animation: gw-shimmer 1.4s infinite linear; border-radius: 8px; }

  /* Tab transitions */
  .gw-tab-content { animation: gw-fadeUp 0.4s cubic-bezier(0.16,1,0.3,1) both; }

  /* Progress bars */
  .gw-progress-bar { height: 6px; background: ${C.tint}; border-radius: 999px; overflow: hidden; }
  .gw-progress-fill { height: 100%; border-radius: 999px; transition: width 0.9s cubic-bezier(0.4,0,0.2,1); }

  /* Responsive nav */
  @media (max-width: 768px) {
    .gw-desktop-only { display: none !important; }
    .gw-mobile-hamburger { display: flex !important; }
  }
  @media (min-width: 769px) {
    .gw-mobile-only { display: none !important; }
    .gw-mobile-hamburger { display: none !important; }
  }

  /* Scrollbar */
  .gw-scroll-area { 
    overflow-y: auto; 
    scrollbar-width: none;
    -ms-overflow-style: none;
  }
  .gw-scroll-area::-webkit-scrollbar { 
    display: none; 
  }

  /* Premium Global Scrollbar Styling */
  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }
  ::-webkit-scrollbar-track {
    background: ${C.bg};
  }
  ::-webkit-scrollbar-thumb {
    background: ${C.tint};
    border-radius: 99px;
    border: 2px solid ${C.bg};
  }
  ::-webkit-scrollbar-thumb:hover {
    background: ${C.teal};
  }
  html {
    scrollbar-width: thin;
    scrollbar-color: ${C.tint} ${C.bg};
  }

  /* Custom Range Slider Inputs */
  input[type="range"] {
    -webkit-appearance: none;
    appearance: none;
    background: transparent;
    cursor: pointer;
    outline: none;
  }
  input[type="range"]::-webkit-slider-runnable-track {
    background: ${C.tint};
    height: 6px;
    border-radius: 99px;
  }
  input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    margin-top: -5px;
    height: 16px;
    width: 16px;
    border-radius: 50%;
    transition: transform 0.15s ease, background-color 0.15s ease;
  }
  input[type="range"]::-webkit-slider-thumb:hover {
    transform: scale(1.3);
    background: #fff !important;
  }
  .gw-range-sleep::-webkit-slider-thumb { background: #6366f1; box-shadow: 0 0 10px rgba(99,102,241,0.6); }
  .gw-range-stress::-webkit-slider-thumb { background: ${C.coral}; box-shadow: 0 0 10px rgba(217,95,95,0.6); }
  .gw-range-water::-webkit-slider-thumb { background: ${C.teal}; box-shadow: 0 0 10px rgba(26,158,143,0.6); }

  /* Input */
  .gw-input { width: 100%; padding: 12px 16px; border: 1.5px solid ${C.border}; border-radius: 12px; font-size: 14px; font-family: 'Inter', sans-serif; outline: none; transition: border-color 0.2s, box-shadow 0.2s; background: ${C.tint}; color: ${C.dark}; }
  .gw-input:focus { border-color: ${C.teal}; box-shadow: 0 0 0 3px rgba(26,158,143,0.12); }
  .gw-input::placeholder { color: ${C.muted}; }

  /* Pills */
  .gw-pill-group { display: flex; background: ${C.tint}; border-radius: 12px; padding: 4px; gap: 2px; }
  .gw-pill { flex: 1; padding: 9px 0; border-radius: 9px; font-size: 13px; font-weight: 600; transition: all 0.2s; text-align: center; color: ${C.muted}; }
  .gw-pill.active { background: ${C.teal}; color: #fff; box-shadow: 0 2px 8px rgba(26,158,143,0.25); }
  .gw-pill:hover:not(.active) { color: ${C.body}; background: rgba(255,255,255,0.04); }

  /* Data rows */
  .gw-data-row { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid ${C.border}; }
  .gw-data-row:last-child { border-bottom: none; }
`;

// ─── GSAP Animations ─────────────────────────────────────────────────────────
const handleCardEnter = (e) => {
  gsap.to(e.currentTarget, {
    y: -8,
    scale: 1.015,
    borderColor: "rgba(26, 158, 143, 0.25)",
    boxShadow: "0 24px 50px rgba(26, 158, 143, 0.16), 0 8px 24px rgba(0,0,0,0.15)",
    duration: 0.3,
    ease: "power2.out"
  });
};

const handleCardLeave = (e) => {
  gsap.to(e.currentTarget, {
    y: 0,
    scale: 1,
    borderColor: C.border,
    boxShadow: "0 8px 30px rgba(0,0,0,0.2)",
    duration: 0.3,
    ease: "power2.out"
  });
};

const handleStatEnter = (e) => {
  gsap.to(e.currentTarget, {
    y: -4,
    scale: 1.03,
    borderColor: "rgba(26, 158, 143, 0.25)",
    boxShadow: "0 16px 36px rgba(26, 158, 143, 0.14)",
    duration: 0.3,
    ease: "power2.out"
  });
};

const handleStatLeave = (e) => {
  gsap.to(e.currentTarget, {
    y: 0,
    scale: 1,
    borderColor: C.border,
    boxShadow: "none",
    duration: 0.3,
    ease: "power2.out"
  });
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmtTime = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 60000;
  if (diff < 1) return "just now";
  if (diff < 60) return `${Math.floor(diff)}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  return `${Math.floor(diff / 1440)}d ago`;
};

const card = {
  background: C.surface,
  border: `1px solid ${C.border}`,
  borderRadius: 16,
  boxShadow: "0 8px 30px rgba(0,0,0,0.2)",
};

const label = {
  fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em",
  fontSize: 10, color: C.muted,
};

const PRODUCT_IMAGES = {
  facewash: "https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=400&auto=format&fit=crop&q=80",
  serum: "https://images.unsplash.com/photo-1627811015433-368c148f6c3c?q=80&w=400&auto=format&fit=crop",
  moisturizer: "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=400&auto=format&fit=crop&q=80",
  sunscreen: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=400&auto=format&fit=crop&q=80",
  toner: "https://images.unsplash.com/photo-1616750819511-37d402127263?w=400&auto=format&fit=crop&q=80",
  shampoo: "https://images.unsplash.com/photo-1701992678972-d5a053ad0fb0?w=400&auto=format&fit=crop&q=60",
  conditioner: "https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=400&auto=format&fit=crop&q=80",
  hair_oil: "https://images.unsplash.com/photo-1582598398842-0b6b963fe9cf?w=400&auto=format&fit=crop&q=80",
  supplement: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&auto=format&fit=crop&q=80",
  default: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400&auto=format&fit=crop&q=80",
};

const iconMap = { droplets: Droplets, zap: Zap, moon: Moon, wind: Wind, thermometer: Thermometer };
const dotColor = { teal: C.teal, amber: C.amber, coral: C.coral, green: C.green };
const scoreColor = (s) => s >= 75 ? C.green : s >= 50 ? C.amber : C.coral;

// ─── API Layer ────────────────────────────────────────────────────────────────
let _apiToken = null;
const setApiToken = (t) => { _apiToken = t; };
const getApiToken = () => _apiToken;

const authFetch = (url, opts = {}) => {
  const headers = { ...(opts.headers || {}) };
  if (_apiToken) headers["Authorization"] = `Bearer ${_apiToken}`;
  return fetch(url, { ...opts, headers });
};

const api = {
  login: async (email, password) => {
    const r = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || "Login failed"); }
    const data = await r.json();
    setApiToken(data.token);
    return data;
  },
  register: async (name, email, password) => {
    const r = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || "Registration failed"); }
    const data = await r.json();
    setApiToken(data.token);
    return data;
  },
  sync: async (appData) => {
    try {
      const r = await authFetch(`${BACKEND_URL}/api/auth/sync`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appData }),
      });
      return r.ok;
    } catch { return false; }
  },
  analyze: async (payload) => {
    const r = await fetch(`${BACKEND_URL}/api/analyze`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || "Analysis failed"); }
    return r.json();
  },
  nutritionInsights: async (nutritionLog) => {
    const r = await fetch(`${BACKEND_URL}/api/nutrition-insights`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nutritionLog }),
    });
    if (!r.ok) throw new Error("Nutrition analysis failed");
    return r.json();
  },
};

// ─── AppProvider ──────────────────────────────────────────────────────────────
function AppProvider({ children }) {
  const [data, setData] = useState(emptyData);
  const [tab, setTab] = useState("landing");
  const [isMounted, setIsMounted] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authToken, _setAuthToken] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [isOnboarded, setIsOnboarded] = useState(false);

  const setAuthToken = (t) => { _setAuthToken(t); setApiToken(t); };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setData({ ...emptyData, ...parsed, user: { ...emptyData.user, ...parsed?.user }, analysisResults: { ...emptyData.analysisResults, ...parsed?.analysisResults }, reports: { ...emptyData.reports, ...parsed?.reports }, dailyLog: { ...emptyData.dailyLog, ...parsed?.dailyLog } });
      }
      const token = localStorage.getItem(STORAGE_KEY + "_token");
      if (token) { const t = JSON.parse(token); setAuthToken(t); setIsAuthenticated(true); }
      const profile = localStorage.getItem(STORAGE_KEY + "_profile");
      if (profile) setUserProfile(JSON.parse(profile));
      const onboarded = localStorage.getItem(STORAGE_KEY + "_onboarded");
      if (onboarded) setIsOnboarded(JSON.parse(onboarded));
    } catch (e) { console.error(e); }
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      if (authToken) localStorage.setItem(STORAGE_KEY + "_token", JSON.stringify(authToken));
      else localStorage.removeItem(STORAGE_KEY + "_token");
      if (userProfile) localStorage.setItem(STORAGE_KEY + "_profile", JSON.stringify(userProfile));
      else localStorage.removeItem(STORAGE_KEY + "_profile");
      localStorage.setItem(STORAGE_KEY + "_onboarded", JSON.stringify(isOnboarded));
    } catch (e) { console.error(e); }
  }, [data, authToken, userProfile, isOnboarded, isMounted]);

  const update = (fn) => setData((d) => {
    const next = JSON.parse(JSON.stringify(d));
    fn(next);
    if (isAuthenticated && authToken) { api.sync(next); }
    return next;
  });

  const reset = () => {
    try {
      [STORAGE_KEY, STORAGE_KEY + "_token", STORAGE_KEY + "_profile", STORAGE_KEY + "_onboarded"]
        .forEach(k => localStorage.removeItem(k));
    } catch {}
    setData(emptyData); setIsAuthenticated(false); setAuthToken(null);
    setUserProfile(null); setIsOnboarded(false); setTab("landing");
  };

  const pushActivity = (icon, text) => update((d) => {
    d.activity.unshift({ icon, text, time: new Date().toISOString() });
    d.activity = d.activity.slice(0, 20);
    const today = new Date().toDateString();
    if (!d.logDays.includes(today)) d.logDays.push(today);
  });

  return (
    <AppCtx.Provider value={{ data, setData, update, tab, setTab, reset, pushActivity, isAuthenticated, setIsAuthenticated, authToken, setAuthToken, userProfile, setUserProfile, isOnboarded, setIsOnboarded }}>
      {children}
    </AppCtx.Provider>
  );
}

// ─── GlowRing ─────────────────────────────────────────────────────────────────
function GlowRing({ score = 0, size = 180 }) {
  const r = size * 0.389; const c = 2 * Math.PI * r;
  const [dash, setDash] = useState(c);
  useEffect(() => { const t = setTimeout(() => setDash(c - (c * score) / 100), 80); return () => clearTimeout(t); }, [score, c]);
  const cx = size / 2; const cy = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <defs>
        <linearGradient id={`ringGrad-${size}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={C.teal} />
          <stop offset="50%" stopColor={C.amber} />
          <stop offset="100%" stopColor={C.green} />
        </linearGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.tint} strokeWidth="10" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={`url(#ringGrad-${size})`} strokeWidth="10" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={dash} transform={`rotate(-90 ${cx} ${cy})`}
        style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)" }} />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={size * 0.19} fontWeight="700" fill={C.dark} fontFamily="Outfit, sans-serif">{score}</text>
      <text x={cx} y={cy + size * 0.14} textAnchor="middle" fontSize={size * 0.056} fill={C.muted} fontWeight="600" letterSpacing="1.5">GLOW SCORE</text>
    </svg>
  );
}

// ─── SuggestedProductsList ────────────────────────────────────────────────────
function SuggestedProductsList({ products }) {
  if (!products?.length) return null;
  const getImg = (p) => {
    const cat = (p.category || "").toLowerCase();
    return PRODUCT_IMAGES[cat] || PRODUCT_IMAGES[Object.keys(PRODUCT_IMAGES).find(k => cat.includes(k)) || ""] || PRODUCT_IMAGES.default;
  };
  return (
    <div style={{ marginTop: 24 }}>
      <div style={{ ...label, marginBottom: 14, display: "flex", alignItems: "center", gap: 6 }}>
        <Package size={13} color={C.teal} /><span>Personalized Recommendations</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
        {products.map((p, idx) => {
          const img = getImg(p);
          const isAmazon = p.store?.toLowerCase() === "amazon";
          const storeColor = isAmazon ? "#FF9900" : "#2874F0";
          return (
            <div key={idx} className="gw-card-hover" onMouseEnter={handleCardEnter} onMouseLeave={handleCardLeave} style={{ ...card, display: "flex", overflow: "hidden" }}>
              <div style={{ width: 100, flexShrink: 0, background: "#f8f8f6", overflow: "hidden" }}>
                <img src={img} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  onError={(e) => { e.currentTarget.src = PRODUCT_IMAGES.default; e.currentTarget.onerror = null; }} />
              </div>
              <div style={{ flex: 1, padding: "12px 14px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: C.teal }}>{p.category?.replace("_", " ")}</span>
                    <span style={{ fontSize: 9, fontWeight: 600, padding: "2px 6px", borderRadius: 4, color: storeColor, background: `${storeColor}15`, border: `1px solid ${storeColor}22` }}>{p.store}</span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.dark, marginBottom: 6, lineHeight: 1.3 }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: C.body, background: C.tealTint, padding: "5px 8px", borderRadius: 7, borderLeft: `2.5px solid ${C.teal}`, lineHeight: 1.4 }}>{p.whyItHelps}</div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: C.dark }}>{p.price || "—"}</span>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="gw-tap"
                    style={{ padding: "6px 12px", borderRadius: 8, background: storeColor, color: "#fff", fontSize: 11, fontWeight: 600, display: "flex", alignItems: "center", gap: 4, boxShadow: `0 2px 6px ${storeColor}30` }}>
                    Buy Now
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Auth Modal ───────────────────────────────────────────────────────────────
function AuthModal({ onClose }) {
  const { setIsAuthenticated, setAuthToken, setUserProfile, update, setIsOnboarded } = useApp();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    try {
      let result;
      if (mode === "login") {
        result = await api.login(email, password);
      } else {
        if (!name.trim()) { setErr("Please enter your name"); setLoading(false); return; }
        result = await api.register(name, email, password);
      }
      setAuthToken(result.token);
      setUserProfile(result.userProfile);
      setIsAuthenticated(true);
      setIsOnboarded(true);
      if (result.appData) {
        update((d) => { Object.assign(d, result.appData); });
      } else {
        update((d) => { d.user.name = result.userProfile.name; d.user.memberSince = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }); });
      }
      onClose();
    } catch (e) { setErr(e.message); }
    setLoading(false);
  };

  return (
    <div className="gw-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="gw-modal">
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, background: C.tealTint, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
            <Sparkles size={24} color={C.teal} />
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 700, color: C.dark, marginBottom: 4 }}>{mode === "login" ? "Welcome back" : "Join Glowtics"}</h2>
          <p style={{ fontSize: 14, color: C.muted }}>{mode === "login" ? "Sign in to sync your data across devices" : "Create your free account to get started"}</p>
        </div>

        <div className="gw-pill-group" style={{ marginBottom: 20 }}>
          <button className={`gw-pill ${mode === "login" ? "active" : ""}`} onClick={() => { setMode("login"); setErr(""); }}>Sign In</button>
          <button className={`gw-pill ${mode === "register" ? "active" : ""}`} onClick={() => { setMode("register"); setErr(""); }}>Sign Up</button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {mode === "register" && (
            <div style={{ position: "relative" }}>
              <User size={16} color={C.muted} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }} />
              <input className="gw-input" style={{ paddingLeft: 40 }} placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
          )}
          <div style={{ position: "relative" }}>
            <Mail size={16} color={C.muted} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }} />
            <input className="gw-input" style={{ paddingLeft: 40 }} type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div style={{ position: "relative" }}>
            <Lock size={16} color={C.muted} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }} />
            <input className="gw-input" style={{ paddingLeft: 40, paddingRight: 40 }} type={showPwd ? "text" : "password"} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="button" onClick={() => setShowPwd(!showPwd)} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: C.muted }}>
              {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {err && <div style={{ fontSize: 13, color: C.coral, background: C.coralTint, padding: "8px 12px", borderRadius: 8 }}>{err}</div>}

          <button type="submit" disabled={loading} className="gw-btn-primary gw-tap" style={{ width: "100%", justifyContent: "center", marginTop: 4, opacity: loading ? 0.7 : 1 }}>
            {loading ? <><div style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.4)", borderTopColor: "#fff", borderRadius: "50%", animation: "gw-spin 0.8s linear infinite" }} />&nbsp;Please wait...</> : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        <button onClick={onClose} style={{ position: "absolute", top: 16, right: 16, width: 32, height: 32, borderRadius: "50%", background: C.tint, display: "flex", alignItems: "center", justifyContent: "center", color: C.muted }}><X size={16} /></button>
      </div>
    </div>
  );
}

// ─── Top Nav ──────────────────────────────────────────────────────────────────
function TopNav({ onLoginClick }) {
  const { data, tab, setTab, isAuthenticated, reset, userProfile } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const tabs = [
    { id: "home", label: "Dashboard", icon: Home },
    { id: "analyze", label: "Analyze", icon: ScanLine },
    { id: "reports", label: "Reports", icon: BarChart2 },
    { id: "nutrition", label: "Nutrition", icon: Leaf },
    { id: "profile", label: "Profile", icon: UserCircle },
  ];

  const initials = (userProfile?.name || data.user?.name || "").split(" ").map((s) => s[0] || "").join("").slice(0, 2).toUpperCase();

  const navStyle = {
    position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
    background: scrolled ? "rgba(10, 13, 20, 0.95)" : "transparent",
    backdropFilter: scrolled ? "blur(20px) saturate(1.4)" : "none",
    WebkitBackdropFilter: scrolled ? "blur(20px) saturate(1.4)" : "none",
    borderBottom: `1px solid ${scrolled ? "rgba(255,255,255,0.08)" : "transparent"}`,
    transition: "all 0.3s ease",
    boxShadow: scrolled ? "0 8px 32px rgba(0,0,0,0.4)" : "none",
  };

  return (
    <nav style={navStyle}>
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 24px", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }} onClick={() => { setTab("landing"); }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: "linear-gradient(135deg, #1A9E8F, #2BAD6A)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Sparkles size={18} color="#fff" />
          </div>
          <span style={{ fontFamily: "Outfit, sans-serif", fontWeight: 800, fontSize: 20, color: "#fff", letterSpacing: "-0.04em" }}>
            Glow<span style={{ color: C.teal }}>tics</span>
          </span>
        </div>

        {/* Desktop Nav Links */}
        {isAuthenticated && tab !== "landing" && (
          <div className="gw-desktop-only" style={{ display: "flex", alignItems: "center", gap: 28 }}>
            {tabs.map((t) => (
              <button key={t.id} className={`gw-nav-link ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)} style={{ background: "none", border: "none", display: "flex", alignItems: "center", gap: 6 }}>
                <t.icon size={15} />{t.label}
              </button>
            ))}
          </div>
        )}

        {/* Right Side */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {isAuthenticated ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button className="gw-btn-ghost-dark gw-tap gw-desktop-only" onClick={() => { if (confirm("Sign out and clear all local data?")) reset(); }}>Sign Out</button>
              {tab === "landing" && (
                <button className="gw-btn-teal-dark gw-tap gw-desktop-only" onClick={() => setTab("home")}>Go to Dashboard</button>
              )}
              {/* Mobile Hamburger */}
              <button className="gw-mobile-hamburger" onClick={() => setMenuOpen(!menuOpen)} style={{ display: "none", width: 40, height: 40, borderRadius: 10, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" }}>
                {menuOpen ? <X size={20} color="#fff" /> : <Menu size={20} color="#fff" />}
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button className="gw-btn-ghost-dark gw-tap" onClick={onLoginClick}>Sign In</button>
              <button className="gw-btn-teal-dark gw-tap" onClick={onLoginClick}>Get Started</button>
              <button className="gw-mobile-hamburger" onClick={() => setMenuOpen(!menuOpen)} style={{ display: "none", width: 40, height: 40, borderRadius: 10, background: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center", border: "1px solid rgba(255,255,255,0.1)" }}>
                <Menu size={20} color="#fff" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div style={{ background: "rgba(10,14,18,0.97)", borderTop: "1px solid rgba(255,255,255,0.08)", padding: "12px 24px 20px" }}>
          {isAuthenticated ? (
            <>
              {tab !== "landing" ? (
                tabs.map((t) => (
                  <button key={t.id} onClick={() => { setTab(t.id); setMenuOpen(false); }}
                    style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "12px 0", fontSize: 15, fontWeight: 500, color: tab === t.id ? C.teal : "rgba(255,255,255,0.7)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                    <t.icon size={18} />{t.label}
                  </button>
                ))
              ) : (
                <button className="gw-btn-teal-dark gw-tap" onClick={() => { setTab("home"); setMenuOpen(false); }} style={{ width: "100%", justifyContent: "center", marginBottom: 12 }}>
                  Go to Dashboard
                </button>
              )}
              <button onClick={() => { reset(); setMenuOpen(false); }} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 0", fontSize: 15, color: C.coral }}>
                <LogOut size={18} />Logout
              </button>
            </>
          ) : (
            <button className="gw-btn-teal-dark gw-tap" onClick={() => { onLoginClick(); setMenuOpen(false); }} style={{ width: "100%", justifyContent: "center", marginTop: 8 }}>
              Get Started Free
            </button>
          )}
        </div>
      )}
    </nav>
  );
}

const TESTIMONIALS = [
  { name: "Aarav Mehta", role: "Delhi", text: "Glowtics completely transformed my skincare routine. The AI analysis is incredibly accurate!", score: 92 },
  { name: "Ananya Sharma", role: "Mumbai", text: "I love the personalized recommendations. The interface is gorgeous and easy to use.", score: 88 },
  { name: "Rohan Gupta", role: "Bangalore", text: "The nutrition integration is a game changer. Highly recommend it to everyone!", score: 85 },
  { name: "Priya Nair", role: "Chennai", text: "Finally an AI coach that actually understands Indian skin types and weather conditions.", score: 90 },
  { name: "Vikram Malhotra", role: "Hyderabad", text: "The blood report analysis identified vitamin deficiencies that were causing my hair fall.", score: 94 },
  { name: "Sneha Reddy", role: "Pune", text: "The product recommendations are spot on. It saved me hours of researching skincare ingredients.", score: 89 }
];

// ─── LANDING PAGE ─────────────────────────────────────────────────────────────
function LandingPage({ onGetStarted }) {
  useEffect(() => {
    // Hero Entrance Animations
    gsap.fromTo(".gsap-hero-badge", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" });
    gsap.fromTo(".gsap-hero-title", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.15, ease: "power3.out" });
    gsap.fromTo(".gsap-hero-desc", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.3, ease: "power3.out" });
    gsap.fromTo(".gsap-hero-cta", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.45, ease: "power3.out" });
    gsap.fromTo(".gsap-hero-visual", { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 1, delay: 0.3, ease: "back.out(1.5)" });
  }, []);

  return (
    <div style={{ paddingTop: 0, background: C.bg, color: C.body }}>
      {/* Hero — 100vh */}
      <section style={{ background: "linear-gradient(135deg, #0E1117 0%, #0A1A28 40%, #0D2B2A 100%)", height: "100vh", display: "flex", alignItems: "center", position: "relative", overflow: "hidden", paddingTop: 64, boxSizing: "border-box" }}>
        {/* Background orbs */}
        <div className="gw-float" style={{ position: "absolute", top: "10%", left: "5%", width: 420, height: 420, borderRadius: "50%", background: "radial-gradient(circle, rgba(26,158,143,0.2) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div className="gw-float2" style={{ position: "absolute", bottom: "5%", right: "6%", width: 360, height: 360, borderRadius: "50%", background: "radial-gradient(circle, rgba(212,134,11,0.16) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div className="gw-float" style={{ position: "absolute", top: "35%", right: "12%", width: 220, height: 220, borderRadius: "50%", background: "radial-gradient(circle, rgba(43,173,106,0.14) 0%, transparent 70%)", pointerEvents: "none", animationDelay: "3s" }} />
        {/* Fine grid overlay */}
        <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)", backgroundSize: "60px 60px", pointerEvents: "none" }} />

        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 24px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 60, alignItems: "center", width: "100%" }}>
          <div className="gsap-hero-left">
            <div className="gsap-hero-badge" style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(26,158,143,0.15)", border: "1px solid rgba(26,158,143,0.35)", borderRadius: 999, padding: "6px 16px", marginBottom: 24 }}>
              <Sparkles size={14} color={C.teal} />
              <span style={{ fontSize: 13, fontWeight: 600, color: C.teal }}>Powered by Google Gemini AI</span>
            </div>
            <h1 className="gsap-hero-title" style={{ fontFamily: "Outfit, sans-serif", fontSize: "clamp(42px, 5vw, 76px)", fontWeight: 900, color: "#fff", lineHeight: 1.03, letterSpacing: "-0.04em", marginBottom: 20 }}>
              Your Personal<br />
              <span style={{ background: "linear-gradient(90deg, #1A9E8F 0%, #2BAD6A 50%, #D4860B 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>AI Skin Coach</span>
            </h1>
            <p className="gsap-hero-desc" style={{ fontSize: 18, color: "rgba(255,255,255,0.6)", lineHeight: 1.75, marginBottom: 36, maxWidth: 480 }}>
              Upload a photo or blood report. Our AI analyzes your skin, hair and nutrition — delivering your personalized Glow Score and care routine in seconds.
            </p>
            <div className="gsap-hero-cta" style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
              <button className="gw-btn-teal-dark gw-tap" onClick={onGetStarted} style={{ fontSize: 16, padding: "14px 28px", borderRadius: 14 }}>
                Start Free Analysis <ArrowRight size={18} />
              </button>
              <a href="#how-it-works" className="gw-btn-ghost-dark gw-tap" style={{ fontSize: 16, padding: "14px 28px", borderRadius: 14 }}>
                How It Works
              </a>
            </div>
            <div style={{ display: "flex", gap: 32, marginTop: 44 }}>
              {[["50K+", "Scans Done"], ["4.9★", "User Rating"], ["3s", "Analysis Time"]].map(([v, l]) => (
                <div key={l}>
                  <div style={{ fontFamily: "Outfit, sans-serif", fontSize: 26, fontWeight: 800, color: "#fff" }}>{v}</div>
                  <div style={{ fontSize: 13, color: "rgba(255,255,255,0.45)", marginTop: 2 }}>{l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Hero Visual */}
          <div className="gsap-hero-visual" style={{ display: "flex", justifyContent: "center", alignItems: "center" }}>
            <div style={{ position: "relative", width: 360, height: 360 }}>
              <div style={{ position: "absolute", inset: -30, borderRadius: "50%", background: "radial-gradient(circle, rgba(26,158,143,0.22) 0%, transparent 70%)" }} />
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
                <GlowRing score={82} size={230} />
              </div>
              {[
                { label: "Skin Score", value: 88, color: C.teal, pos: { top: 8, left: -30 }, delay: "0s" },
                { label: "Hair Score", value: 76, color: C.amber, pos: { bottom: 28, left: -40 }, delay: "1.5s" },
                { label: "Nutrition", value: 84, color: C.green, pos: { top: 16, right: -20 }, delay: "0.8s" },
              ].map((m) => (
                <div key={m.label} className="gw-float" style={{ position: "absolute", ...m.pos, background: "rgba(255,255,255,0.08)", backdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 14, padding: "10px 16px", textAlign: "center", animationDelay: m.delay }}>
                  <div style={{ fontFamily: "Outfit, sans-serif", fontSize: 22, fontWeight: 800, color: m.color }}>{m.value}</div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.55)" }}>{m.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom fade to body bg */}
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 80, background: `linear-gradient(transparent, ${C.bg})` }} />
      </section>

      {/* Features */}
      <section style={{ padding: "80px 24px", background: C.bg }}>
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: C.teal, textTransform: "uppercase", letterSpacing: "0.1em" }}>What We Offer</span>
            <h2 style={{ fontFamily: "Outfit, sans-serif", fontSize: "clamp(32px, 4vw, 52px)", fontWeight: 800, color: C.dark, marginTop: 8 }}>Everything Your Skin Needs</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 24 }}>
            {[
              { icon: ScanLine, color: C.teal, bg: C.tealTint, title: "AI Skin & Hair Scan", desc: "Upload a photo of your face or scalp. Our Gemini AI analyzes texture, tone, concerns and gives personalized advice." },
              { icon: FileText, color: "#6366f1", bg: "rgba(99, 102, 241, 0.12)", title: "Blood Report Analysis", desc: "Upload your lab results — CBC, vitamins, thyroid — and get skin & nutrition insights directly from your biomarkers." },
              { icon: Apple, color: C.green, bg: C.greenTint, title: "Nutrition Tracking", desc: "Log your meals and get AI-powered macro analysis, food recommendations and personalized nutrition insights." },
              { icon: BarChart2, color: C.amber, bg: C.amberTint, title: "Progress Reports", desc: "Track your Glow Score over time. See triggers, nutrient trends and improvements with beautiful visualizations." },
              { icon: Package, color: C.coral, bg: C.coralTint, title: "Product Recommendations", desc: "Get curated skincare and haircare products matched to your specific concerns, available on Amazon and Flipkart." },
              { icon: Brain, color: "#8b5cf6", bg: "rgba(139, 92, 246, 0.12)", title: "Personalized Routines", desc: "Morning and evening care routines tailored to your skin type, concerns, and the products you already own." },
              { icon: Shield, color: "#06b6d4", bg: "rgba(6, 182, 212, 0.12)", title: "AI Ingredient Scanner", desc: "Scan ingredient lists of any cosmetic product. Instantly detect pore-clogging comedogenic agents, allergens, and active safety levels." },
              { icon: Flame, color: "#f97316", bg: "rgba(249, 115, 22, 0.12)", title: "Daily Habit Tracking", desc: "Stay consistent with daily hydration logs, sleep tracking, and skincare routine checklists to build healthy long-term habits." },
            ].map((f, i) => (
              <div key={f.title} className="gw-card-hover" onMouseEnter={handleCardEnter} onMouseLeave={handleCardLeave} style={{ ...card, padding: 28 }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: f.bg, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
                  <f.icon size={22} color={f.color} />
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 700, color: C.dark, marginBottom: 8 }}>{f.title}</h3>
                <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.65 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" style={{ padding: "80px 24px", background: C.tint }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: C.teal, textTransform: "uppercase", letterSpacing: "0.1em" }}>Simple Process</span>
            <h2 style={{ fontFamily: "Outfit, sans-serif", fontSize: "clamp(32px, 4vw, 52px)", fontWeight: 800, color: C.dark, marginTop: 8 }}>How It Works</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 32, position: "relative" }}>
            {/* Connecting line */}
            <div style={{ position: "absolute", top: 48, left: "17%", right: "17%", height: 2, background: `linear-gradient(90deg, ${C.teal}, ${C.amber}, ${C.green})`, zIndex: 0 }} />
            {[
              { step: "01", icon: Upload, title: "Upload Your Photo", desc: "Take or upload a clear photo of your face, scalp, or blood report document." },
              { step: "02", icon: Brain, title: "AI Analyzes", desc: "Gemini AI performs deep analysis of your skin, hair patterns, and biomarkers." },
              { step: "03", icon: Sparkles, title: "Get Your Plan", desc: "Receive your Glow Score, routines, product picks, and nutrition advice." },
            ].map((s, i) => (
              <div key={s.step} style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", position: "relative", zIndex: 1 }}>
                <div style={{ width: 80, height: 80, borderRadius: "50%", background: [C.tealTint, C.amberTint, C.greenTint][i], border: `3px solid ${[C.teal, C.amber, C.green][i]}`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
                  <s.icon size={32} color={[C.teal, C.amber, C.green][i]} />
                </div>
                <div style={{ fontFamily: "Outfit, sans-serif", fontSize: 13, fontWeight: 800, color: [C.teal, C.amber, C.green][i], marginBottom: 6, letterSpacing: "0.1em" }}>STEP {s.step}</div>
                <h3 style={{ fontSize: 18, fontWeight: 700, color: C.dark, marginBottom: 8 }}>{s.title}</h3>
                <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.65, maxWidth: 220 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Score Showcase */}
      <section style={{ padding: "80px 24px", background: C.bg }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 60, alignItems: "center" }}>
          <div>
            <span style={{ fontSize: 13, fontWeight: 700, color: C.teal, textTransform: "uppercase", letterSpacing: "0.1em" }}>Your Glow Score</span>
            <h2 style={{ fontFamily: "Outfit, sans-serif", fontSize: "clamp(28px, 4vw, 48px)", fontWeight: 800, color: C.dark, marginTop: 8, marginBottom: 16 }}>
              One Number That Tells Your Skin Story
            </h2>
            <p style={{ fontSize: 16, color: C.muted, lineHeight: 1.7, marginBottom: 28 }}>
              Your Glow Score combines skin health, hair condition, and nutrition into a single, actionable metric. Track it over time to see your progress.
            </p>
            {[["Skin Score", "Measures hydration, texture, clarity and overall skin health", C.teal], ["Hair Score", "Evaluates scalp health, hair strength, and follicle vitality", C.amber], ["Nutrition Score", "Based on your diet, supplements, and blood biomarker levels", C.green]].map(([t, d, c]) => (
              <div key={t} style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: c, marginTop: 6, flexShrink: 0 }} />
                <div><div style={{ fontSize: 14, fontWeight: 600, color: C.dark }}>{t}</div><div style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>{d}</div></div>
              </div>
            ))}
            <button className="gw-btn-teal-dark gw-tap" onClick={onGetStarted} style={{ marginTop: 24, padding: "12px 24px" }}>
              Get Started <ArrowRight size={16} />
            </button>
          </div>
          {/* Right column: Glow Score Ring Visual */}
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center" }}>
            <div style={{ position: "relative", width: 280, height: 280, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ position: "absolute", inset: -20, borderRadius: "50%", background: "radial-gradient(circle, rgba(26,158,143,0.15) 0%, transparent 70%)" }} />
              <GlowRing score={85} size={200} />
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials — Marquee */}
      <section style={{ padding: "80px 0", background: C.darkBg, overflow: "hidden" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 24px", marginBottom: 44, textAlign: "center" }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: C.teal, textTransform: "uppercase", letterSpacing: "0.1em" }}>User Reviews</span>
          <h2 style={{ fontFamily: "Outfit, sans-serif", fontSize: "clamp(32px, 4vw, 52px)", fontWeight: 800, color: "#fff", marginTop: 8 }}>What Our Users Say</h2>
        </div>
        <div className="gw-marquee-wrap">
          <div className="gw-marquee-track">
            {[...TESTIMONIALS, ...TESTIMONIALS].map((t, idx) => (
              <div key={idx} className="gw-card-hover" onMouseEnter={handleCardEnter} onMouseLeave={handleCardLeave} style={{ width: 340, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: 24, margin: "0 12px", flexShrink: 0, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div>
                  <div style={{ display: "flex", gap: 2, marginBottom: 14 }}>
                    {[...Array(5)].map((_, j) => <Star key={j} size={14} fill={C.amber} color={C.amber} />)}
                  </div>
                  <p style={{ fontSize: 14, color: "rgba(255,255,255,0.75)", lineHeight: 1.7, marginBottom: 18 }}>"{t.text}"</p>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: "50%", background: C.tealTint, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, color: C.teal }}>{t.name[0]}</div>
                    <div style={{ textAlign: "left" }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: "#fff" }}>{t.name}</div>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>{t.role}</div>
                    </div>
                  </div>
                  <div style={{ background: "rgba(26,158,143,0.15)", border: `1px solid ${C.teal}33`, borderRadius: 8, padding: "4px 10px", fontSize: 13, fontWeight: 700, color: C.teal }}>
                    Glow {t.score}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section style={{ padding: "80px 24px", background: "linear-gradient(135deg, #1A9E8F 0%, #0D7A6F 60%, #2BAD6A 100%)" }}>
        <div style={{ maxWidth: 700, margin: "0 auto", textAlign: "center" }}>
          <h2 style={{ fontFamily: "Outfit, sans-serif", fontSize: "clamp(28px, 4vw, 48px)", fontWeight: 800, color: "#fff", marginBottom: 14 }}>Ready to Unlock Your Glow?</h2>
          <p style={{ fontSize: 17, color: "rgba(255,255,255,0.8)", marginBottom: 32 }}>Join thousands getting personalized AI skin insights — completely free.</p>
          <button onClick={onGetStarted} className="gw-tap" style={{ background: "#fff", color: C.teal, fontSize: 16, fontWeight: 700, padding: "14px 36px", borderRadius: 14, boxShadow: "0 8px 24px rgba(0,0,0,0.15)", display: "inline-flex", alignItems: "center", gap: 8 }}>
            Start Free Analysis <ArrowRight size={18} />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ background: C.darkBg, padding: "48px 24px 24px" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 40, marginBottom: 48 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                <div style={{ width: 30, height: 30, borderRadius: 8, background: "linear-gradient(135deg, #1A9E8F, #2BAD6A)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Sparkles size={14} color="#fff" />
                </div>
                <span style={{ fontFamily: "Outfit, sans-serif", fontWeight: 800, fontSize: 18, color: "#fff", letterSpacing: "-0.04em" }}>Glow<span style={{ color: C.teal }}>tics</span></span>
              </div>
              <p style={{ fontSize: 14, color: "rgba(255,255,255,0.45)", lineHeight: 1.7, maxWidth: 260 }}>AI-powered skin, hair & nutrition analysis. Your personal beauty coach, available 24/7.</p>
              <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                {[Instagram, Twitter, Youtube, Facebook].map((Icon, i) => (
                  <div key={i} style={{ width: 34, height: 34, borderRadius: 8, background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                    <Icon size={15} color="rgba(255,255,255,0.5)" />
                  </div>
                ))}
              </div>
            </div>
            {[
              { title: "Product", links: ["Dashboard", "Analyze", "Reports", "Nutrition", "Profile"] },
              { title: "Analysis", links: ["Skin Analysis", "Hair Analysis", "Blood Report", "Nutrition AI", "Glow Score"] },
              { title: "Company", links: ["About Us", "Blog", "Careers", "Privacy Policy", "Terms of Service"] },
            ].map((col) => (
              <div key={col.title}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.8)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 14 }}>{col.title}</div>
                {col.links.map((l) => <div key={l} style={{ fontSize: 14, color: "rgba(255,255,255,0.4)", marginBottom: 8, cursor: "pointer" }}>{l}</div>)}
              </div>
            ))}
          </div>
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 20, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <span style={{ fontSize: 13, color: "rgba(255,255,255,0.3)" }}>© 2026 Glowtics. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ─── HOME TAB ─────────────────────────────────────────────────────────────────
function HomeTab() {
  const { data, setTab, userProfile } = useApp();
  const sa = data.analysisResults.skinAnalysis || data.analysisResults.hairAnalysis;
  const hasSkin = !!data.analysisResults.skinAnalysis;
  const hasHair = !!data.analysisResults.hairAnalysis;
  const greeting = (() => { const h = new Date().getHours(); if (h < 12) return "Good morning"; if (h < 18) return "Good afternoon"; return "Good evening"; })();
  const displayName = userProfile?.name || data.user?.name || "there";

  const displayInsights = (() => {
    if (sa && Array.isArray(sa.insights)) {
      const list = [...sa.insights];
      while (list.length < 4) list.push({ icon: "wind", title: "Skin Barrier", value: "Optimal", colorDot: "green" });
      return list.slice(0, 4);
    }
    return [
      { icon: "droplets", title: "Hydration", value: "—", colorDot: "teal" },
      { icon: "moon", title: "Sleep Quality", value: "—", colorDot: "amber" },
      { icon: "zap", title: "Stress Level", value: "—", colorDot: "coral" },
      { icon: "thermometer", title: "Skin Barrier", value: "—", colorDot: "green" },
    ];
  })();

  return (
    <div className="gw-tab-content" style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px 60px" }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: "clamp(22px, 3vw, 32px)", fontWeight: 800, color: C.dark }}>{greeting}, {displayName} 👋</h1>
        <p style={{ fontSize: 15, color: C.muted, marginTop: 4 }}>{sa ? sa.dailySummary : "Complete your first AI scan to unlock your personalized Glow Score"}</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 24, marginBottom: 28 }}>
        {/* Glow Score Card */}
        <div style={{ ...card, padding: 32, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 280, background: `linear-gradient(135deg, ${C.surface}, ${C.tint})` }}>
          {sa ? (
            <>
              <GlowRing score={sa.glowScore} size={180} />
              <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap", justifyContent: "center" }}>
                {[["Skin", hasSkin ? data.analysisResults.skinAnalysis.skinScore : "—", C.teal], ["Hair", hasHair ? data.analysisResults.hairAnalysis.hairScore : "—", C.amber], ["Nutrition", sa.nutritionScore, C.green]].map(([n, v, c]) => (
                  <div key={n} style={{ padding: "5px 12px", borderRadius: 999, background: C.tint, fontSize: 12, color: C.body, display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: c }} />{n} {v}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div style={{ width: 64, height: 64, borderRadius: 20, background: C.tealTint, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
                <ScanLine size={28} color={C.teal} />
              </div>
              <h3 style={{ fontSize: 17, fontWeight: 700, color: C.dark, marginBottom: 8, textAlign: "center" }}>Unleash Your Glow</h3>
              <p style={{ fontSize: 13, color: C.muted, textAlign: "center", marginBottom: 20, maxWidth: 200 }}>Run your first AI scan to unlock your personalized Glow Score</p>
              <button className="gw-btn-primary gw-tap" onClick={() => setTab("analyze")} style={{ fontSize: 14, padding: "10px 20px" }}>Start AI Scan</button>
            </>
          )}
        </div>

        {/* Stats Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr", gap: 16 }}>
          {displayInsights.map((ins, i) => {
            const Ic = iconMap[ins.icon] || Droplets;
            return (
              <div key={i} className="gw-fadeup gw-card-hover" onMouseEnter={handleStatEnter} onMouseLeave={handleStatLeave} style={{ ...card, padding: 20, animationDelay: `${i * 0.06}s` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: C.tint, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Ic size={18} color={C.body} />
                  </div>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: dotColor[ins.colorDot] || C.teal, marginTop: 4 }} />
                </div>
                <div style={{ fontFamily: "Outfit, sans-serif", fontSize: 26, fontWeight: 800, color: C.dark, lineHeight: 1 }}>{ins.value}</div>
                <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>{ins.title}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Routine Reminder */}
        <div style={{ background: C.tealTint, borderLeft: `4px solid ${C.teal}`, borderRadius: 14, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ ...label, color: C.teal, marginBottom: 6 }}>Routine Reminder</div>
              <div style={{ fontSize: 14, color: C.body, maxWidth: 300, lineHeight: 1.6 }}>{sa ? sa.routineReminder : "Complete your scan to get a personalized routine reminder"}</div>
            </div>
            <button className="gw-btn-primary gw-tap" onClick={() => setTab("analyze")} style={{ fontSize: 12, padding: "8px 14px", whiteSpace: "nowrap" }}>Analyze →</button>
          </div>
          {sa?.dailyTip && <div style={{ marginTop: 12, fontSize: 12, color: C.tealDark, display: "flex", alignItems: "flex-start", gap: 6 }}><Lightbulb size={14} style={{ flexShrink: 0, marginTop: 1 }} />{sa.dailyTip}</div>}
        </div>

        {/* Recent Activity */}
        <div style={{ ...card, padding: 20 }}>
          <div style={{ ...label, marginBottom: 12 }}>Recent Activity</div>
          {data.activity.slice(0, 4).length === 0 ? (
            <div style={{ fontSize: 13, color: C.muted, textAlign: "center", padding: "16px 0" }}>No activity yet — start by running your first scan!</div>
          ) : (
            data.activity.slice(0, 4).map((a, i) => {
              const Ic = iconMap[a.icon] || Activity;
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: i < 3 ? `1px solid ${C.border}` : "none" }}>
                  <div style={{ width: 32, height: 32, borderRadius: 9, background: C.tealTint, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Ic size={14} color={C.teal} /></div>
                  <div style={{ flex: 1, fontSize: 13, color: C.body }}>{a.text}</div>
                  <div style={{ fontSize: 11, color: C.muted, whiteSpace: "nowrap" }}>{fmtTime(a.time)}</div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Question Block ───────────────────────────────────────────────────────────
const skinQs = [
  { q: "How does your skin feel by midday?", a: ["Oily", "Dry", "Combination", "Normal", "Sensitive"] },
  { q: "How often do you experience breakouts?", a: ["Rarely", "Sometimes", "Often", "Always"] },
  { q: "Do you notice redness or irritation?", a: ["Never", "Occasionally", "Frequently"] },
  { q: "How would you describe your skin texture?", a: ["Smooth", "Rough", "Uneven", "Bumpy"] },
  { q: "What is your primary skin concern?", a: ["Acne", "Open Pores", "Pigmentation", "Dark Circles", "Blackheads", "Whiteheads", "Dullness"], multiSelect: true },
];
const hairQs = [
  { q: "How does your scalp feel?", a: ["Oily", "Dry", "Balanced", "Itchy"] },
  { q: "How often does hair fall noticeably?", a: ["Rarely", "Sometimes", "Often", "Daily"] },
  { q: "What is your hair texture?", a: ["Fine", "Medium", "Thick", "Coarse"] },
  { q: "How frequently do you wash your hair?", a: ["Daily", "Every 2–3 days", "Weekly", "Less often"] },
  { q: "What is your primary hair concern?", a: ["Hair fall", "Dandruff", "Dryness", "Oiliness", "Frizz"] },
];

function QuestionBlock({ qs, answers, setAnswers }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {qs.map((qq, i) => {
        const isAnswered = answers[i] !== null && (!Array.isArray(answers[i]) || answers[i].length > 0);
        return (
          <div key={i} style={{ ...card, padding: 18, border: isAnswered ? `1px solid ${C.teal}40` : `1px solid ${C.border}`, background: C.surface }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: C.dark }}>{qq.q}</div>
              {!isAnswered && <span style={{ fontSize: 10, fontWeight: 600, color: C.coral, background: C.coralTint, padding: "2px 8px", borderRadius: 4 }}>Required</span>}
              {isAnswered && <CheckCircle size={16} color={C.teal} />}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {qq.a.map((opt) => {
                const isMulti = qq.multiSelect;
                const curr = answers[i];
                const sel = isMulti ? Array.isArray(curr) && curr.includes(opt) : curr === opt;
                const handleClick = () => {
                  const n = [...answers];
                  if (isMulti) {
                    const arr = Array.isArray(curr) ? [...curr] : [];
                    if (arr.includes(opt)) { const f = arr.filter((x) => x !== opt); n[i] = f.length > 0 ? f : null; }
                    else { arr.push(opt); n[i] = arr; }
                  } else { n[i] = opt; }
                  setAnswers(n);
                };
                return (
                  <button key={opt} onClick={handleClick} className="gw-tap"
                    style={{ padding: "8px 16px", borderRadius: 999, fontSize: 13, fontWeight: 500, background: sel ? C.teal : C.tint, color: sel ? "#fff" : C.body, border: sel ? `1px solid ${C.teal}` : "1px solid transparent", transition: "all 0.15s" }}>
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Upload Zone ──────────────────────────────────────────────────────────────
function UploadZone({ icon: Icon, title, image, onPick, onClear, accept = "image/*", showCamera = false, onError }) {
  const fileRef = useRef(null);
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [camErr, setCamErr] = useState(null);

  useEffect(() => () => { stream?.getTracks().forEach(t => t.stop()); }, [stream]);

  const startCamera = async (e) => {
    e.stopPropagation(); setCamErr(null); setCameraActive(true);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 } } });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch { setCamErr("Camera access denied."); setCameraActive(false); }
  };

  const stopCamera = (e) => {
    e?.stopPropagation();
    stream?.getTracks().forEach(t => t.stop());
    setStream(null); setCameraActive(false);
  };

  const capturePhoto = (e) => {
    e.stopPropagation();
    if (videoRef.current && stream) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      canvas.getContext("2d")?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      onPick(canvas.toDataURL("image/jpeg", 0.9));
      stopCamera();
    }
  };

  const isPdf = image?.startsWith("data:application/pdf");

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ ...label }}>{title}</span>
        {image ? (
          <button onClick={(e) => { e.stopPropagation(); onClear(); }} style={{ fontSize: 12, color: C.coral, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}><X size={12} />Clear</button>
        ) : (
          <span style={{ fontSize: 10, fontWeight: 600, color: C.coral, background: C.coralTint, padding: "2px 8px", borderRadius: 4 }}>Required</span>
        )}
      </div>
      <input ref={fileRef} type="file" accept={accept} hidden onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) {
          const isImg = file.type.startsWith("image/");
          const isPdf = file.type === "application/pdf";
          const allowed = accept.includes("pdf") ? (isImg || isPdf) : isImg;
          if (!allowed) {
            if (onError) {
              onError(accept.includes("pdf") ? "Invalid file format. Please upload a valid image or PDF report." : "Invalid file format. Please upload a valid image file.");
            }
            return;
          }
          const r = new FileReader();
          r.onload = () => onPick(r.result);
          r.readAsDataURL(file);
        }
      }} />
      {cameraActive ? (
        <div style={{ borderRadius: 16, overflow: "hidden", border: `2px solid ${C.teal}`, background: "#000", position: "relative" }}>
          <video ref={videoRef} autoPlay playsInline muted style={{ width: "100%", display: "block", maxHeight: 280, objectFit: "cover" }} />
          <div style={{ position: "absolute", bottom: 12, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 10 }}>
            <button onClick={capturePhoto} style={{ padding: "8px 20px", borderRadius: 20, background: C.teal, color: "#fff", fontWeight: 600, fontSize: 13 }} className="gw-tap">Capture</button>
            <button onClick={stopCamera} style={{ padding: "8px 20px", borderRadius: 20, background: C.tint, color: "#fff", fontWeight: 600, fontSize: 13 }} className="gw-tap">Cancel</button>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <button onClick={() => fileRef.current?.click()} style={{ width: "100%", minHeight: 140, borderRadius: 16, border: image ? `2px dashed ${C.teal}` : `2px dashed rgba(217,95,95,0.3)`, background: image ? C.surface : "rgba(217,95,95,0.01)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, overflow: "hidden", cursor: "pointer", transition: "all 0.2s", position: "relative" }}
            onMouseOver={(e) => { if (!image) e.currentTarget.style.borderColor = C.teal; }}
            onMouseOut={(e) => { if (!image) e.currentTarget.style.borderColor = "rgba(217,95,95,0.3)"; }}>
            {image ? (
              isPdf ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  <FileText size={36} color={C.green} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: C.green }}>PDF Report Uploaded ✓</span>
                </div>
              ) : (
                <img src={image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }} />
              )
            ) : (
              <>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: C.tealTint, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon size={22} color={C.teal} /></div>
                <span style={{ fontSize: 13, color: C.muted, fontWeight: 500 }}>Click to upload file</span>
                <span style={{ fontSize: 11, color: C.muted }}>PNG, JPG, or PDF supported</span>
              </>
            )}
          </button>
          {!image && showCamera && (
            <button onClick={startCamera} style={{ width: "100%", padding: "10px", borderRadius: 12, border: `1px solid ${C.teal}`, background: C.tealTint, color: C.teal, fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <Camera size={14} />Open Live Camera
            </button>
          )}
          {camErr && <div style={{ fontSize: 12, color: C.coral }}>{camErr}</div>}
        </div>
      )}
    </div>
  );
}

// ─── ReportDetailView ─────────────────────────────────────────────────────────
function ReportDetailView({ result, onSave, isAlreadySaved, hideSaveButton = false, onClose }) {
  if (!result) return null;
  const nutrientKeys = ["vitaminC", "zinc", "omega3", "iron", "biotin"];
  const nutrientLabels = { vitaminC: "Vitamin C", zinc: "Zinc", omega3: "Omega-3", iron: "Iron", biotin: "Biotin" };
  const adviceSections = [
    { icon: Droplets, key: "skinAdvice", accent: C.teal, bg: C.tealTint, label: "Skin & Hair" },
    { icon: Apple, key: "nutritionAdvice", accent: C.green, bg: C.greenTint, label: "Nutrition" },
    { icon: Activity, key: "lifestyleAdvice", accent: C.amber, bg: C.amberTint, label: "Lifestyle" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: C.dark }}>Your Results</h2>
          <p style={{ fontSize: 14, color: C.muted, marginTop: 4 }}>{result.dailySummary}</p>
        </div>
        {onClose && <button onClick={onClose} style={{ padding: "8px 16px", borderRadius: 10, border: `1px solid ${C.border}`, fontSize: 13, color: C.body }}>← New Scan</button>}
      </div>

      {/* Score Row */}
      <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 24, ...card, padding: 28, background: `linear-gradient(135deg, ${C.surface}, ${C.tint})` }}>
        <GlowRing score={result.glowScore} size={160} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 12 }}>
          {[{ label: "Skin", val: result.skinScore }, { label: "Hair", val: result.hairScore }, { label: "Nutrition", val: result.nutritionScore }].map((s) => (
            <div key={s.label}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: C.body }}>{s.label}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: scoreColor(s.val) }}>{s.val > 0 ? s.val : "—"}</span>
              </div>
              <div className="gw-progress-bar"><div className="gw-progress-fill" style={{ width: `${s.val}%`, background: scoreColor(s.val) }} /></div>
            </div>
          ))}
        </div>
      </div>

      {/* Root Cause */}
      <div style={{ ...card, padding: 18, background: C.amberTint, borderLeft: `4px solid ${C.amber}` }}>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <AlertCircle size={18} color={C.amber} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ ...label, color: C.amber, marginBottom: 4 }}>Root Cause</div>
            <p style={{ fontSize: 13, color: C.body, lineHeight: 1.6 }}>{result.rootCause}</p>
          </div>
        </div>
      </div>

      {/* Advice — 3 col on desktop */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
        {adviceSections.map((x) => {
          const Ic = x.icon; const v = result[x.key];
          if (!v) return null;
          return (
            <div key={x.key} style={{ ...card, padding: 18 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 10, background: x.bg, display: "flex", alignItems: "center", justifyContent: "center" }}><Ic size={14} color={x.accent} /></div>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: x.accent }}>{x.label}</span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: C.dark, marginBottom: 6 }}>{v.headline}</div>
              <p style={{ fontSize: 13, color: C.body, lineHeight: 1.6 }}>{v.explanation}</p>
            </div>
          );
        })}
      </div>

      {/* Triggers */}
      {result.triggers?.length > 0 && (
        <div style={{ ...card, padding: 20 }}>
          <div style={{ ...label, marginBottom: 14 }}>Key Triggers</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {result.triggers.slice(0, 5).map((t, i) => {
              const pct = t.percentage ?? t.pct ?? 50;
              const col = pct > 70 ? C.coral : pct > 40 ? C.amber : C.teal;
              return (
                <div key={i}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 13, color: C.body }}>{t.label}</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: col }}>{pct}%</span>
                  </div>
                  <div className="gw-progress-bar"><div className="gw-progress-fill" style={{ width: `${pct}%`, background: col }} /></div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Ingredients */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div style={{ ...card, padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}><CheckCircle size={14} color={C.green} /><span style={{ ...label, color: C.green }}>Recommended Ingredients</span></div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {result.topIngredients?.map((t, i) => <span key={i} style={{ padding: "6px 12px", borderRadius: 999, background: C.tealTint, color: C.teal, fontSize: 12, fontWeight: 500 }}>{t}</span>)}
          </div>
        </div>
        <div style={{ ...card, padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}><XCircle size={14} color={C.coral} /><span style={{ ...label, color: C.coral }}>Avoid These</span></div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {result.avoidIngredients?.map((t, i) => <span key={i} style={{ padding: "6px 12px", borderRadius: 999, background: C.coralTint, color: C.coral, fontSize: 12, fontWeight: 500 }}>{t}</span>)}
          </div>
        </div>
      </div>

      {/* Nutrient Status */}
      {result.nutrientDeficiencies && (
        <div style={{ ...card, padding: 20 }}>
          <div style={{ ...label, marginBottom: 14 }}>Nutrient Status</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
            {nutrientKeys.map((k) => {
              const val = result.nutrientDeficiencies?.[k] ?? 50;
              const col = scoreColor(val);
              return (
                <div key={k}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 12, color: C.body }}>{nutrientLabels[k]}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: col }}>{val}%</span>
                  </div>
                  <div className="gw-progress-bar"><div className="gw-progress-fill" style={{ width: `${val}%`, background: col }} /></div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recommended Foods */}
      {result.recommendedFoods?.length > 0 && (
        <div style={{ ...card, padding: 20 }}>
          <div style={{ ...label, marginBottom: 14 }}>Foods to Add</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10 }}>
            {result.recommendedFoods.slice(0, 6).map((f, i) => (
              <div key={i} style={{ background: C.greenTint, borderRadius: 12, padding: "12px 14px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: "rgba(255, 255, 255, 0.08)", display: "flex", alignItems: "center", justifyContent: "center" }}><Salad size={14} color={C.green} /></div>
                  <span style={{ fontSize: 13, fontWeight: 600, color: C.dark }}>{f.name}</span>
                </div>
                <span style={{ fontSize: 11, color: C.muted }}>{f.benefit}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <SuggestedProductsList products={result.suggestedProducts} />

      {/* Routine + Tip */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {result.routineReminder && (
          <div style={{ background: C.tealTint, borderLeft: `4px solid ${C.teal}`, borderRadius: 12, padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}><Clock size={14} color={C.teal} /><span style={{ ...label, color: C.teal }}>Routine Reminder</span></div>
            <p style={{ fontSize: 13, color: C.body, lineHeight: 1.6 }}>{result.routineReminder}</p>
          </div>
        )}
        {result.dailyTip && (
          <div style={{ background: C.amberTint, borderLeft: `4px solid ${C.amber}`, borderRadius: 12, padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}><Lightbulb size={14} color={C.amber} /><span style={{ ...label, color: C.amber }}>Daily Tip</span></div>
            <p style={{ fontSize: 13, color: C.body, lineHeight: 1.6 }}>{result.dailyTip}</p>
          </div>
        )}
      </div>

      {!hideSaveButton && onSave && (
        <button onClick={onSave} disabled={isAlreadySaved} className="gw-btn-primary gw-tap" style={{ alignSelf: "flex-start", opacity: isAlreadySaved ? 0.6 : 1, background: isAlreadySaved ? C.green : C.teal }}>
          {isAlreadySaved ? <><Check size={16} /> Saved</> : "Save Report"}
        </button>
      )}
    </div>
  );
}

// ─── ANALYZE TAB ──────────────────────────────────────────────────────────────
function AnalyzeTab() {
  const { data, update, pushActivity, setTab } = useApp();
  const [analysisType, setAnalysisType] = useState("skin");
  const [bloodTarget, setBloodTarget] = useState("skin");
  const [skinImg, setSkinImg] = useState(null);
  const [hairImg, setHairImg] = useState(null);
  const [bloodFile, setBloodFile] = useState(null);
  const [skinAns, setSkinAns] = useState(Array(5).fill(null));
  const [hairAns, setHairAns] = useState(Array(5).fill(null));
  const [sleep, setSleep] = useState(data.dailyLog.sleep || 7);
  const [stress, setStress] = useState(data.dailyLog.stress || 2);
  const [water, setWater] = useState(data.dailyLog.water || 4);
  const [skincareProducts, setSkincareProducts] = useState({ facewash: { used: null, brand: "" }, serum: { used: null, brand: "" }, moisturizer: { used: null, brand: "" } });
  const [hairProducts, setHairProducts] = useState({ shampoo: { used: null, brand: "" }, conditioner: { used: null, brand: "" }, oil: { used: null, brand: "" } });
  const [loading, setLoading] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [err, setErr] = useState(null);
  const [result, setResult] = useState(null);
  const [saved, setSaved] = useState(false);
  const [showSkinQsModal, setShowSkinQsModal] = useState(false);
  const [showHairQsModal, setShowHairQsModal] = useState(false);

  useEffect(() => {
    if (skinImg) {
      setShowSkinQsModal(true);
    }
  }, [skinImg]);

  useEffect(() => {
    if (hairImg) {
      setShowHairQsModal(true);
    }
  }, [hairImg]);

  const skinDone = !!(skinImg && skinAns[0] !== null && skinAns[4] !== null && (!Array.isArray(skinAns[4]) || skinAns[4].length > 0));
  const hairDone = !!(hairImg && hairAns.every(a => a !== null));
  const ready = analysisType === "skin" ? skinDone : analysisType === "hair" ? hairDone : !!bloodFile;

  const scanSteps = ["Uploading image...", "Analyzing skin patterns...", "Generating insights...", "Preparing recommendations..."];

  const analyze = async () => {
    setLoading(true); setErr(null); setScanStep(1);
    const stepTimer = setInterval(() => setScanStep(s => Math.min(s + 1, 4)), 900);
    try {
      let activeProducts = [];
      if (analysisType === "skin") {
        if (skincareProducts.facewash.used) activeProducts.push(`Face Wash (Brand: ${skincareProducts.facewash.brand || "Not specified"})`);
        if (skincareProducts.serum.used) activeProducts.push(`Serum (Brand: ${skincareProducts.serum.brand || "Not specified"})`);
        if (skincareProducts.moisturizer.used) activeProducts.push(`Moisturizer (Brand: ${skincareProducts.moisturizer.brand || "Not specified"})`);
      } else if (analysisType === "hair") {
        if (hairProducts.shampoo.used) activeProducts.push(`Shampoo (Brand: ${hairProducts.shampoo.brand || "Not specified"})`);
        if (hairProducts.conditioner.used) activeProducts.push(`Conditioner (Brand: ${hairProducts.conditioner.brand || "Not specified"})`);
        if (hairProducts.oil.used) activeProducts.push(`Hair Oil (Brand: ${hairProducts.oil.brand || "Not specified"})`);
      }

      const previousScores = (() => {
        const sa = data.analysisResults.skinAnalysis || data.analysisResults.hairAnalysis;
        return sa ? { glowScore: sa.glowScore, skinScore: sa.skinScore, hairScore: sa.hairScore, nutritionScore: sa.nutritionScore } : null;
      })();

      const payload = {
        analysisType,
        diagnosticAnswers: analysisType === "skin" ? skinAns : analysisType === "hair" ? hairAns : [],
        dailyLog: { sleep, stress, water, productsUsed: activeProducts },
        image: analysisType === "skin" ? skinImg : analysisType === "hair" ? hairImg : bloodFile,
        bloodTarget: analysisType === "blood" ? bloodTarget : undefined,
        previousScores,
      };

      const json = await api.analyze(payload);
      clearInterval(stepTimer); setScanStep(4);

      const now = new Date().toISOString();
      update((d) => {
        if (analysisType === "skin") { d.analysisResults.skinAnalysis = json; d.analysisResults.skinAnswers = skinAns; }
        else if (analysisType === "hair") { d.analysisResults.hairAnalysis = json; d.analysisResults.hairAnswers = hairAns; }
        else if (bloodTarget === "skin") { d.analysisResults.skinAnalysis = json; }
        else { d.analysisResults.hairAnalysis = json; }
        d.analysisResults.lastAnalyzedAt = now;
        d.reports.glowScoreHistory.push({ score: json.glowScore, at: now });
        d.dailyLog = { sleep, stress, water, food: [], productsUsed: activeProducts };
        if (!d.achievements.includes("First Scan")) d.achievements.push("First Scan");
        const today = new Date().toDateString();
        if (!d.logDays.includes(today)) d.logDays.push(today);
      });
      pushActivity("zap", analysisType === "blood" ? `Completed AI blood report analysis (${bloodTarget} focus)` : `Completed AI ${analysisType} analysis`);
      setTimeout(() => { setResult(json); setLoading(false); setScanStep(0); }, 600);
    } catch (e) { clearInterval(stepTimer); setScanStep(0); setErr(e.message || "Analysis failed"); setLoading(false); }
  };

  const saveReport = () => {
    update((d) => {
      if (!d.reports.savedReports) d.reports.savedReports = [];
      d.reports.savedReports.push({ id: Date.now().toString(), type: analysisType, title: `${analysisType === "blood" ? `Blood (${bloodTarget})` : analysisType} Analysis`, date: new Date().toISOString(), result });
    });
    setSaved(true);
  };

  if (loading) {
    return (
      <div className="gw-tab-content" style={{ maxWidth: 1280, margin: "0 auto", padding: "80px 24px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
        <GlowRing score={scanStep * 25} size={180} />
        <div style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 10, width: "100%", maxWidth: 400 }}>
          {scanSteps.map((s, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, opacity: i < scanStep ? 1 : 0.3, transition: "opacity 0.4s" }}>
              <div style={{ width: 20, height: 20, borderRadius: "50%", background: i < scanStep ? C.teal : C.tint, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                {i < scanStep ? <Check size={12} color="#fff" /> : <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.muted }} />}
              </div>
              <span style={{ fontSize: 14, color: i < scanStep ? C.dark : C.muted }}>{s}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="gw-tab-content" style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px 60px" }}>
        <ReportDetailView result={result} onSave={saveReport} isAlreadySaved={saved} onClose={() => setResult(null)} />
      </div>
    );
  }

  return (
    <div className="gw-tab-content" style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px 60px" }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: "clamp(22px, 3vw, 32px)", fontWeight: 800, color: C.dark }}>AI Analysis</h1>
        <p style={{ fontSize: 14, color: C.muted, marginTop: 4 }}>Upload a photo or blood report for personalized AI-powered insights</p>
      </div>

      {/* Analysis Type Selector */}
      <div className="gw-pill-group" style={{ marginBottom: 28, maxWidth: 520 }}>
        {[
          { id: "skin", label: "Skin Care", icon: Camera },
          { id: "hair", label: "Hair Care", icon: Scan },
          { id: "blood", label: "Blood Report", icon: FileText }
        ].map((t) => {
          const Ic = t.icon;
          return (
            <button key={t.id} className={`gw-pill ${analysisType === t.id ? "active" : ""}`} onClick={() => setAnalysisType(t.id)} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <Ic size={14} />{t.label}
            </button>
          );
        })}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 28 }}>
        {/* Left: Upload + Questions */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {analysisType === "skin" ? (
            <>
              <div style={{ ...card, padding: 20 }}>
                <UploadZone icon={Camera} title="Skin Photo" image={skinImg} onPick={setSkinImg} onClear={() => setSkinImg(null)} showCamera={true} onError={(msg) => setErr(msg)} />
              </div>
              {skinImg && (
                <div style={{ ...card, padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `1px solid ${C.border}`, paddingBottom: 12 }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: C.dark }}>Diagnostic Progress</span>
                    <span style={{ fontSize: 11, fontWeight: 600, color: skinDone ? C.green : C.amber, background: skinDone ? C.greenTint : C.amberTint, padding: "3px 8px", borderRadius: 6 }}>
                      {skinDone ? "Ready" : "Action Required"}
                    </span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: C.body }}>
                      <CheckCircle size={16} color={C.green} />
                      <span>Photo uploaded successfully</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: C.body }}>
                      {skinDone ? (
                        <CheckCircle size={16} color={C.green} />
                      ) : (
                        <div style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${C.border}`, flexShrink: 0 }} />
                      )}
                      <span>Diagnostic questions answered</span>
                    </div>
                  </div>
                  <button onClick={() => setShowSkinQsModal(true)} className="gw-btn-ghost-dark gw-tap" style={{ alignSelf: "stretch", justifyContent: "center", borderColor: C.teal, color: C.teal, padding: "10px 16px", cursor: "pointer" }}>
                    {skinDone ? "Edit Diagnostic Answers" : "Answer Diagnostic Questions"}
                  </button>
                </div>
              )}
            </>
          ) : analysisType === "hair" ? (
            <>
              <div style={{ ...card, padding: 20 }}>
                <UploadZone icon={Scan} title="Scalp / Hair Photo" image={hairImg} onPick={setHairImg} onClear={() => setHairImg(null)} showCamera={true} onError={(msg) => setErr(msg)} />
              </div>
              {hairImg && (
                <div style={{ ...card, padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `1px solid ${C.border}`, paddingBottom: 12 }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: C.dark }}>Diagnostic Progress</span>
                    <span style={{ fontSize: 11, fontWeight: 600, color: hairDone ? C.green : C.amber, background: hairDone ? C.greenTint : C.amberTint, padding: "3px 8px", borderRadius: 6 }}>
                      {hairDone ? "Ready" : "Action Required"}
                    </span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: C.body }}>
                      <CheckCircle size={16} color={C.green} />
                      <span>Photo uploaded successfully</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: C.body }}>
                      {hairDone ? (
                        <CheckCircle size={16} color={C.green} />
                      ) : (
                        <div style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${C.border}`, flexShrink: 0 }} />
                      )}
                      <span>Diagnostic questions answered</span>
                    </div>
                  </div>
                  <button onClick={() => setShowHairQsModal(true)} className="gw-btn-ghost-dark gw-tap" style={{ alignSelf: "stretch", justifyContent: "center", borderColor: C.teal, color: C.teal, padding: "10px 16px", cursor: "pointer" }}>
                    {hairDone ? "Edit Diagnostic Answers" : "Answer Diagnostic Questions"}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ ...card, padding: 16, background: C.greenTint, borderLeft: `4px solid ${C.green}` }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.green, marginBottom: 8 }}>Supported Blood Test Biomarkers</div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: C.body, lineHeight: 2 }}>
                  <li><strong>CBC</strong> — Complete Blood Count</li>
                  <li><strong>Thyroid</strong> — TSH, T3, T4</li>
                  <li><strong>Vitamins</strong> — D, B12, Iron, Ferritin</li>
                  <li><strong>Lipids</strong> — Cholesterol, Triglycerides</li>
                </ul>
              </div>
              <div style={{ ...card, padding: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.dark, marginBottom: 10 }}>Analysis Focus</div>
                <div className="gw-pill-group">
                  {[{ id: "skin", label: "Skin Care Focus" }, { id: "hair", label: "Hair Care Focus" }].map((bt) => (
                    <button key={bt.id} className={`gw-pill ${bloodTarget === bt.id ? "active" : ""}`} onClick={() => setBloodTarget(bt.id)}>{bt.label}</button>
                  ))}
                </div>
              </div>
              <div style={{ ...card, padding: 20 }}>
                <UploadZone icon={FileText} title="Blood Report Document" image={bloodFile} onPick={setBloodFile} onClear={() => setBloodFile(null)} accept="image/*,application/pdf" showCamera={false} onError={(msg) => setErr(msg)} />
              </div>
            </div>
          )}
        </div>

        {/* Right: Lifestyle + Products + CTA */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Lifestyle */}
          <div style={{ ...card, padding: 20 }}>
            <div style={{ ...label, marginBottom: 16 }}>Lifestyle Data</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {[
                { label: "Sleep (hours)", icon: Moon, val: sleep, set: setSleep, min: 4, max: 12, color: "#6366f1" },
                { label: "Stress Level (1-5)", icon: Zap, val: stress, set: setStress, min: 1, max: 5, color: C.coral },
                { label: "Water (glasses)", icon: GlassWater, val: water, set: setWater, min: 0, max: 12, color: C.teal },
              ].map(({ label: lbl, icon: Ic, val, set, min, max, color }) => (
                <div key={lbl}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: C.body }}><Ic size={14} color={color} />{lbl}</div>
                    <div style={{ fontFamily: "Outfit, sans-serif", fontSize: 18, fontWeight: 700, color }}>{val}</div>
                  </div>
                  <input type="range" className={lbl.startsWith("Sleep") ? "gw-range-sleep" : lbl.startsWith("Stress") ? "gw-range-stress" : "gw-range-water"} min={min} max={max} value={val} onChange={(e) => set(Number(e.target.value))} style={{ width: "100%", cursor: "pointer" }} />
                </div>
              ))}
            </div>
          </div>

          {/* Products */}
          <div style={{ ...card, padding: 20 }}>
            <div style={{ ...label, marginBottom: 14 }}>Current {analysisType === "hair" ? "Haircare" : "Skincare"} Products</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {(analysisType === "hair"
                ? [["shampoo", "Shampoo"], ["conditioner", "Conditioner"], ["oil", "Hair Oil / Serum"]]
                : [["facewash", "Face Wash"], ["serum", "Serum"], ["moisturizer", "Moisturizer"]]
              ).map(([key, title]) => {
                const prods = analysisType === "hair" ? hairProducts : skincareProducts;
                const setProds = analysisType === "hair" ? setHairProducts : setSkincareProducts;
                const p = prods[key];
                return (
                  <div key={key}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: C.body, marginBottom: 6 }}>{title}</div>
                    <div style={{ display: "flex", gap: 6, marginBottom: p.used ? 6 : 0 }}>
                      {[true, false].map((v) => (
                        <button key={String(v)} onClick={() => setProds(prev => ({ ...prev, [key]: { ...prev[key], used: v } }))}
                          style={{ flex: 1, padding: "7px 0", borderRadius: 8, fontSize: 12, fontWeight: 600, background: p.used === v ? (v ? C.teal : C.coralTint) : C.tint, color: p.used === v ? (v ? "#fff" : C.coral) : C.muted, transition: "all 0.15s", border: "none", cursor: "pointer" }}>
                          {v ? "Yes" : "No"}
                        </button>
                      ))}
                    </div>
                    {p.used && <input className="gw-input" placeholder={`${title} brand (optional)`} value={p.brand} onChange={(e) => setProds(prev => ({ ...prev, [key]: { ...prev[key], brand: e.target.value } }))} style={{ fontSize: 13 }} />}
                  </div>
                );
              })}
            </div>
          </div>

          {err && (
            <div style={{ fontSize: 13, color: C.coral, background: C.coralTint, border: "1px solid rgba(217,95,95,0.25)", padding: "10px 14px", borderRadius: 10, fontWeight: 500 }}>
              {err}
            </div>
          )}

          <button onClick={analyze} disabled={!ready} className="gw-tap"
            style={{ 
              width: "100%", 
              justifyContent: "center", 
              padding: "14px", 
              fontSize: 15, 
              opacity: ready ? 1 : 0.5, 
              cursor: ready ? "pointer" : "not-allowed",
              background: `linear-gradient(135deg, ${C.teal} 0%, ${C.tealDark} 100%)`,
              color: "#fff",
              borderRadius: 12,
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: 8,
              boxShadow: ready ? `0 8px 24px rgba(26, 158, 143, 0.45)` : "none",
              border: "1.5px solid transparent",
              transition: "all 0.25s"
            }}>
            <Brain size={18} />Analyze with AI
          </button>
          {!ready && <p style={{ fontSize: 12, color: C.muted, textAlign: "center" }}>
            {analysisType === "blood" ? "Upload a blood report to proceed" : `Upload a ${analysisType} photo${analysisType === "skin" ? " and answer questions" : " and answer all questions"} to proceed`}
          </p>}
        </div>
      </div>

      {showSkinQsModal && (
        <div className="gw-modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowSkinQsModal(false)}>
          <div className="gw-modal" style={{ maxWidth: 500 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: C.dark }}>Skin Diagnostics</h2>
                <p style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Answer these questions to optimize AI analysis</p>
              </div>
              <button onClick={() => setShowSkinQsModal(false)} style={{ width: 32, height: 32, borderRadius: "50%", background: C.tint, display: "flex", alignItems: "center", justifyContent: "center", color: C.muted }} className="gw-tap">
                <X size={16} />
              </button>
            </div>
            <div style={{ maxHeight: "60vh", overflowY: "auto", paddingRight: 6, marginBottom: 20 }} className="gw-scroll-area">
              <QuestionBlock qs={skinQs} answers={skinAns} setAnswers={setSkinAns} />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", borderTop: `1px solid ${C.border}`, paddingTop: 16 }}>
              <button onClick={() => setShowSkinQsModal(false)} className="gw-btn-primary gw-tap" style={{ width: "100%", justifyContent: "center" }}>
                Confirm & Save Answers
              </button>
            </div>
          </div>
        </div>
      )}

      {showHairQsModal && (
        <div className="gw-modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowHairQsModal(false)}>
          <div className="gw-modal" style={{ maxWidth: 500 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: C.dark }}>Hair & Scalp Diagnostics</h2>
                <p style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Answer these questions to optimize AI analysis</p>
              </div>
              <button onClick={() => setShowHairQsModal(false)} style={{ width: 32, height: 32, borderRadius: "50%", background: C.tint, display: "flex", alignItems: "center", justifyContent: "center", color: C.muted }} className="gw-tap">
                <X size={16} />
              </button>
            </div>
            <div style={{ maxHeight: "60vh", overflowY: "auto", paddingRight: 6, marginBottom: 20 }} className="gw-scroll-area">
              <QuestionBlock qs={hairQs} answers={hairAns} setAnswers={setHairAns} />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", borderTop: `1px solid ${C.border}`, paddingTop: 16 }}>
              <button onClick={() => setShowHairQsModal(false)} className="gw-btn-primary gw-tap" style={{ width: "100%", justifyContent: "center" }}>
                Confirm & Save Answers
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── REPORTS TAB ──────────────────────────────────────────────────────────────
function ReportsTab() {
  const { data, setTab } = useApp();
  const [viewing, setViewing] = useState(null);
  const history = data.reports.glowScoreHistory.slice(-10);
  const savedReports = data.reports.savedReports || [];
  const hasSkin = !!data.analysisResults.skinAnalysis;
  const hasHair = !!data.analysisResults.hairAnalysis;
  const sa = data.analysisResults.skinAnalysis;
  const ha = data.analysisResults.hairAnalysis;

  if (viewing) {
    return (
      <div className="gw-tab-content" style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px 60px" }}>
        <ReportDetailView result={viewing.result} hideSaveButton={true} onClose={() => setViewing(null)} />
      </div>
    );
  }

  return (
    <div className="gw-tab-content" style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px 60px" }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: "clamp(22px, 3vw, 32px)", fontWeight: 800, color: C.dark }}>Reports & Progress</h1>
        <p style={{ fontSize: 14, color: C.muted, marginTop: 4 }}>Track your Glow Score over time and review your analysis history</p>
      </div>

      {/* Score History Chart */}
      {history.length > 0 && (
        <div style={{ ...card, padding: 24, marginBottom: 24 }}>
          <div style={{ ...label, marginBottom: 16 }}>Glow Score History</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 80 }}>
            {history.map((h, i) => {
              const pct = h.score / 100;
              return (
                <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                  <div style={{ fontSize: 10, color: C.muted }}>{h.score}</div>
                  <div style={{ width: "100%", height: `${pct * 60 + 10}px`, borderRadius: "4px 4px 0 0", background: `linear-gradient(180deg, ${C.teal} 0%, ${C.tealDark} 100%)`, transition: "height 0.5s" }} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Current Results */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20, marginBottom: 24 }}>
        {[hasSkin && { type: "skin", label: "Skin Analysis", result: sa, color: C.teal }, hasHair && { type: "hair", label: "Hair Analysis", result: ha, color: C.amber }].filter(Boolean).map((r) => (
          <div key={r.type} className="gw-card-hover" onMouseEnter={handleCardEnter} onMouseLeave={handleCardLeave} style={{ ...card, padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div style={{ ...label, color: r.color }}>{r.label}</div>
              <div style={{ fontSize: 11, color: C.muted }}>{fmtTime(data.analysisResults.lastAnalyzedAt)}</div>
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}>
              <GlowRing score={r.result.glowScore} size={130} />
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginBottom: 14 }}>
              {[["Skin", r.result.skinScore, C.teal], ["Hair", r.result.hairScore, C.amber], ["Nutrition", r.result.nutritionScore, C.green]].map(([n, v, c]) => (
                <div key={n} style={{ padding: "4px 10px", borderRadius: 999, background: C.tint, fontSize: 12, display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: c }} />{n} {v}
                </div>
              ))}
            </div>
            <p style={{ fontSize: 13, color: C.muted, textAlign: "center", marginBottom: 14 }}>{r.result.dailySummary}</p>
            <button onClick={() => setViewing(r)} className="gw-tap" style={{ width: "100%", padding: "10px", borderRadius: 10, background: C.tealTint, color: C.teal, fontSize: 13, fontWeight: 600 }}>
              View Full Report →
            </button>
          </div>
        ))}
        {!hasSkin && !hasHair && (
          <div style={{ ...card, padding: 32, textAlign: "center", gridColumn: "1 / -1" }}>
            <BarChart2 size={40} color={C.muted} style={{ margin: "0 auto 12px" }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, color: C.dark, marginBottom: 8 }}>No reports yet</h3>
            <p style={{ fontSize: 14, color: C.muted, marginBottom: 20 }}>Run your first AI scan to generate a report</p>
            <button className="gw-btn-primary gw-tap" onClick={() => setTab("analyze")}>Start Analysis</button>
          </div>
        )}
      </div>

      {/* Saved Reports */}
      {savedReports.length > 0 && (
        <>
          <div style={{ ...label, marginBottom: 14 }}>Saved Reports ({savedReports.length})</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14 }}>
            {savedReports.map((r) => (
              <div key={r.id} className="gw-card-hover" onMouseEnter={handleCardEnter} onMouseLeave={handleCardLeave} style={{ ...card, padding: 16, cursor: "pointer" }} onClick={() => setViewing(r)}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: C.dark }}>{r.title}</span>
                  <span style={{ fontFamily: "Outfit, sans-serif", fontSize: 20, fontWeight: 800, color: C.teal }}>{r.result.glowScore}</span>
                </div>
                <div style={{ fontSize: 12, color: C.muted }}>{new Date(r.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>
                <div style={{ fontSize: 12, color: C.body, marginTop: 8, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{r.result.dailySummary}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── NUTRITION TAB ────────────────────────────────────────────────────────────
function NutritionTab() {
  const { data, update } = useApp();
  const [addingFor, setAddingFor] = useState(null);
  const [val, setVal] = useState("");
  const [loading, setLoading] = useState(false);
  const sa = data.analysisResults.skinAnalysis || data.analysisResults.hairAnalysis;

  const addFood = (sec) => {
    if (val.trim()) {
      update((d) => { d.nutritionLog[sec].push(val.trim()); });
      setVal(""); setAddingFor(null);
    }
  };

  const getInsights = async () => {
    setLoading(true);
    try {
      const result = await api.nutritionInsights(data.nutritionLog);
      update((d) => { d.nutritionInsights = result; });
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  return (
    <div className="gw-tab-content" style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px 60px" }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: "clamp(22px, 3vw, 32px)", fontWeight: 800, color: C.dark }}>Nutrition Tracker</h1>
        <p style={{ fontSize: 14, color: C.muted, marginTop: 4 }}>Log your meals and get AI-powered nutrition analysis</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 24 }}>
        {/* Left: Meal Log */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {["breakfast", "lunch", "dinner", "snacks"].map((sec) => {
            const icons = { breakfast: "🌅", lunch: "☀️", dinner: "🌙", snacks: "🍎" };
            return (
              <div key={sec} style={{ ...card, padding: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: C.dark, textTransform: "capitalize" }}>{icons[sec]} {sec}</div>
                  <button onClick={() => setAddingFor(addingFor === sec ? null : sec)} style={{ width: 28, height: 28, borderRadius: 8, background: C.tealTint, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {addingFor === sec ? <X size={14} color={C.teal} /> : <Plus size={14} color={C.teal} />}
                  </button>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {data.nutritionLog[sec].length === 0 && addingFor !== sec && <span style={{ fontSize: 12, color: C.muted }}>Nothing logged</span>}
                  {data.nutritionLog[sec].map((f, i) => (
                    <span key={i} style={{ padding: "5px 10px", borderRadius: 999, background: C.tint, fontSize: 12, color: C.body, display: "flex", alignItems: "center", gap: 5 }}>
                      {f}<button onClick={() => update((d) => { d.nutritionLog[sec].splice(i, 1); })}><X size={10} color={C.muted} /></button>
                    </span>
                  ))}
                </div>
                {addingFor === sec && (
                  <input autoFocus className="gw-input" value={val} onChange={(e) => setVal(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addFood(sec)}
                    placeholder="Type food and press Enter" style={{ marginTop: 10, fontSize: 13 }} />
                )}
              </div>
            );
          })}
          <button onClick={getInsights} disabled={loading} className="gw-btn-primary gw-tap" style={{ justifyContent: "center", opacity: loading ? 0.7 : 1 }}>
            {loading ? <><div style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.4)", borderTopColor: "#fff", borderRadius: "50%", animation: "gw-spin 0.8s linear infinite" }} />Analyzing meals...</> : <><Brain size={16} />Get AI Nutrition Insights</>}
          </button>
        </div>

        {/* Right: Recommended Foods + Insights */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {data.nutritionInsights && (
            <div style={{ ...card, padding: 20 }}>
              <div style={{ ...label, marginBottom: 12 }}>AI Nutrition Insights</div>
              <p style={{ fontSize: 13, color: C.body, marginBottom: 16, lineHeight: 1.6 }}>{data.nutritionInsights.nutritionFeedback}</p>
              <div style={{ marginBottom: 14 }}>
                {[["protein", C.teal], ["carbs", C.amber], ["fats", C.green]].map(([m, col]) => {
                  const v = data.nutritionInsights.macroBreakdown?.[m] || 0;
                  return (
                    <div key={m} style={{ marginBottom: 10 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                        <span style={{ textTransform: "capitalize", color: C.body }}>{m}</span>
                        <span style={{ color: col, fontWeight: 700 }}>{v}%</span>
                      </div>
                      <div className="gw-progress-bar"><div className="gw-progress-fill" style={{ width: `${v}%`, background: col }} /></div>
                    </div>
                  );
                })}
              </div>
              <div style={{ ...label, marginBottom: 8 }}>Suggestions</div>
              {data.nutritionInsights.suggestions?.map((s, i) => (
                <div key={i} style={{ display: "flex", gap: 8, fontSize: 13, color: C.body, marginBottom: 8 }}>
                  <CheckCircle size={14} color={C.teal} style={{ flexShrink: 0, marginTop: 2 }} />{s}
                </div>
              ))}
            </div>
          )}

          {sa?.recommendedFoods?.length > 0 && (
            <div style={{ ...card, padding: 20 }}>
              <div style={{ ...label, marginBottom: 14 }}>AI Recommended Foods</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {sa.recommendedFoods.slice(0, 6).map((f, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 0", borderBottom: i < 5 ? `1px solid ${C.border}` : "none" }}>
                    <div style={{ width: 32, height: 32, borderRadius: 9, background: C.greenTint, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Salad size={14} color={C.green} /></div>
                    <div><div style={{ fontSize: 13, fontWeight: 600, color: C.dark }}>{f.name}</div><div style={{ fontSize: 12, color: C.muted }}>{f.benefit}</div></div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!data.nutritionInsights && !sa && (
            <div style={{ ...card, padding: 28, textAlign: "center" }}>
              <Leaf size={36} color={C.muted} style={{ margin: "0 auto 12px" }} />
              <p style={{ fontSize: 14, color: C.muted }}>Log meals and get AI insights, or run an analysis to see your recommended foods</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── PROFILE TAB ─────────────────────────────────────────────────────────────
function ProfileTab() {
  const { data, update, reset, setTab, userProfile, isAuthenticated } = useApp();
  const [edit, setEdit] = useState(false);
  const [nm, setNm] = useState(userProfile?.name || data.user?.name || "");
  const [newProd, setNewProd] = useState("");
  const sa = data.analysisResults.skinAnalysis || data.analysisResults.hairAnalysis;
  const initials = (userProfile?.name || data.user?.name || "").split(" ").map((s) => s[0] || "").join("").slice(0, 2).toUpperCase();
  const history = data.reports.glowScoreHistory.map((h) => h.score);

  return (
    <div className="gw-tab-content" style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px 60px" }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: "clamp(22px, 3vw, 32px)", fontWeight: 800, color: C.dark }}>Profile</h1>
        <p style={{ fontSize: 14, color: C.muted, marginTop: 4 }}>Your account and health profile</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        {/* Left: Avatar + Lifestyle Snapshot */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ ...card, padding: 28, textAlign: "center" }}>
            <div style={{ width: 88, height: 88, borderRadius: "50%", background: C.tealTint, color: C.teal, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 800, margin: "0 auto 16px", border: `3px solid ${C.teal}` }}>
              {initials || <UserCircle size={44} />}
            </div>
            {edit ? (
              <div style={{ display: "flex", gap: 6 }}>
                <input className="gw-input" value={nm} onChange={(e) => setNm(e.target.value)} style={{ fontSize: 14, textAlign: "center" }} />
                <button className="gw-btn-primary gw-tap" onClick={() => { update((d) => { d.user.name = nm; }); setEdit(false); }} style={{ padding: "8px 12px", fontSize: 13 }}>Save</button>
              </div>
            ) : (
              <>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: C.dark, marginBottom: 4 }}>{userProfile?.name || data.user.name}</h2>
                {userProfile?.email && <p style={{ fontSize: 13, color: C.muted, marginBottom: 4 }}>{userProfile.email}</p>}
                <p style={{ fontSize: 12, color: C.muted }}>Member since {data.user.memberSince || "recently"}</p>
                <button onClick={() => setEdit(true)} style={{ marginTop: 10, padding: "6px 16px", borderRadius: 10, border: `1px solid ${C.teal}`, color: C.teal, fontSize: 12, fontWeight: 600 }}>Edit Name</button>
              </>
            )}

            <div style={{ borderTop: `1px solid ${C.border}`, marginTop: 20, paddingTop: 16 }}>
              <button onClick={() => { if (confirm("Sign out and clear all local data?")) reset(); }} className="gw-btn-ghost-dark gw-tap" style={{ width: "100%", justifyContent: "center", borderColor: C.coral, color: C.coral, fontSize: 13, gap: 8, padding: "10px", cursor: "pointer" }}>
                <LogOut size={15} />Sign Out
              </button>
            </div>
          </div>

          <div style={{ ...card, padding: 20 }}>
            <div style={{ ...label, marginBottom: 12 }}>Lifestyle Snapshot</div>
            {[["😴 Sleep", `${data.dailyLog.sleep}h`], ["⚡ Stress", `${data.dailyLog.stress}/5`], ["💧 Water", `${data.dailyLog.water} glasses`], ["📅 Active Days", `${data.logDays.length}`]].map(([l, v]) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 13, color: C.muted }}>{l}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: C.dark }}>{v}</span>
              </div>
            ))}
          </div>

          {isAuthenticated && (
            <div style={{ background: C.greenTint, borderLeft: `4px solid ${C.green}`, borderRadius: 12, padding: 14, fontSize: 13, color: C.body }}>
              ✅ Your data is synced to the cloud. Changes are saved automatically.
            </div>
          )}
        </div>

        {/* Right: Last Analysis + Streak + Products */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {sa && (
            <div style={{ ...card, padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div style={{ ...label }}>Last Analysis</div>
                <span style={{ fontSize: 12, color: C.muted }}>{fmtTime(data.analysisResults.lastAnalyzedAt)}</span>
              </div>
              <div style={{ display: "flex", gap: 12, marginBottom: 14 }}>
                {[["Glow", sa.glowScore, C.teal], ["Skin", sa.skinScore, C.teal], ["Hair", sa.hairScore, C.amber], ["Nutrition", sa.nutritionScore, C.green]].map(([l, v, c]) => (
                  <div key={l} style={{ flex: 1, padding: "14px 10px", borderRadius: 12, background: C.tint, textAlign: "center" }}>
                    <div style={{ fontFamily: "Outfit, sans-serif", fontSize: 22, fontWeight: 800, color: c }}>{v}</div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{l}</div>
                  </div>
                ))}
              </div>
              <button className="gw-tap" onClick={() => setTab("analyze")} style={{ width: "100%", padding: "10px", borderRadius: 10, background: C.tealTint, color: C.teal, fontSize: 13, fontWeight: 600 }}>Re-analyze →</button>
            </div>
          )}

          <div style={{ ...card, padding: 20 }}>
            <div style={{ ...label, marginBottom: 14 }}>Streak & Achievements</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <Flame size={24} color={C.amber} />
              <div>
                <span style={{ fontFamily: "Outfit, sans-serif", fontSize: 28, fontWeight: 800, color: C.dark }}>{data.logDays.length}</span>
                <span style={{ fontSize: 13, color: C.muted }}> days logged</span>
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {data.achievements.length === 0 ? <span style={{ fontSize: 12, color: C.muted }}>Complete actions to unlock achievements</span> :
                data.achievements.map((a, i) => {
                  const col = [C.teal, C.amber, C.green][i % 3];
                  const bg = [C.tealTint, C.amberTint, C.greenTint][i % 3];
                  return <span key={i} style={{ padding: "6px 12px", borderRadius: 999, background: bg, color: col, fontSize: 12, fontWeight: 600 }}>{a}</span>;
                })}
            </div>
          </div>

          <div style={{ ...card, padding: 20 }}>
            <div style={{ ...label, marginBottom: 12 }}>Current Products</div>
            {data.products.length === 0 && <div style={{ fontSize: 13, color: C.muted, marginBottom: 10 }}>No products added yet</div>}
            {data.products.map((p, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: i < data.products.length - 1 ? `1px solid ${C.border}` : "none" }}>
                <Package size={14} color={C.muted} />
                <span style={{ flex: 1, fontSize: 13, color: C.body }}>{p}</span>
                <button onClick={() => update((d) => d.products.splice(i, 1))} style={{ color: C.muted }}><X size={14} /></button>
              </div>
            ))}
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <input className="gw-input" value={newProd} onChange={(e) => setNewProd(e.target.value)} onKeyDown={(e) => e.key === "Enter" && newProd.trim() && (update((d) => d.products.push(newProd.trim())), setNewProd(""))} placeholder="Add product name" style={{ flex: 1, fontSize: 13 }} />
              <button className="gw-btn-primary gw-tap" onClick={() => { if (newProd.trim()) { update((d) => d.products.push(newProd.trim())); setNewProd(""); } }} style={{ padding: "8px 16px", fontSize: 13 }}>Add</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Shell ────────────────────────────────────────────────────────────────────
function Shell() {
  const { data, tab, setTab, isAuthenticated, isOnboarded } = useApp();
  const [showAuth, setShowAuth] = useState(false);

  const showLanding = tab === "landing" || (!isAuthenticated && !isOnboarded && !data.user.name);

  const tabComponents = { home: HomeTab, analyze: AnalyzeTab, reports: ReportsTab, nutrition: NutritionTab, profile: ProfileTab };
  const Cur = tabComponents[tab] || HomeTab;

  return (
    <div style={{ minHeight: "100vh", background: C.bg }}>
      <TopNav onLoginClick={() => setShowAuth(true)} />

      <div style={{ paddingTop: showLanding ? 0 : 64 }}>
        {showLanding ? (
          <LandingPage onGetStarted={() => {
            if (isAuthenticated) {
              setTab("home");
            } else {
              setShowAuth(true);
            }
          }} />
        ) : (
          <div key={tab} className="gw-tab-content">
            <Cur />
          </div>
        )}
      </div>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </div>
  );
}

// ─── Root Export ──────────────────────────────────────────────────────────────
export default function Glowtics() {
  return (
    <div className="gw-root">
      <style>{globalStyles}</style>
      <AppProvider>
        <Shell />
      </AppProvider>
    </div>
  );
}
