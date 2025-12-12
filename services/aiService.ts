
import { GoogleGenAI } from "@google/genai";
import { Helper } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// 1. SENTINEL AI: Audio Threat Analysis
export const analyzeAudioThreat = async (base64Audio: string): Promise<{ isThreat: boolean; label: string; confidence: number }> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: "audio/webm; codecs=opus", data: base64Audio } },
            { text: "Analyze this audio snippet. Does it contain sounds indicative of an emergency (screaming, glass breaking, gunshots, crashing, crying)? Respond in JSON with { \"isThreat\": boolean, \"label\": string, \"confidence\": number (0-100) }." }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json"
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Gemini Audio Analysis Failed:", error);
    return { isThreat: false, label: "Analysis Failed", confidence: 0 };
  }
};

// 1.5 SENTINEL VISION: Visual Threat Analysis
export const analyzeImageThreat = async (base64Image: string): Promise<{ threatDetected: boolean; description: string }> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: "image/jpeg", data: base64Image } },
            { text: "Analyze this emergency scene image. Identify potential threats (weapons, fire, car crash, aggressive behavior, person on ground) or environment details. Return concise JSON: { \"threatDetected\": boolean, \"description\": string (max 10 words) }." }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json"
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Gemini Vision Failed:", error);
    return { threatDetected: false, description: "Visual analysis unavailable" };
  }
};

// 2. INTELLIGENT SOS SUMMARIZATION
export const generateSOSSummary = async (transcript: string, locationStr: string) => {
  try {
    const prompt = `
      Analyze this emergency distress call transcript and location.
      Transcript: "${transcript}"
      Location: "${locationStr}"
      
      Output a concise JSON summary for First Responders:
      {
        "category": "Medical" | "Police" | "Fire" | "General",
        "urgency": "High" | "Medium" | "Low",
        "summary": "One sentence description of the situation",
        "suggestedAction": "What should responders bring/do?"
      }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { responseMimeType: "application/json" }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    return { category: "General", urgency: "High", summary: "Emergency declared.", suggestedAction: "Dispatch unit." };
  }
};

// 3. SEMANTIC HELPER MATCHING
export const rankHelpersWithGemini = async (transcript: string, helpers: Helper[]) => {
  try {
    if (!transcript || transcript.length < 5) return helpers;

    // Simulate skills for mock helpers
    const enrichedHelpers = helpers.map(h => ({
      ...h,
      skills: ["CPR Certified", "First Aid", "Strong Swimmer", "Vehicle Owner"][Math.floor(Math.random() * 4)]
    }));

    const prompt = `
      Victim Situation: "${transcript}"
      
      Available Helpers:
      ${JSON.stringify(enrichedHelpers)}
      
      Rank these helpers based on who is most useful for this specific situation (e.g., if victim says "heart attack", prioritize CPR).
      Return JSON: { "rankedIds": ["id1", "id2"...] }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { responseMimeType: "application/json" }
    });

    const rankData = JSON.parse(response.text || "{}");
    
    // Reorder the original array based on IDs
    const rankedHelpers = [...helpers].sort((a, b) => {
      const idxA = rankData.rankedIds?.indexOf(a.id);
      const idxB = rankData.rankedIds?.indexOf(b.id);
      return (idxA === undefined || idxA === -1 ? 999 : idxA) - (idxB === undefined || idxB === -1 ? 999 : idxB);
    });

    return rankedHelpers;
  } catch (error) {
    console.error("Gemini Helper Ranking Failed", error);
    return helpers; 
  }
};

// 4. FORENSIC REPORT GENERATION
export const generateForensicReport = async (logData: any) => {
  try {
    const prompt = `
      You are a Police Reporting Officer AI. Generate a formal First Information Report (FIR) summary based on this digital evidence log.
      
      Log Data: ${JSON.stringify(logData)}
      
      Format the output as Markdown. Include sections: 
      1. Incident Details
      2. Victim Statement Summary
      3. Digital Evidence Verified (Blockchain Hash)
      4. Responder Analysis
      5. Conclusion & Recommendation
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }]
    });

    return response.text || "Report Generation Failed";
  } catch (error) {
    return "Failed to generate AI report.";
  }
};

// 5. GUARDIAN CHAT (GROUNDED)
export const getGuardianAdvice = async (query: string, coords: { lat: number, lng: number }) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: query }] }],
      config: {
        tools: [{ googleMaps: {} }, { googleSearch: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: {
              latitude: coords.lat,
              longitude: coords.lng
            }
          }
        },
        systemInstruction: "You are Rakshak Guardian, a safety assistant. Help users find safe routes, police stations, hospitals, or check recent news about safety in their area. Be concise and prioritize safety. Always provide links to places if found."
      }
    });

    // Extract grounding chunks for UI display
    const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
    const groundingChunks = groundingMetadata?.groundingChunks || [];
    
    let sources: any[] = [];
    
    groundingChunks.forEach((chunk: any) => {
       if (chunk.web) {
         sources.push({ title: chunk.web.title, uri: chunk.web.uri, type: 'web' });
       } else if (chunk.maps) {
         // Maps chunks logic can vary, we rely on Gemini to embed links in markdown for now, 
         // but capture if explicit sources are provided.
       }
    });

    return {
      text: response.text || "No response available.",
      sources: sources
    };
  } catch (error) {
    console.error("Guardian Chat Failed:", error);
    return { text: "I'm having trouble accessing safety networks right now. Please call 100 if it's an emergency.", sources: [] };
  }
};

// HELPER: Convert Blob to Base64
export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};
