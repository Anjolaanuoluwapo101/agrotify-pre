export interface SOP {
  protection: string;
  assessment: string;
  containment: string;
  procurement: string;
  methodology: string;
}

const isDev = typeof window !== "undefined" && window.location.hostname === "localhost";
const DEEPSEEK_API_URL = isDev
  ? "/api/deepseek"
  : "https://api.deepseek.com/v1/chat/completions";

const SOP_SECTIONS = ["PROTECTION", "ASSESSMENT", "CONTAINMENT", "PROCUREMENT", "METHODOLOGY"] as const;

export function parseSOP(text: string): SOP {
  const extract = (section: string): string => {
    const escaped = section.replace(/[.*+?^${}()|[\]\\]/g, "\\$");
    const regex = new RegExp(`\\[${escaped}\\]([\\s\\S]*?)(?=\\[${SOP_SECTIONS.map(s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$")).join("|")}\\]|$)`, "i");
    const match = text.match(regex);
    return match?.[1]?.trim() ?? "";
  };

  return {
    protection: extract("PROTECTION"),
    assessment: extract("ASSESSMENT"),
    containment: extract("CONTAINMENT"),
    procurement: extract("PROCUREMENT"),
    methodology: extract("METHODOLOGY"),
  };
}

export function sopToMarkdown(sop: SOP): string {
  return `[PROTECTION]\n${sop.protection}\n\n[ASSESSMENT]\n${sop.assessment}\n\n[CONTAINMENT]\n${sop.containment}\n\n[PROCUREMENT]\n${sop.procurement}\n\n[METHODOLOGY]\n${sop.methodology}`;
}

export async function generateSOP(
  diagnosis: string,
  crop: string,
  rawAnalysis: string
): Promise<SOP> {
  const apiKey = import.meta.env.VITE_DEEPSEEK_API_KEY;
  if (!apiKey) {
    return getFallbackSOP(diagnosis, rawAnalysis);
  }

  const systemPrompt = `You are an expert agricultural extension officer. Given a crop disease diagnosis, produce a Standard Operating Procedure (SOP) with exactly these five sections. Use the EXACT bracketed headers shown below — they are parsed by regex.

[PROTECTION]
Steps to protect unaffected crops from the disease (2-4 sentences).

[ASSESSMENT]
How to assess the extent of damage on affected crops (2-4 sentences).

[CONTAINMENT]
Measures to contain the spread of the disease to other plants/fields (2-4 sentences).

[PROCUREMENT]
Required treatment chemicals, tools, protective equipment, and advice on where to source them affordably (2-4 sentences).

[METHODOLOGY]
Step-by-step methodology to apply the treatment safely and effectively (3-5 sentences).

Rules:
- Use the EXACT bracketed headers as shown — no markdown, no bold, no extra formatting.
- Write in clear, actionable language suitable for a smallholder farmer.
- Keep each section concise (2-5 sentences).
- Do NOT include any text before or after the five sections.`;

  const userPrompt = `Diagnosis: ${diagnosis}
Crop: ${crop}
AI Analysis: ${rawAnalysis}`;

  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      console.error("DeepSeek API error:", response.status);
      return getFallbackSOP(diagnosis, rawAnalysis);
    }

    const data = await response.json();
    const content: string | undefined = data?.choices?.[0]?.message?.content;
    if (!content) {
      return getFallbackSOP(diagnosis, rawAnalysis);
    }

    const sop = parseSOP(content);
    const hasAllFields = SOP_SECTIONS.every((s) => {
      const v = sop[s.toLowerCase() as keyof SOP];
      return v && v.length > 0;
    });

    if (!hasAllFields) {
      console.warn("DeepSeek returned incomplete SOP, using fallback");
      return getFallbackSOP(diagnosis, rawAnalysis);
    }

    return sop;
  } catch (err) {
    console.error("DeepSeek call failed:", err);
    return getFallbackSOP(diagnosis, rawAnalysis);
  }
}

function getFallbackSOP(diagnosis: string, rawAnalysis: string): SOP {
  const summary = rawAnalysis.length > 200 ? rawAnalysis.slice(0, 200) + "..." : rawAnalysis;
  return {
    protection: `Isolate any plants showing symptoms of ${diagnosis}. Avoid working in wet fields to prevent spread. Disinfect tools between plants with a bleach solution (1:9 ratio).`,
    assessment: `Inspect all plants in the field systematically. Note the percentage of plants showing symptoms. Focus on early-stage signs: leaf discoloration, wilting, or unusual spots. ${summary}`,
    containment: `Remove and destroy severely affected plant material. Apply a barrier treatment around the perimeter of the affected area. Restrict movement of soil and water from affected zones.`,
    procurement: `Visit your local agrochemical dealer for approved fungicides or pesticides for ${diagnosis}. Purchase protective gear: gloves, mask, and boots. Consider neem oil or other organic alternatives if available.`,
    methodology: `Step 1: Apply treatment in the early morning or late evening. Step 2: Mix chemicals according to manufacturer instructions. Step 3: Spray evenly, covering both upper and lower leaf surfaces. Step 4: Repeat application after 7-10 days. Step 5: Monitor daily for new symptoms.`,
  };
}
