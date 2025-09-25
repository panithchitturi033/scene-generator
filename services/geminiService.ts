
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const fileToGenerativePart = (base64: string, mimeType: string) => {
  return {
    inlineData: {
      data: base64,
      mimeType,
    },
  };
};

export const generateSceneDescriptions = async (
  imageData: string,
  imageMimeType: string
): Promise<string[]> => {
  try {
    const imagePart = fileToGenerativePart(imageData, imageMimeType);
    const textPart = {
      text: "Analyze the product in this image. Generate 4 distinct, creative, and brief (1-2 sentences) lifestyle scene descriptions where this product would look appealing. Focus on diverse settings, moods, and lighting.",
    };

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scenes: {
              type: Type.ARRAY,
              description: "A list of 4 creative scene descriptions for the product.",
              items: { type: Type.STRING },
            },
          },
          required: ["scenes"],
        },
      },
    });

    const json = JSON.parse(response.text);
    return json.scenes || [];
  } catch (error) {
    console.error("Error generating scene descriptions:", error);
    throw new Error("Failed to generate scene descriptions. Please check the console for details.");
  }
};

export const enhancePrompt = async (
  imageData: string,
  imageMimeType: string,
  selectedScene: string
): Promise<string> => {
  try {
    const imagePart = fileToGenerativePart(imageData, imageMimeType);
    const textPart = {
      text: `Based on the product in the image, expand the following scene description into a detailed, photorealistic image generation prompt. Add specifics about camera angle (e.g., eye-level shot, low angle), lighting (e.g., golden hour, soft studio light), composition, and style (e.g., cinematic, minimalist). The product should be the main focus and clearly visible. Scene: "${selectedScene}"`,
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [imagePart, textPart] },
    });
    
    return response.text;
  } catch (error) {
    console.error("Error enhancing prompt:", error);
    throw new Error("Failed to enhance prompt. Please check the console for details.");
  }
};


export const generateLifestyleImage = async (enhancedPrompt: string): Promise<string> => {
    try {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: enhancedPrompt,
            config: {
                numberOfImages: 1,
                outputMimeType: 'image/jpeg',
                aspectRatio: '1:1',
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
            return `data:image/jpeg;base64,${base64ImageBytes}`;
        } else {
            throw new Error("No image was generated.");
        }
    } catch (error) {
        console.error("Error generating lifestyle image:", error);
        throw new Error("Failed to generate image. Please try a different scene or prompt.");
    }
};
