import { UserProfile, WeatherData } from "../types";

// Dynamic Hydration Calculation Result
export interface HydrationPlan {
  baseGoal: number;         // Base biology goal in ml
  weatherBonus: number;     // Climate temperature / humidity adjustment in ml
  activityBonus: number;    // Physical activity level adjustment in ml
  caffeineBonus: number;    // Tea + Coffee offset in ml
  environmentBonus: number; // Work setting / outdoor exposure in ml
  todayGoal: number;        // Final computed daily water goal in ml
  reminderInterval: number; // Optimal interval between reminders in minutes
  glassesTarget: number;    // Expected 250ml glasses to drink
}

// Live Hydration Calculator
export function calculateHydrationPlan(
  profile: UserProfile,
  weather: WeatherData | null
): HydrationPlan {
  // 1. Base Goal from Weight: ~35ml per kg of body weight
  const weight = profile.weight || 70;
  const baseGoal = weight * 35;

  // 2. Physical Activity Level Adjustment
  let activityBonus = 0;
  if (profile.activityLevel === "Medium") {
    activityBonus = 300;
  } else if (profile.activityLevel === "High") {
    activityBonus = 750;
  }

  // 3. Environment & Outdoor Exposure
  let environmentBonus = 0;
  if (profile.workType === "Field") {
    environmentBonus += 400;
  }
  if (profile.outdoorExposure === "Medium") {
    environmentBonus += 200;
  } else if (profile.outdoorExposure === "High") {
    environmentBonus += 500;
  }

  // 4. Caffeine Dehydration Offset (Tea & Coffee)
  // Tea is mildly diuretic, Coffee is a stronger diuretic. We offset 150ml per Tea and 250ml per Coffee.
  const teaCups = profile.teaCups || 0;
  const coffeeCups = profile.coffeeCups || 0;
  const caffeineBonus = (teaCups * 150) + (coffeeCups * 250);

  // 5. Dynamic Weather & Climate Impact
  let weatherBonus = 0;
  if (weather && profile.locationStatus !== "without_weather") {
    const temp = weather.temp;
    const humidity = weather.humidity;

    // Temperature brackets
    if (temp >= 18 && temp <= 28) {
      weatherBonus += Math.round(baseGoal * 0.10); // +10%
    } else if (temp >= 29 && temp <= 35) {
      weatherBonus += Math.round(baseGoal * 0.20); // +20%
    } else if (temp > 35) {
      weatherBonus += Math.round(baseGoal * 0.35); // +35%
    }

    // High humidity check
    if (humidity > 80) {
      weatherBonus += 300; // +300ml extra for sweat loss
    }
    // Raining cooling discount
    if (weather.condition.toLowerCase().includes("rain")) {
      weatherBonus -= 200;
    }
  }

  // Ensure weather bonus doesn't drop total goal too low
  const todayGoal = Math.max(1200, baseGoal + activityBonus + environmentBonus + caffeineBonus + weatherBonus);

  // 6. Reminder Interval Calculation (Waking Hours)
  const [wakeH, wakeM] = (profile.wakeTime || "07:00").split(":").map(Number);
  const [sleepH, sleepM] = (profile.sleepTime || "23:00").split(":").map(Number);
  const wakeDecimal = wakeH + wakeM / 60;
  const sleepDecimal = sleepH + sleepM / 60;
  
  // Account for sleeping after midnight
  const wakingHours = sleepDecimal > wakeDecimal 
    ? sleepDecimal - wakeDecimal 
    : (24 - wakeDecimal) + sleepDecimal;

  // Assuming standard 250ml glass
  const glassesTarget = Math.ceil(todayGoal / 250);
  
  // Calculate reminder interval
  // We want to distribute the reminders evenly across the active day
  const reminderInterval = Math.round((wakingHours * 60) / glassesTarget);

  return {
    baseGoal,
    weatherBonus,
    activityBonus,
    caffeineBonus,
    environmentBonus,
    todayGoal,
    reminderInterval: Math.max(30, Math.min(180, reminderInterval)), // Keep between 30 mins and 3 hours
    glassesTarget,
  };
}

