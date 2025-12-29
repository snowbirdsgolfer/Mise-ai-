
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API_KEY is missing from environment variables.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

// Helper for retry logic
const generateWithRetry = async (ai: any, params: any, retries = 3): Promise<GenerateContentResponse> => {
  let lastError;
  for (let i = 0; i < retries; i++) {
    try {
      return await ai.models.generateContent(params);
    } catch (error: any) {
      lastError = error;
      if (error.status === 500 || error.status === 503 || error.message?.toLowerCase().includes('xhr') || error.message?.toLowerCase().includes('fetch')) {
        const delay = 1000 * Math.pow(2, i);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
};

// --- NEW: Chatbot Session Support ---
export const chatWithMiseAI = async (message: string, history: { role: string, parts: { text: string }[] }[]) => {
  const ai = getAiClient();
  if (!ai) return "Error: API Key not found.";

  try {
    const chat = ai.chats.create({
      model: 'gemini-3-flash-preview',
      config: {
        systemInstruction: `You are 'MISE Guide', an expert assistant for the MISE AI Restaurant Software. 
        Your job is to help users navigate and use the following modules:
        - Dashboard: Overview of business health.
        - Finance: AI OCR for invoices/receipts, bank sync, and P&L.
        - Inventory: AI camera counting, web search for products.
        - Menu: AI dish suggestions, marketing studio with image/video gen.
        - Schedule: Shift management, department renaming, employee sync.
        - Team: Task assignment, AI task suggestions.
        - Recipes: Handwritten recipe OCR, cost analysis, optimization.
        - Vendors: Reliability scores, contact directory.
        - Hygiene: IoT sensors, automated employee handbooks.
        - Tips: Pool distribution, schedule integration.
        - Company: Multi-location setup, social media linkage.

        Always be helpful, concise, and professional. If asked about a specific field, explain its purpose and how to use it.`,
      },
      history: history
    });

    const result = await chat.sendMessage({ message });
    return result.text;
  } catch (error) {
    console.error("Chat Error:", error);
    return "I encountered an error. How else can I help you today?";
  }
};

// Existing functions below...
export const askGemini = async (prompt: string, systemInstruction?: string): Promise<string> => {
  const ai = getAiClient();
  if (!ai) return "Error: API Key not found.";
  try {
    const response = await generateWithRetry(ai, {
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { systemInstruction: systemInstruction || "You are a helpful AI assistant for restaurant management called MISE AI." }
    });
    return response.text || "No response generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error occurred.";
  }
};

export const analyzeImage = async (base64Data: string, prompt: string, mimeType: string = 'image/jpeg'): Promise<string> => {
  const ai = getAiClient();
  if (!ai) return "{}";
  try {
    const response = await generateWithRetry(ai, {
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ inlineData: { mimeType, data: base64Data } }, { text: prompt }] }
    });
    return response.text || "{}";
  } catch (error) { return "{}"; }
};

export const analyzeInventoryImage = async (base64Data: string, prompt: string, mimeType: string = 'image/jpeg', useProModel: boolean = false): Promise<string> => {
  const ai = getAiClient();
  if (!ai) return "[]";
  const modelName = useProModel ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image';
  try {
    const response = await generateWithRetry(ai, {
      model: modelName,
      contents: { parts: [{ inlineData: { mimeType, data: base64Data } }, { text: prompt }] }
    });
    return response.text || "[]";
  } catch (error) { return "[]"; }
};

export const digitizeMenuImage = async (base64Data: string, mimeType: string = 'image/jpeg'): Promise<any[]> => {
  const ai = getAiClient();
  if (!ai) return [];
  try {
    const response = await generateWithRetry(ai, {
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ inlineData: { mimeType, data: base64Data } }, { text: "Analyze menu..." }] },
      config: { responseMimeType: 'application/json' }
    });
    return response.text ? JSON.parse(response.text) : [];
  } catch (error) { return []; }
};

