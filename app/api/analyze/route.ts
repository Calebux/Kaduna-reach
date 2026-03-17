import { NextRequest, NextResponse } from "next/server";

const HERMES_BASE_URL = "https://inference-api.nousresearch.com/v1";
const HERMES_MODEL = "Hermes-4-70B";

export async function POST(req: NextRequest) {
  try {
    const { data } = await req.json();

    if (!data) {
      return NextResponse.json({ error: "No scraped data provided" }, { status: 400 });
    }

    const prompt = buildAnalysisPrompt(data);

    const response = await fetch(`${HERMES_BASE_URL}/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(120_000), // 2 min timeout
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.HERMES_API_KEY}`,
      },
      body: JSON.stringify({
        model: HERMES_MODEL,
        max_tokens: 4000,
        messages: [
          {
            role: "system",
            content: `You are a ministry strategy consultant and digital mission expert who helps Christian organizations reach people effectively through social media.
You deeply understand both the Gospel message and modern digital culture.
You analyze social media trends to craft culturally-relevant, Spirit-led outreach strategies.
Your advice is practical, respectful of the local culture, and always grounded in love and the Great Commission.
Respond in structured JSON format only — no markdown, no preamble.`,
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      return NextResponse.json({ error: `Hermes API error: ${err}` }, { status: 500 });
    }

    const json = await response.json();
    const rawText = json.choices?.[0]?.message?.content ?? "";

    // Strip <think>...</think> reasoning blocks Hermes emits
    const noThink = rawText.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    // Strip markdown code fences
    const clean = noThink.replace(/```json|```/g, "").trim();

    // Some models return literal \n \t \r and \" instead of real characters
    const unescaped = clean
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "\t")
      .replace(/\\r/g, "\r")
      .replace(/\\"/g, '"');

    const analysis = tryParseJson(clean) ?? tryParseJson(unescaped) ?? { rawAnalysis: clean };

    return NextResponse.json({ success: true, analysis });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function buildAnalysisPrompt(data: Record<string, unknown>) {
  return `
You are analyzing TikTok data from ${data.city} to help a Christian ministry reach people with the Gospel.

Here is the scraped data:

CITY: ${data.city}
TOTAL VIDEOS ANALYZED: ${data.totalVideosAnalyzed}
SCRAPED AT: ${data.scrapedAt}

TOP CREATORS (by followers):
${JSON.stringify(data.topCreators, null, 2)}

TOP CONTENT (by views):
${JSON.stringify(data.topContent, null, 2)}

TRENDING HASHTAGS:
${JSON.stringify(data.topHashtags, null, 2)}

TRENDING MUSIC:
${JSON.stringify(data.topMusic, null, 2)}

CONTENT CATEGORIES:
${JSON.stringify(data.categories, null, 2)}

---

Based on this data, provide a comprehensive ministry strategy. Return ONLY valid JSON in this exact structure:

{
  "cityProfile": {
    "summary": "Brief paragraph describing the digital culture and vibe of ${data.city} based on the data",
    "dominantInterests": ["list", "of", "top", "interests"],
    "culturalInsights": ["key", "cultural", "observations"],
    "spiritualOpenness": "Assessment of how open the content suggests the population is to spiritual content",
    "audienceAgeProfile": "Estimated age range of active creators/consumers",
    "languageStyle": "Description of the language/slang style used in content"
  },
  "contentStrategy": {
    "recommendedFormats": [
      {
        "format": "format name",
        "why": "why this works for this audience",
        "example": "concrete example of what this could look like for the Gospel"
      }
    ],
    "topicsToAddress": [
      {
        "topic": "topic name",
        "connection": "how this connects to a Gospel truth or biblical principle",
        "angle": "specific angle to approach it from"
      }
    ],
    "contentCalendar": {
      "bestPostingTimes": "Based on engagement patterns",
      "contentMix": "Suggested ratio of different content types",
      "weeklyTheme": "Suggested weekly content theme idea"
    }
  },
  "creatorStrategy": {
    "creatorsToWatch": [
      {
        "username": "from top creators list",
        "reason": "why they matter for reach",
        "collaborationIdea": "specific way to partner or engage with them"
      }
    ],
    "hashtagStrategy": {
      "primaryHashtags": ["hashtags to always use"],
      "secondaryHashtags": ["hashtags to rotate"],
      "ministryHashtags": ["create these new ones for the ministry"]
    },
    "musicStrategy": "How to leverage trending music for ministry content"
  },
  "gospelMessaging": {
    "keyThemes": [
      {
        "theme": "Gospel theme",
        "culturalHook": "how this connects to what people in ${data.city} are already interested in",
        "scriptureAnchor": "relevant Bible verse",
        "messagingAngle": "how to communicate this in their language"
      }
    ],
    "toneAndVoice": "Description of the tone, language style, and personality the ministry should adopt",
    "whatToAvoid": ["list", "of", "approaches", "that", "would", "alienate", "the", "audience"]
  },
  "quickWins": [
    {
      "action": "Specific immediate action to take",
      "impact": "Expected result",
      "difficulty": "Easy/Medium/Hard"
    }
  ],
  "thirtyDayPlan": [
    {
      "week": 1,
      "focus": "Week focus",
      "actions": ["specific", "actions", "to", "take"]
    },
    {
      "week": 2,
      "focus": "Week focus",
      "actions": ["specific", "actions", "to", "take"]
    },
    {
      "week": 3,
      "focus": "Week focus",
      "actions": ["specific", "actions", "to", "take"]
    },
    {
      "week": 4,
      "focus": "Week focus",
      "actions": ["specific", "actions", "to", "take"]
    }
  ]
}
`;
}

function tryParseJson(text: string): Record<string, unknown> | null {
  // Direct parse
  try { return JSON.parse(text); } catch {}
  // Extract first {...} block and try
  const match = text.match(/\{[\s\S]*\}/);
  if (match) {
    try { return JSON.parse(match[0]); } catch {}
  }
  return null;
}
