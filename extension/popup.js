/**
 * Smart Hydration Reminder - popup.js
 * Handles UI interactions, data binding with chrome.storage.local,
 * calculations, and communication with the background script.
 */

document.addEventListener("DOMContentLoaded", async () => {
  // DOM Elements
  const onboardingScreen = document.getElementById("onboarding-screen");
  const dashboardScreen = document.getElementById("dashboard-screen");
  const onboardingForm = document.getElementById("onboarding-form");
  const themeToggleBtn = document.getElementById("theme-toggle");
  const editProfileBtn = document.getElementById("edit-profile-btn");
  const soundToggleBtn = document.getElementById("sound-toggle-btn");
  
  // Dashboard Elements
  const userDisplayName = document.getElementById("user-display-name");
  const consumedText = document.getElementById("consumed-text");
  const goalText = document.getElementById("goal-text");
  const percentCompleteText = document.getElementById("percent-complete");
  const progressRingCircle = document.getElementById("progress-indicator");
  const weatherIcon = document.getElementById("weather-icon");
  const weatherTemp = document.getElementById("weather-temp");
  const weatherDesc = document.getElementById("weather-desc");
  const weatherAdjustment = document.getElementById("weather-adjustment");
  const reminderInfo = document.getElementById("reminder-info");
  const customAmountInput = document.getElementById("custom-amount-input");
  const customAddBtn = document.getElementById("custom-add-btn");
  const resetDailyBtn = document.getElementById("reset-daily-btn");
  const simulateNotifBtn = document.getElementById("simulate-notif-btn");

  // State Variables
  let profile = null;
  let tracker = null;
  let settings = { darkMode: false, soundOn: true };
  let weather = null;

  // Initialize Storage Data
  await initApp();

  // Theme Toggle Click Handler
  themeToggleBtn.addEventListener("click", () => {
    settings.darkMode = !settings.darkMode;
    updateThemeUI();
    saveSettings();
  });

  // Sound Toggle Click Handler
  soundToggleBtn.addEventListener("click", () => {
    settings.soundOn = !settings.soundOn;
    updateSoundUI();
    saveSettings();
  });

  // Edit Profile Button Handler
  editProfileBtn.addEventListener("click", () => {
    showScreen("onboarding");
    // Pre-populate form with existing profile data
    if (profile) {
      document.getElementById("input-name").value = profile.name;
      document.getElementById("input-age").value = profile.age;
      document.getElementById("input-weight").value = profile.weight;
      document.getElementById("input-gender").value = profile.gender;
      document.getElementById("input-worktype").value = profile.workType;
      document.getElementById("input-activity").value = profile.activityLevel;
      document.getElementById("input-wake").value = profile.wakeTime;
      document.getElementById("input-sleep").value = profile.sleepTime;
    }
  });

  // Onboarding Form Submit Handler
  onboardingForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("input-name").value.trim();
    const age = parseInt(document.getElementById("input-age").value);
    const weight = parseInt(document.getElementById("input-weight").value);
    const gender = document.getElementById("input-gender").value;
    const workType = document.getElementById("input-worktype").value;
    const activityLevel = document.getElementById("input-activity").value;
    const wakeTime = document.getElementById("input-wake").value;
    const sleepTime = document.getElementById("input-sleep").value;

    const submitBtn = onboardingForm.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.textContent;
    submitBtn.textContent = "Requesting GPS Location... 🛰️";
    submitBtn.disabled = true;

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        let city = "Delhi";
        let state = "";
        let country = "India";

        // Reverse geocoding using OSM Nominatim
        try {
          const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
          if (geoRes.ok) {
            const geoData = await geoRes.json();
            city = geoData.address.city || geoData.address.town || geoData.address.village || geoData.address.suburb || "Delhi";
            state = geoData.address.state || "";
            country = geoData.address.country || "India";
          }
        } catch (err) {
          console.error("Popup Nominatim Reverse Geocoding failed:", err);
        }

        profile = {
          name,
          age,
          weight,
          gender,
          workType,
          activityLevel,
          wakeTime,
          sleepTime,
          city,
          state,
          country,
          latitude,
          longitude,
          locationStatus: "granted"
        };

        // Save profile and coordinates to chrome.storage
        await chrome.storage.local.set({ 
          userProfile: profile,
          latitude,
          longitude,
          locationStatus: "granted"
        });

        // Trigger background script to fetch weather and re-arrange alarms
        chrome.runtime.sendMessage({ action: "profileUpdated" }, (response) => {
          console.log("Background service worker response:", response);
        });

        // Re-fetch local values and render dashboard
        await initApp();
      },
      async (error) => {
        console.warn("Popup GPS coordinates denied/failed:", error);
        
        // Allowed to continue without weather
        profile = {
          name,
          age,
          weight,
          gender,
          workType,
          activityLevel,
          wakeTime,
          sleepTime,
          city: "Delhi",
          country: "India",
          locationStatus: "denied"
        };

        await chrome.storage.local.set({ 
          userProfile: profile,
          locationStatus: "denied"
        });

        chrome.runtime.sendMessage({ action: "profileUpdated" }, (response) => {
          console.log("Background service worker response:", response);
        });

        await initApp();
      }
    );
  });

  // Quick Add Drink Handlers
  document.querySelectorAll(".add-btn").forEach(button => {
    button.addEventListener("click", () => {
      const amount = parseInt(button.getAttribute("data-amount"));
      addWater(amount);
    });
  });

  // Custom Drink Add Handler
  customAddBtn.addEventListener("click", () => {
    const amount = parseInt(customAmountInput.value);
    if (amount && amount > 0) {
      addWater(amount);
      customAmountInput.value = "";
    }
  });

  // Reset Button Handler
  resetDailyBtn.addEventListener("click", () => {
    if (confirm("Are you sure you want to reset today's water tracking?")) {
      resetTracker();
    }
  });

  // Test Alarm Handler
  simulateNotifBtn.addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "triggerTestNotification" });
  });

  // APP INITIALIZATION
  async function initApp() {
    const data = await chrome.storage.local.get(["userProfile", "dailyWater", "settings", "weatherData"]);
    
    // Load Settings
    if (data.settings) {
      settings = data.settings;
    }
    updateThemeUI();
    updateSoundUI();

    // Check if Onboarded
    if (data.userProfile) {
      profile = data.userProfile;
      editProfileBtn.classList.remove("hidden");
      
      // Load or Create Tracker
      const today = getTodayString();
      if (data.dailyWater && data.dailyWater.date === today) {
        tracker = data.dailyWater;
      } else {
        tracker = { date: today, consumed: 0, history: [] };
        await chrome.storage.local.set({ dailyWater: tracker });
      }

      // Load Weather
      if (data.weatherData) {
        weather = data.weatherData;
      } else {
        // Mock fallback until background runs
        weather = { temp: 24, humidity: 60, condition: "Clear", lastFetched: Date.now() };
      }

      renderDashboard();
      showScreen("dashboard");
    } else {
      editProfileBtn.classList.add("hidden");
      showScreen("onboarding");
    }
  }

  // SCREEN NAVIGATION
  function showScreen(screen) {
    if (screen === "onboarding") {
      onboardingScreen.classList.remove("hidden");
      dashboardScreen.classList.add("hidden");
    } else {
      onboardingScreen.classList.add("hidden");
      dashboardScreen.classList.remove("hidden");
    }
  }

  // THEME & SOUND UI MODIFIERS
  function updateThemeUI() {
    if (settings.darkMode) {
      document.body.classList.remove("light");
      document.body.classList.add("dark");
      themeToggleBtn.textContent = "☀️";
    } else {
      document.body.classList.remove("dark");
      document.body.classList.add("light");
      themeToggleBtn.textContent = "🌙";
    }
  }

  function updateSoundUI() {
    soundToggleBtn.textContent = settings.soundOn ? "🔊 Sound On" : "🔇 Muted";
    soundToggleBtn.className = settings.soundOn ? "clickable-icon sound-active" : "clickable-icon sound-muted";
  }

  async function saveSettings() {
    await chrome.storage.local.set({ settings });
  }

  // RENDER WATER DASHBOARD
  function renderDashboard() {
    if (!profile) return;

    // 1. Calculate Intake Target
    const baseGoalMl = profile.weight * 35; // e.g. 70kg * 35 = 2450ml
    let adjustedGoalMl = baseGoalMl;

    // Activity levels
    if (profile.activityLevel === "High") adjustedGoalMl += 700;
    else if (profile.activityLevel === "Medium") adjustedGoalMl += 300;

    // Weather temp adjustment
    let isWeatherHot = false;
    if (weather && weather.temp > 30) {
      adjustedGoalMl += 500;
      isWeatherHot = true;
    }

    const goalLiters = (adjustedGoalMl / 1000).toFixed(1);
    
    // Set UI Texts
    userDisplayName.textContent = profile.name;
    consumedText.textContent = tracker.consumed;
    goalText.textContent = goalLiters;

    // 2. Compute Progress Ring SVG Offset
    const percent = Math.min(Math.round((tracker.consumed / adjustedGoalMl) * 100), 100);
    percentCompleteText.textContent = `${percent}% Completed`;
    
    const radius = 70;
    const circumference = 2 * Math.PI * radius; // ~439.82
    const offset = circumference - (percent / 100) * circumference;
    progressRingCircle.style.strokeDashoffset = offset;

    // Progress color changes
    if (percent >= 100) {
      progressRingCircle.style.stroke = "#10B981"; // Green
    } else if (percent >= 50) {
      progressRingCircle.style.stroke = "#3B82F6"; // Theme Blue
    } else {
      progressRingCircle.style.stroke = "#60A5FA"; // Light Blue
    }

    // 3. Render Weather Status
    if (weather) {
      weatherTemp.textContent = `${weather.temp}°C`;
      weatherDesc.textContent = `${weather.condition} in ${profile.city}`;
      
      const weatherEmojiMap = {
        sunny: "☀️", clear: "☀️", hot: "☀️",
        cloudy: "☁️", overcast: "☁️", foggy: "🌫️", mist: "🌫️",
        rainy: "🌧️", rain: "🌧️", storm: "⛈️", snowy: "❄️"
      };
      const condLower = weather.condition.toLowerCase();
      let matchIcon = "💧";
      for (const [key, icon] of Object.entries(weatherEmojiMap)) {
        if (condLower.includes(key)) {
          matchIcon = icon;
          break;
        }
      }
      weatherIcon.textContent = matchIcon;

      if (isWeatherHot) {
        weatherAdjustment.textContent = `Hot weather! Target boosted (+500ml) 🌡️`;
        weatherAdjustment.className = "weather-adjustment positive";
      } else {
        weatherAdjustment.textContent = `Hydration target customized for current climate`;
        weatherAdjustment.className = "weather-adjustment neutral";
      }
    } else {
      weatherTemp.textContent = "--°C";
      weatherDesc.textContent = `Loading weather for ${profile.city}...`;
    }

    // 4. Render Reminder Interval Information
    const wakingHours = calculateWakingHours(profile.wakeTime, profile.sleepTime);
    const numReminders = Math.ceil(adjustedGoalMl / 250); // reminder for each 250ml cup
    const intervalMinutes = Math.round((wakingHours * 60) / numReminders);
    reminderInfo.textContent = `Every ${intervalMinutes} min (${numReminders}x daily during awake hours)`;
  }

  // UTILITIES
  function getTodayString() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function calculateWakingHours(wake, sleep) {
    const [wakeH, wakeM] = wake.split(':').map(Number);
    const [sleepH, sleepM] = sleep.split(':').map(Number);
    
    let wakeDecimal = wakeH + wakeM / 60;
    let sleepDecimal = sleepH + sleepM / 60;
    
    if (sleepDecimal > wakeDecimal) {
      return sleepDecimal - wakeDecimal;
    } else {
      // Overnight sleeper
      return (24 - wakeDecimal) + sleepDecimal;
    }
  }

  async function addWater(amount) {
    if (!tracker) return;
    tracker.consumed += amount;
    tracker.history.push({
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      amount
    });

    await chrome.storage.local.set({ dailyWater: tracker });
    renderDashboard();
  }

  async function resetTracker() {
    if (!tracker) return;
    tracker.consumed = 0;
    tracker.history = [];
    await chrome.storage.local.set({ dailyWater: tracker });
    renderDashboard();
  }
});
