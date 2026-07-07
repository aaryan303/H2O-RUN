import React, { useState } from "react";
import { UserProfile, HydrationTracker, WeatherData } from "../types";
import { 
  Sun, Droplet, Clock, Sliders, Calendar, Wind, AlertCircle, MapPin, RotateCcw
} from "lucide-react";
import { calculateHydrationPlan } from "../lib/hydrationEngine";

interface DashboardProps {
  profile: UserProfile;
  tracker: HydrationTracker;
  weather: WeatherData | null;
  onAddWater: (amount: number, type: string) => void;
  onReset: () => void;
  onEditProfile: () => void;
  onTriggerNotification: () => void;
  onRefreshWeather: () => void;
  onReRequestLocation: () => void;
  onResetLocation: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  profile,
  tracker,
  weather,
  onAddWater,
  onReset,
  onEditProfile,
  onTriggerNotification,
  onRefreshWeather,
  onReRequestLocation,
  onResetLocation,
}) => {
  const [customAmount, setCustomAmount] = useState<string>("");

  // standard AI Hydration Engine plan
  const plan = calculateHydrationPlan(profile, weather);
  const adjustedGoalMl = plan.todayGoal;
  const goalLiters = (adjustedGoalMl / 1000).toFixed(2);
  const percent = Math.min(Math.round((tracker.consumed / adjustedGoalMl) * 100), 100);
  const intervalMinutes = plan.reminderInterval;

  // Derive waking hours for display
  const [wakeH, wakeM] = (profile.wakeTime || "07:00").split(":").map(Number);
  const [sleepH, sleepM] = (profile.sleepTime || "23:00").split(":").map(Number);
  const wakeDecimal = wakeH + wakeM / 60;
  const sleepDecimal = sleepH + sleepM / 60;
  const wakingHours = sleepDecimal > wakeDecimal ? sleepDecimal - wakeDecimal : (24 - wakeDecimal) + sleepDecimal;

  const handleCustomAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseInt(customAmount);
    if (amount && amount > 0) {
      onAddWater(amount, "Custom");
      setCustomAmount("");
    }
  };

  // SVGs Progress circle math
  const radius = 80;
  const circumference = 2 * Math.PI * radius; // ~502.65
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* LEFT COLUMN: Tracker Dial & History (7 Cols) */}
      <div className="lg:col-span-7 space-y-6">
        
        {/* PROGRESS CARD */}
        <div className="bg-white dark:bg-[#1E1C1A] border border-stone-200 dark:border-stone-800 rounded-[2rem] p-6 shadow-sm relative overflow-hidden transition-all duration-300">
          <div className="flex justify-between items-start mb-6">
            <div>
              <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">Hydration Level</span>
              <h3 className="text-xl font-serif font-light text-stone-900 dark:text-stone-100 flex items-center gap-2 mt-0.5">
                <Droplet className="w-5 h-5 text-[#A6C4D3] fill-[#A6C4D3]/10" /> Today's Tracker
              </h3>
            </div>
            <div className="px-3 py-1 bg-[#F1F5F2] dark:bg-stone-800 text-[#7D9D85] dark:text-stone-300 font-semibold text-xs rounded-full border border-stone-100 dark:border-stone-700">
              Goal: {goalLiters} Liters
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-8 py-4">
            {/* SVG Circular Dial */}
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg className="transform -rotate-90 w-44 h-44">
                <circle
                  cx="88"
                  cy="88"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="12"
                  fill="transparent"
                  className="text-stone-100 dark:text-stone-800"
                />
                <circle
                  cx="88"
                  cy="88"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="12"
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="text-[#A6C4D3] dark:text-[#A6C4D3] stroke-linecap-round transition-all duration-500 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-serif font-light text-stone-900 dark:text-stone-100 tracking-tight">
                  {tracker.consumed}
                </span>
                <span className="text-xs text-stone-400 dark:text-stone-500 mt-0.5">
                  ml / {adjustedGoalMl}ml
                </span>
                <span className={`text-[10px] font-bold mt-2 px-2 py-0.5 rounded-full ${percent >= 100 ? 'bg-[#E2EBE5] text-[#7D9D85]' : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400'}`}>
                  {percent}% Done
                </span>
              </div>
            </div>

            {/* Quick Logging Buttons */}
            <div className="flex-1 w-full space-y-4">
              <div>
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2">Quick Log Drink</h4>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => onAddWater(250, "Glass")}
                    className="flex flex-col items-center p-3 border border-stone-200 dark:border-stone-800 hover:border-[#7D9D85] dark:hover:border-[#7D9D85] bg-stone-50/50 dark:bg-stone-800/30 hover:bg-[#7D9D85]/10 rounded-2xl transition-all text-center cursor-pointer group"
                  >
                    <span className="text-xl group-hover:scale-110 transition-transform">🥛</span>
                    <span className="text-sm font-semibold text-stone-700 dark:text-stone-300 mt-1.5">+250 ml</span>
                    <span className="text-[10px] text-stone-400 dark:text-stone-500 mt-0.5">Glass of Water</span>
                  </button>
                  <button
                    onClick={() => onAddWater(500, "Bottle")}
                    className="flex flex-col items-center p-3 border border-stone-200 dark:border-stone-800 hover:border-[#7D9D85] dark:hover:border-[#7D9D85] bg-stone-50/50 dark:bg-stone-800/30 hover:bg-[#7D9D85]/10 rounded-2xl transition-all text-center cursor-pointer group"
                  >
                    <span className="text-xl group-hover:scale-110 transition-transform">🧴</span>
                    <span className="text-sm font-semibold text-stone-700 dark:text-stone-300 mt-1.5">+500 ml</span>
                    <span className="text-[10px] text-stone-400 dark:text-stone-500 mt-0.5">Standard Flask</span>
                  </button>
                </div>
              </div>

              {/* Custom ml form */}
              <form onSubmit={handleCustomAdd} className="flex gap-2">
                <input
                  type="number"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="Custom intake (e.g., 330ml)"
                  min="10"
                  max="2000"
                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800/50 text-stone-800 dark:text-stone-200 focus:outline-none focus:border-[#7D9D85]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#7D9D85] hover:bg-[#67826E] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  Log
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* LOG HISTORY */}
        <div className="bg-white dark:bg-[#1E1C1A] border border-stone-200 dark:border-stone-800 rounded-[2rem] p-6 shadow-sm transition-all duration-300">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-serif font-light text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-stone-400" /> Logged Intake History
            </h3>
            <span className="text-xs text-stone-400 font-medium">Today</span>
          </div>

          {tracker.history.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-stone-200 dark:border-stone-800/40 rounded-[1.5rem]">
              <p className="text-sm text-stone-400 dark:text-stone-500">No water logged yet today. Take a glass and start tracking!</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {tracker.history.slice().reverse().map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-3 border border-stone-100 dark:border-stone-800/50 bg-stone-50/30 dark:bg-stone-850/10 rounded-xl hover:bg-stone-100/50 dark:hover:bg-stone-800/20 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg">
                      {log.type === "Glass" ? "🥛" : log.type === "Bottle" ? "🧴" : "💧"}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-stone-700 dark:text-stone-300">
                        +{log.amount} ml
                      </p>
                      <p className="text-[10px] text-stone-400">
                        Logged {log.type === "Sandbox Sync" ? "via Sandbox Synchronization" : `as ${log.type}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-stone-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {log.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Settings, Weather, Reminders (5 Cols) */}
      <div className="lg:col-span-5 space-y-6">
        
        {/* WEATHER INTEGRATION */}
        <div className="bg-white dark:bg-[#1E1C1A] border border-stone-200 dark:border-stone-800 rounded-[2rem] p-6 shadow-sm transition-all duration-300">
          <div className="flex items-center gap-1.5 mb-4">
            <MapPin className="w-4 h-4 text-[#7D9D85]" />
            <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider">📍 Climate Dashboard</h4>
          </div>

          {weather && profile.locationStatus !== "without_weather" ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-stone-50/60 dark:bg-stone-800/10 p-4 rounded-2xl border border-stone-100 dark:border-stone-800/60 hover:bg-[#7D9D85]/5 transition-all duration-300">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-white dark:bg-stone-800 flex items-center justify-center text-xl shadow-xs border border-stone-150 dark:border-stone-700">
                    {weather.condition.toLowerCase().includes("sunny") || weather.condition.toLowerCase().includes("clear") ? "☀️" : "☁️"}
                  </div>
                  <div>
                    <h5 className="font-serif text-stone-900 dark:text-stone-100 text-base font-light tracking-tight">
                      {weather.temp}°C
                    </h5>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 capitalize tracking-wide font-semibold mt-0.5">
                      {weather.condition} in {weather.city || "Detected Location"}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[9px] uppercase font-bold text-stone-400 block tracking-wider">Humidity</span>
                  <span className="text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center justify-end gap-1 mt-1">
                    <Wind className="w-3.5 h-3.5 text-stone-400" /> {weather.humidity}%
                  </span>
                </div>
              </div>

              {/* Climate Adjustment Details */}
              <div className="space-y-2">
                {plan.weatherBonus > 0 && (
                  <div className="flex gap-2.5 items-start p-3 bg-amber-50/75 dark:bg-amber-950/10 text-amber-700 dark:text-amber-400 border border-amber-100 dark:border-stone-800 rounded-xl text-xs">
                    <Sun className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-bold">Climate Boost Applied (+{plan.weatherBonus}ml)</strong>
                      <p className="opacity-95 mt-0.5 leading-relaxed">
                        At {weather.temp}°C and {weather.humidity}% humidity, your body loses moisture faster. Dynamic targets adjusted upward.
                      </p>
                    </div>
                  </div>
                )}

                {plan.weatherBonus < 0 && (
                  <div className="flex gap-2.5 items-start p-3 bg-sky-50/75 dark:bg-sky-950/10 text-sky-700 dark:text-sky-400 border border-sky-100 dark:border-stone-800 rounded-xl text-xs">
                    <Droplet className="w-4 h-4 text-sky-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-bold">Rain Cooling Discount ({plan.weatherBonus}ml)</strong>
                      <p className="opacity-95 mt-0.5 leading-relaxed">
                        With wet rainy weather conditions, sweating and respiratory water losses are reduced. Targets optimized downward.
                      </p>
                    </div>
                  </div>
                )}

                {plan.weatherBonus === 0 && (
                  <div className="flex gap-2.5 items-start p-3 bg-[#F1F5F2] dark:bg-stone-850/30 text-[#556B2F] dark:text-stone-400 border border-[#E2EBE5] dark:border-stone-800 rounded-xl text-xs">
                    <Droplet className="w-4 h-4 text-[#7D9D85] flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-bold">Climate Fully Calibrated</strong>
                      <p className="opacity-95 mt-0.5 leading-relaxed">
                        Your immediate local weather profile ({weather.temp}°C, {weather.humidity}% humidity) is comfortable. Dynamic targets are operating at baseline.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-800 rounded-2xl text-center">
              <span className="text-2xl">📴</span>
              <h5 className="text-xs font-bold text-stone-600 dark:text-stone-300 mt-2">Climate Calibration Offline</h5>
              <p className="text-[10px] text-stone-400 mt-1">Weather dynamic adjustments are disabled because location connection is inactive or denied.</p>
            </div>
          )}
        </div>

        {/* LOCATION & PRIVACY SETTINGS PANEL */}
        <div className="bg-white dark:bg-[#1E1C1A] border border-stone-200 dark:border-stone-800 rounded-[2rem] p-6 shadow-sm transition-all duration-300">
          <div className="flex items-center gap-1.5 mb-4">
            <Sliders className="w-4 h-4 text-[#7D9D85]" />
            <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Location & Privacy Settings</h4>
          </div>

          <div className="space-y-4 text-xs">
            <div className="space-y-2.5">
              <div className="flex justify-between items-center py-1 border-b border-stone-100 dark:border-stone-800/60">
                <span className="text-stone-500">Location Status</span>
                <span className={`font-bold uppercase text-[9px] px-2 py-0.5 rounded-full ${
                  profile.locationStatus === "granted"
                    ? "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-850 dark:text-emerald-400"
                    : profile.locationStatus === "denied"
                    ? "bg-rose-100 dark:bg-rose-950/40 text-rose-850 dark:text-rose-400"
                    : "bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400"
                }`}>
                  {profile.locationStatus === "granted" ? "Connected (GPS)" : profile.locationStatus === "denied" ? "Permission Denied" : "Without Weather"}
                </span>
              </div>

              <div className="flex justify-between items-center py-1 border-b border-stone-100 dark:border-stone-800/60">
                <span className="text-stone-500">Current City</span>
                <span className="font-semibold text-stone-800 dark:text-stone-200">
                  {profile.locationStatus === "granted" && weather ? weather.city : profile.city || "Not connected"}
                </span>
              </div>

              <div className="flex justify-between items-center py-1 border-b border-stone-100 dark:border-stone-800/60">
                <span className="text-stone-500">Current Temperature</span>
                <span className="font-semibold text-stone-800 dark:text-stone-200">
                  {weather && profile.locationStatus !== "without_weather" ? `${weather.temp}°C` : "N/A"}
                </span>
              </div>

              {weather && weather.heatIndex !== undefined && profile.locationStatus !== "without_weather" && (
                <div className="flex justify-between items-center py-1 border-b border-stone-100 dark:border-stone-800/60">
                  <span className="text-stone-500">Heat Index</span>
                  <span className="font-semibold text-stone-800 dark:text-stone-200">
                    {weather.heatIndex}°C
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center py-1 border-b border-stone-100 dark:border-stone-800/60">
                <span className="text-stone-500">Last Weather Update</span>
                <span className="font-semibold text-stone-800 dark:text-stone-200">
                  {weather && profile.locationStatus !== "without_weather"
                    ? `${Math.max(0, Math.round((Date.now() - weather.lastFetched) / 60000))} min ago` 
                    : "N/A"}
                </span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-3 gap-2 pt-1.5">
              <button
                onClick={onRefreshWeather}
                disabled={profile.locationStatus === "without_weather"}
                className="px-1.5 py-2 bg-[#F1F5F2] hover:bg-[#7D9D85] disabled:opacity-50 disabled:hover:bg-[#F1F5F2] disabled:hover:text-[#7D9D85] dark:bg-stone-800 hover:text-white text-[#7D9D85] dark:text-stone-300 font-bold text-[10px] rounded-lg border border-stone-100 dark:border-stone-700 transition-all cursor-pointer shadow-xs flex items-center justify-center text-center leading-tight"
                title="Refresh current weather details"
              >
                Refresh Weather
              </button>
              <button
                onClick={onReRequestLocation}
                className="px-1.5 py-2 bg-[#FDFBF7] hover:bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-350 font-bold text-[10px] rounded-lg border border-stone-100 dark:border-stone-700 transition-all cursor-pointer shadow-xs flex items-center justify-center text-center leading-tight"
                title="Re-request browser location permission"
              >
                Re-request GPS
              </button>
              <button
                onClick={onResetLocation}
                className="px-1.5 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-stone-800 text-rose-700 dark:text-rose-400 font-bold text-[10px] rounded-lg border border-rose-100 dark:border-stone-700 transition-all cursor-pointer shadow-xs flex items-center justify-center text-center leading-tight"
                title="Opt out of GPS tracking and reset location"
              >
                Reset Location
              </button>
            </div>

            {/* Privacy Compliance Statement */}
            <p className="text-[10px] text-stone-400 dark:text-stone-500 leading-normal bg-stone-50/50 dark:bg-stone-800/10 p-3 rounded-xl border border-stone-100 dark:border-stone-800">
              🔒 <strong>Privacy Statement:</strong> Your location is only used to calculate weather. GPS data is stored only on your device. No location data is uploaded to any server.
            </p>
          </div>
        </div>

        {/* SMART REMINDERS SECTION */}
        <div className="bg-white dark:bg-[#1E1C1A] border border-stone-200 dark:border-stone-800 rounded-[2rem] p-6 shadow-sm transition-all duration-300">
          <div className="flex items-center gap-1.5 mb-4">
            <Clock className="w-4 h-4 text-stone-400" />
            <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Adaptive Reminder Intervals</h4>
          </div>

          <div className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between text-xs text-stone-500">
                <span>Active Cycle</span>
                <span className="font-semibold text-stone-800 dark:text-stone-200">
                  {profile.wakeTime} - {profile.sleepTime} ({wakingHours.toFixed(1)} hrs)
                </span>
              </div>
              <div className="flex justify-between text-xs text-stone-500">
                <span>Target Glasses (250ml)</span>
                <span className="font-semibold text-stone-800 dark:text-stone-200">
                  {plan.glassesTarget} cups / day
                </span>
              </div>
              <div className="flex justify-between text-xs text-stone-500 border-t border-stone-100 dark:border-stone-800/80 pt-3">
                <span>Frequency Alarm Gap</span>
                <span className="font-bold text-[#7D9D85] text-sm">
                  Every {intervalMinutes} min
                </span>
              </div>
            </div>

            {/* Simulated Alarm Trigger */}
            <div className="border border-stone-100 dark:border-stone-800 bg-[#FDFBF7] dark:bg-stone-800/10 p-3 rounded-xl flex flex-col items-center justify-center text-center gap-2">
              <p className="text-[10px] text-stone-400 dark:text-stone-500 leading-normal max-w-[240px]">
                Want to test how the reminder alerts sound and look inside this applet? Try it now.
              </p>
              <button
                onClick={onTriggerNotification}
                className="w-full sm:w-auto px-4 py-1.5 bg-[#F1F5F2] hover:bg-[#7D9D85] hover:text-white dark:bg-stone-800/50 text-[#7D9D85] dark:text-stone-300 font-bold text-xs rounded-xl transition-all border border-stone-100 dark:border-stone-700 cursor-pointer shadow-sm"
              >
                Trigger Live Reminder Test
              </button>
            </div>
          </div>
        </div>

        {/* SYSTEM CONTROL ACTIONS */}
        <div className="flex gap-3 justify-between items-center bg-stone-50 dark:bg-stone-800/20 p-4 rounded-xl border border-stone-100 dark:border-stone-800/40">
          <button
            onClick={onEditProfile}
            className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 transition-colors font-semibold cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" /> Adjust Profile Settings
          </button>
          <button
            onClick={onReset}
            className="flex items-center gap-1.5 text-xs text-rose-500 hover:text-rose-600 transition-colors font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Logs
          </button>
        </div>

      </div>

    </div>
  );
};
