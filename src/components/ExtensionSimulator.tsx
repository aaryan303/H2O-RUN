import React, { useState, useEffect } from "react";
import { UserProfile, WeatherData } from "../types";
import { 
  Chrome, ArrowLeft, ArrowRight, RotateCw, Plus, 
  Search, ShieldAlert, Monitor, Volume2, Moon, Sun, 
  Settings, ChevronRight, Play, Eye
} from "lucide-react";

interface ExtensionSimulatorProps {
  systemProfile: UserProfile | null;
  systemWeather: WeatherData | null;
  onSyncWithSystem: (profile: UserProfile, consumed: number) => void;
}

export const ExtensionSimulator: React.FC<ExtensionSimulatorProps> = ({
  systemProfile,
  systemWeather,
  onSyncWithSystem,
}) => {
  // Simulator Chrome Storage State
  const [extProfile, setExtProfile] = useState<UserProfile | null>(systemProfile);
  const [extConsumed, setExtConsumed] = useState<number>(0);
  const [extDarkMode, setExtDarkMode] = useState<boolean>(false);
  const [extSoundOn, setExtSoundOn] = useState<boolean>(true);
  const [extPopupOpen, setExtPopupOpen] = useState<boolean>(true);
  const [extScreen, setExtScreen] = useState<"onboarding" | "dashboard">(
    systemProfile ? "dashboard" : "onboarding"
  );

  // Form states
  const [name, setName] = useState(extProfile?.name || "");
  const [age, setAge] = useState<number>(extProfile?.age || 28);
  const [weight, setWeight] = useState<number>(extProfile?.weight || 70);
  const [gender, setGender] = useState(extProfile?.gender || "Male");
  const [workType, setWorkType] = useState<"WFH" | "Office" | "Field">(
    extProfile?.workType || "Office"
  );
  const [activityLevel, setActivityLevel] = useState<"Low" | "Medium" | "High">(
    extProfile?.activityLevel || "Medium"
  );
  const [wakeTime, setWakeTime] = useState(extProfile?.wakeTime || "07:00");
  const [sleepTime, setSleepTime] = useState(extProfile?.sleepTime || "23:00");
  const [city, setCity] = useState(extProfile?.city || "");
  const [weatherApiKey, setWeatherApiKey] = useState(extProfile?.weatherApiKey || "");

  // Notification slide toast
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);

  // Water click audio feedback (synth chime)
  const playWaterChime = () => {
    if (!extSoundOn) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(800, audioCtx.currentTime); // Quick bell chime frequency
      osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.15);
      
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.3);
    } catch (e) {
      console.warn("Audio Context failed to load: ", e);
    }
  };

  // Notification chime (double ping)
  const playNotificationSound = () => {
    if (!extSoundOn) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime( freq, start);
        gain.gain.setValueAtTime(0.1, start);
        gain.gain.exponentialRampToValueAtTime(0.01, start + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + duration);
      };

      playTone(523.25, audioCtx.currentTime, 0.15); // C5
      playTone(659.25, audioCtx.currentTime + 0.1, 0.25); // E5
    } catch (e) {
      console.warn("Audio Context failed to load: ", e);
    }
  };

  // Trigger simulated toast notification
  const triggerSimulatedNotification = (title: string, body: string) => {
    setToast({ title, body });
    playNotificationSound();
    
    // Auto clear toast after 4.5 seconds
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  const handleOnboardingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    const detectedCity = extProfile?.city || systemProfile?.city || "Delhi";
    const detectedLat = extProfile?.latitude || systemProfile?.latitude || 28.6139;
    const detectedLon = extProfile?.longitude || systemProfile?.longitude || 77.2090;
    const status = extProfile?.locationStatus || systemProfile?.locationStatus || "granted";

    const newProfile: UserProfile = {
      name,
      age,
      weight,
      gender,
      workType,
      activityLevel,
      wakeTime,
      sleepTime,
      city: detectedCity,
      latitude: detectedLat,
      longitude: detectedLon,
      locationStatus: status,
      weatherApiKey: weatherApiKey || undefined,
    };

    setExtProfile(newProfile);
    setExtScreen("dashboard");
    triggerSimulatedNotification(
      "Profile Activated! 💧",
      `Welcome to AquaSync, ${name}! Your smart hydration routine is scheduled.`
    );
  };

  const addSimulatedWater = (amount: number) => {
    setExtConsumed((prev) => {
      const updated = prev + amount;
      playWaterChime();
      return updated;
    });
  };

  const handleSyncWithApp = () => {
    if (extProfile) {
      onSyncWithSystem(extProfile, extConsumed);
      triggerSimulatedNotification(
        "Synced Successfully! 🔄",
        "Simulator data has been pushed and saved to the main web companion database."
      );
    }
  };

  // Keep states in sync if main profile loads
  useEffect(() => {
    if (systemProfile) {
      setExtProfile(systemProfile);
      setExtScreen("dashboard");
      
      // Update form values
      setName(systemProfile.name);
      setAge(systemProfile.age);
      setWeight(systemProfile.weight);
      setGender(systemProfile.gender);
      setWorkType(systemProfile.workType);
      setActivityLevel(systemProfile.activityLevel);
      setWakeTime(systemProfile.wakeTime);
      setSleepTime(systemProfile.sleepTime);
      setCity(systemProfile.city);
    }
  }, [systemProfile]);

  // Target Goal calculations in Simulator
  const baseGoalMl = extProfile ? extProfile.weight * 35 : 2450;
  let adjustedGoalMl = baseGoalMl;
  if (extProfile) {
    if (extProfile.activityLevel === "High") adjustedGoalMl += 700;
    else if (extProfile.activityLevel === "Medium") adjustedGoalMl += 300;
  }
  
  // Weather temperature and humidity lookup in simulator
  const simWeatherTemp = systemWeather?.temp || 24;
  const simWeatherHumidity = systemWeather?.humidity || 60;
  
  // Climate multipliers matching specifications
  let simMultiplier = 1.0;
  let simHumidityAdjustment = 0;
  
  if (extProfile?.locationStatus !== "without_weather") {
    if (simWeatherTemp < 18) {
      simMultiplier = 1.0;
    } else if (simWeatherTemp >= 18 && simWeatherTemp <= 28) {
      simMultiplier = 1.10;
    } else if (simWeatherTemp >= 29 && simWeatherTemp <= 35) {
      simMultiplier = 1.20;
    } else if (simWeatherTemp > 35) {
      simMultiplier = 1.35;
    }

    if (simWeatherHumidity > 80) {
      simHumidityAdjustment = 300;
    }
  }

  adjustedGoalMl = Math.round(adjustedGoalMl * simMultiplier) + simHumidityAdjustment;
  const isSimHot = simWeatherTemp > 28; // Used for badge/explanation highlights

  const simGoalLiters = (adjustedGoalMl / 1000).toFixed(1);
  const percent = Math.min(Math.round((extConsumed / adjustedGoalMl) * 100), 100);

  // Reminders text
  const [wakeH_sim, wakeM_sim] = wakeTime.split(":").map(Number);
  const [sleepH_sim, sleepM_sim] = sleepTime.split(":").map(Number);
  const simWakeDec = wakeH_sim + wakeM_sim / 60;
  const simSleepDec = sleepH_sim + sleepM_sim / 60;
  const simWakingHrs = simSleepDec > simWakeDec ? simSleepDec - simWakeDec : (24 - simWakeDec) + simSleepDec;
  const simNumReminders = Math.ceil(adjustedGoalMl / 250);
  const simInterval = Math.round((simWakingHrs * 60) / simNumReminders);

  return (
    <div className="relative">
      
      {/* TOAST NOTIFICATION SLIDEOUT */}
      {toast && (
        <div className="fixed top-6 right-6 z-[9999] bg-white dark:bg-[#1E1C1A] border-l-4 border-l-[#7D9D85] border border-stone-200 dark:border-stone-800 shadow-2xl rounded-2xl p-4 w-80 max-w-sm flex items-start gap-3 animate-slide-in transition-all duration-300">
          <div className="w-8 h-8 rounded-full bg-stone-100 dark:bg-stone-850 text-[#7D9D85] flex items-center justify-center text-lg flex-shrink-0">
            💧
          </div>
          <div className="flex-1 space-y-0.5">
            <h5 className="font-serif font-semibold text-xs text-stone-800 dark:text-stone-100 flex items-center justify-between">
              {toast.title}
              <span className="text-[9px] text-stone-400 font-normal font-sans">Now</span>
            </h5>
            <p className="text-xs text-stone-500 dark:text-stone-400 leading-normal">
              {toast.body}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* INFO COLUMN (4 Cols) */}
        <div className="xl:col-span-4 space-y-6">
          <div className="bg-white dark:bg-[#1E1C1A] border border-stone-200 dark:border-stone-800 rounded-[2rem] p-6 shadow-sm space-y-4 transition-colors duration-300">
            <div className="flex gap-2 items-center">
              <Eye className="w-5 h-5 text-[#7D9D85]" />
              <h3 className="font-serif font-light text-stone-950 dark:text-stone-50 text-base tracking-tight">Live Extension Sandbox</h3>
            </div>
            
            <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
              This interactive playground lets you experience the identical layout, calculations, styling, and flow of the custom **Manifest V3 Extension popup** in real-time, right inside the web preview.
            </p>

            <div className="border-t border-stone-100 dark:border-stone-800 pt-4 space-y-3">
              <span className="text-[10px] uppercase font-bold text-stone-400 block tracking-wider">Features to Test</span>
              <ul className="text-xs space-y-2 text-stone-600 dark:text-stone-400">
                <li className="flex gap-2 items-start">
                  <span className="text-[#7D9D85] font-bold">•</span>
                  <span><strong>Onboarding Flow:</strong> Complete the onboarding steps inside the simulated popup or click the extension icon to see state changes.</span>
                </li>
                <li className="flex gap-2 items-start">
                  <span className="text-[#7D9D85] font-bold">•</span>
                  <span><strong>Chime Sound:</strong> Experience bell alerts by logging drinks (+250ml or +500ml) with Sound On.</span>
                </li>
                <li className="flex gap-2 items-start">
                  <span className="text-[#7D9D85] font-bold">•</span>
                  <span><strong>Native System Popups:</strong> Click the "Test Alarm" button to trigger mock sliding Chrome notifications.</span>
                </li>
              </ul>
            </div>

            {/* Sync button */}
            {extProfile && (
              <button
                onClick={handleSyncWithApp}
                className="w-full py-2.5 bg-[#7D9D85] hover:bg-[#67826E] active:bg-[#526958] text-white font-semibold text-xs rounded-xl shadow-md cursor-pointer transition-all flex items-center justify-center gap-1.5"
              >
                Sync Sandbox Data to Web Companion
              </button>
            )}
          </div>
        </div>

        {/* BROWSER SIMULATOR (8 Cols) */}
        <div className="xl:col-span-8">
          <div className="bg-stone-50 dark:bg-stone-950 rounded-[2rem] border border-stone-200 dark:border-stone-850 shadow-sm overflow-hidden transition-colors duration-300">
            
            {/* Chrome Bar */}
            <div className="bg-stone-100 dark:bg-[#1E1C1A] px-4 py-2 border-b border-stone-200 dark:border-stone-850 flex items-center gap-4">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-rose-400" />
                <div className="w-3 h-3 rounded-full bg-amber-400" />
                <div className="w-3 h-3 rounded-full bg-emerald-400" />
              </div>
              
              <div className="flex gap-2 text-stone-400">
                <ArrowLeft className="w-4 h-4 cursor-pointer opacity-50" />
                <ArrowRight className="w-4 h-4 cursor-pointer opacity-50" />
                <RotateCw className="w-4 h-4 cursor-pointer hover:text-stone-700 dark:hover:text-stone-300 transition-colors" />
              </div>

              {/* URL Bar */}
              <div className="flex-1 bg-white dark:bg-stone-800/40 rounded-lg px-3 py-1.5 text-[11px] text-stone-400 dark:text-stone-500 border border-stone-200 dark:border-stone-750/50 flex items-center justify-between">
                <span className="flex items-center gap-1.5 truncate">
                  <Search className="w-3.5 h-3.5 flex-shrink-0 text-stone-400" />
                  https://www.google.com/chrome-extensions/aquasync
                </span>
                <span className="text-stone-300">🔒</span>
              </div>

              {/* Extensions Puzzle button */}
              <div className="flex items-center gap-3 relative">
                <div 
                  onClick={() => setExtPopupOpen(!extPopupOpen)}
                  className={`p-2 rounded-lg cursor-pointer transition-colors ${extPopupOpen ? 'bg-[#7D9D85]/10 text-[#7D9D85]' : 'text-stone-600 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'}`}
                  title="AquaSync Hydration Reminder Extension Icon"
                >
                  <span className="text-base select-none filter drop-shadow">💧</span>
                </div>
                <div className="text-stone-400 select-none">🧩</div>
              </div>
            </div>

            {/* Simulated Webpage Body */}
            <div className="relative min-h-[580px] bg-white dark:bg-[#12110F] flex items-center justify-center p-8 transition-colors duration-300">
              
              {/* Fallback mock website background */}
              <div className="absolute inset-0 p-8 text-stone-300 dark:text-stone-800 flex flex-col justify-between select-none pointer-events-none">
                <div className="flex justify-between items-center">
                  <div className="flex gap-2 items-center text-stone-400 dark:text-stone-700">
                    <Chrome className="w-5 h-5" />
                    <span className="text-xs font-bold font-mono">Chrome Sandbox Page</span>
                  </div>
                  <span className="text-xs font-mono">2026</span>
                </div>
                <div className="text-center space-y-2 py-20">
                  <h1 className="text-4xl font-serif font-light text-stone-300 dark:text-stone-800">Google</h1>
                  <p className="text-xs max-w-xs mx-auto text-stone-400 dark:text-stone-600">
                    Click the 💧 droplet extension button in the Chrome toolbar to toggle the active popup user interface!
                  </p>
                </div>
                <div className="text-right text-[10px] font-mono">AquaSync MV3 Preview</div>
              </div>

              {/* EXTENSION POPUP PANEL CONTAINER */}
              {extPopupOpen && (
                <div className={`absolute top-4 right-4 z-50 w-[340px] border border-stone-200 dark:border-stone-800 rounded-[2rem] shadow-2xl overflow-hidden transition-all duration-300 bg-white text-stone-800 flex flex-col ${extDarkMode ? 'dark bg-stone-900 text-stone-100 border-stone-800' : ''}`} style={{ minHeight: "480px" }}>
                  
                  {/* POPUP HEADER */}
                  <header className="px-4 py-3 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between bg-white dark:bg-stone-900 sticky top-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-lg">💧</span>
                      <h1 className="text-sm font-serif font-medium text-[#7D9D85] tracking-tight">AquaSync</h1>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setExtDarkMode(!extDarkMode)}
                        className="p-1 rounded text-xs hover:bg-stone-50 dark:hover:bg-stone-850 text-stone-500"
                        title="Simulate Dark Mode"
                      >
                        {extDarkMode ? <Sun className="w-3.5 h-3.5 text-stone-400" /> : <Moon className="w-3.5 h-3.5 text-stone-500" />}
                      </button>
                      {extProfile && (
                        <button 
                          onClick={() => setExtScreen(extScreen === "onboarding" ? "dashboard" : "onboarding")}
                          className="p-1 rounded text-xs hover:bg-stone-50 dark:hover:bg-stone-850 text-stone-500"
                          title="Simulate Onboarding Screen"
                        >
                          <Settings className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </header>

                  <main className="p-4 flex-1 flex flex-col justify-between">
                    
                    {/* POPUP ONBOARDING SCREEN */}
                    {extScreen === "onboarding" && (
                      <div className="space-y-4">
                        <div className="text-center">
                          <h2 className="text-xs font-serif font-medium uppercase tracking-wider text-stone-900 dark:text-stone-200">Welcome To Onboarding</h2>
                          <p className="text-[10px] text-stone-400 mt-1">Simulated Chrome Storage profile creation</p>
                        </div>
                        
                        <form onSubmit={handleOnboardingSubmit} className="space-y-3">
                          <div>
                            <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">First Name</label>
                            <input
                              type="text"
                              required
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="e.g. Alex"
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-850 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-1 focus:ring-[#7D9D85] focus:border-[#7D9D85]"
                            />
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Age</label>
                              <input
                                type="number"
                                required
                                value={age}
                                onChange={(e) => setAge(parseInt(e.target.value) || 0)}
                                className="w-full px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-850 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-1 focus:ring-[#7D9D85] focus:border-[#7D9D85]"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Weight (kg)</label>
                              <input
                                type="number"
                                required
                                value={weight}
                                onChange={(e) => setWeight(parseInt(e.target.value) || 0)}
                                className="w-full px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-850 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-1 focus:ring-[#7D9D85] focus:border-[#7D9D85]"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Work Setting</label>
                              <select
                                value={workType}
                                onChange={(e) => setWorkType(e.target.value as any)}
                                className="w-full px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-850 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-1 focus:ring-[#7D9D85] focus:border-[#7D9D85] cursor-pointer"
                              >
                                <option value="WFH">WFH (Home)</option>
                                <option value="Office">Office (Desk)</option>
                                <option value="Field">Field (Active)</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Activity</label>
                              <select
                                value={activityLevel}
                                onChange={(e) => setActivityLevel(e.target.value as any)}
                                className="w-full px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-850 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-1 focus:ring-[#7D9D85] focus:border-[#7D9D85] cursor-pointer"
                              >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                              </select>
                            </div>
                          </div>

                          <div className="bg-emerald-50/50 dark:bg-stone-850 p-2.5 border border-emerald-100 dark:border-stone-800 rounded-xl text-[10px] space-y-1">
                            <span className="text-[9px] uppercase font-bold text-emerald-700 dark:text-emerald-400 block">🛰️ Simulated Geolocation (GPS)</span>
                            <p className="font-semibold text-stone-800 dark:text-stone-200">
                              📍 {extProfile?.city || systemProfile?.city || "Delhi, India"} (Auto-Detected)
                            </p>
                            <p className="text-[8px] text-stone-400 leading-normal">
                              The extension uses navigator.geolocation.watchPosition() to lock in coordinates. No manual city inputs are required.
                            </p>
                          </div>

                          <button
                            type="submit"
                            className="w-full py-2 bg-[#7D9D85] hover:bg-[#67826E] active:bg-[#526958] text-white font-semibold text-xs rounded-xl shadow cursor-pointer transition-all mt-3"
                          >
                            Save Settings to Extension
                          </button>
                        </form>
                      </div>
                    )}

                    {/* POPUP MAIN DASHBOARD SCREEN */}
                    {extScreen === "dashboard" && extProfile && (
                      <div className="space-y-4 flex-1 flex flex-col justify-between">
                        <div className="flex justify-between items-center text-xs text-stone-600 dark:text-stone-300">
                          <span>Hello, <strong>{extProfile.name}</strong>!</span>
                          <span 
                            onClick={() => setExtSoundOn(!extSoundOn)}
                            className={`cursor-pointer font-bold px-2 py-0.5 rounded-full text-[10px] transition-colors ${extSoundOn ? 'bg-[#7D9D85]/10 text-[#7D9D85]' : 'bg-stone-100 text-stone-400 dark:bg-stone-800 dark:text-stone-500'}`}
                          >
                            {extSoundOn ? "🔊 Sound On" : "🔇 Muted"}
                          </span>
                        </div>

                        {/* Progress display */}
                        <div className="bg-stone-50 dark:bg-stone-850 border border-stone-100 dark:border-stone-800 p-4 rounded-2xl flex items-center justify-center gap-4">
                          <div className="relative w-20 h-20 flex items-center justify-center">
                            {/* Minimal circular progress */}
                            <svg className="transform -rotate-90 w-20 h-20">
                              <circle cx="40" cy="40" r="32" stroke="currentColor" strokeWidth="6" fill="transparent" className="text-stone-100 dark:text-stone-850" />
                              <circle cx="40" cy="40" r="32" stroke="#A6C4D3" strokeWidth="6" fill="transparent" strokeDasharray="201.06" strokeDashoffset={201.06 - (percent / 100) * 201.06} className="transition-all duration-300" />
                            </svg>
                            <span className="absolute text-xs font-serif font-semibold text-[#7D9D85]">{percent}%</span>
                          </div>
                          <div>
                            <span className="text-2xl font-serif text-stone-800 dark:text-stone-100">{extConsumed}</span>
                            <span className="text-[10px] text-stone-400 block mt-0.5">Logged out of {simGoalLiters}L Goal</span>
                          </div>
                        </div>

                        {/* Weather Widget */}
                        <div className="border border-stone-100 dark:border-stone-800 bg-white dark:bg-stone-900 rounded-2xl p-3 flex justify-between items-center text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-xl">{isSimHot ? "☀️" : "☁️"}</span>
                            <div>
                              <strong className="font-serif text-stone-800 dark:text-stone-200">{simWeatherTemp}°C</strong>
                              <p className="text-[10px] text-stone-400 capitalize">{systemWeather?.condition || "Sunny"} in {extProfile.city}</p>
                            </div>
                          </div>
                          <span className={`text-[9px] font-semibold p-1 px-2 rounded-lg ${isSimHot ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400' : 'bg-[#7D9D85]/10 text-[#7D9D85]'}`}>
                            {isSimHot ? "Goal +500ml Heat Booster" : "Climate Goal Set"}
                          </span>
                        </div>

                        {/* Alarm schedule info */}
                        <div className="bg-stone-50 dark:bg-stone-850 p-2.5 border border-stone-100 dark:border-stone-850 rounded-xl text-[10px] flex justify-between items-center">
                          <span className="text-stone-400">⏰ Next Reminder</span>
                          <span className="font-semibold text-stone-600 dark:text-stone-300">Every {simInterval} min ({simNumReminders}x daily)</span>
                        </div>

                        {/* Quick log buttons */}
                        <div className="space-y-2">
                          <span className="text-[9px] font-bold text-stone-400 uppercase tracking-wider block">Log Water Break</span>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => addSimulatedWater(250)}
                              className="py-2 border border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-850 hover:border-[#7D9D85] hover:bg-[#7D9D85]/5 text-xs font-semibold rounded-xl cursor-pointer transition-all text-center flex items-center justify-center gap-1 text-stone-700 dark:text-stone-200"
                            >
                              🥛 +250 ml
                            </button>
                            <button
                              onClick={() => addSimulatedWater(500)}
                              className="py-2 border border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-850 hover:border-[#7D9D85] hover:bg-[#7D9D85]/5 text-xs font-semibold rounded-xl cursor-pointer transition-all text-center flex items-center justify-center gap-1 text-stone-700 dark:text-stone-200"
                            >
                              🧴 +500 ml
                            </button>
                          </div>
                        </div>

                        {/* Bottom links */}
                        <div className="border-t border-stone-100 dark:border-stone-850 pt-2.5 mt-2 flex justify-between items-center text-[10px]">
                          <button
                            onClick={() => {
                              if (confirm("Reset extension water tracker?")) {
                                setExtConsumed(0);
                                triggerSimulatedNotification("Reset Complete!", "Simulated extension water tracker has been cleared.");
                              }
                            }}
                            className="text-rose-500 hover:text-rose-600 font-bold cursor-pointer"
                          >
                            Reset Today
                          </button>
                          <span className="text-stone-200 dark:text-stone-800">|</span>
                          <button
                            onClick={() => {
                              const alarms = [
                                "Take a water break for better focus! 🚀",
                                "Time to hydrate! Sip some fresh water 💧",
                                "Don't ignore your health. Take a sip 👀"
                              ];
                              const rand = alarms[Math.floor(Math.random() * alarms.length)];
                              triggerSimulatedNotification("Hydration Reminder! 💧", rand);
                            }}
                            className="text-[#7D9D85] hover:text-[#67826E] font-bold cursor-pointer"
                          >
                            Test Alarm Alert
                          </button>
                        </div>
                      </div>
                    )}
                  </main>
                </div>
              )}

            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
