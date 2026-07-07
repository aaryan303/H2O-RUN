/**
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
  console.log("H₂O Run - Hydration Reminder Installed!");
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
    showNotification("H₂O Run Alert 💧", "This is how H₂O Run will remind you to drink water!");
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

  // 2. Schedule Weather Alarm (Every 30 minutes for auto-refresh compliance)
  chrome.alarms.create(WEATHER_ALARM_NAME, {
    periodInMinutes: 30
  });

  // 3. Schedule Hydration Alarm
  // Recalculate based on newly fetched weather (if any)
  const freshData = await chrome.storage.local.get(["userProfile", "weatherData"]);
  const freshWeather = freshData.weatherData;

  const baseGoalMl = profile.weight * 35;
  let adjustedGoalMl = baseGoalMl;

  if (profile.activityLevel === "High") adjustedGoalMl += 700;
  else if (profile.activityLevel === "Medium") adjustedGoalMl += 300;

  // Climate dynamic logic adjustments matching specifications
  let climateGoalMultiplier = 1.0;
  let humidityAdjustment = 0;

  if (freshWeather && profile.locationStatus !== "without_weather") {
    const temp = freshWeather.temp;
    const humidity = freshWeather.humidity;

    if (temp < 18) {
      climateGoalMultiplier = 1.0;
    } else if (temp >= 18 && temp <= 28) {
      climateGoalMultiplier = 1.10; // +10%
    } else if (temp >= 29 && temp <= 35) {
      climateGoalMultiplier = 1.20; // +20%
    } else if (temp > 35) {
      climateGoalMultiplier = 1.35; // +35%
    }

    if (humidity > 80) {
      humidityAdjustment = 300; // +300ml
    }
  }

  adjustedGoalMl = Math.round(adjustedGoalMl * climateGoalMultiplier) + humidityAdjustment;

  const wakingHours = calculateWakingHours(profile.wakeTime, profile.sleepTime);
  const numReminders = Math.ceil(adjustedGoalMl / 250); // One reminder per 250ml cup
  const intervalMinutes = Math.round((wakingHours * 60) / numReminders);

  // Safeguard interval to at least 15 mins to avoid spam
  const periodMinutes = Math.max(intervalMinutes, 15);

  console.log(`Scheduling hydration reminder alarm every ${periodMinutes} minutes.`);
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
  const apiKey = profile.weatherApiKey;
  const lat = profile.latitude;
  const lon = profile.longitude;
  const city = profile.city || "Delhi";

  if (apiKey) {
    try {
      let url = "";
      if (lat !== undefined && lon !== undefined) {
        console.log(`Fetching live weather for coordinates [${lat}, ${lon}] using OpenWeatherMap...`);
        url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
      } else {
        console.log(`Fetching live weather for ${city} using OpenWeatherMap...`);
        url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;
      }
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Weather response status: ${response.status}`);
      }

      const weatherJSON = await response.json();
      
      // Calculate heat index locally in service worker
      const temp = Math.round(weatherJSON.main.temp);
      const humidity = weatherJSON.main.humidity;
      const heatIndex = calculateHeatIndexLocal(temp, humidity);

      const weatherData = {
        temp,
        humidity,
        heatIndex,
        condition: weatherJSON.weather[0].main,
        city: weatherJSON.name || city,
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
  console.log("Using smart simulation for weather data based on coordinates or city...");
  const simulatedWeather = generateSimulatedWeather(city, lat, lon);
  await chrome.storage.local.set({ weatherData: simulatedWeather });
}

// Local service worker heat index calculator
function calculateHeatIndexLocal(tempCelsius, humidity) {
  const T = (tempCelsius * 9/5) + 32; // convert to Fahrenheit
  const R = humidity;
  
  if (T < 80) {
    return Math.round(tempCelsius); 
  }

  const c1 = -42.379, c2 = 2.04901523, c3 = 10.14333127, c4 = -0.22475541,
        c5 = -0.00683783, c6 = -0.05481717, c7 = 0.00122874, c8 = 0.00085282,
        c9 = -0.00000199;

  let hi = c1 + (c2 * T) + (c3 * R) + (c4 * T * R) + (c5 * T * T) +
           (c6 * R * R) + (c7 * T * T * R) + (c8 * T * R * R) + (c9 * T * T * R * R);

  // Convert back to Celsius
  return Math.round((hi - 32) * 5/9);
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

// Smart local simulated weather generator (based on city hashing or coordinates)
function generateSimulatedWeather(city, lat, lon) {
  const normalizedCity = (city || "").trim().toLowerCase();
  
  const knownCities = {
    london: { temp: 16, humidity: 82, condition: "Rainy", city: "London" },
    "new york": { temp: 22, humidity: 65, condition: "Cloudy", city: "New York" },
    singapore: { temp: 32, humidity: 85, condition: "Humid", city: "Singapore" },
    tokyo: { temp: 20, humidity: 55, condition: "Clear", city: "Tokyo" },
    sydney: { temp: 18, humidity: 58, condition: "Sunny", city: "Sydney" },
    dubai: { temp: 39, humidity: 35, condition: "Hot", city: "Dubai" },
    mumbai: { temp: 30, humidity: 78, condition: "Humid", city: "Mumbai" },
    paris: { temp: 19, humidity: 60, condition: "Sunny", city: "Paris" },
    chicago: { temp: 21, humidity: 64, condition: "Breezy", city: "Chicago" },
    delhi: { temp: 31, humidity: 52, condition: "Sunny", city: "Delhi" },
  };

  if (knownCities[normalizedCity]) {
    const data = knownCities[normalizedCity];
    const heatIndex = calculateHeatIndexLocal(data.temp, data.humidity);
    return { ...data, heatIndex, lastFetched: Date.now() };
  }

  // Create hash based on city or coordinates
  let seed = normalizedCity;
  if (lat !== undefined && lon !== undefined) {
    seed = `coords_${Math.round(lat)}_${Math.round(lon)}`;
  }

  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const tempBase = 15 + Math.abs(hash % 23); // 15 to 38
  const humidityBase = 45 + Math.abs((hash >> 2) % 45); // 45 to 90
  const conditions = ["Sunny", "Cloudy", "Rainy", "Clear", "Overcast", "Misty"];
  const condition = conditions[Math.abs(hash >> 4) % conditions.length];

  const temp = Math.round(tempBase);
  const humidity = Math.round(humidityBase);
  const heatIndex = calculateHeatIndexLocal(temp, humidity);

  return {
    temp,
    humidity,
    heatIndex,
    condition,
    city: city || "Detected Location",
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
    silent: !playSound // If true, suppresses standard chime
  });
}
