import { GoogleGenAI } from "@google/genai";
import dotenv from 'dotenv';
dotenv.config();

const key = process.env.VITE_GEMINI_API_KEY || '';

if (!key) {
    console.error("Missing VITE_GEMINI_API_KEY in environment");
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: key });

async function testGemini() {
    try {
        console.log('Testing Gemini with gemini-2.0-flash...');
        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash',
            contents: 'Say hello in one word.'
        });
        console.log('Response:', response.text);
    } catch (err) {
        console.error('Gemini Test Error:', err);
    }
}

testGemini();
