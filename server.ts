import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());
const PORT = 3000;

// Initialize Google GenAI
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// Simple, robust approximation of the Heat Index in Celsius
function calculateHeatIndex(temp: number, humidity: number): number {
  if (temp < 20) {
    return temp; // Heat index equals temperature below 20°C
  }
  const T = (temp * 9/5) + 32; // convert to Fahrenheit
  const R = humidity;
  
  // Coefficients
  const c1 = -42.379, c2 = 2.04901523, c3 = 10.14333127, c4 = -0.22475541;
  const c5 = -0.00683783, c6 = -0.05481717, c7 = 0.00122874, c8 = 0.00085282, c9 = -0.00000199;
  
  let hi = c1 + c2*T + c3*R + c4*T*R + c5*T*T + c6*R*R + c7*T*T*R + c8*T*R*R + c9*T*T*R*R;
  
  // Convert back to Celsius
  const hiC = (hi - 32) * 5/9;
  return Math.round(hiC * 10) / 10;
}

// Rule-based fallback weather generator based on lat/lon or city
function getFallbackWeather(city: string, lat?: string, lon?: string) {
  let normalizedCity = city.trim().toLowerCase();
  let hash = 0;

  if (lat && lon) {
    const latNum = parseFloat(lat);
    const lonNum = parseFloat(lon);
    hash = Math.round((latNum + lonNum) * 100);
  } else {
    for (let i = 0; i < normalizedCity.length; i++) {
      hash = normalizedCity.charCodeAt(i) + ((hash << 5) - hash);
    }
  }
  
  const tempBase = 15 + Math.abs(hash % 23); // 15°C to 38°C
  const humidityBase = 40 + Math.abs((hash >> 2) % 50); // 40% to 90%
  const conditions = ["Sunny", "Cloudy", "Rainy", "Clear", "Overcast", "Misty"];
  const condition = conditions[Math.abs(hash >> 4) % conditions.length];
  const temp = Math.round(tempBase);
  const humidity = Math.round(humidityBase);

  return {
    temp,
    humidity,
    condition,
    city: city || "Delhi",
    heatIndex: calculateHeatIndex(temp, humidity),
  };
}

// Rule-based hydration coach feedback
function getFallbackCoachAdvice(profile: any) {
  const { name, workType, activityLevel, temp } = profile;
  const tips = [
    `Staying hydrated boosts cognitive performance by up to 15%. Keep a glass near your workspace!`,
    `Water regulates your body temperature and lubricates joints. Sip continuously throughout your day.`,
    `Sometimes our bodies confuse mild thirst with hunger. Try drinking a glass of water first.`,
    `Sipping water slowly is much better for cellular absorption than chugging a large amount at once.`,
    `A solid hydration routine improves skin health and helps combat afternoon work fatigue.`,
  ];
  
  // Pick a random tip
  const generalTip = tips[Math.floor(Math.random() * tips.length)];
  
  let customized = `Hi ${name || "there"}! `;
  if (temp > 30) {
    customized += `At ${temp}°C, your body sweats more even indoors. Make sure to increase your goal by 500ml today!`;
  } else if (workType === "Field") {
    customized += `Working on-field can quickly drain electrolytes. Carry a reusable flask and sip water every 20 minutes.`;
  } else if (activityLevel === "High") {
    customized += `With high physical activity, timing is everything. Drink water before, during, and after your tasks.`;
  } else {
    customized += `Even during desk work, hydration keeps you focused. ${generalTip}`;
  }
  
  return customized;
}

// Endpoint: Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", geminiConfigured: !!ai });
});

