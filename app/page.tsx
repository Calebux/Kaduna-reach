"use client";

import { useState } from "react";

type Creator = {
  username: string;
  nickname: string;
  followers: number;
  likes: number;
  verified: boolean;
  bio: string;
  videoCount: number;
  totalViews: number;
};

type ContentSample = {
  id: string;
  description: string;
  plays: number;
  likes: number;
  comments: number;
  shares: number;
  hashtags: string[];
  music: string;
};

type HashtagEntry = { tag: string; count: number };
type CategoryEntry = { category: string; count: number };
type MusicEntry = { track: string; count: number };

type ScrapedData = {
  city: string;
  scrapedAt: string;
  totalVideosAnalyzed: number;
  topCreators: Creator[];
  topContent: ContentSample[];
  topHashtags: HashtagEntry[];
  categories: CategoryEntry[];
  topMusic: MusicEntry[];
};

type GospelTheme = {
  theme: string;
  culturalHook: string;
  scriptureAnchor: string;
  messagingAngle: string;
};

type QuickWin = {
  action: string;
  impact: string;
  difficulty: string;
};

type WeekPlan = {
  week: number;
  focus: string;
  actions: string[];
};

type ContentFormat = {
  format: string;
  why: string;
  example: string;
};

type TopicToAddress = {
  topic: string;
  connection: string;
  angle: string;
};

type CreatorToWatch = {
  username: string;
  reason: string;
  collaborationIdea: string;
};

type Analysis = {
  cityProfile: {
    summary: string;
    dominantInterests: string[];
    culturalInsights: string[];
    spiritualOpenness: string;
    audienceAgeProfile: string;
    languageStyle: string;
  };
  contentStrategy: {
    recommendedFormats: ContentFormat[];
    topicsToAddress: TopicToAddress[];
    contentCalendar: {
      bestPostingTimes: string;
      contentMix: string;
      weeklyTheme: string;
    };
  };
  creatorStrategy: {
    creatorsToWatch: CreatorToWatch[];
    hashtagStrategy: {
      primaryHashtags: string[];
      secondaryHashtags: string[];
      ministryHashtags: string[];
    };
    musicStrategy: string;
  };
  gospelMessaging: {
    keyThemes: GospelTheme[];
    toneAndVoice: string;
    whatToAvoid: string[];
  };
  quickWins: QuickWin[];
  thirtyDayPlan: WeekPlan[];
};

type Step = "idle" | "scraping" | "analyzing" | "done" | "error";

