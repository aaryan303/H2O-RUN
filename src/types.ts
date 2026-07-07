export interface UserProfile {
  name: string;
  age: number;
  weight: number;
  gender: string;
  workType: "WFH" | "Office" | "Field";
  activityLevel: "Low" | "Medium" | "High";
  wakeTime: string;
  sleepTime: string;
  city: string;
  state?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  locationStatus?: "not_requested" | "granted" | "denied" | "without_weather";
  weatherApiKey?: string;
  
  // New AI Hydration Engine Fields
  personality?: "Professional" | "Friendly" | "Funny" | "Minimal" | "Coach" | "Doctor";
  workStart?: string; // e.g., "09:00"
  workEnd?: string;   // e.g., "17:00"
  teaCups?: number;   // 0-10
  coffeeCups?: number;// 0-10
  outdoorExposure?: "Low" | "Medium" | "High";
}

export interface DrinkLog {
  id: string;
  time: string;
  amount: number; // in ml
  type: string; // "Glass", "Bottle", "Custom"
}

export interface HydrationTracker {
  date: string;
  consumed: number; // in ml
  history: DrinkLog[];
}

export interface WeatherData {
  temp: number;
  humidity: number;
  condition: string;
  city: string;
  lastFetched: number;
  heatIndex?: number;
}

export interface AppSettings {
  darkMode: boolean;
  soundOn: boolean;
}

export interface ExtensionFile {
  name: string;
  path: string;
  language: string;
  content: string;
  description: string;
}