export const analyzeInventoryWithSearch = async (base64Data: string, mimeType: string = 'image/jpeg', storageContext: string): Promise<string> => {
  const ai = getAiClient();
  if (!ai) return "[]";
  try {
    const response = await generateWithRetry(ai, {
      model: 'gemini-3-pro-image-preview',
      contents: { parts: [{ inlineData: { mimeType, data: base64Data } }, { text: "Search inventory..." }] },
      config: { tools: [{ googleSearch: {} }] }
    });
    return response.text || "[]";
  } catch (error) { return "[]"; }
};

export const analyzeHandwrittenOrder = async (base64Data: string, mimeType: string = 'image/jpeg'): Promise<string> => {
  const ai = getAiClient();
  if (!ai) return "{}";
  try {
    const response = await generateWithRetry(ai, {
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ inlineData: { mimeType, data: base64Data } }, { text: "Transcribe order..." }] }
    });
    return response.text || "{}";
  } catch (error) { return "{}"; }
};

export const generateMarketingCopy = async (dishName: string, tone: string): Promise<string> => {
  return askGemini(`Description for ${dishName}, Tone: ${tone}`);
};

export const generateMenuImage = async (dishName: string): Promise<string | null> => {
  const ai = getAiClient();
  if (!ai) return null;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: `Photography of ${dishName}` }] }
    });
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) { return null; }
};

export const generateAdVisual = async (dishName: string, style: string): Promise<string | null> => {
  const ai = getAiClient();
  if (!ai) return null;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: { parts: [{ text: `Commercial ad for ${dishName}, style: ${style}` }] },
      config: { imageConfig: { imageSize: '4K', aspectRatio: '16:9' } }
    });
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) { return null; }
};

export const generateMarketingVideo = async (prompt: string): Promise<string | null> => {
  const ai = getAiClient();
  if (!ai) return null;
  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      config: { numberOfVideos: 1, resolution: '720p', aspectRatio: '16:9' }
    });
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({operation: operation});
    }
    if (operation.done && operation.response?.generatedVideos?.[0]?.video?.uri) {
        return `${operation.response.generatedVideos[0].video.uri}&key=${process.env.API_KEY}`;
    }
    return null;
  } catch (error) { return null; }
};

export const editMenuImage = async (base64Image: string, prompt: string): Promise<string | null> => {
  const ai = getAiClient();
  if (!ai) return null;
  try {
    const cleanBase64 = base64Image.includes(',') ? base64Image.split(',')[1] : base64Image;
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ inlineData: { mimeType: 'image/png', data: cleanBase64 } }, { text: prompt }] }
    });
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) { return null; }
};

export const analyzeFinancials = async (data: string): Promise<string> => {
  return askGemini(`Analyze: ${data}`, "Restaurant Financial Expert");
};

export const generateMenuSuggestions = async (cuisineType: string): Promise<any[]> => {
  const ai = getAiClient();
  if (!ai) return [];
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Suggestions for ${cuisineType}`,
      config: { responseMimeType: 'application/json' }
    });
    return response.text ? JSON.parse(response.text) : [];
  } catch (error) { return []; }
};

export const getRecipeOptimization = async (recipeText: string): Promise<string> => {
  return askGemini(`Optimize recipe: ${recipeText}`, "Expert Chef");
};

export const analyzeRecipeCost = async (recipeText: string): Promise<string> => {
  return askGemini(`Cost analyze recipe: ${recipeText}`, "Financial Controller Chef");
};

export const getIngredientSubstitutions = async (recipeText: string): Promise<string> => {
  return askGemini(`Substitutions for: ${recipeText}`, "Resourceful Chef");
};

export const suggestEmployeeTasks = async (role: string, name: string): Promise<any[]> => {
  const ai = getAiClient();
  if (!ai) return [];
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Tasks for ${role}`,
      config: { responseMimeType: 'application/json' }
    });
    return response.text ? JSON.parse(response.text) : [];
  } catch (error) { return []; }
};

export const analyzeVendorReliability = async (vendorName: string, historyContext: string): Promise<string> => {
  return askGemini(`Reliability of ${vendorName}: ${historyContext}`, "Supply Chain Analyst");
};

export const auditPayroll = async (payrollData: string): Promise<string> => {
  return askGemini(`Audit: ${payrollData}`, "Payroll Auditor");
};