export default function Home() {
  const [city, setCity] = useState("Kaduna");
  const [step, setStep] = useState<Step>("idle");
  const [scrapedData, setScrapedData] = useState<ScrapedData | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<
    "overview" | "creators" | "content" | "strategy" | "plan"
  >("overview");
  const [inputMode, setInputMode] = useState<"scrape" | "previous" | "paste">("scrape");
  const [pastedJson, setPastedJson] = useState("");
  const [apifyRunId, setApifyRunId] = useState("");

  async function run() {
    setStep("scraping");
    setError("");
    setScrapedData(null);
    setAnalysis(null);

    try {
      // Step 1: Scrape TikTok (or process pasted raw data)
      let scrapeBody: Record<string, unknown> = { city, maxItems: 30 };
      if (inputMode === "paste" && pastedJson.trim()) {
        let rawItems;
        try {
          rawItems = JSON.parse(pastedJson.trim());
        } catch {
          throw new Error("Invalid JSON — check your pasted scan data");
        }
        if (!Array.isArray(rawItems)) throw new Error("Pasted JSON must be an array of videos");
        scrapeBody = { city, rawItems };
      } else if (inputMode === "previous") {
        scrapeBody = { city, usePreviousRun: true, runId: apifyRunId.trim() || undefined };
      }

      const scrapeRes = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scrapeBody),
      });
      const scrapeJson = await scrapeRes.json();

      if (!scrapeJson.success) {
        throw new Error(scrapeJson.error || "Scraping failed");
      }

      setScrapedData(scrapeJson.data);
      setStep("analyzing");

      // Step 2: Analyze with Claude
      const analyzeRes = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: scrapeJson.data }),
      });
      const analyzeJson = await analyzeRes.json();

      if (!analyzeJson.success) {
        throw new Error(analyzeJson.error || "Analysis failed");
      }

      setAnalysis(analyzeJson.analysis);
      setStep("done");
      setActiveTab("overview");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStep("error");
    }
  }

  function formatNum(n: number) {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return n.toString();
  }

  const diffColor = (d: string) =>
    d === "Easy" ? "#4ade80" : d === "Medium" ? "#fbbf24" : "#f87171";

  return (
    <div style={styles.root}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <div style={styles.logo}>
            <span style={styles.cross}>✝</span>
            <div>
              <div style={styles.logoTitle}>KADUNA REACH</div>
              <div style={styles.logoSub}>Gospel Intelligence Platform</div>
            </div>
          </div>
          <div style={styles.tagline}>
            &ldquo;Go into all the world&rdquo; — Mark 16:15
          </div>
        </div>
      </header>

      <main style={styles.main}>
        {/* Search Bar */}
        <section style={styles.searchCard}>
          <div style={styles.searchTitle}>Discover How to Reach Your City</div>
          <p style={styles.searchDesc}>
            Enter a city, scrape TikTok trends, and let AI craft a Gospel
            outreach strategy tailored to your people.
          </p>
          {/* Mode toggle */}
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            {(["scrape", "previous", "paste"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setInputMode(mode)}
                style={{
                  padding: "6px 14px",
                  borderRadius: 6,
                  border: "none",
                  cursor: "pointer",
                  background: inputMode === mode ? "#f97316" : "#1f2937",
                  color: inputMode === mode ? "#fff" : "#9ca3af",
                  fontWeight: 600,
                  fontSize: 13,
                }}
              >
                {mode === "scrape" ? "🔍 Scrape fresh" : mode === "previous" ? "♻️ Last Apify run" : "📋 Paste JSON"}
              </button>
            ))}
          </div>

          <div style={styles.searchRow}>
            <input
              style={styles.input}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter city name (e.g. Kaduna)"
            />
            <button
              style={{
                ...styles.btn,
                opacity: step === "scraping" || step === "analyzing" ? 0.6 : 1,
                cursor:
                  step === "scraping" || step === "analyzing"
                    ? "not-allowed"
                    : "pointer",
              }}
              onClick={run}
              disabled={step === "scraping" || step === "analyzing"}
            >
              {step === "scraping"
                ? inputMode === "scrape" ? "⏳ Scraping TikTok..." : "⏳ Processing..."
                : step === "analyzing"
                ? "🤖 Analyzing..."
                : inputMode === "scrape" ? "🚀 Analyze & Strategize" : "🚀 Process & Analyze"}
            </button>
          </div>

          {inputMode === "previous" && (
            <input
              value={apifyRunId}
              onChange={(e) => setApifyRunId(e.target.value)}
              placeholder="Dataset ID (optional — leave blank to use last run)"
              style={{ ...styles.input, marginTop: 8, width: "100%", boxSizing: "border-box", fontFamily: "monospace", fontSize: 13 }}
            />
          )}

          {inputMode === "paste" && (
            <textarea
              value={pastedJson}
              onChange={(e) => setPastedJson(e.target.value)}
              placeholder="Paste your Apify scan JSON here (the raw array of video objects)..."
              style={{
                width: "100%",
                minHeight: 140,
                marginTop: 8,
                background: "#0f172a",
                border: "1px solid #374151",
                borderRadius: 8,
                color: "#e5e7eb",
                padding: "10px 12px",
                fontSize: 12,
                fontFamily: "monospace",
                resize: "vertical",
                boxSizing: "border-box",
              }}
            />
          )}

          {/* Progress */}
          {(step === "scraping" || step === "analyzing") && (
            <div style={styles.progress}>
              <div style={styles.progressStep}>
                <span
                  style={{
                    ...styles.dot,
                    background: "#f97316",
                  }}
                />
                <span
                  style={{
                    color: step === "scraping" ? "#f97316" : "#6b7280",
                    fontWeight: step === "scraping" ? 700 : 400,
                  }}
                >
                  Scraping TikTok data for {city}...
                </span>
              </div>
              <div style={styles.progressStep}>
                <span
                  style={{
                    ...styles.dot,
                    background: step === "analyzing" ? "#8b5cf6" : "#374151",
                  }}
                />
                <span
                  style={{
                    color: step === "analyzing" ? "#8b5cf6" : "#6b7280",
                    fontWeight: step === "analyzing" ? 700 : 400,
                  }}
                >
                  Claude analyzing for ministry strategy...
                </span>
              </div>
            </div>
          )}

          {error && (
            <div style={styles.errorBox}>
              <strong>Error:</strong> {error}
            </div>
          )}
        </section>

        {/* Stats Row */}
        {scrapedData && (
          <div style={styles.statsRow}>
            <StatCard
              icon="🎵"
              label="Videos Analyzed"
              value={scrapedData.totalVideosAnalyzed.toString()}
            />
            <StatCard
              icon="👑"
              label="Top Creators"
              value={scrapedData.topCreators.length.toString()}
            />
            <StatCard
              icon="#️⃣"
              label="Trending Tags"
              value={scrapedData.topHashtags.length.toString()}
            />
            <StatCard
              icon="📂"
              label="Categories"
              value={scrapedData.categories.length.toString()}
            />
          </div>
        )}

        {/* Tabs */}
        {step === "done" && scrapedData && analysis && (
          <div style={styles.tabsContainer}>
            <div style={styles.tabs}>
              {(
                [
                  ["overview", "🏙️ City Overview"],
                  ["creators", "👑 Top Creators"],
                  ["content", "📊 Trends"],
                  ["strategy", "✝️ Gospel Strategy"],
                  ["plan", "📅 30-Day Plan"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  style={{
                    ...styles.tab,
                    borderBottom:
                      activeTab === id
                        ? "2px solid #f97316"
                        : "2px solid transparent",
                    color: activeTab === id ? "#f97316" : "#9ca3af",
                  }}
                  onClick={() => setActiveTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div style={styles.tabContent}>
              {/* Fallback: AI returned raw text instead of structured JSON */}
              {"rawAnalysis" in analysis ? (
                <div style={styles.card}>
                  <div style={styles.cardTitle}>⚠️ AI returned unstructured response</div>
                  <pre style={{ color: "#e5e7eb", fontSize: 13, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                    {(analysis as unknown as { rawAnalysis: string }).rawAnalysis}
                  </pre>
                </div>
              ) : <>

              {/* OVERVIEW TAB */}
              {activeTab === "overview" && (
                <div>
                  <div style={styles.sectionTitle}>City Digital Profile</div>
                  <p style={styles.prose}>{analysis.cityProfile.summary}</p>

                  <div style={styles.grid2}>
                    <div style={styles.card}>
                      <div style={styles.cardTitle}>🎯 Dominant Interests</div>
                      <div style={styles.tagWrap}>
                        {analysis.cityProfile.dominantInterests.map((i) => (
                          <span key={i} style={styles.tag}>
                            {i}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div style={styles.card}>
                      <div style={styles.cardTitle}>
                        🔍 Cultural Insights
                      </div>
                      <ul style={styles.list}>
                        {analysis.cityProfile.culturalInsights.map((c) => (
                          <li key={c} style={styles.listItem}>
                            {c}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div style={styles.card}>
                      <div style={styles.cardTitle}>🕊️ Spiritual Openness</div>
                      <p style={styles.cardText}>
                        {analysis.cityProfile.spiritualOpenness}
                      </p>
                    </div>
                    <div style={styles.card}>
                      <div style={styles.cardTitle}>🗣️ Language & Style</div>
                      <p style={styles.cardText}>
                        {analysis.cityProfile.languageStyle}
                      </p>
                      <div style={{ marginTop: 8 }}>
                        <span style={styles.badge}>
                          👤 {analysis.cityProfile.audienceAgeProfile}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Categories bar chart */}
                  {scrapedData.categories.length > 0 && (
                    <div style={{ ...styles.card, marginTop: 20 }}>
                      <div style={styles.cardTitle}>
                        📂 Content Categories Breakdown
                      </div>
                      {scrapedData.categories.map((c) => {
                        const max = scrapedData.categories[0].count;
                        const pct = (c.count / max) * 100;
                        return (
                          <div key={c.category} style={{ marginBottom: 10 }}>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                marginBottom: 4,
                                fontSize: 13,
                                color: "#d1d5db",
                              }}
                            >
                              <span>{c.category}</span>
                              <span>{c.count} videos</span>
                            </div>
                            <div style={styles.barBg}>
                              <div
                                style={{
                                  ...styles.bar,
                                  width: `${pct}%`,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* CREATORS TAB */}
              {activeTab === "creators" && (
                <div>
                  <div style={styles.sectionTitle}>Top Creators in {city}</div>
                  <div style={styles.creatorGrid}>
                    {scrapedData.topCreators.map((c, i) => (
                      <div key={c.username} style={styles.creatorCard}>
                        <div style={styles.creatorRank}>#{i + 1}</div>
                        <div style={styles.creatorAvatar}>
                          {c.nickname?.[0]?.toUpperCase() || "?"}
                        </div>
                        <div style={styles.creatorName}>
                          @{c.username}
                          {c.verified && (
                            <span style={styles.verifiedBadge}>✓</span>
                          )}
                        </div>
                        <div style={styles.creatorNick}>{c.nickname}</div>
                        {c.bio && (
                          <div style={styles.creatorBio}>{c.bio}</div>
                        )}
                        <div style={styles.creatorStats}>
                          <div style={styles.creatorStat}>
                            <div style={styles.statNum}>
                              {formatNum(c.followers)}
                            </div>
                            <div style={styles.statLabel}>Followers</div>
                          </div>
                          <div style={styles.creatorStat}>
                            <div style={styles.statNum}>
                              {formatNum(c.likes)}
                            </div>
                            <div style={styles.statLabel}>Likes</div>
                          </div>
                          <div style={styles.creatorStat}>
                            <div style={styles.statNum}>
                              {formatNum(c.totalViews)}
                            </div>
                            <div style={styles.statLabel}>Views</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Creator strategy */}
                  {analysis.creatorStrategy.creatorsToWatch.length > 0 && (
                    <div style={{ marginTop: 30 }}>
                      <div style={styles.sectionTitle}>
                        Strategic Creator Partnerships
                      </div>
                      {analysis.creatorStrategy.creatorsToWatch.map((c) => (
                        <div key={c.username} style={styles.insightCard}>
                          <div style={styles.insightTitle}>@{c.username}</div>
                          <div style={styles.insightRow}>
                            <span style={styles.insightLabel}>Why they matter:</span>{" "}
                            {c.reason}
                          </div>
                          <div style={styles.insightRow}>
                            <span style={styles.insightLabel}>Collaboration idea:</span>{" "}
                            <span style={{ color: "#a78bfa" }}>
                              {c.collaborationIdea}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* CONTENT / TRENDS TAB */}
              {activeTab === "content" && (
                <div>
                  <div style={styles.sectionTitle}>What {city} is Consuming</div>

                  <div style={styles.grid2}>
                    {/* Hashtags */}
                    <div style={styles.card}>
                      <div style={styles.cardTitle}>🔥 Trending Hashtags</div>
                      <div style={styles.tagWrap}>
                        {scrapedData.topHashtags.map((h) => (
                          <span
                            key={h.tag}
                            style={{
                              ...styles.hashTag,
                              fontSize:
                                Math.max(
                                  11,
                                  11 +
                                    (h.count /
                                      (scrapedData.topHashtags[0]?.count || 1)) *
                                      8
                                ) + "px",
                            }}
                          >
                            #{h.tag}{" "}
                            <sup style={{ opacity: 0.6 }}>{h.count}</sup>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Music */}
                    <div style={styles.card}>
                      <div style={styles.cardTitle}>🎵 Trending Music</div>
                      {scrapedData.topMusic.map((m, i) => (
                        <div key={m.track} style={styles.musicRow}>
                          <span style={styles.musicRank}>{i + 1}</span>
                          <span style={styles.musicTrack}>{m.track}</span>
                          <span style={styles.musicCount}>{m.count}x</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Top Videos */}
                  <div style={{ marginTop: 20 }}>
                    <div style={styles.sectionTitle}>Top Videos by Views</div>
                    {scrapedData.topContent.slice(0, 8).map((v, i) => (
                      <div key={v.id || i} style={styles.videoCard}>
                        <div style={styles.videoRank}>#{i + 1}</div>
                        <div style={{ flex: 1 }}>
                          <div style={styles.videoDesc}>
                            {v.description || "(no description)"}
                          </div>
                          <div style={styles.videoHashtags}>
                            {v.hashtags.slice(0, 5).map((h) => (
                              <span key={h} style={styles.hashTagSmall}>
                                #{h}
                              </span>
                            ))}
                          </div>
                          {v.music !== "Unknown - Unknown" && (
                            <div style={styles.videoMusic}>🎵 {v.music}</div>
                          )}
                        </div>
                        <div style={styles.videoStats}>
                          <div>👁️ {formatNum(v.plays)}</div>
                          <div>❤️ {formatNum(v.likes)}</div>
                          <div>💬 {formatNum(v.comments)}</div>
                          <div>🔄 {formatNum(v.shares)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STRATEGY TAB */}
              {activeTab === "strategy" && (
                <div>
                  <div style={styles.sectionTitle}>
                    Gospel Outreach Strategy for {city}
                  </div>

                  {/* Key Gospel Themes */}
                  <div style={{ marginBottom: 30 }}>
                    <div style={styles.subTitle}>
                      ✝️ Key Gospel Themes to Lead With
                    </div>
                    {analysis.gospelMessaging.keyThemes.map((t) => (
                      <div key={t.theme} style={styles.themeCard}>
                        <div style={styles.themeTitle}>{t.theme}</div>
                        <div style={styles.themeRow}>
                          <span style={styles.themeLabel}>Cultural hook:</span>{" "}
                          {t.culturalHook}
                        </div>
                        <div style={styles.themeRow}>
                          <span style={styles.themeLabel}>Scripture:</span>{" "}
                          <span style={{ color: "#fbbf24" }}>
                            {t.scriptureAnchor}
                          </span>
                        </div>
                        <div style={styles.themeRow}>
                          <span style={styles.themeLabel}>How to say it:</span>{" "}
                          <span style={{ color: "#a78bfa" }}>
                            {t.messagingAngle}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Content Formats */}
                  <div style={{ marginBottom: 30 }}>
                    <div style={styles.subTitle}>🎬 Recommended Content Formats</div>
                    <div style={styles.grid2}>
                      {analysis.contentStrategy.recommendedFormats.map((f) => (
                        <div key={f.format} style={styles.card}>
                          <div style={styles.cardTitle}>{f.format}</div>
                          <p style={styles.cardText}>{f.why}</p>
                          <div style={styles.example}>💡 {f.example}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Topics to Address */}
                  <div style={{ marginBottom: 30 }}>
                    <div style={styles.subTitle}>
                      📝 Topics That Will Resonate
                    </div>
                    {analysis.contentStrategy.topicsToAddress.map((t) => (
                      <div key={t.topic} style={styles.insightCard}>
                        <div style={styles.insightTitle}>{t.topic}</div>
                        <div style={styles.insightRow}>
                          <span style={styles.insightLabel}>
                            Biblical connection:
                          </span>{" "}
                          {t.connection}
                        </div>
                        <div style={styles.insightRow}>
                          <span style={styles.insightLabel}>Angle:</span>{" "}
                          <span style={{ color: "#a78bfa" }}>{t.angle}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Tone & Voice */}
                  <div style={styles.grid2}>
                    <div style={styles.card}>
                      <div style={styles.cardTitle}>🎙️ Tone & Voice</div>
                      <p style={styles.cardText}>
                        {analysis.gospelMessaging.toneAndVoice}
                      </p>
                    </div>
                    <div style={styles.card}>
                      <div style={styles.cardTitle}>⚠️ What to Avoid</div>
                      <ul style={styles.list}>
                        {analysis.gospelMessaging.whatToAvoid.map((w) => (
                          <li key={w} style={{ ...styles.listItem, color: "#f87171" }}>
                            {w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Hashtag Strategy */}
                  <div style={{ ...styles.card, marginTop: 20 }}>
                    <div style={styles.cardTitle}>#️⃣ Hashtag Strategy</div>
                    <div style={{ marginBottom: 10 }}>
                      <div style={styles.hashtagGroupLabel}>
                        Primary (always use)
                      </div>
                      <div style={styles.tagWrap}>
                        {analysis.creatorStrategy.hashtagStrategy.primaryHashtags.map(
                          (h) => (
                            <span key={h} style={{ ...styles.tag, background: "#1d4ed8" }}>
                              #{h}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                    <div style={{ marginBottom: 10 }}>
                      <div style={styles.hashtagGroupLabel}>
                        Ministry-specific (create these)
                      </div>
                      <div style={styles.tagWrap}>
                        {analysis.creatorStrategy.hashtagStrategy.ministryHashtags.map(
                          (h) => (
                            <span key={h} style={{ ...styles.tag, background: "#065f46" }}>
                              #{h}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                    <p style={{ ...styles.cardText, marginTop: 10 }}>
                      🎵 {analysis.creatorStrategy.musicStrategy}
                    </p>
                  </div>

                  {/* Quick Wins */}
                  <div style={{ marginTop: 30 }}>
                    <div style={styles.subTitle}>⚡ Quick Wins</div>
                    {analysis.quickWins.map((q, i) => (
                      <div key={i} style={styles.quickWinCard}>
                        <div style={styles.quickWinNum}>{i + 1}</div>
                        <div style={{ flex: 1 }}>
                          <div style={styles.quickWinAction}>{q.action}</div>
                          <div style={styles.quickWinImpact}>{q.impact}</div>
                        </div>
                        <div
                          style={{
                            ...styles.diffBadge,
                            background: diffColor(q.difficulty) + "22",
                            color: diffColor(q.difficulty),
                          }}
                        >
                          {q.difficulty}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 30-DAY PLAN TAB */}
              {activeTab === "plan" && (
                <div>
                  <div style={styles.sectionTitle}>
                    Your 30-Day Ministry Launch Plan
                  </div>
                  {analysis.thirtyDayPlan.map((week) => (
                    <div key={week.week} style={styles.weekCard}>
                      <div style={styles.weekHeader}>
                        <span style={styles.weekNum}>Week {week.week}</span>
                        <span style={styles.weekFocus}>{week.focus}</span>
                      </div>
                      <ul style={styles.weekActions}>
                        {week.actions.map((action, i) => (
                          <li key={i} style={styles.weekAction}>
                            <span style={styles.checkCircle}>○</span>
                            {action}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}

                  {/* Content Calendar hint */}
                  <div style={{ ...styles.card, marginTop: 24 }}>
                    <div style={styles.cardTitle}>📅 Content Calendar Guide</div>
                    <div style={styles.calendarGrid}>
                      <div>
                        <div style={styles.calLabel}>Best Posting Times</div>
                        <div style={styles.calValue}>
                          {analysis.contentStrategy.contentCalendar.bestPostingTimes}
                        </div>
                      </div>
                      <div>
                        <div style={styles.calLabel}>Content Mix</div>
                        <div style={styles.calValue}>
                          {analysis.contentStrategy.contentCalendar.contentMix}
                        </div>
                      </div>
                      <div>
                        <div style={styles.calLabel}>Weekly Theme Idea</div>
                        <div style={styles.calValue}>
                          {analysis.contentStrategy.contentCalendar.weeklyTheme}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              </> }
            </div>
          </div>
        )}

        {/* Empty state */}
        {step === "idle" && (
          <div style={styles.emptyState}>
            <div style={styles.emptyIcon}>✝️</div>
            <div style={styles.emptyTitle}>
              Reach {city || "Your City"} with the Gospel
            </div>
            <p style={styles.emptyText}>
              Enter a city above and click Analyze. We&apos;ll scrape TikTok for
              trending creators and content, then Claude will craft a targeted
              outreach strategy rooted in what your people are already watching,
              listening to, and caring about.
            </p>
          </div>
        )}
      </main>

      <footer style={styles.footer}>
        Built with purpose · Powered by Apify + Claude ·{" "}
        <span style={{ color: "#f97316" }}>For His Kingdom</span>
      </footer>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <div style={styles.statCard}>
      <div style={styles.statIcon}>{icon}</div>
      <div style={styles.statValue}>{value}</div>
      <div style={styles.statLabel2}>{label}</div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: "100vh",
    background: "#0a0a0f",
    color: "#e5e7eb",
    fontFamily: "'Segoe UI', system-ui, sans-serif",
  },
  header: {
    background: "linear-gradient(135deg, #0f0f1a 0%, #1a0a2e 100%)",
    borderBottom: "1px solid #1f2937",
    padding: "20px 0",
  },
  headerInner: {
    maxWidth: 1100,
    margin: "0 auto",
    padding: "0 24px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
  },
  logo: { display: "flex", alignItems: "center", gap: 16 },
  cross: { fontSize: 36, color: "#f97316" },
  logoTitle: {
    fontSize: 22,
    fontWeight: 800,
    letterSpacing: 4,
    color: "#ffffff",
  },
  logoSub: { fontSize: 12, color: "#6b7280", letterSpacing: 2 },
  tagline: { fontSize: 13, color: "#6b7280", fontStyle: "italic" },
  main: { maxWidth: 1100, margin: "0 auto", padding: "32px 24px" },
  searchCard: {
    background: "linear-gradient(135deg, #111827 0%, #1a1030 100%)",
    borderRadius: 16,
    padding: "32px",
    border: "1px solid #1f2937",
    marginBottom: 28,
  },
  searchTitle: {
    fontSize: 24,
    fontWeight: 700,
    color: "#ffffff",
    marginBottom: 8,
  },
  searchDesc: { color: "#9ca3af", marginBottom: 20, fontSize: 14 },
  searchRow: { display: "flex", gap: 12, flexWrap: "wrap" },
  input: {
    flex: 1,
    minWidth: 200,
    background: "#1f2937",
    border: "1px solid #374151",
    borderRadius: 10,
    padding: "12px 16px",
    color: "#ffffff",
    fontSize: 16,
    outline: "none",
  },
  btn: {
    background: "linear-gradient(135deg, #f97316, #dc2626)",
    color: "#fff",
    border: "none",
    borderRadius: 10,
    padding: "12px 28px",
    fontSize: 15,
    fontWeight: 700,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  progress: { marginTop: 20, display: "flex", flexDirection: "column", gap: 8 },
  progressStep: { display: "flex", alignItems: "center", gap: 10, fontSize: 14 },
  dot: { width: 10, height: 10, borderRadius: "50%", flexShrink: 0 },
  errorBox: {
    marginTop: 16,
    background: "#450a0a",
    border: "1px solid #7f1d1d",
    borderRadius: 8,
    padding: "12px 16px",
    color: "#fca5a5",
    fontSize: 14,
  },
  statsRow: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
    gap: 16,
    marginBottom: 28,
  },
  statCard: {
    background: "#111827",
    border: "1px solid #1f2937",
    borderRadius: 12,
    padding: "20px 16px",
    textAlign: "center",
  },
  statIcon: { fontSize: 24, marginBottom: 8 },
  statValue: { fontSize: 26, fontWeight: 800, color: "#ffffff" },
  statLabel2: { fontSize: 12, color: "#6b7280", marginTop: 4 },
  tabsContainer: {
    background: "#111827",
    border: "1px solid #1f2937",
    borderRadius: 16,
  },
  tabs: {
    display: "flex",
    borderBottom: "1px solid #1f2937",
    overflowX: "auto",
  },
  tab: {
    padding: "14px 20px",
    background: "none",
    border: "none",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 600,
    letterSpacing: 0.5,
    whiteSpace: "nowrap",
    transition: "color 0.2s",
  },
  tabContent: { padding: "28px 24px" },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 700,
    color: "#ffffff",
    marginBottom: 20,
  },
  subTitle: {
    fontSize: 16,
    fontWeight: 700,
    color: "#d1d5db",
    marginBottom: 12,
    paddingTop: 8,
  },
  prose: { color: "#9ca3af", lineHeight: 1.7, marginBottom: 20 },
  grid2: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: 16,
  },
  card: {
    background: "#1f2937",
    borderRadius: 12,
    padding: "18px",
    border: "1px solid #374151",
  },
  cardTitle: { fontWeight: 700, color: "#ffffff", marginBottom: 12, fontSize: 14 },
  cardText: { color: "#9ca3af", fontSize: 14, lineHeight: 1.6 },
  tagWrap: { display: "flex", flexWrap: "wrap", gap: 8 },
  tag: {
    background: "#374151",
    color: "#d1d5db",
    borderRadius: 20,
    padding: "4px 12px",
    fontSize: 12,
    fontWeight: 600,
  },
  badge: {
    background: "#1e3a5f",
    color: "#93c5fd",
    borderRadius: 20,
    padding: "4px 12px",
    fontSize: 12,
    fontWeight: 600,
  },
  list: { paddingLeft: 16, margin: 0 },
  listItem: { color: "#9ca3af", fontSize: 14, marginBottom: 6, lineHeight: 1.5 },
  barBg: { background: "#374151", borderRadius: 4, height: 8 },
  bar: {
    background: "linear-gradient(90deg, #f97316, #dc2626)",
    height: 8,
    borderRadius: 4,
    transition: "width 0.3s",
  },
  creatorGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
    gap: 16,
  },
  creatorCard: {
    background: "#1f2937",
    border: "1px solid #374151",
    borderRadius: 12,
    padding: 16,
    textAlign: "center",
    position: "relative",
  },
  creatorRank: {
    position: "absolute",
    top: 10,
    left: 12,
    fontSize: 11,
    color: "#6b7280",
    fontWeight: 700,
  },
  creatorAvatar: {
    width: 56,
    height: 56,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #f97316, #7c3aed)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 22,
    fontWeight: 800,
    color: "#ffffff",
    margin: "8px auto 10px",
  },
  creatorName: {
    fontSize: 13,
    fontWeight: 700,
    color: "#ffffff",
    marginBottom: 2,
  },
  creatorNick: { fontSize: 12, color: "#6b7280", marginBottom: 6 },
  creatorBio: {
    fontSize: 11,
    color: "#6b7280",
    marginBottom: 10,
    lineHeight: 1.4,
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
  },
  verifiedBadge: {
    background: "#1d4ed8",
    color: "#fff",
    borderRadius: "50%",
    fontSize: 9,
    padding: "1px 4px",
    marginLeft: 4,
  },
  creatorStats: { display: "flex", justifyContent: "space-around", marginTop: 8 },
  creatorStat: { textAlign: "center" },
  statNum: { fontSize: 14, fontWeight: 700, color: "#ffffff" },
  statLabel: { fontSize: 10, color: "#6b7280" },
  insightCard: {
    background: "#1f2937",
    border: "1px solid #374151",
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
  },
  insightTitle: { fontWeight: 700, color: "#ffffff", marginBottom: 8, fontSize: 15 },
  insightRow: { fontSize: 13, color: "#9ca3af", marginBottom: 6, lineHeight: 1.5 },
  insightLabel: { color: "#d1d5db", fontWeight: 600 },
  hashTag: {
    background: "#1e3a5f",
    color: "#93c5fd",
    padding: "4px 10px",
    borderRadius: 4,
    fontWeight: 600,
    cursor: "default",
  },
  hashTagSmall: {
    background: "#1f2937",
    color: "#60a5fa",
    padding: "2px 6px",
    borderRadius: 4,
    fontSize: 11,
    marginRight: 4,
  },
  musicRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "8px 0",
    borderBottom: "1px solid #374151",
    fontSize: 13,
  },
  musicRank: { color: "#6b7280", width: 20, fontWeight: 700 },
  musicTrack: { flex: 1, color: "#d1d5db" },
  musicCount: {
    color: "#f97316",
    fontWeight: 700,
    background: "#431407",
    padding: "2px 8px",
    borderRadius: 4,
    fontSize: 11,
  },
  videoCard: {
    display: "flex",
    gap: 14,
    padding: "14px",
    background: "#1f2937",
    borderRadius: 10,
    marginBottom: 10,
    border: "1px solid #374151",
    alignItems: "flex-start",
  },
  videoRank: { color: "#6b7280", fontWeight: 800, fontSize: 14, minWidth: 30 },
  videoDesc: { color: "#d1d5db", fontSize: 13, marginBottom: 6, lineHeight: 1.5 },
  videoHashtags: { display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 4 },
  videoMusic: { color: "#9ca3af", fontSize: 11 },
  videoStats: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    fontSize: 12,
    color: "#6b7280",
    minWidth: 80,
    textAlign: "right",
  },
  themeCard: {
    background: "linear-gradient(135deg, #0f172a, #1e1b4b)",
    border: "1px solid #312e81",
    borderRadius: 12,
    padding: 18,
    marginBottom: 14,
  },
  themeTitle: { fontSize: 16, fontWeight: 700, color: "#c7d2fe", marginBottom: 10 },
  themeRow: { fontSize: 13, color: "#9ca3af", marginBottom: 6, lineHeight: 1.5 },
  themeLabel: { color: "#e0e7ff", fontWeight: 600 },
  example: {
    background: "#0f172a",
    borderRadius: 6,
    padding: "8px 12px",
    fontSize: 12,
    color: "#a78bfa",
    marginTop: 8,
    fontStyle: "italic",
  },
  hashtagGroupLabel: {
    fontSize: 12,
    color: "#6b7280",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 8,
  },
  quickWinCard: {
    display: "flex",
    gap: 14,
    padding: 14,
    background: "#1f2937",
    borderRadius: 10,
    marginBottom: 10,
    border: "1px solid #374151",
    alignItems: "center",
  },
  quickWinNum: {
    width: 32,
    height: 32,
    background: "#f97316",
    color: "#fff",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 800,
    fontSize: 14,
    flexShrink: 0,
  },
  quickWinAction: { fontWeight: 600, color: "#ffffff", fontSize: 14, marginBottom: 4 },
  quickWinImpact: { color: "#9ca3af", fontSize: 13 },
  diffBadge: {
    padding: "4px 10px",
    borderRadius: 20,
    fontSize: 11,
    fontWeight: 700,
    flexShrink: 0,
  },
  weekCard: {
    background: "#1f2937",
    border: "1px solid #374151",
    borderRadius: 12,
    marginBottom: 16,
    overflow: "hidden",
  },
  weekHeader: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    padding: "14px 18px",
    background: "#111827",
    borderBottom: "1px solid #374151",
  },
  weekNum: {
    background: "linear-gradient(135deg, #f97316, #dc2626)",
    color: "#fff",
    padding: "4px 12px",
    borderRadius: 20,
    fontSize: 12,
    fontWeight: 800,
  },
  weekFocus: { color: "#ffffff", fontWeight: 600, fontSize: 15 },
  weekActions: { padding: "14px 18px", listStyle: "none", margin: 0 },
  weekAction: {
    display: "flex",
    alignItems: "flex-start",
    gap: 10,
    color: "#9ca3af",
    fontSize: 13,
    marginBottom: 10,
    lineHeight: 1.5,
  },
  checkCircle: { color: "#f97316", marginTop: 2, flexShrink: 0 },
  calendarGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: 16,
    marginTop: 12,
  },
  calLabel: {
    fontSize: 11,
    color: "#6b7280",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 6,
  },
  calValue: { color: "#d1d5db", fontSize: 13, lineHeight: 1.5 },
  emptyState: {
    textAlign: "center",
    padding: "80px 24px",
    color: "#6b7280",
  },
  emptyIcon: { fontSize: 60, marginBottom: 20 },
  emptyTitle: { fontSize: 22, fontWeight: 700, color: "#9ca3af", marginBottom: 12 },
  emptyText: { maxWidth: 500, margin: "0 auto", lineHeight: 1.7, fontSize: 15 },
  footer: {
    textAlign: "center",
    padding: "24px",
    color: "#4b5563",
    fontSize: 12,
    borderTop: "1px solid #1f2937",
  },
};
