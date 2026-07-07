import { useState, useEffect } from "react";
import { UserProfile, HydrationTracker, WeatherData } from "./types";
import { Onboarding } from "./components/Onboarding";
import { Dashboard } from "./components/Dashboard";
import { AIPredictions } from "./components/AIPredictions";
import { ExtensionSimulator } from "./components/ExtensionSimulator";
import { SourceViewer } from "./components/SourceViewer";
import { 
  Droplet, Sliders, Play, Code, Sparkles, 
  Moon, Sun, CloudRain, Bell, RefreshCw, Layers 
} from "lucide-react";

export default function App() {
  // Application State
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [tracker, setTracker] = useState<HydrationTracker>({
    date: "",
    consumed: 0,
    history: [],
  });
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [activeTab, setActiveTab] = useState<"dashboard" | "coach" | "simulator" | "source">("dashboard");
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [fetchingWeather, setFetchingWeather] = useState<boolean>(false);
  
  // Custom slide-in alert notification
  const [webToast, setWebToast] = useState<{ title: string; body: string } | null>(null);

  // Load from LocalStorage on Mount
  useEffect(() => {
    // 1. Dark Mode
    const savedTheme = localStorage.getItem("aquasync_theme");
    if (savedTheme === "dark") {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    } else {
      setDarkMode(false);
      document.documentElement.classList.remove("dark");
    }

    // 2. Profile
    const savedProfile = localStorage.getItem("aquasync_profile");
    if (savedProfile) {
      try {
        const parsedProfile = JSON.parse(savedProfile);
        setProfile(parsedProfile);
      } catch (e) {
        console.error("Error parsing saved profile:", e);
      }
    }

    // 3. Hydration Tracker
    const savedTracker = localStorage.getItem("aquasync_tracker");
    const todayStr = getTodayString();
    if (savedTracker) {
      try {
        const parsedTracker = JSON.parse(savedTracker) as HydrationTracker;
        if (parsedTracker.date === todayStr) {
          setTracker(parsedTracker);
        } else {
          // New Day - Reset target
          const newTracker = { date: todayStr, consumed: 0, history: [] };
          setTracker(newTracker);
          localStorage.setItem("aquasync_tracker", JSON.stringify(newTracker));
        }
      } catch (e) {
        console.error("Error parsing saved tracker:", e);
        setTracker({ date: todayStr, consumed: 0, history: [] });
      }
    } else {
      setTracker({ date: todayStr, consumed: 0, history: [] });
    }
  }, []);

  // Distance calculation helper (Haversine Formula)
  const getDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Fetch weather using coordinates
  const fetchWeatherByCoords = async (latitude: number, longitude: number) => {
    setFetchingWeather(true);
    try {
      const response = await fetch(`/api/weather?lat=${latitude}&lon=${longitude}`);
      if (!response.ok) throw new Error("Weather coordinates request failed");
      const data = await response.json();
      setWeather({
        temp: data.temp,
        humidity: data.humidity,
        condition: data.condition,
        city: data.city,
        lastFetched: Date.now(),
        heatIndex: data.heatIndex,
      });
    } catch (e) {
      console.error("Error fetching weather from coordinates API:", e);
      if (profile?.city) {
        fetchWeatherForCity(profile.city);
      }
    } finally {
      setFetchingWeather(false);
    }
  };

  // Fetch weather using city name (fallback)
  const fetchWeatherForCity = async (city: string) => {
    setFetchingWeather(true);
    try {
      const response = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
      if (!response.ok) throw new Error("Weather request failed");
      const data = await response.json();
      setWeather({
        temp: data.temp,
        humidity: data.humidity,
        condition: data.condition,
        city: data.city,
        lastFetched: Date.now(),
        heatIndex: data.heatIndex,
      });
    } catch (e) {
      console.error("Error fetching weather from companion API:", e);
      setWeather({
        temp: 22,
        humidity: 60,
        condition: "Cloudy",
        city,
        lastFetched: Date.now(),
        heatIndex: 22,
      });
    } finally {
      setFetchingWeather(false);
    }
  };

  // Setup geolocation watch and weather interval
  useEffect(() => {
    if (!profile) return;

    // Initial weather fetch
    if (profile.latitude && profile.longitude && profile.locationStatus === "granted") {
      fetchWeatherByCoords(profile.latitude, profile.longitude);
    } else if (profile.city) {
      fetchWeatherForCity(profile.city);
    }

    // Interval to refresh weather every 30 minutes
    const interval = setInterval(() => {
      if (profile.latitude && profile.longitude && profile.locationStatus === "granted") {
        fetchWeatherByCoords(profile.latitude, profile.longitude);
      } else if (profile.city && profile.locationStatus !== "without_weather") {
        fetchWeatherForCity(profile.city);
      }
    }, 30 * 60 * 1000);

    // Continuous location change detection via watchPosition
    let watchId: number | null = null;
    if (profile.locationStatus === "granted" && navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          if (profile.latitude && profile.longitude) {
            const distance = getDistanceKm(profile.latitude, profile.longitude, latitude, longitude);
            if (distance > 5) {
              console.log(`[Location Watcher] User traveled ${distance.toFixed(2)} km. Recalibrating location...`);
              
              // Reverse Geocode and update profile
              try {
                const res = await fetch(`/api/geocode?lat=${latitude}&lon=${longitude}`);
                if (res.ok) {
                  const geoData = await res.json();
                  const updatedProfile: UserProfile = {
                    ...profile,
                    latitude,
                    longitude,
                    city: geoData.city,
                    state: geoData.state,
                    country: geoData.country,
                  };
                  setProfile(updatedProfile);
                  localStorage.setItem("aquasync_profile", JSON.stringify(updatedProfile));
                  
                  // Fetch new weather
                  await fetchWeatherByCoords(latitude, longitude);
                  
                  triggerToastNotification(
                    "Location Updated! 📍",
                    `We detected a new location: ${geoData.city}. Your climate hydration plan has been updated.`
                  );
                }
              } catch (err) {
                console.error("Failed to recalibrate location:", err);
              }
            }
          }
        },
        (err) => {
          console.error("Location watch error:", err);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
      );
    }

    return () => {
      clearInterval(interval);
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [profile?.latitude, profile?.longitude, profile?.locationStatus]);

  // Handle Dark Mode toggle
  const toggleDarkMode = () => {
    const nextMode = !darkMode;
    setDarkMode(nextMode);
    if (nextMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("aquasync_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("aquasync_theme", "light");
    }
  };

  // Helper: Today's date string
  const getTodayString = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  // Save profile state and sync storage
  const handleProfileSubmit = (newProfile: UserProfile) => {
    setProfile(newProfile);
    localStorage.setItem("aquasync_profile", JSON.stringify(newProfile));
    triggerToastNotification(
      "Profile Activated! 💧",
      `Welcome ${newProfile.name}! Daily target goal and alarm schedules configured.`
    );
  };

  // Log water intake
  const handleAddWater = (amount: number, type: string) => {
    const todayStr = getTodayString();
    setTracker((prev) => {
      const updatedHistory = [
        ...prev.history,
        {
          id: Math.random().toString(36).substr(2, 9),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          amount,
          type,
        },
      ];
      const updatedConsumed = prev.consumed + amount;
      const updatedTracker = {
        ...prev,
        consumed: updatedConsumed,
        history: updatedHistory,
      };

      localStorage.setItem("aquasync_tracker", JSON.stringify(updatedTracker));

      // Quick visual feedback chime
      playToneChime();

      return updatedTracker;
    });
  };

  // Reset local tracker
  const handleResetLogs = () => {
    if (confirm("Are you sure you want to clear your drinking log for today?")) {
      const todayStr = getTodayString();
      const clearedTracker = { date: todayStr, consumed: 0, history: [] };
      setTracker(clearedTracker);
      localStorage.setItem("aquasync_tracker", JSON.stringify(clearedTracker));
      triggerToastNotification("Logs Cleared 🔄", "Today's logged hydration metrics have been reset.");
    }
  };

  // Audio chimes
  const playToneChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(700, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1100, audioCtx.currentTime + 0.15);
      
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.3);
    } catch (e) {
      console.warn("Audio Context blocked or failed:", e);
    }
  };

  const playNotificationDoublePing = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      const tone = (freq: number, start: number, duration: number) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.1, start);
        gain.gain.exponentialRampToValueAtTime(0.01, start + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + duration);
      };

      tone(523.25, audioCtx.currentTime, 0.15); // C5
      tone(659.25, audioCtx.currentTime + 0.12, 0.25); // E5
    } catch (e) {
      console.warn("Audio Context blocked or failed:", e);
    }
  };

  // Show customized slide-in toast
  const triggerToastNotification = (title: string, body: string) => {
    setWebToast({ title, body });
    playNotificationDoublePing();
    setTimeout(() => {
      setWebToast(null);
    }, 4500);
  };

  // Browser level notification trigger
  const handleTriggerWebNotification = () => {
    const msgs = [
      "Time to hydrate! Keep your brain active 🧠",
      "Sip some water to combat afternoon sluggishness 💧",
      "Hydrate to radiate! Keep a glass of water handy 🚀",
      "Don't ignore your health. Take a quick water break 👀"
    ];
    const chosen = msgs[Math.floor(Math.random() * msgs.length)];

    if ("Notification" in window) {
      if (Notification.permission === "granted") {
        new Notification("AquaSync Reminder 💧", {
          body: chosen,
        });
        playNotificationDoublePing();
      } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then((permission) => {
          if (permission === "granted") {
            new Notification("AquaSync Reminder 💧", {
              body: chosen,
            });
            playNotificationDoublePing();
          } else {
            triggerToastNotification("Reminder Triggered! 💧", chosen);
          }
        });
      } else {
        triggerToastNotification("Reminder Triggered! 💧", chosen);
      }
    } else {
      triggerToastNotification("Reminder Triggered! 💧", chosen);
    }
  };

  // Sync state back from extension simulator sandbox
  const handleSimulatorSync = (sandboxedProfile: UserProfile, sandboxedConsumed: number) => {
    setProfile(sandboxedProfile);
    localStorage.setItem("aquasync_profile", JSON.stringify(sandboxedProfile));

    const todayStr = getTodayString();
    setTracker((prev) => {
      // Sync consumed water and append a dummy history element indicating sync
      const updatedHistory = [
        ...prev.history,
        {
          id: Math.random().toString(36).substr(2, 9),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          amount: Math.max(sandboxedConsumed - prev.consumed, 0),
          type: "Sandbox Sync",
        },
      ].filter(h => h.amount > 0);

      const updatedTracker = {
        ...prev,
        consumed: sandboxedConsumed,
        history: updatedHistory,
      };

      localStorage.setItem("aquasync_tracker", JSON.stringify(updatedTracker));
      return updatedTracker;
    });
  };

  // Handler: Manual Refresh Weather
  const handleRefreshWeather = async () => {
    if (profile?.latitude && profile?.longitude && profile?.locationStatus === "granted") {
      triggerToastNotification("Refreshing Climate... 📡", "Contacting weather station for active coordinates.");
      await fetchWeatherByCoords(profile.latitude, profile.longitude);
    } else if (profile?.city) {
      triggerToastNotification("Refreshing Climate... 📡", `Contacting weather station for ${profile.city}.`);
      await fetchWeatherForCity(profile.city);
    }
  };

  // Handler: Re-request location permission
  const handleReRequestLocation = () => {
    triggerToastNotification("Locating... 🛰️", "Requesting browser location coordinates.");
    if (!navigator.geolocation) {
      triggerToastNotification("Error ⚠️", "Geolocation is not supported by this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        // Reverse geocode
        try {
          const res = await fetch(`/api/geocode?lat=${latitude}&lon=${longitude}`);
          if (res.ok) {
            const geoData = await res.json();
            const updatedProfile: UserProfile = {
              ...profile!,
              latitude,
              longitude,
              city: geoData.city,
              state: geoData.state,
              country: geoData.country,
              locationStatus: "granted",
            };
            setProfile(updatedProfile);
            localStorage.setItem("aquasync_profile", JSON.stringify(updatedProfile));
            
            // Save coordinates in local storage
            localStorage.setItem("aquasync_latitude", latitude.toString());
            localStorage.setItem("aquasync_longitude", longitude.toString());
            localStorage.setItem("aquasync_location_status", "granted");

            await fetchWeatherByCoords(latitude, longitude);
            triggerToastNotification("GPS Synchronized 📍", `Location successfully set to ${geoData.city}.`);
          }
        } catch (err) {
          console.error("Failed to geocode:", err);
        }
      },
      (error) => {
        console.error("Location request error:", error);
        triggerToastNotification("Permission Denied ⚠️", "Browser location access was denied. Running in Offline Climate mode.");
        if (profile) {
          const updatedProfile: UserProfile = {
            ...profile,
            locationStatus: "denied",
          };
          setProfile(updatedProfile);
          localStorage.setItem("aquasync_profile", JSON.stringify(updatedProfile));
          localStorage.setItem("aquasync_location_status", "denied");
        }
      }
    );
  };

  // Handler: Reset location / Opt out of GPS weather
  const handleResetLocation = () => {
    if (confirm("Are you sure you want to turn off automatic weather tracking and clear your GPS data?")) {
      localStorage.removeItem("aquasync_latitude");
      localStorage.removeItem("aquasync_longitude");
      localStorage.setItem("aquasync_location_status", "without_weather");
      
      if (profile) {
        const updatedProfile: UserProfile = {
          ...profile,
          latitude: undefined,
          longitude: undefined,
          city: "Delhi",
          state: undefined,
          country: "India",
          locationStatus: "without_weather",
        };
        setProfile(updatedProfile);
        localStorage.setItem("aquasync_profile", JSON.stringify(updatedProfile));
      }
      
      setWeather(null);
      triggerToastNotification("Location Reset 🔄", "GPS coordinates deleted. System set to Offline Climate mode.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F7F2] dark:bg-[#12110F] text-stone-800 dark:text-stone-100 font-sans transition-colors duration-300 pb-16">
      
      {/* GLOBAL TOAST BANNER */}
      {webToast && (
        <div className="fixed top-6 right-6 z-[99999] bg-white dark:bg-[#1E1C1A] border-l-4 border-l-[#7D9D85] border border-stone-200 dark:border-stone-800 shadow-2xl rounded-2xl p-4 w-80 max-w-sm flex items-start gap-3 animate-slide-in">
          <div className="w-8 h-8 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 flex items-center justify-center text-lg flex-shrink-0">
            💧
          </div>
          <div className="flex-1 space-y-0.5 text-left">
            <h5 className="font-extrabold text-xs text-stone-900 dark:text-stone-100 flex items-center justify-between">
              {webToast.title}
              <span className="text-[9px] text-stone-400 font-normal">Now</span>
            </h5>
            <p className="text-xs text-stone-500 dark:text-stone-400 leading-normal">
              {webToast.body}
            </p>
          </div>
        </div>
      )}

      {/* HEADER SECTION */}
      <header className="sticky top-0 z-40 bg-[#F9F7F2]/90 dark:bg-[#12110F]/90 backdrop-blur-md border-b border-stone-200/50 dark:border-stone-800/40 px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#7D9D85] flex items-center justify-center shadow-lg shadow-[#7D9D85]/20">
              <span className="text-2xl select-none filter drop-shadow">💧</span>
            </div>
            <div>
              <h1 className="text-xl font-serif font-light tracking-tight text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                AquaSync Hub
              </h1>
              <p className="text-[10px] text-stone-500 dark:text-stone-400 font-medium tracking-wide uppercase">
                Intelligent Hydration Companion & Chrome Extension Developer Kit
              </p>
            </div>
          </div>

          {/* Right Header: Theme, Refresh, Status */}
          <div className="flex items-center gap-3">
            {profile && (
              <div className="hidden sm:flex items-center gap-1 text-[11px] font-bold text-stone-500 bg-white dark:bg-[#1E1C1A] border border-stone-100 dark:border-stone-800 rounded-lg px-2.5 py-1 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7D9D85] animate-ping" />
                <span>Active: {profile.city}</span>
              </div>
            )}
            
            <button
              onClick={toggleDarkMode}
              className="p-2 border border-stone-200 dark:border-stone-800 rounded-xl bg-white dark:bg-[#1E1C1A] text-stone-500 hover:bg-stone-50 dark:hover:bg-stone-800 transition-all cursor-pointer shadow-sm"
              title="Toggle Dark Mode"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

        </div>
      </header>

      {/* NAVIGATION TABS SECTION */}
      {profile && (
        <div className="bg-white dark:bg-[#1E1C1A] border-b border-stone-200/40 dark:border-stone-800/20 px-4">
          <div className="max-w-7xl mx-auto flex gap-2 overflow-x-auto py-3 scrollbar-none">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 flex-shrink-0 ${
                activeTab === "dashboard"
                  ? "bg-[#7D9D85] text-white shadow-md shadow-[#7D9D85]/20"
                  : "text-stone-500 dark:text-stone-400 hover:bg-stone-50 dark:hover:bg-stone-800/50"
              }`}
            >
              <Droplet className="w-3.5 h-3.5" /> Hydration Dashboard
            </button>

            <button
              onClick={() => setActiveTab("coach")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 flex-shrink-0 ${
                activeTab === "coach"
                  ? "bg-[#7D9D85] text-white shadow-md shadow-[#7D9D85]/20"
                  : "text-stone-500 dark:text-stone-400 hover:bg-stone-50 dark:hover:bg-stone-800/50"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> AquaCoach AI
            </button>

            <button
              onClick={() => setActiveTab("simulator")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 flex-shrink-0 ${
                activeTab === "simulator"
                  ? "bg-[#7D9D85] text-white shadow-md shadow-[#7D9D85]/20"
                  : "text-stone-500 dark:text-stone-400 hover:bg-stone-50 dark:hover:bg-stone-800/50"
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Extension Sandbox
            </button>

            <button
              onClick={() => setActiveTab("source")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 flex-shrink-0 ${
                activeTab === "source"
                  ? "bg-[#7D9D85] text-white shadow-md shadow-[#7D9D85]/20"
                  : "text-stone-500 dark:text-stone-400 hover:bg-stone-50 dark:hover:bg-stone-800/50"
              }`}
            >
              <Code className="w-3.5 h-3.5" /> Extension Source Viewer
            </button>
          </div>
        </div>
      )}

      {/* MAIN LAYOUT WRAPPER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {!profile ? (
          /* ONBOARDING STATE */
          <div className="max-w-xl mx-auto py-8">
            <Onboarding onSubmit={handleProfileSubmit} />
          </div>
        ) : (
          /* ACTIVE TABS */
          <div className="space-y-6 animate-fade-in">
            {activeTab === "dashboard" && (
              <Dashboard
                profile={profile}
                tracker={tracker}
                weather={weather}
                onAddWater={handleAddWater}
                onReset={handleResetLogs}
                onEditProfile={() => {
                  if (confirm("Would you like to edit your biology and environment settings?")) {
                    setProfile(null); // Direct drop into onboarding state preloaded!
                  }
                }}
                onTriggerNotification={handleTriggerWebNotification}
                onRefreshWeather={handleRefreshWeather}
                onReRequestLocation={handleReRequestLocation}
                onResetLocation={handleResetLocation}
              />
            )}

            {activeTab === "coach" && (
              <AIPredictions profile={profile} weather={weather} />
            )}

            {activeTab === "simulator" && (
              <ExtensionSimulator
                systemProfile={profile}
                systemWeather={weather}
                onSyncWithSystem={handleSimulatorSync}
              />
            )}

            {activeTab === "source" && <SourceViewer />}
          </div>
        )}
      </main>

    </div>
  );
}
