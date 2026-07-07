import { ExtensionFile } from "../types";

export const extensionFiles: ExtensionFile[] = [
  {
    name: "manifest.json",
    path: "manifest.json",
    language: "json",
    description: "The metadata and permission descriptor of the Manifest V3 Chrome Extension.",
    content: `{
  "manifest_version": 3,
  "name": "Smart Hydration Reminder",
  "version": "1.0.0",
  "description": "An intelligent, weather-adaptive hydration tracking and smart reminder system for professionals.",
  "permissions": [
    "storage",
    "alarms",
    "notifications"
  ],
  "action": {
    "default_popup": "popup.html",
    "default_icon": {
      "16": "icon.png",
      "48": "icon.png",
      "128": "icon.png"
    }
  },
  "background": {
    "service_worker": "background.js"
  },
  "host_permissions": [
    "https://api.openweathermap.org/*"
  ]
}`
  },
  {
    name: "popup.html",
    path: "popup.html",
    language: "html",
    description: "The user interface popup that opens when clicking the browser extension icon.",
    content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Hydration Reminder</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body class="light">
  <div id="app" class="app-container">
    
    <!-- HEADER -->
    <header class="app-header">
      <div class="logo-area">
        <span class="logo-icon">💧</span>
        <h1>AquaSync</h1>
      </div>
      <div class="header-actions">
        <button id="theme-toggle" class="icon-btn" title="Toggle Dark Mode">🌓</button>
        <button id="edit-profile-btn" class="icon-btn hidden" title="Edit Profile">⚙️</button>
      </div>
    </header>

    <main class="main-content">
      
      <!-- ONBOARDING SCREEN -->
      <section id="onboarding-screen" class="screen">
        <div class="welcome-text">
          <h2>Welcome to Smart Hydration</h2>
          <p>Let's personalize your hydration goal based on your biology, work style, and local climate.</p>
        </div>
        <form id="onboarding-form">
          <div class="form-group">
            <label for="input-name">First Name</label>
            <input type="text" id="input-name" required placeholder="Enter your name">
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label for="input-age">Age (years)</label>
              <input type="number" id="input-age" required min="1" max="120" value="28">
            </div>
            <div class="form-group">
              <label for="input-weight">Weight (kg)</label>
              <input type="number" id="input-weight" required min="10" max="300" value="70">
            </div>
          </div>

          <div class="form-group">
            <label for="input-gender">Gender</label>
            <select id="input-gender" required>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other / Prefer not to say</option>
            </select>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="input-worktype">Work Environment</label>
              <select id="input-worktype" required>
                <option value="WFH">WFH (Home)</option>
                <option value="Office" selected>Office (Desk)</option>
                <option value="Field">Field (Active)</option>
              </select>
            </div>
            <div class="form-group">
              <label for="input-activity">Activity Level</label>
              <select id="input-activity" required>
                <option value="Low">Low</option>
                <option value="Medium" selected>Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="input-wake">Wake Up Time</label>
              <input type="time" id="input-wake" required value="07:00">
            </div>
            <div class="form-group">
              <label for="input-sleep">Sleep Time</label>
              <input type="time" id="input-sleep" required value="23:00">
            </div>
          </div>

          <div class="form-group">
            <label for="input-city">City (for Local Weather)</label>
            <input type="text" id="input-city" required placeholder="e.g. Austin, London">
          </div>

          <div class="form-group">
            <label for="input-apikey">OpenWeather API Key <span class="label-hint">(optional)</span></label>
            <input type="text" id="input-apikey" placeholder="Paste your API key here">
            <span class="field-desc">If left blank, our background script estimates weather patterns.</span>
          </div>

          <button type="submit" class="primary-btn">Start Hydrating Smart</button>
        </form>
      </section>

      <!-- DASHBOARD SCREEN -->
      <section id="dashboard-screen" class="screen hidden">
        <div class="greeting-bar">
          <p>Hello, <strong id="user-display-name">Alex</strong>! 🚀</p>
          <span id="sound-toggle-btn" class="clickable-icon" title="Toggle Reminder Sounds">🔊 Sound On</span>
        </div>

        <!-- PROGRESS WHEEL -->
        <div class="progress-box">
          <div class="circular-progress">
            <svg class="progress-ring" width="160" height="160">
              <circle class="progress-ring-circle-bg" stroke="#E2E8F0" stroke-width="12" fill="transparent" r="70" cx="80" cy="80"/>
              <circle id="progress-indicator" class="progress-ring-circle" stroke="#3B82F6" stroke-width="12" fill="transparent" r="70" cx="80" cy="80" stroke-dasharray="439.82" stroke-dashoffset="439.82"/>
            </svg>
            <div class="progress-text-center">
              <span id="consumed-text" class="consumed-number">0</span>
              <span class="unit-text">of <span id="goal-text">2.5</span>L</span>
            </div>
          </div>
          <div id="percent-complete" class="percent-tag">0% Completed</div>
        </div>

        <!-- WEATHER BAR -->
        <div class="weather-widget">
          <div class="weather-main">
            <span id="weather-icon" class="weather-icon">☀️</span>
            <div class="weather-info">
              <span id="weather-temp" class="weather-temp">24°C</span>
              <span id="weather-desc" class="weather-desc">Sunny in Austin</span>
            </div>
          </div>
          <div id="weather-adjustment" class="weather-adjustment positive">
            Weather Normal (Target Base)
          </div>
        </div>

        <!-- REMINDER STATS -->
        <div class="reminder-status-card">
          <div class="status-icon">🕒</div>
          <div class="status-details">
            <p class="status-label">Smart Hydration Reminders</p>
            <p id="reminder-info" class="status-value">Every 90 min (10x daily)</p>
          </div>
        </div>

        <!-- ACTIONS & QUICK ADD -->
        <div class="quick-add-section">
          <h3>Quick Log</h3>
          <div class="quick-add-grid">
            <button class="add-btn" data-amount="250">
              <span class="add-icon">🥛</span>
              <span class="add-label">+250 ml</span>
              <span class="add-sub">Small glass</span>
            </button>
            <button class="add-btn" data-amount="500">
              <span class="add-icon">🧴</span>
              <span class="add-label">+500 ml</span>
              <span class="add-sub">Standard bottle</span>
            </button>
          </div>
          
          <div class="custom-add-row">
            <input type="number" id="custom-amount-input" min="10" max="2000" placeholder="Custom ml" class="custom-input">
            <button id="custom-add-btn" class="sec-btn">+ Add</button>
          </div>
        </div>

        <!-- CONTROLS -->
        <div class="footer-controls">
          <button id="reset-daily-btn" class="text-danger-btn">Reset Today</button>
          <span class="divider">|</span>
          <button id="simulate-notif-btn" class="text-action-btn">Test Alarm</button>
        </div>
      </section>

    </main>
  </div>

  <script src="popup.js"></script>
</body>
</html>`
  },
  {
    name: "popup.js",
    path: "popup.js",
    language: "javascript",
    description: "The controller script for popup.html, handling form submission, target recalculation, and rendering.",
    content: `/**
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
      document.getElementById("input-city").value = profile.city;
      document.getElementById("input-apikey").value = profile.weatherApiKey || "";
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
    const city = document.getElementById("input-city").value.trim();
    const weatherApiKey = document.getElementById("input-apikey").value.trim();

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
      weatherApiKey
    };

    // Save profile to chrome.storage
    await chrome.storage.local.set({ userProfile: profile });

    // Trigger background script to fetch weather and re-arrange alarms
    chrome.runtime.sendMessage({ action: "profileUpdated" }, (response) => {
      console.log("Background service worker response:", response);
    });

    // Re-fetch local values and render dashboard
    await initApp();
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
    percentCompleteText.textContent = \`\${percent}% Completed\`;
    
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
      weatherTemp.textContent = \`\${weather.temp}°C\`;
      weatherDesc.textContent = \`\${weather.condition} in \${profile.city}\`;
      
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
        weatherAdjustment.textContent = \`Hot weather! Target boosted (+500ml) 🌡️\`;
        weatherAdjustment.className = "weather-adjustment positive";
      } else {
        weatherAdjustment.textContent = \`Hydration target customized for current climate\`;
        weatherAdjustment.className = "weather-adjustment neutral";
      }
    } else {
      weatherTemp.textContent = "--°C";
      weatherDesc.textContent = \`Loading weather for \${profile.city}...\`;
    }

    // 4. Render Reminder Interval Information
    const wakingHours = calculateWakingHours(profile.wakeTime, profile.sleepTime);
    const numReminders = Math.ceil(adjustedGoalMl / 250); // reminder for each 250ml cup
    const intervalMinutes = Math.round((wakingHours * 60) / numReminders);
    reminderInfo.textContent = \`Every \${intervalMinutes} min (\${numReminders}x daily during awake hours)\`;
  }

  // UTILITIES
  function getTodayString() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return \`\${yyyy}-\${mm}-\\dd\`;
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
});`
  },
  {
    name: "background.js",
    path: "background.js",
    language: "javascript",
    description: "The service worker background script that schedules Chrome alarms, triggers notifications, and updates weather periodically.",
    content: `/**
 * Smart Hydration Reminder - background.js (Service Worker)
 * Handles alarms, background weather fetches, and native chrome notifications.
 */

const REMINDER_ALARM_NAME = "hydration_reminder_alarm";
const WEATHER_ALARM_NAME = "weather_fetch_alarm";

// Notification message list
const NOTIFICATION_MESSAGES = [
  "Time to hydrate! Take a nice glass of water 💧",
  "Take a water break for better focus and high productivity 🚀",
  "Don’t ignore your health. Your body is waiting for some H2O! 👀",
  "Boost your brainpower! Sip some water right now 🧠",
  "Keep your energy levels high! Sip on some cool water ⚡",
  "Hydrate to radiate! A quick sip keeps you fresh all day long 🌟"
];

// Listen for installation
chrome.runtime.onInstalled.addListener(() => {
  console.log("AquaSync Hydration Reminder Installed!");
  // Set up default settings and initial alarms
  setupAlarms();
});

// Listen for alarms
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === REMINDER_ALARM_NAME) {
    await handleReminderAlarm();
  } else if (alarm.name === WEATHER_ALARM_NAME) {
    await fetchWeatherData();
  }
});

