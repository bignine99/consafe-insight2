
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";

export const analyzeFireRisk = async (imageBuffer: string): Promise<AnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = 'gemini-3-flash-preview';

  const prompt = `
    당신은 대한민국 '산업안전보건' 전문가이자 건설현장 안전 진단 AI입니다. 제공된 건설현장 이미지를 분석하여 위험 요소를 식별하고 안전 등급을 산정하십시오.
    
    분석 및 평가 가이드라인:
    1. 결과는 A(우수), B(양호), C(보통), D(미흡), E(위험) 5개 등급 중 하나로 산정하십시오.
    2. 대한민국 산업안전보건법 및 산업안전보건기준에 관한 규칙에 근거하여 판단하십시오.
    3. 이미지 분석을 바탕으로 현장에서 즉시 확인해야 할 '해당 이미지 맞춤형 체크리스트'를 5개 이상 생성하십시오.
    4. 주요 점검 항목:
       - 추락 위험 (안전난간 미설치, 작업발판 불량, 안전대 미착용 등)
       - 낙하/비래 (낙하물 방지망 미설치, 안전모 미착용 등)
       - 붕괴 위험 (거푸집 동바리 불량, 굴착면 경사 등)
       - 감전 위험 (노출된 전선, 분전함 관리 불량 등)
       - 기계 충돌 (건설기계 주변 통제 불량 등)
    5. 이미지 내 위험 요소에 대해 [ymin, xmin, ymax, xmax] 형식의 0-1000 스케일 좌표를 정확히 산출하십시오.
    
    응답 형식은 반드시 JSON이어야 하며, 모든 텍스트는 한국어로 작성하고 산업안전보건법령 명칭을 정확히 인용하십시오.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        { inlineData: { mimeType: 'image/jpeg', data: imageBuffer } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          overallGrade: { type: Type.STRING, enum: ['A', 'B', 'C', 'D', 'E'] },
          reportMarkdown: { type: Type.STRING },
          hazards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                object: { type: Type.STRING },
                description: { type: Type.STRING },
                riskLevel: { type: Type.STRING },
                box_2d: { 
                  type: Type.ARRAY, 
                  items: { type: Type.NUMBER }
                },
                suggestion: { type: Type.STRING },
                legal_basis: { type: Type.STRING }
              },
              required: ["object", "description", "riskLevel", "box_2d", "suggestion", "legal_basis"]
            }
          },
          checklist: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.NUMBER },
                text: { type: Type.STRING, description: "구체적인 점검 문구" },
                category: { type: Type.STRING, description: "점검 분류 (예: 추락방지, 개인보호구 등)" }
              },
              required: ["id", "text", "category"]
            }
          }
        },
        required: ["summary", "overallGrade", "reportMarkdown", "hazards", "checklist"]
      }
    },
  });

  try {
    const text = response.text;
    if (!text) throw new Error("Empty response");
    return JSON.parse(text.trim()) as AnalysisResult;
  } catch (e) {
    console.error("Analysis Error:", e);
    throw new Error("건설현장 안전 데이터 분석 중 오류가 발생했습니다.");
  }
};