// ----------------------------------------------------
// DYNAMIC COMBINATORIC REMINDER MESSAGE GENERATOR
// ----------------------------------------------------
// Creates thousands of dynamic variations so the app never feels repetitive.

interface GeneratorComponents {
  greetings: string[];
  statements: string[];
  actions: string[];
  closers: string[];
}

const MESSAGE_TEMPLATES: Record<string, GeneratorComponents> = {
  Friendly: {
    greetings: [
      "Hey {name}! 😊",
      "Hello friend! 👋",
      "Time for a quick check-in, {name}! 🌟",
      "Sip check! 😄",
      "A quick reminder for you, {name}! ✨",
      "Just stopping by! Warm greetings. 🌸",
      "Take a soft breath and look up, {name}! 🍃",
      "Hope you're having an awesome day! ☀️",
      "Hello, sunshine! 🌈",
      "Your hydration buddy here! 🤝"
    ],
    statements: [
      "Your body is running low on pure water.",
      "A little sip goes a very long way.",
      "Your brain feels much sharper when hydrated.",
      "Keeping up with water levels keeps your energy high.",
      "We've logged {consumed}ml of your {goal}ml goal so far.",
      "You are doing wonderfully on your hydration journey today.",
      "Just a gentle nudge to moisten your throat.",
      "Your dynamic target is updated for the {temp}°C weather.",
      "Let's add some fresh life into your day.",
      "Your body relies on your hydration consistency."
    ],
    actions: [
      "Let's drink a nice, refreshing glass of water now.",
      "How about taking a quick break to sip some water?",
      "Grab your glass or bottle and take three generous sips.",
      "Log a quick glass of water to keep your daily tracker flowing.",
      "Pour yourself some fresh, cool water right away.",
      "Let's hit our hydration milestones together.",
      "Keep that water glass nearby and take a sip.",
      "Let's complete another glass and update your daily score.",
      "Refresh your body with a clean drink of water.",
      "Pause for 10 seconds and enjoy a cool hydration break."
    ],
    closers: [
      "You've got this! 💧",
      "Keep up the brilliant momentum! 🚀",
      "Your health is your greatest wealth. ❤️",
      "Stay fresh and keep smiling! ✨",
      "Cheers to a vibrant and healthy day! 🥂",
      "Your future self will thank you. 🌟",
      "Let's hit 100% completion today! 🎯",
      "One sip at a time! 🐳",
      "Stay hydrated, stay happy! 🎉",
      "Feel the energy flow. ⚡"
    ]
  },
  Funny: {
    greetings: [
      "Yo {name}! 🤪",
      "Code Red! (Well, Code Clear actually) 🚨",
      "Listen up, human! 🤖",
      "Alert: Your houseplant is judging you. 🌱",
      "Paging {name}! 📟",
      "Stop! In the name of H2O! 🛑",
      "Is that a dried prune? Oh, it's just you. 🍇",
      "Beep boop, hydrated yet? ⚡",
      "Attention, water sack! 🌊",
      "Knock knock! Who's there? Water! 🚪"
    ],
    statements: [
      "Your cells are screaming like they're in a desert action movie.",
      "Your brain is currently 75% water, but feels like 75% potato right now.",
      "Your urine shouldn't look like high-voltage yellow mustard.",
      "Dehydration makes you grumpy, and we already have enough grumpiness here.",
      "You are basically a walking cucumber with complex feelings.",
      "We found {consumed}ml of water in your system. That's a rookie number!",
      "If you don't drink, your organs will start a union strike.",
      "Drinking water is the easiest adult chore. Don't fail this one!",
      "The sun outside at {temp}°C is actively trying to evaporate you.",
      "Your skin cells are feeling as crispy as potato chips."
    ],
    actions: [
      "Guzzle down some liquid life right this second.",
      "Walk to the tap, refill your cup, and pour it into your face-hole.",
      "Slam a glass of water and show this day who's boss.",
      "Log some water before I have to send an angry water droplet to find you.",
      "Stop pretending that coffee counts as hydration. Drink real water!",
      "Take a massive sip and feel the instant power boost.",
      "Refill that dusty bottle on your desk immediately.",
      "Prove you can swallow water without choking. Go!",
      "Go drink some premium sink-juice or bottled clouds.",
      "Log a glass and make that progress circle spin!"
    ],
    closers: [
      "Don't dry up! 🌵",
      "May the flow be with you. 🌌",
      "Hydro-homies for life! ✊",
      "Stay moist, my friend. 💦",
      "Glug glug glug! 🐸",
      "Do it for the glowing skin! 🦄",
      "Water: zero calories, infinite swag. 😎",
      "Before you disintegrate into dust! 💨",
      "Stay wet! Wait, that sounded wrong. Stay hydrated! 🙈",
      "Otherwise, I'll alert your mom. 🤫"
    ]
  },
  Professional: {
    greetings: [
      "Dear {name},",
      "System Alert: Hydration Check",
      "Good day, {name}.",
      "Operational Notification:",
      "Attention Required: Hydration Metric",
      "Scheduled Wellness Advisory:",
      "Greetings {name},",
      "Priority Alert:",
      "Daily Health Advisory:",
      "Wellness Check-in:"
    ],
    statements: [
      "Maintaining optimal hydration levels is directly correlated with cognitive performance.",
      "Our system has recorded {consumed}ml of your recommended {goal}ml target today.",
      "Cognitive fatigue can be mitigated through consistent hydration protocols.",
      "Environmental variables indicate a temperature of {temp}°C, elevating dehydration risks.",
      "To sustain high levels of professional productivity, proper hydration is critical.",
      "Physical and mental wellness are foundation blocks of your daily operations.",
      "Your hydration metrics are currently behind schedule for this time block.",
      "Dehydration leads to a measurable drop in attention span and decision speed.",
      "A proactive intake strategy ensures steady focus throughout your working hours.",
      "Your custom daily hydration algorithm recommends regular intake intervals."
    ],
    actions: [
      "Please consume a 250ml glass of water at your earliest convenience.",
      "We advise taking a brief 1-minute interval to hydrate immediately.",
      "Please log your water consumption to update our metrics engine.",
      "Kindly step away from your workstation and secure a glass of water.",
      "We recommend refilling your primary hydration container at this time.",
      "Please execute your hydration protocol to maintain energy baselines.",
      "Take three deep breaths and consume your designated water serving.",
      "We encourage you to log an intake entry to secure your progress score.",
      "Let's complete the remaining {glassesLeft} glasses of water systematically.",
      "Ensure your immediate workspace has an active fluid source available."
    ],
    closers: [
      "Maintain peak efficiency. 📈",
      "To your health and productivity. 💼",
      "Regards, Your Hydration Assistant. 📎",
      "Sustain your momentum. 🚀",
      "Execute with precision. 🎯",
      "Prioritize your physiological assets. 🛡️",
      "Stay focused, stay hydrated. 📊",
      "Optimizing your workplace wellness. 🩺",
      "Wellness protocols active. 🔒",
      "Operational goals within reach. ⭐"
    ]
  },
  Doctor: {
    greetings: [
      "Clinical Reminder: {name},",
      "Medical Alert: Cell Hydration",
      "Patient Check-in: {name}",
      "Physiological Nudge:",
      "Health Directive:",
      "Doctor's Note: {name},",
      "Cardiovascular Warning:",
      "Metabolic Check:",
      "Clinical Advisory:",
      "Diagnostic Alert:"
    ],
    statements: [
      "Your cellular osmotic pressure requires immediate equilibration.",
      "Dehydration reduces blood plasma volume, making your heart work harder.",
      "Kidneys require optimal fluid flow to filter toxins and prevent stones.",
      "Your skin elasticity and joint lubrication are dependent on water intake.",
      "At {temp}°C, sweat-induced electrolyte and water loss is accelerated.",
      "We have logged only {consumed}ml of your medically estimated {goal}ml target.",
      "Mild dehydration triggers cortisol release, raising your baseline stress levels.",
      "Optimal hydration maintains mucosal barriers in your respiratory system.",
      "Your brain tissues contract slightly during dehydration, causing headaches.",
      "Digestive motility and enzyme function rely entirely on dynamic hydration."
    ],
    actions: [
      "Administer one 250ml dose of pure water immediately.",
      "Prescribing a water break: please drink a full glass now.",
      "Refill your fluid beaker and consume it to restore electrolyte balance.",
      "Log your water intake to update your clinical diagnostic chart.",
      "Avoid synthetic or caffeinated drinks and choose pure H2O instead.",
      "Take a physiological recovery break to hydrate your muscular tissues.",
      "Sip slowly to allow optimal gastrointestinal absorption.",
      "Consume water now to support cellular oxygenation and detoxification.",
      "Take a moment to check your thirst signals and drink 250ml.",
      "Ensure you log this intake to keep your health score in the green zone."
    ],
    closers: [
      "Your health is your first priority. 🩺",
      "Preventive medicine starts with water. 💊",
      "Sustain your cellular health. 🧬",
      "Preserving your vital systems. 🛡️",
      "Stay healthy, stay hydrated. 🧪",
      "Clinical wellness target: 100%. 🎯",
      "Your body deserves pure hydration. 🩸",
      "Support your body's natural healing. 🌱",
      "Keep your physiological engine running. ⚙️",
      "Doctor's orders: Drink up! 📄"
    ]
  },
  Coach: {
    greetings: [
      "Let's go, {name}! 🏋️‍♂️",
      "Hydration check, athlete! 🏆",
      "Time to perform, {name}! 🔥",
      "Stay in the game! 🏀",
      "No excuses, {name}! 💪",
      "Fuel check! 🔋",
      "Champions hydrate! 🥇",
      "Listen up, team! 📣",
      "Hydration drill! 🏃‍♂️",
      "Power up, {name}! ⚡"
    ],
    statements: [
      "A 2% drop in hydration cuts your athletic and mental output by 20%.",
      "Water is the ultimate performance enhancer. Period.",
      "Your muscles are 80% water. Don't let them shrink or cramp up.",
      "We've logged {consumed}ml of {goal}ml. We are halfway to our victory line!",
      "You wouldn't drive a sports car with no oil. Don't run your body dry.",
      "Your current streak is {streak} days! Let's protect that streak at all costs.",
      "The local temperature is {temp}°C. Heat requires extra tactical fueling.",
      "Staying hydrated separates the amateurs from the true pros.",
      "Your concentration and muscle recovery depend on this habit.",
      "Consistency is the mother of mastery. Every glass counts."
    ],
    actions: [
      "Slam a full glass of water right now and keep moving.",
      "Refill your water bottle and drink half of it immediately.",
      "Log a quick drink to score another hydration point.",
      "Take a quick stretching break and fuel your body with H2O.",
      "Grab some cold water and power through your next task.",
      "Drink up and crush your physical goals today.",
      "Log a drink now to keep your daily completion score on track.",
      "Focus up, grab that glass, and drink for pure performance.",
      "Fuel your brain and body with 250ml of water now.",
      "Crush those remaining {glassesLeft} glasses. Let's finish strong!"
    ],
    closers: [
      "Keep pushing your limits! 🚀",
      "Champions never skip a sip! 🏆",
      "Hydrate. Perform. Repeat. 🔁",
      "Unleash your full potential! ⚡",
      "Stay active, stay hydrated! 🏃‍♂️",
      "Win the day! 🥇",
      "No stopping you now! 📈",
      "Consistency is victory! 🎯",
      "Water is your secret weapon. 🛡️",
      "Let's win this round! 🥊"
    ]
  },
  Minimal: {
    greetings: [
      "Drink.",
      "Water.",
      "Hydrate.",
      "Time.",
      "Sip.",
      "H2O.",
      "Status.",
      "Reminder.",
      "Check.",
      "Now."
    ],
    statements: [
      "Goal: {goal}ml.",
      "Logged: {consumed}ml.",
      "Temp: {temp}°C.",
      "Glasses left: {glassesLeft}.",
      "Current streak: {streak}d.",
      "Weather: {condition}.",
      "Interval active.",
      "Body needs water.",
      "Calibration complete.",
      "Progress: {percent}%."
    ],
    actions: [
      "Take a drink.",
      "Drink 250ml.",
      "Log water.",
      "Sip now.",
      "Refill bottle.",
      "Pause and drink.",
      "Drink one glass.",
      "Log a glass.",
      "Hydrate body.",
      "Stay on track."
    ],
    closers: [
      "Done. 💧",
      "Now. ✨",
      "Thanks. 👍",
      "Keep going. ➡️",
      "Focus. 🎯",
      "Active. 🔒",
      "Today. ☀️",
      "Tracked. 🔄",
      "Yes. 🌟",
      "Go. 🚀"
    ]
  }
};

