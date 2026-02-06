
import { GoogleGenAI } from "@google/genai";

// Initialize Gemini API client using the environment variable directly.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function getSalesInsights(salesData: string) {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze this water vending machine sales data and provide 3 brief actionable insights for the owner: ${salesData}. Keep it professional and concise.`,
      config: {
        systemInstruction: "You are a business analyst specializing in small-scale vending machine operations.",
        temperature: 0.7,
      }
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Insights Error:", error);
    return "Unable to generate insights at the moment. Please check your data manually.";
  }
}