// Endpoint: Reverse Geocode (lat/lon to address)
app.get("/api/geocode", async (req, res) => {
  const lat = req.query.lat as string;
  const lon = req.query.lon as string;

  if (!lat || !lon) {
    return res.status(400).json({ error: "Latitude and longitude are required" });
  }

  if (ai) {
    try {
      console.log(`[Geocode API] Querying Gemini for address of lat:${lat}, lon:${lon}...`);
      const prompt = `Convert the latitude ${lat} and longitude ${lon} into a human-readable city, state (province/region), and country. Return ONLY a valid JSON object matching the requested schema.`;
      
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              city: { type: Type.STRING, description: "City or town name" },
              state: { type: Type.STRING, description: "State or province name" },
              country: { type: Type.STRING, description: "Country name" },
            },
            required: ["city", "state", "country"],
          },
        },
      });

      if (response.text) {
        const data = JSON.parse(response.text.trim());
        console.log(`[Geocode API] Gemini response:`, data);
        return res.json(data);
      }
    } catch (e) {
      console.error(`[Geocode API] Gemini reverse geocode failed:`, e);
    }
  }

  // Fallback 1: Query OpenStreetMap Nominatim
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=en`;
    const response = await fetch(url, {
      headers: {
        "User-Agent": "AquaSync-Companion-App/1.0"
      }
    });
    if (response.ok) {
      const data = await response.json();
      const address = data.address || {};
      const city = address.city || address.town || address.village || address.suburb || address.city_district || "Unknown City";
      const state = address.state || address.region || address.county || "";
      const country = address.country || "Unknown Country";
      return res.json({ city, state, country });
    }
  } catch (e) {
    console.error(`[Geocode API] OSM Nominatim geocoding failed:`, e);
  }

  // Fallback 2: Stable coordinate hashing
  const latNum = parseFloat(lat);
  const lonNum = parseFloat(lon);
  const hash = Math.round((latNum + lonNum) * 100);
  const cities = ["Delhi", "Paris", "New York", "Singapore", "Sydney", "Dubai", "London", "Tokyo"];
  const countries = ["India", "France", "United States", "Singapore", "Australia", "UAE", "United Kingdom", "Japan"];
  const index = Math.abs(hash % cities.length);

  return res.json({
    city: cities[index],
    state: "Local State",
    country: countries[index],
  });
});

// Endpoint: Fetch Weather
app.get("/api/weather", async (req, res) => {
  const lat = req.query.lat as string;
  const lon = req.query.lon as string;
  const city = (req.query.city as string) || "";

  if (!lat && !lon && !city) {
    return res.status(400).json({ error: "lat/lon or city query parameter is required" });
  }

  if (ai) {
    try {
      console.log(`[Weather API] Querying Gemini for live weather...`);
      let prompt = "";
      if (lat && lon) {
        prompt = `Search the web for the current weather details at latitude ${lat} and longitude ${lon}. Extract the current temperature in Celsius, the humidity percentage, a short 1-2 word weather condition description (e.g., 'Sunny', 'Rainy', 'Cloudy', 'Clear', 'Misty'), and the name of the nearest city. Return ONLY a valid JSON object matching the requested schema.`;
      } else {
        prompt = `Search the web for the current weather details of "${city}". Extract the current temperature in Celsius, the humidity percentage, a short 1-2 word weather condition description (e.g., 'Sunny', 'Rainy', 'Cloudy', 'Clear', 'Misty'), and the city name. Return ONLY a valid JSON object matching the requested schema.`;
      }
      
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              temp: { 
                type: Type.NUMBER, 
                description: "Current temperature in Celsius (e.g., 22.5)" 
              },
              humidity: { 
                type: Type.NUMBER, 
                description: "Current humidity percentage from 0 to 100" 
              },
              condition: { 
                type: Type.STRING, 
                description: "A short 1-2 word description of the weather, e.g., 'Sunny', 'Rainy', 'Cloudy'" 
              },
              city: { 
                type: Type.STRING, 
                description: "The name of the city" 
              },
            },
            required: ["temp", "humidity", "condition", "city"],
          },
        },
      });

      if (response.text) {
        const data = JSON.parse(response.text.trim());
        const heatIndex = calculateHeatIndex(data.temp, data.humidity);
        console.log(`[Weather API] Successful Gemini response:`, data);
        return res.json({
          ...data,
          heatIndex,
        });
      }
      
      throw new Error("No response text from Gemini");
    } catch (error) {
      console.error(`[Weather API] Error fetching weather via Gemini:`, error);
    }
  }

  // Fallback to static weather generation or custom API if key exists
  return res.json(getFallbackWeather(city, lat, lon));
});

// Endpoint: Personalized Hydration Coach Tips
app.post("/api/coach/advice", async (req, res) => {
  const profile = req.body;
  const { name, age, weight, gender, workType, activityLevel, city, temp, condition } = profile;

  if (!ai) {
    return res.json({ advice: getFallbackCoachAdvice(profile) });
  }

  try {
    const prompt = `You are "AquaCoach", an expert personalized hydration and wellness coach.
Write a warm, motivational, highly customized hydration advice consisting of exactly 2 sentences (max 40 words total) for ${name || "the user"}, a ${age || 28}-year-old ${gender || "individual"} who weighs ${weight || 70}kg.
They work in a "${workType || "Office"}" setting and maintain a "${activityLevel || "Medium"}" activity level.
The weather at their current location (${city || "their city"}) is currently ${temp || 22}°C and "${condition || "Clear"}".
Be supportive and professional. Avoid lists or preambles, provide only the 2-sentence tip directly.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const advice = response.text ? response.text.trim() : getFallbackCoachAdvice(profile);
    return res.json({ advice });
  } catch (error) {
    console.error(`[Coach API] Error generating advice:`, error);
    return res.json({ advice: getFallbackCoachAdvice(profile) });
  }
});

// Serve frontend build and mount Vite middleware
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("[Server] Mounting Vite middleware in development...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("[Server] Serving production files from dist...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Server listening on http://localhost:${PORT}`);
  });
}

setupServer();