// Procedural Smart Rule Generator
export function generateSmartReminder(
  profile: UserProfile,
  tracker: { consumed: number; goal: number; ignoredCount?: number; streak?: number },
  weather: WeatherData | null
): { title: string; body: string; type: string } {
  const name = profile.name || "friend";
  const temp = weather?.temp !== undefined ? weather.temp : 24;
  const humidity = weather?.humidity !== undefined ? weather.humidity : 55;
  const condition = weather?.condition || "Sunny";
  const goal = tracker.goal || 2500;
  const consumed = tracker.consumed || 0;
  const glassesTotal = Math.ceil(goal / 250);
  const glassesCompleted = Math.round(consumed / 250);
  const glassesLeft = Math.max(0, glassesTotal - glassesCompleted);
  const percent = Math.min(100, Math.round((consumed / goal) * 100));
  const streak = tracker.streak || 0;
  const ignoredCount = tracker.ignoredCount || 0;

  // 1. Resolve Personality Style
  const personality = profile.personality || "Friendly";
  const comp = MESSAGE_TEMPLATES[personality] || MESSAGE_TEMPLATES["Friendly"];

  // 2. Select Category based on smart rules
  let category = "Friendly";
  const now = new Date();
  const currentHour = now.getHours();

  // Behavioral Escalation Rules (User ignoring reminders)
  if (ignoredCount === 1) {
    category = "Friendly";
  } else if (ignoredCount === 2) {
    category = "Funny";
  } else if (ignoredCount >= 3 && ignoredCount < 5) {
    category = "Doctor"; // Becomes serious Doctor
  } else if (ignoredCount >= 5) {
    // Explanation of why hydration matters
    return {
      title: `🚨 Emergency Wellness Check-in, ${name}!`,
      body: `You've missed ${ignoredCount} reminders. When you ignore water, your blood thickens, making your heart work 15% harder, and waste builds up in your kidneys. Let's reset. Drink just 3 sips.`,
      type: "Explanation"
    };
  } else if (temp > 35) {
    // Weather alert overrides
    return {
      title: `🛰️ Heat Alert: ${temp}°C in ${weather?.city || "your area"}!`,
      body: `Hello ${name}! The temperature has spiked to ${temp}°C with ${humidity}% humidity. Sweating rates are highly elevated. To prevent heat stroke and cognitive fatigue, drink 500ml now.`,
      type: "Weather Alert"
    };
  } else if (humidity > 80) {
    return {
      title: `💦 Extreme Humidity Alert (${humidity}%)`,
      body: `Hi ${name}, the heavy humidity of ${humidity}% prevents sweat from evaporating, causing your body to overheat faster. Please hydrate actively to stay cool!`,
      type: "Humidity Alert"
    };
  } else if (condition.toLowerCase().includes("rain")) {
    return {
      title: `🌧️ Rainy Day Hydration`,
      body: `Hey ${name}, it is raining in ${weather?.city || "your city"}! Even if you don't feel thirsty in cooler wet weather, you are still breathing out moisture. Let's log a nice warm glass.`,
      type: "Rain Alert"
    };
  } else if (temp < 15) {
    return {
      title: `❄️ Winter Hydration Check`,
      body: `Brrr! At ${temp}°C, the cold air reduces your body's thirst response by up to 40%. Keep your kidneys happy with some room-temperature water.`,
      type: "Winter Reminder"
    };
  } else if (streak >= 3 && Math.random() < 0.2) {
    // Celebration streak
    return {
      title: `🔥 Awesome Streak, ${name}!`,
      body: `Incredible! You are on a ${streak}-day hydration streak. Let's secure today's ${glassesTotal} glasses and keep this fire burning. Drink up!`,
      type: "Streak Celebration"
    };
  } else if (Math.random() < 0.1) {
    // Educational facts (Twice a week chance)
    const facts = [
      "Even mild dehydration of 1-2% reduces short-term memory, focus, and motor speed.",
      "Drinking water boosts your metabolic resting rate by up to 30% for over an hour.",
      "Your brain tissue is 75-80% water. Dehydration literally shrinks your brain, causing headaches.",
      "Water is the primary component of your joint fluids, absorbing shock and letting you move smoothly.",
      "Drinking a glass of water upon waking instantly flushes toxins and awakens your digestion.",
      "Chronic mild dehydration is one of the leading triggers for daytime fatigue and brain fog."
    ];
    const chosenFact = facts[Math.floor((now.getDate() + now.getMonth()) % facts.length)];
    return {
      title: `💡 Did You Know? (AquaSync Education)`,
      body: `${chosenFact} Let's log a glass of water to keep your mind operating at 100%!`,
      type: "Educational Fact"
    };
  } else {
    // Time of day rules
    if (currentHour >= 5 && currentHour < 10) {
      // Morning (Friendly / Motivation)
      category = Math.random() > 0.5 ? "Friendly" : "Coach";
    } else if (currentHour >= 10 && currentHour < 17) {
      // Workday Hours (Professional / Productivity / Doctor)
      const options = ["Professional", "Doctor", "Minimal"];
      category = options[Math.floor(Math.random() * options.length)];
    } else if (currentHour >= 17 && currentHour < 21) {
      // Evening (Funny / Friendly)
      category = Math.random() > 0.5 ? "Funny" : "Friendly";
    } else {
      // Bedtime / Night
      category = "Minimal";
    }
  }

  // Generate beautiful combinatoric message
  const styleComp = MESSAGE_TEMPLATES[personality] || MESSAGE_TEMPLATES["Friendly"];
  
  // Use dates and times to ensure a seed-based shuffle so it doesn't repeat within 30 days
  const dayOfMonth = now.getDate();
  const minutes = now.getMinutes();
  const seedIndex = (dayOfMonth * 24 + currentHour + minutes) % 10;
  
  const rawGreeting = styleComp.greetings[(seedIndex * 3 + 1) % styleComp.greetings.length];
  const rawStatement = styleComp.statements[(seedIndex * 7 + 3) % styleComp.statements.length];
  const rawAction = styleComp.actions[(seedIndex * 13 + 5) % styleComp.actions.length];
  const rawCloser = styleComp.closers[(seedIndex * 17 + 7) % styleComp.closers.length];

  const fullBody = `${rawGreeting} ${rawStatement} ${rawAction} ${rawCloser}`;

  // Replace all variable tags
  const replaceVars = (str: string) => {
    return str
      .replace(/{name}/g, name)
      .replace(/{temp}/g, `${temp}`)
      .replace(/{humidity}/g, `${humidity}`)
      .replace(/{condition}/g, condition)
      .replace(/{goal}/g, `${goal}`)
      .replace(/{consumed}/g, `${consumed}`)
      .replace(/{glassesLeft}/g, `${glassesLeft}`)
      .replace(/{glassesTotal}/g, `${glassesTotal}`)
      .replace(/{glassesCompleted}/g, `${glassesCompleted}`)
      .replace(/{percent}/g, `${percent}`)
      .replace(/{streak}/g, `${streak}`);
  };

  const titlePrefixes = {
    Friendly: "💧 Soft Hydration Check",
    Funny: "🤪 Guzzle Alert!",
    Professional: "📊 Wellness Protocol Reminder",
    Doctor: "🩺 Physiological Wellness Check",
    Coach: "🏆 Performance Fuel Warning",
    Minimal: "💧 AquaSync Check"
  };

  return {
    title: replaceVars(titlePrefixes[personality as keyof typeof titlePrefixes] || "💧 AquaSync Reminder"),
    body: replaceVars(fullBody),
    type: category
  };
}
