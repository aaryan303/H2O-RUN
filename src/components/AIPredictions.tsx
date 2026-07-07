import React, { useState, useEffect, useRef } from "react";
import { UserProfile, WeatherData } from "../types";
import { Sparkles, Send, Brain, Bot, HelpCircle, Loader2, ChevronRight } from "lucide-react";

interface AIPredictionsProps {
  profile: UserProfile;
  weather: WeatherData | null;
}

export const AIPredictions: React.FC<AIPredictionsProps> = ({ profile, weather }) => {
  const [initialCoachAdvice, setInitialCoachAdvice] = useState<string>("");
  const [loadingInitial, setLoadingInitial] = useState<boolean>(true);
  
  // Chat state
  const [chatMessages, setChatMessages] = useState<Array<{ role: "user" | "coach"; text: string }>>([
    {
      role: "coach",
      text: `Hello ${profile.name}! I'm AquaCoach, your personal hydration guide. Feel free to ask me anything about hydration, focus, performance, or health habits!`,
    },
  ]);
  const [inputValue, setInputValue] = useState<string>("");
  const [sendingMessage, setSendingMessage] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Recommended queries
  const recommendedQueries = [
    "How does hydration affect my office focus?",
    "Should I drink extra water if I drink 2 cups of coffee?",
    "Give me an interesting fun fact about water and brains!",
  ];

  // Fetch initial customized advice based on weather & profile
  useEffect(() => {
    const fetchCoachAdvice = async () => {
      setLoadingInitial(true);
      try {
        const response = await fetch("/api/coach/advice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: profile.name,
            age: profile.age,
            weight: profile.weight,
            gender: profile.gender,
            workType: profile.workType,
            activityLevel: profile.activityLevel,
            city: profile.city,
            temp: weather?.temp || 24,
            condition: weather?.condition || "Sunny",
          }),
        });
        const data = await response.json();
        setInitialCoachAdvice(data.advice);
      } catch (e) {
        console.error("Error loading coach advice:", e);
        setInitialCoachAdvice(
          `Hi ${profile.name}! Based on your desk job and moderate activity, keep a reusable glass near your computer and sip water hourly to sustain peak mental processing.`
        );
      } finally {
        setLoadingInitial(false);
      }
    };

    fetchCoachAdvice();
  }, [profile, weather]);

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || sendingMessage) return;

    const userMsg = textToSend.trim();
    setChatMessages((prev) => [...prev, { role: "user", text: userMsg }]);
    setInputValue("");
    setSendingMessage(true);

    try {
      // Prompt construction for the chatbot
      const coachPrompt = `You are "AquaCoach", an encouraging, friendly, and expert personalized hydration and wellness coach.
The user profile is: Name: ${profile.name}, Age: ${profile.age}, Weight: ${profile.weight}kg, Work: ${profile.workType}, Activity Level: ${profile.activityLevel}, City: ${profile.city}.
Current weather is ${weather?.temp || 22}°C and "${weather?.condition || "Clear"}".
The user asks: "${userMsg}".
Please respond with a helpful, friendly, and scientifically sound answer under 80 words. Be encouraging and focus on functional hydration strategies.`;

      const response = await fetch("/api/coach/advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...profile,
          temp: weather?.temp || 22,
          condition: weather?.condition || "Clear",
          // Send specific chatbot prompt to general coach endpoint
          customPrompt: coachPrompt,
          name: profile.name, // necessary fallback match
        }),
      });

      const data = await response.json();
      setChatMessages((prev) => [...prev, { role: "coach", text: data.advice }]);
    } catch (e) {
      console.error("Error talking to AquaCoach:", e);
      setChatMessages((prev) => [
        ...prev,
        {
          role: "coach",
          text: "I apologize, but my network connection got a bit dry. Remember: sipping water constantly throughout the day keeps your energy stable!",
        },
      ]);
    } finally {
      setSendingMessage(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* COCH ADVICE CARD (5 Cols) */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-[#7D9D85] text-white rounded-[2rem] p-6 shadow-sm flex flex-col justify-between min-h-[320px] transition-all relative overflow-hidden">
          
          {/* Subtle natural ripple background pattern */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(255,255,255,0.08)_0%,transparent_60%)] pointer-events-none" />
          
          <div className="space-y-4 relative">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-white/10 backdrop-blur-md rounded-xl">
                <Sparkles className="w-5 h-5 text-amber-300" />
              </div>
              <h3 className="text-lg font-serif font-light tracking-tight text-white">AI Personalized Recommendation</h3>
            </div>

            <div className="border-t border-white/10 pt-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E2EBE5]">
                <Brain className="w-3.5 h-3.5" /> Coach Analysis
              </div>
              
              {loadingInitial ? (
                <div className="space-y-2 py-4 animate-pulse">
                  <div className="h-4 bg-white/10 rounded w-full" />
                  <div className="h-4 bg-white/10 rounded w-5/6" />
                  <div className="h-4 bg-white/10 rounded w-4/5" />
                </div>
              ) : (
                <p className="text-sm font-serif italic leading-relaxed text-stone-50">
                  "{initialCoachAdvice}"
                </p>
              )}
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 mt-6 border border-white/10 flex items-start gap-2.5 relative">
            <Bot className="w-5 h-5 text-[#E2EBE5] flex-shrink-0 mt-0.5" />
            <div className="text-[11px] text-stone-100 leading-normal">
              <strong>About AquaCoach AI:</strong> This recommendation is generated in real-time by a Gemini large language model, customized for your height, weight, activity profile, and live local climate conditions.
            </div>
          </div>

        </div>

        {/* FACT CARDS */}
        <div className="bg-white dark:bg-[#1E1C1A] border border-stone-200 dark:border-stone-800 rounded-[2rem] p-5 shadow-sm space-y-3 transition-colors duration-300">
          <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Hydration Rule of Thumb</h4>
          <ul className="text-xs space-y-2 text-stone-500 dark:text-stone-400 leading-relaxed">
            <li className="flex gap-2 items-start">
              <span className="text-[#7D9D85]">⚡</span>
              <span><strong>The 35ml Rule:</strong> Take weight in kg × 35 to find your baseline daily requirements. Adjust up for exercise.</span>
            </li>
            <li className="flex gap-2 items-start">
              <span className="text-[#7D9D85]">🎯</span>
              <span><strong>Energy Maintenance:</strong> Even a tiny 1-2% drop in body weight hydration triggers headache and sluggish focus.</span>
            </li>
            <li className="flex gap-2 items-start">
              <span className="text-[#7D9D85]">🌡️</span>
              <span><strong>Climate Threshold:</strong> Ambient workspace temperatures above 30°C spike perspiration, demanding an extra 500ml minimum.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* COCH ASSISTANT CHAT BOT (7 Cols) */}
      <div className="lg:col-span-7 bg-white dark:bg-[#1E1C1A] border border-stone-200 dark:border-stone-800 rounded-[2rem] shadow-sm flex flex-col h-[460px] overflow-hidden transition-colors duration-300">
        
        {/* Chat Header */}
        <div className="p-4 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-[#7D9D85]">
              <Bot className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="font-serif font-light text-stone-900 dark:text-stone-100 text-sm">AquaCoach Chat Assistant</h3>
              <p className="text-[10px] text-[#7D9D85] flex items-center gap-1 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7D9D85] animate-pulse" /> AI Wellness Specialist Active
              </p>
            </div>
          </div>
          <HelpCircle className="w-4 h-4 text-stone-400" />
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {chatMessages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed ${
                  msg.role === "user"
                    ? "bg-[#7D9D85] text-white rounded-br-none"
                    : "bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-stone-200 rounded-bl-none border border-stone-100 dark:border-stone-700/50"
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {sendingMessage && (
            <div className="flex justify-start">
              <div className="bg-stone-50 dark:bg-stone-800 text-stone-400 rounded-2xl rounded-bl-none p-3 text-xs flex items-center gap-2 border border-stone-100 dark:border-stone-700/50">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7D9D85]" /> AquaCoach is typing...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Recommended Prompts */}
        <div className="px-4 py-2 bg-stone-50 dark:bg-stone-800/10 border-t border-stone-100 dark:border-stone-800 flex gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
          {recommendedQueries.map((q, i) => (
            <button
              key={i}
              onClick={() => handleSendMessage(q)}
              disabled={sendingMessage}
              className="text-[10px] bg-white dark:bg-[#1E1C1A] hover:bg-[#7D9D85]/10 border border-stone-200 dark:border-stone-700 hover:border-[#7D9D85] text-stone-500 dark:text-stone-400 hover:text-[#7D9D85] font-semibold py-1.5 px-3 rounded-full cursor-pointer disabled:opacity-50 flex items-center gap-1 transition-all"
            >
              <ChevronRight className="w-3 h-3 text-[#7D9D85]" /> {q}
            </button>
          ))}
        </div>

        {/* Chat Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputValue);
          }}
          className="p-3 border-t border-stone-100 dark:border-stone-800 flex gap-2"
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={sendingMessage}
            placeholder="Ask AquaCoach a question about health/hydration..."
            className="flex-1 px-4 py-2 border border-stone-200 dark:border-stone-800 rounded-xl text-xs bg-stone-50 dark:bg-stone-800/20 text-stone-800 dark:text-stone-200 focus:outline-none focus:border-[#7D9D85]"
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || sendingMessage}
            className="p-2 bg-[#7D9D85] hover:bg-[#67826E] text-white rounded-xl transition-all cursor-pointer disabled:opacity-50 disabled:hover:bg-[#7D9D85] flex items-center justify-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

      </div>

    </div>
  );
};
