import React, { useState, useEffect } from "react";
import { UserProfile } from "../types";
import { User, Weight, Navigation, Settings, HelpCircle, Coffee, Clock, Brain } from "lucide-react";
import { calculateHydrationPlan } from "../lib/hydrationEngine";

interface OnboardingProps {
  initialProfile?: UserProfile | null;
  onSubmit: (profile: UserProfile) => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ initialProfile, onSubmit }) => {
  const [name, setName] = useState(initialProfile?.name || "");
  const [age, setAge] = useState<number>(initialProfile?.age || 28);
  const [weight, setWeight] = useState<number>(initialProfile?.weight || 70);
  const [gender, setGender] = useState(initialProfile?.gender || "Male");
  const [workType, setWorkType] = useState<"WFH" | "Office" | "Field">(
    initialProfile?.workType || "Office"
  );
  const [activityLevel, setActivityLevel] = useState<"Low" | "Medium" | "High">(
    initialProfile?.activityLevel || "Medium"
  );
  const [wakeTime, setWakeTime] = useState(initialProfile?.wakeTime || "07:00");
  const [sleepTime, setSleepTime] = useState(initialProfile?.sleepTime || "23:00");

  // New AI Engine States
  const [personality, setPersonality] = useState<"Professional" | "Friendly" | "Funny" | "Minimal" | "Coach" | "Doctor">(
    initialProfile?.personality || "Friendly"
  );
  const [workStart, setWorkStart] = useState(initialProfile?.workStart || "09:00");
  const [workEnd, setWorkEnd] = useState(initialProfile?.workEnd || "17:00");
  const [teaCups, setTeaCups] = useState<number>(initialProfile?.teaCups || 0);
  const [coffeeCups, setCoffeeCups] = useState<number>(initialProfile?.coffeeCups || 0);
  const [outdoorExposure, setOutdoorExposure] = useState<"Low" | "Medium" | "High">(
    initialProfile?.outdoorExposure || "Medium"
  );

  // Geolocation & Weather States
  const [lat, setLat] = useState<number | null>(initialProfile?.latitude || null);
  const [lon, setLon] = useState<number | null>(initialProfile?.longitude || null);
  const [locationStatus, setLocationStatus] = useState<"not_requested" | "granted" | "denied" | "without_weather">(
    initialProfile?.locationStatus || "not_requested"
  );
  const [geocodedAddress, setGeocodedAddress] = useState<{ city: string; state?: string; country?: string } | null>(
    initialProfile ? { city: initialProfile.city, state: initialProfile.state, country: initialProfile.country } : null
  );
  const [localWeather, setLocalWeather] = useState<any>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);

  // Trigger geolocation on first mount if not already geocoded
  useEffect(() => {
    if (locationStatus === "not_requested" && !initialProfile) {
      requestGeolocation();
    }
  }, []);

  const requestGeolocation = () => {
    setLoadingLocation(true);
    if (!navigator.geolocation) {
      setLocationStatus("denied");
      setLoadingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setLat(latitude);
        setLon(longitude);
        setLocationStatus("granted");
        setLoadingLocation(false);

        // Fetch Reverse Geocode
        try {
          const res = await fetch(`/api/geocode?lat=${latitude}&lon=${longitude}`);
          if (res.ok) {
            const data = await res.json();
            setGeocodedAddress(data);

            // Fetch Weather for Coordinates
            const weatherRes = await fetch(`/api/weather?lat=${latitude}&lon=${longitude}`);
            if (weatherRes.ok) {
              const weatherData = await weatherRes.json();
              setLocalWeather(weatherData);
            }
          }
        } catch (err) {
          console.error("Failed to geocode or fetch weather:", err);
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        setLocationStatus("denied");
        setLoadingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleContinueWithoutWeather = () => {
    setLocationStatus("without_weather");
    setGeocodedAddress({ city: "Delhi", state: "", country: "India" });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    onSubmit({
      name,
      age,
      weight,
      gender,
      workType,
      activityLevel,
      wakeTime,
      sleepTime,
      city: geocodedAddress?.city || "Delhi",
      state: geocodedAddress?.state,
      country: geocodedAddress?.country,
      latitude: lat || undefined,
      longitude: lon || undefined,
      locationStatus,
      
      // New AI fields
      personality,
      workStart,
      workEnd,
      teaCups,
      coffeeCups,
      outdoorExposure,
    });
  };

  return (
    <div className="bg-white dark:bg-[#1E1C1A] border border-stone-200 dark:border-stone-800 rounded-[2rem] p-6 sm:p-8 shadow-sm max-w-xl mx-auto transition-all duration-300">
      <div className="text-center mb-8">
        <span className="text-4xl">💧</span>
        <h2 className="text-2xl font-serif font-light text-stone-900 dark:text-stone-100 mt-3 tracking-tight">
          Configure Your Hydration Profile
        </h2>
        <p className="text-sm text-stone-500 dark:text-stone-400 mt-2 max-w-md mx-auto">
          We use your biology, daily schedule, and local weather patterns to calibrate your custom, optimal water intake and reminder system.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Name */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-[#7D9D85]" /> First Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Enter your first name"
            className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors"
          />
        </div>

        {/* Age & Weight Row */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
              Age (years)
            </label>
            <input
              type="number"
              value={age}
              onChange={(e) => setAge(parseInt(e.target.value) || 0)}
              required
              min="1"
              max="120"
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider flex items-center gap-1">
              <Weight className="w-3.5 h-3.5 text-[#7D9D85]" /> Weight (kg)
            </label>
            <input
              type="number"
              value={weight}
              onChange={(e) => setWeight(parseInt(e.target.value) || 0)}
              required
              min="10"
              max="300"
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors"
            />
          </div>
        </div>

        {/* Gender */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
            Gender
          </label>
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors cursor-pointer"
          >
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other / Prefer not to say</option>
          </select>
        </div>

        {/* Work Setting & Activity Level */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
              Work Environment
            </label>
            <select
              value={workType}
              onChange={(e) => setWorkType(e.target.value as any)}
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors cursor-pointer"
            >
              <option value="WFH">WFH (Home)</option>
              <option value="Office">Office (Desk)</option>
              <option value="Field">Field (On site)</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
              Activity Level
            </label>
            <select
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as any)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#EAE7DC] dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors cursor-pointer"
            >
              <option value="Low">Low (Mostly Sitting)</option>
              <option value="Medium">Medium (Moderate walking)</option>
              <option value="High">High (Highly Active)</option>
            </select>
          </div>
        </div>

        {/* Wake up & Sleep Times */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
              Wake Up Time
            </label>
            <input
              type="time"
              value={wakeTime}
              onChange={(e) => setWakeTime(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
              Sleep Time
            </label>
            <input
              type="time"
              value={sleepTime}
              onChange={(e) => setSleepTime(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors"
            />
          </div>
        </div>

        {/* Working Hours Start & End */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#7D9D85]" /> Work Hours Start
            </label>
            <input
              type="time"
              value={workStart}
              onChange={(e) => setWorkStart(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#7D9D85]" /> Work Hours End
            </label>
            <input
              type="time"
              value={workEnd}
              onChange={(e) => setWorkEnd(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors"
            />
          </div>
        </div>

        {/* Tea & Coffee Cups Row */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider flex items-center gap-1">
              <Coffee className="w-3.5 h-3.5 text-[#7D9D85]" /> Daily Tea (cups)
            </label>
            <input
              type="number"
              min="0"
              max="15"
              value={teaCups}
              onChange={(e) => setTeaCups(parseInt(e.target.value) || 0)}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider flex items-center gap-1">
              <Coffee className="w-3.5 h-3.5 text-[#7D9D85]" /> Daily Coffee (cups)
            </label>
            <input
              type="number"
              min="0"
              max="15"
              value={coffeeCups}
              onChange={(e) => setCoffeeCups(parseInt(e.target.value) || 0)}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors"
            />
          </div>
        </div>

        {/* AI Reminder Personality & Outdoor Exposure */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider flex items-center gap-1">
              <Brain className="w-3.5 h-3.5 text-[#7D9D85]" /> AI Personality
            </label>
            <select
              value={personality}
              onChange={(e) => setPersonality(e.target.value as any)}
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors cursor-pointer"
            >
              <option value="Friendly">Friendly 😊</option>
              <option value="Funny">Funny 🤪</option>
              <option value="Professional">Professional 📊</option>
              <option value="Minimal">Minimal 💧</option>
              <option value="Coach">Coach 🏆</option>
              <option value="Doctor">Doctor 🩺</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
              Outdoor Exposure
            </label>
            <select
              value={outdoorExposure}
              onChange={(e) => setOutdoorExposure(e.target.value as any)}
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#7D9D85]/20 focus:border-[#7D9D85] transition-colors cursor-pointer"
            >
              <option value="Low">Low (Air conditioned)</option>
              <option value="Medium">Medium (Occasional sun)</option>
              <option value="High">High (Constant heat/moving)</option>
            </select>
          </div>
        </div>

        {/* Geolocation Section */}
        <div className="space-y-2 border-t border-stone-100 dark:border-stone-800 pt-4">
          <label className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider flex items-center gap-1.5">
            📍 Location & Climate Calibrator
          </label>
          
          {loadingLocation && (
            <div className="flex items-center gap-2.5 p-4 bg-stone-50 dark:bg-stone-850 rounded-xl border border-stone-100 dark:border-stone-800/60 animate-pulse">
              <span className="text-lg">🛰️</span>
              <span className="text-xs text-stone-500">Detecting coordinates and loading local weather patterns...</span>
            </div>
          )}

          {!loadingLocation && locationStatus === "granted" && geocodedAddress && (
            <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-100 dark:border-stone-800 rounded-2xl space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-700 dark:text-emerald-400">Current Position</h4>
                  <p className="text-sm font-semibold text-stone-800 dark:text-stone-200 mt-0.5">
                    {geocodedAddress.city}, {geocodedAddress.country}
                  </p>
                </div>
                <span className="text-[9px] font-extrabold uppercase bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-400 px-2 py-0.5 rounded-full">
                  Location Connected
                </span>
              </div>
              
              {localWeather && (
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-emerald-100/30 dark:border-stone-800 text-xs">
                  <div>
                    <span className="text-stone-400 dark:text-stone-500 text-[10px] block uppercase font-bold">Climate</span>
                    <strong className="text-stone-700 dark:text-stone-300 font-bold text-sm">🌡️ {localWeather.temp}°C ({localWeather.condition})</strong>
                  </div>
                  <div>
                    <span className="text-stone-400 dark:text-stone-500 text-[10px] block uppercase font-bold">Humidity</span>
                    <strong className="text-stone-700 dark:text-stone-300 font-bold text-sm">💧 {localWeather.humidity}%</strong>
                  </div>
                </div>
              )}
            </div>
          )}

          {!loadingLocation && locationStatus === "denied" && (
            <div className="p-4 bg-rose-50/60 dark:bg-rose-950/10 border border-rose-100 dark:border-stone-800 rounded-2xl space-y-3">
              <div className="flex gap-2.5 items-start">
                <span className="text-lg">⚠️</span>
                <div>
                  <h4 className="text-xs font-bold text-rose-700 dark:text-rose-400">Automatic weather updates require your location.</h4>
                  <p className="text-[11px] text-rose-600 dark:text-rose-500 mt-0.5">
                    To calibrate dynamic daily targets and frequency alarms, please grant browser location access.
                  </p>
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={requestGeolocation}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
                >
                  Allow Location
                </button>
                <button
                  type="button"
                  onClick={handleContinueWithoutWeather}
                  className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                >
                  Continue Without Weather
                </button>
              </div>
            </div>
          )}

          {!loadingLocation && locationStatus === "without_weather" && (
            <div className="p-4 bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-800 rounded-2xl flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-lg">📴</span>
                <div>
                  <h4 className="text-xs font-bold text-stone-600 dark:text-stone-300">Offline Climate Calibration</h4>
                  <p className="text-[10px] text-stone-400">Reminders will use standard intervals without weather adjustments.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={requestGeolocation}
                className="px-2.5 py-1 bg-[#7D9D85] text-white text-[10px] font-bold rounded-lg cursor-pointer"
              >
                Enable GPS
              </button>
            </div>
          )}

          {/* Privacy block */}
          <div className="text-[10px] text-stone-400 dark:text-stone-500 leading-relaxed bg-stone-50 dark:bg-stone-800/10 p-3.5 rounded-xl border border-stone-100 dark:border-stone-800">
            🔒 <strong>Privacy Statement:</strong> Your location is only used to calculate local weather. GPS data is stored only on your device. No location data is uploaded to any server.
          </div>
        </div>

        {/* Live Calculation Preview */}
        {(() => {
          const simulatedPlan = calculateHydrationPlan(
            {
              name: name || "friend",
              age,
              weight,
              gender,
              workType,
              activityLevel,
              wakeTime,
              sleepTime,
              city: geocodedAddress?.city || "Delhi",
              locationStatus,
              personality,
              workStart,
              workEnd,
              teaCups,
              coffeeCups,
              outdoorExposure,
            },
            localWeather ? {
              temp: localWeather.temp,
              humidity: localWeather.humidity,
              condition: localWeather.condition,
              city: geocodedAddress?.city || "Delhi",
              lastFetched: Date.now()
            } : null
          );

          return (
            <div className="bg-[#7D9D85]/5 dark:bg-[#7D9D85]/10 border border-[#7D9D85]/20 p-5 rounded-2xl space-y-3">
              <div className="flex items-center gap-2 text-stone-800 dark:text-stone-200">
                <Brain className="w-4 h-4 text-[#7D9D85] animate-pulse" />
                <h4 className="text-xs font-bold tracking-tight uppercase text-stone-600 dark:text-stone-400">AI Live Hydration Preview</h4>
              </div>
              
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="bg-white dark:bg-stone-900 border border-stone-100 dark:border-stone-800 p-2.5 rounded-xl text-center">
                  <span className="text-[9px] uppercase font-bold text-stone-400 block mb-0.5">Today's Goal</span>
                  <strong className="text-sm font-semibold text-[#7D9D85] dark:text-emerald-400">{(simulatedPlan.todayGoal / 1000).toFixed(2)} Liters</strong>
                </div>
                <div className="bg-white dark:bg-stone-900 border border-stone-100 dark:border-stone-800 p-2.5 rounded-xl text-center">
                  <span className="text-[9px] uppercase font-bold text-stone-400 block mb-0.5">Expected Glasses</span>
                  <strong className="text-sm font-semibold text-stone-800 dark:text-stone-100">{simulatedPlan.glassesTarget} <span className="text-[9px] text-stone-400">({(simulatedPlan.todayGoal / simulatedPlan.glassesTarget).toFixed(0)}ml ea.)</span></strong>
                </div>
                <div className="bg-white dark:bg-stone-900 border border-stone-100 dark:border-stone-800 p-2.5 rounded-xl text-center">
                  <span className="text-[9px] uppercase font-bold text-stone-400 block mb-0.5">Frequency Alarm</span>
                  <strong className="text-xs font-semibold text-stone-800 dark:text-stone-100">Every {simulatedPlan.reminderInterval} mins</strong>
                </div>
                <div className="bg-white dark:bg-stone-900 border border-stone-100 dark:border-stone-800 p-2.5 rounded-xl text-center">
                  <span className="text-[9px] uppercase font-bold text-stone-400 block mb-0.5">Climate & Caffeine</span>
                  <strong className="text-[10px] font-semibold text-stone-700 dark:text-stone-300 block leading-tight">
                    {simulatedPlan.caffeineBonus > 0 ? `+${simulatedPlan.caffeineBonus}ml (Caff)` : ""}
                    {simulatedPlan.weatherBonus !== 0 ? ` ${simulatedPlan.weatherBonus > 0 ? "+" : ""}${simulatedPlan.weatherBonus}ml (Weather)` : ""}
                    {simulatedPlan.caffeineBonus === 0 && simulatedPlan.weatherBonus === 0 ? "Standard baselines" : ""}
                  </strong>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Submit */}
        <button
          type="submit"
          className="w-full py-3 bg-[#7D9D85] hover:bg-[#67826E] active:bg-[#526958] text-white font-semibold rounded-xl shadow-md shadow-[#7D9D85]/20 active:scale-[0.99] transition-all cursor-pointer"
        >
          {initialProfile ? "Save Profile Changes" : "Create Personal Hydration Routine"}
        </button>
      </form>
    </div>
  );
};
