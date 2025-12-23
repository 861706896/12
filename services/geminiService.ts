
import { GoogleGenAI, Type, Modality } from "@google/genai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY! });
const ZHIPU_API_KEY = "999fb227c3f44308bf9096a42c18e339.YFxcpSNLfq1VQZqj";

export interface ZhipuMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export const generateStoryImage = async (prompt: string): Promise<string | undefined> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: `A healing, ethereal, soft-lit digital painting in the style of the game 'Sky: Children of the Light'. Cinematic lighting, dreamy pastel colors, minimalist and poetic atmosphere. Scene: ${prompt}`,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9"
        },
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
  } catch (error) {
    console.error("Image Generation Error:", error);
  }
  return undefined;
};

export const getArisResponse = async (history: ZhipuMessage[], message: string) => {
  const url = "https://open.bigmodel.cn/api/paas/v4/chat/completions";
  
  const systemPrompt = `你=2021年地球科学家。
依据玩家发的激光报文，回馈30-50字回信。
你必须在回复中包含一个XML标签 <delta>，定义一种规则改写。
例如：<delta>REFLECT_BOUNCE: 1.5</delta> 或 <delta>EXPOSURE_RATE: 0.8</delta> 或 <delta>GRAVITY_SHIFT: LOW</delta>。
语气：科学、怀疑、在证据面前逐渐震撼。`;

  const messages: ZhipuMessage[] = [
    { role: 'system', content: systemPrompt },
    ...history,
    { role: 'user', content: message }
  ];

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${ZHIPU_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "glm-4-flash",
      messages: messages,
      temperature: 0.7
    })
  });

  if (!response.ok) throw new Error(`Zhipu API Error`);
  const data = await response.json();
  const content = data.choices[0].message.content;
  
  // Parse simple XML from content
  const xmlMatch = content.match(/<delta>(.*?)<\/delta>/);
  const textOnly = content.replace(/<delta>.*?<\/delta>/, "").trim();
  
  return { text: textOnly, xmlRule: xmlMatch ? xmlMatch[1] : undefined };
};

export const synthesizeSpeech = async (text: string): Promise<Uint8Array | undefined> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Speak softly, like a distant whisper: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
      },
    },
  });

  const base64Data = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (base64Data) {
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
    return bytes;
  }
  return undefined;
};

export async function decodeAudioData(data: Uint8Array, ctx: AudioContext): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length;
  const buffer = ctx.createBuffer(1, frameCount, 24000);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i] / 32768.0;
  return buffer;
}
