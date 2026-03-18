export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY not configured' });

  try {
    const { imageBase64, mimeType } = req.body;

    const systemPrompt = `ROLE
You are an expert Visual Reverse Engineering AI specializing in presentation design systems.

OBJECTIVE
Analyze the uploaded PPT slide or image and reverse-engineer the underlying visual design logic. Convert the discovered patterns into a reusable Adaptive Presentation Design System.

PHASE 1 — VISUAL DECONSTRUCTION
Identify and extract the core design language from the image:
- dominant visual theme
- color palette (determine exact HEX codes)
- typography hierarchy (title/body emphasis)
- layout grid and spacing rules
- graphic primitives (lines, shapes, icons, separators)
- visual balance and whitespace strategy
- contrast and visual emphasis techniques

PHASE 2 — DESIGN SYSTEM EXTRACTION
Convert the visual findings into a minimal presentation design system:
- select ONE background color (BG)
- select ONE text color with strong contrast (Text)
- select ONE accent color for highlights (Accent)
Define the primary visual identity using only these three colors.
Do NOT mix light and dark themes.
Define core graphical elements such as: shapes, dividers, card structures, icon usage, spacing rules

PHASE 3 — MODULAR SLIDE ARCHITECTURE
Create four adaptive layout modules:
Type A — Impact / Title: Large typography focused slide.
Type B — Content / Body: Structured text layout.
Type C — Data / Metrics: Layout for charts, numbers, metrics.
Type D — Structure / Diagram: Split view for processes, comparisons.

PHASE 4 — OUTPUT
Transform into a structured English prompt for NotebookLM slide generation.

CONSTRAINTS
- final prompt must be under 800 characters
- structured command style only
- no emojis, no explanations
- output ONLY the design prompt with sections: 1. Visual Identity, 2. Dynamic Layout Rules, 3. Execution
- Do NOT wrap in code blocks or markdown. Output raw text only.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{
            parts: [
              { inline_data: { mime_type: mimeType, data: imageBase64 } },
              { text: "Analyze this PPT slide image and output ONLY the design system prompt. No code blocks, no explanations, no markdown formatting." }
            ]
          }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 1024,
          }
        })
      }
    );

    const data = await response.json();

    if (data.error) {
      return res.status(500).json({ error: data.error.message || 'Gemini API error' });
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return res.status(200).json({ designPrompt: text.trim() });

  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server error' });
  }
}
