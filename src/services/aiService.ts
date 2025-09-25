import { GoogleGenAI, Type } from "@google/genai";
import { ProductAnalysis, CreativeBrief } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper function to convert a File to a Google Generative AI Part
async function fileToGenerativePart(file: File) {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  const data = await base64EncodedDataPromise;
  return {
    inlineData: { data, mimeType: file.type },
  };
}

// --- AGENT 1: ProductAnalysisAgent ---
export const productAnalysisAgent = async (imageFile: File): Promise<ProductAnalysis> => {
    console.log('[Agent 1] Analyzing product image...');
    try {
        const imagePart = await fileToGenerativePart(imageFile);
        const prompt = `
            You are an expert e-commerce fashion stylist. Analyze this image and respond with a JSON object describing the product's category, item, color, and target audience.
            Valid categories are: "Adult Fashion", "Kidswear", "Home", or "Other".

            Respond ONLY with a valid JSON object in the specified format.
        `;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [ {text: prompt}, imagePart ] },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        category: { 
                            type: Type.STRING,
                            description: "The product category.",
                            enum: ["Adult Fashion", "Kidswear", "Home", "Other"],
                        },
                        item: { 
                            type: Type.STRING,
                            description: "A brief description of the item.",
                        },
                        color: {
                             type: Type.STRING,
                             description: "The primary color of the item.",
                        },
                        audience: { 
                            type: Type.STRING,
                            description: "The target audience for the item.",
                        },
                    },
                    required: ["category", "item", "color", "audience"],
                },
            },
        });

        const parsedResponse = JSON.parse(response.text);
        console.log('[Agent 1] Analysis complete.', parsedResponse);
        return parsedResponse as ProductAnalysis;
    } catch (error) {
        console.error("Error in productAnalysisAgent:", error);
        throw new Error("Failed to analyze product image.");
    }
};

// --- AGENT 2: CreativeBriefAgent ---
export const creativeBriefAgent = async (analysis: ProductAnalysis): Promise<CreativeBrief> => {
    console.log('[Agent 2] Creating creative brief...');
     try {
        const prompt = `
            You are an expert Art Director and Prompt Engineer for a major e-commerce brand.
            Based on the following product analysis, create a detailed, rich, and descriptive prompt for an AI image generation model (like Imagen).
            The goal is to create a photorealistic lifestyle image for an e-commerce website.
            
            Product Analysis:
            - Category: ${analysis.category}
            - Item: ${analysis.item}
            - Color: ${analysis.color}
            - Audience: ${analysis.audience}
            
            Your prompt must describe a complete scene, including the model (if applicable), setting, lighting, and mood. The product must be the clear focus.
            Example for Kidswear: "A photorealistic lifestyle image. A happy 8-year-old boy is playing in a sunny, green park. He is wearing a simple, clean, ${analysis.color} ${analysis.item}. The style should be bright, cheerful, and professional. 4K, high detail."

            Respond ONLY with the text of the detailed prompt. Do not include any extra commentary.
        `;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });
        
        const responseText = response.text.trim();
        console.log('[Agent 2] Brief complete.');
        return { detailedPrompt: responseText };
    } catch (error) {
        console.error("Error in creativeBriefAgent:", error);
        throw new Error("Failed to create creative brief.");
    }
};