// Listen for manual runtime messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "profileUpdated" || message.action === "setupAlarms") {
    setupAlarms().then(() => {
      sendResponse({ status: "success", message: "Alarms re-scheduled and weather fetched." });
    });
    return true; // Keep message channel open for async response
  } else if (message.action === "triggerTestNotification") {
    showNotification("Hydration Test Alert 💧", "This is how AquaSync will remind you to drink water!");
    sendResponse({ status: "success" });
  }
});

// Setup both hydration alarms and periodic weather fetching
async function setupAlarms() {
  // Clear any existing alarms first to avoid duplicates
  await chrome.alarms.clearAll();

  const data = await chrome.storage.local.get(["userProfile", "weatherData"]);
  if (!data.userProfile) return;

  const profile = data.userProfile;

  // 1. Fetch initial weather and calculate target
  await fetchWeatherData();

  // 2. Schedule Weather Alarm (Every 120 minutes)
  chrome.alarms.create(WEATHER_ALARM_NAME, {
    periodInMinutes: 120
  });

  // 3. Schedule Hydration Alarm
  // Recalculate based on newly fetched weather (if any)
  const freshData = await chrome.storage.local.get(["userProfile", "weatherData"]);
  const freshWeather = freshData.weatherData;

  const baseGoalMl = profile.weight * 35;
  let adjustedGoalMl = baseGoalMl;

  if (profile.activityLevel === "High") adjustedGoalMl += 700;
  else if (profile.activityLevel === "Medium") adjustedGoalMl += 300;

  if (freshWeather && freshWeather.temp > 30) {
    adjustedGoalMl += 500;
  }

  const wakingHours = calculateWakingHours(profile.wakeTime, profile.sleepTime);
  const numReminders = Math.ceil(adjustedGoalMl / 250); // One reminder per 250ml cup
  const intervalMinutes = Math.round((wakingHours * 60) / numReminders);

  // Safeguard interval to at least 15 mins to avoid spam
  const periodMinutes = Math.max(intervalMinutes, 15);

  console.log(\`Scheduling hydration reminder alarm every \${periodMinutes} minutes.\`);
  chrome.alarms.create(REMINDER_ALARM_NAME, {
    delayInMinutes: periodMinutes,
    periodInMinutes: periodMinutes
  });
}

// Handle trigger of the Hydration Reminder Alarm
async function handleReminderAlarm() {
  const data = await chrome.storage.local.get(["userProfile", "settings"]);
  if (!data.userProfile) return;

  const profile = data.userProfile;
  const settings = data.settings || { soundOn: true };

  // Verify if current time is within awake hours
  if (isUserAwake(profile.wakeTime, profile.sleepTime)) {
    // Pick a random notification message
    const randIndex = Math.floor(Math.random() * NOTIFICATION_MESSAGES.length);
    const bodyText = NOTIFICATION_MESSAGES[randIndex];
    
    showNotification("Hydration Reminder! 💧", bodyText, settings.soundOn);
  } else {
    console.log("Reminder skipped because user is currently asleep according to scheduled times.");
  }
}

// Fetch Weather Data from OpenWeatherMap or Fallback
async function fetchWeatherData() {
  const data = await chrome.storage.local.get("userProfile");
  if (!data.userProfile) return;

  const profile = data.userProfile;
  const city = profile.city;
  const apiKey = profile.weatherApiKey;

  if (apiKey) {
    try {
      console.log(\`Fetching live weather for \${city} using OpenWeatherMap...\`);
      const url = \`https://api.openweathermap.org/data/2.5/weather?q=\${encodeURIComponent(city)}&appid=\${apiKey}&units=metric\`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(\`Weather response status: \${response.status}\`);
      }

      const weatherJSON = await response.json();
      const weatherData = {
        temp: Math.round(weatherJSON.main.temp),
        humidity: weatherJSON.main.humidity,
        condition: weatherJSON.weather[0].main,
        lastFetched: Date.now()
      };

      await chrome.storage.local.set({ weatherData });
      console.log("Live Weather data saved:", weatherData);
      return;
    } catch (e) {
      console.error("Error fetching live weather from API:", e);
    }
  }

  // Fallback Simulation when no API key or fetch fails
  console.log("Using smart simulation for weather data...");
  const simulatedWeather = generateSimulatedWeather(city);
  await chrome.storage.local.set({ weatherData: simulatedWeather });
}

// Check if current time is within waking hours
function isUserAwake(wake, sleep) {
  const now = new Date();
  const currentHour = now.getHours();
  const currentMin = now.getMinutes();
  const currentDecimal = currentHour + currentMin / 60;

  const [wakeH, wakeM] = wake.split(':').map(Number);
  const [sleepH, sleepM] = sleep.split(':').map(Number);
  
  const wakeDecimal = wakeH + wakeM / 60;
  const sleepDecimal = sleepH + sleepM / 60;

  if (sleepDecimal > wakeDecimal) {
    // Regular daytime schedule (e.g. 7 AM to 11 PM)
    return currentDecimal >= wakeDecimal && currentDecimal < sleepDecimal;
  } else {
    // Night shift or late sleeper schedule (e.g. 3 PM to 5 AM next day)
    return currentDecimal >= wakeDecimal || currentDecimal < sleepDecimal;
  }
}

// Calculate waking hours helper
function calculateWakingHours(wake, sleep) {
  const [wakeH, wakeM] = wake.split(':').map(Number);
  const [sleepH, sleepM] = sleep.split(':').map(Number);
  
  let wakeDecimal = wakeH + wakeM / 60;
  let sleepDecimal = sleepH + sleepM / 60;
  
  if (sleepDecimal > wakeDecimal) {
    return sleepDecimal - wakeDecimal;
  } else {
    return (24 - wakeDecimal) + sleepDecimal;
  }
}

// Smart local simulated weather generator (based on city hashing)
function generateSimulatedWeather(city) {
  const normalizedCity = city.trim().toLowerCase();
  
  const knownCities = {
    london: { temp: 16, humidity: 82, condition: "Rainy" },
    "new york": { temp: 22, humidity: 65, condition: "Cloudy" },
    singapore: { temp: 32, humidity: 85, condition: "Humid" },
    tokyo: { temp: 20, humidity: 55, condition: "Clear" },
    sydney: { temp: 18, humidity: 58, condition: "Sunny" },
    dubai: { temp: 39, humidity: 35, condition: "Hot" },
    mumbai: { temp: 30, humidity: 78, condition: "Humid" },
    paris: { temp: 19, humidity: 60, condition: "Sunny" },
    chicago: { temp: 21, humidity: 64, condition: "Breezy" },
  };

  if (knownCities[normalizedCity]) {
    return { ...knownCities[normalizedCity], lastFetched: Date.now() };
  }

  // Create hash
  let hash = 0;
  for (let i = 0; i < normalizedCity.length; i++) {
    hash = normalizedCity.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const tempBase = 15 + Math.abs(hash % 23); // 15 to 38
  const humidityBase = 45 + Math.abs((hash >> 2) % 45); // 45 to 90
  const conditions = ["Sunny", "Cloudy", "Rainy", "Clear", "Overcast", "Misty"];
  const condition = conditions[Math.abs(hash >> 4) % conditions.length];

  return {
    temp: Math.round(tempBase),
    humidity: Math.round(humidityBase),
    condition,
    lastFetched: Date.now()
  };
}

// Trigger native Chrome system notification
function showNotification(title, message, playSound = true) {
  chrome.notifications.create("", {
    type: "basic",
    iconUrl: "icon.png",
    title: title,
    message: message,
    priority: 2,
    silent: !playSound
  });
}`
  },
  {
    name: "styles.css",
    path: "styles.css",
    language: "css",
    description: "The CSS stylesheet that defines variables and styles for both light and dark modes within the extension popup.",
    content: `/* Smart Hydration Reminder styles.css */

/* Custom CSS Variables */
:root {
  /* Fonts */
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  
  /* Light Theme Colors */
  --bg-color: #F8FAFC;
  --panel-bg: #FFFFFF;
  --text-color: #1E293B;
  --text-muted: #64748B;
  --border-color: #E2E8F0;
  
  /* Shared Accent Colors */
  --primary: #3B82F6;
  --primary-hover: #2563EB;
  --primary-light: #EFF6FF;
  --success: #10B981;
  --success-light: #ECFDF5;
  --danger: #EF4444;
  --danger-light: #FEF2F2;
  --accent: #F59E0B;
  --shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
  --shadow-lg: 0 10px 15px -3px rgba(59, 130, 246, 0.1), 0 4px 6px -2px rgba(59, 130, 246, 0.05);
}

/* Dark Theme Overrides */
body.dark {
  --bg-color: #0F172A;
  --panel-bg: #1E293B;
  --text-color: #F1F5F9;
  --text-muted: #94A3B8;
  --border-color: #334155;
  --primary-light: #1E293B;
  --success-light: #064E3B;
  --danger-light: #7F1D1D;
  --shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2), 0 2px 4px -1px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -2px rgba(0, 0, 0, 0.2);
}

/* Base resets */
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: var(--font-sans);
  font-size: 14px;
  background-color: var(--bg-color);
  color: var(--text-color);
  width: 360px; /* Standard extension width */
  min-height: 520px;
  overflow-y: auto;
  transition: background-color 0.3s ease, color 0.3s ease;
}

/* App Container */
.app-container {
  display: flex;
  flex-direction: column;
  min-height: 520px;
}

/* Header */
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background-color: var(--panel-bg);
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: 0;
  z-index: 50;
  box-shadow: var(--shadow);
}

.logo-area {
  display: flex;
  align-items: center;
  gap: 8px;
}

.logo-icon {
  font-size: 20px;
  filter: drop-shadow(0 2px 4px rgba(59, 130, 246, 0.3));
}

.logo-area h1 {
  font-size: 16px;
  font-weight: 700;
  color: var(--primary);
  letter-spacing: -0.025em;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* Buttons */
.icon-btn {
  background: none;
  border: none;
  font-size: 16px;
  cursor: pointer;
  padding: 6px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-color);
  transition: background-color 0.2s;
}

.icon-btn:hover {
  background-color: var(--border-color);
}

.primary-btn {
  width: 100%;
  background-color: var(--primary);
  color: white;
  border: none;
  padding: 10px 16px;
  font-size: 14px;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.2s, transform 0.1s;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.2);
}

.primary-btn:hover {
  background-color: var(--primary-hover);
}

.primary-btn:active {
  transform: scale(0.98);
}

.sec-btn {
  background-color: var(--border-color);
  color: var(--text-color);
  border: none;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 600;
  border-radius: 6px;
  cursor: pointer;
  transition: opacity 0.2s;
}

.sec-btn:hover {
  opacity: 0.9;
}

/* Forms */
.screen {
  padding: 16px;
  animation: fadeIn 0.3s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

.hidden {
  display: none !important;
}

.welcome-text {
  text-align: center;
  margin-bottom: 16px;
}

.welcome-text h2 {
  font-size: 16px;
  font-weight: 700;
  margin-bottom: 6px;
}

.welcome-text p {
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1.4;
}

.form-group {
  margin-bottom: 12px;
}

.form-group label {
  display: block;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 4px;
  letter-spacing: 0.05em;
}

.form-row {
  display: flex;
  gap: 12px;
}

.form-row .form-group {
  flex: 1;
}

input, select {
  width: 100%;
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background-color: var(--panel-bg);
  color: var(--text-color);
  font-family: inherit;
  font-size: 13px;
  transition: border-color 0.2s;
}

input:focus, select:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1);
}

.label-hint {
  font-weight: normal;
  text-transform: none;
  font-size: 10px;
}

.field-desc {
  font-size: 10px;
  color: var(--text-muted);
  display: block;
  margin-top: 2px;
  line-height: 1.3;
}

/* Dashboard Style */
.greeting-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.greeting-bar p {
  font-size: 14px;
}

.clickable-icon {
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 12px;
  transition: all 0.2s;
}

.sound-active {
  background-color: var(--primary-light);
  color: var(--primary);
}

.sound-muted {
  background-color: var(--border-color);
  color: var(--text-muted);
}

/* Progress Circular Box */
.progress-box {
  background-color: var(--panel-bg);
  border-radius: 12px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: var(--shadow);
  margin-bottom: 16px;
  border: 1px solid var(--border-color);
}

.circular-progress {
  position: relative;
  width: 160px;
  height: 160px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.progress-ring {
  transform: rotate(-90deg);
}

.progress-ring-circle {
  transition: stroke-dashoffset 0.5s ease;
}

.progress-text-center {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.consumed-number {
  font-size: 28px;
  font-weight: 800;
  color: var(--primary);
  line-height: 1;
}

.unit-text {
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 4px;
}

.percent-tag {
  margin-top: 12px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  background-color: var(--bg-color);
  padding: 4px 10px;
  border-radius: 12px;
  border: 1px solid var(--border-color);
}

/* Weather Widget */
.weather-widget {
  background-color: var(--panel-bg);
  border-radius: 12px;
  padding: 12px 16px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow);
  margin-bottom: 12px;
}

.weather-main {
  display: flex;
  align-items: center;
  gap: 12px;
}

.weather-icon {
  font-size: 26px;
}

.weather-info {
  display: flex;
  flex-direction: column;
}

.weather-temp {
  font-size: 16px;
  font-weight: 700;
}

.weather-desc {
  font-size: 11px;
  color: var(--text-muted);
}

.weather-adjustment {
  margin-top: 8px;
  font-size: 11px;
  font-weight: 600;
  padding-top: 6px;
  border-top: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  gap: 4px;
}

.weather-adjustment.positive {
  color: var(--success);
}

.weather-adjustment.neutral {
  color: var(--primary);
}

/* Reminder status card */
.reminder-status-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background-color: var(--panel-bg);
  border-radius: 12px;
  padding: 12px 16px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow);
  margin-bottom: 16px;
}

.status-icon {
  font-size: 20px;
}

.status-details {
  display: flex;
  flex-direction: column;
}

.status-label {
  font-size: 11px;
  color: var(--text-muted);
  font-weight: 500;
}

.status-value {
  font-size: 12px;
  font-weight: 600;
}

/* Quick Add Drinks */
.quick-add-section {
  background-color: var(--panel-bg);
  border-radius: 12px;
  padding: 16px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow);
  margin-bottom: 16px;
}

.quick-add-section h3 {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 10px;
}

.quick-add-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 10px;
}

.add-btn {
  background-color: var(--bg-color);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 10px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  transition: all 0.2s;
}

.add-btn:hover {
  border-color: var(--primary);
  background-color: var(--primary-light);
  transform: translateY(-1px);
}

.add-btn:active {
  transform: translateY(0);
}

.add-icon {
  font-size: 18px;
}

.add-label {
  font-weight: 600;
  font-size: 12px;
}

.add-sub {
  font-size: 9px;
  color: var(--text-muted);
}

.custom-add-row {
  display: flex;
  gap: 8px;
}

.custom-input {
  flex: 1;
  padding: 6px 10px;
  font-size: 12px;
}

/* Footer control actions */
.footer-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 8px 16px 16px;
  font-size: 11px;
}

.divider {
  color: var(--border-color);
}

.text-danger-btn {
  background: none;
  border: none;
  color: var(--danger);
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.2s;
}

.text-danger-btn:hover {
  opacity: 0.8;
}

.text-action-btn {
  background: none;
  border: none;
  color: var(--primary);
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.2s;
}

.text-action-btn:hover {
  opacity: 0.8;
}`
  }
];
