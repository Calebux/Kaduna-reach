import { NextRequest, NextResponse } from "next/server";

const APIFY_TOKEN = process.env.APIFY_API_TOKEN!;
// Free TikTok scraper actor on Apify
const ACTOR_ID = "clockworks~tiktok-scraper";

export async function POST(req: NextRequest) {
  try {
    const { city = "Kaduna", hashtags = [], maxItems = 30, rawItems, usePreviousRun = false, runId } = await req.json();

    // If raw Apify items are provided, skip the scrape and just process them
    if (rawItems && Array.isArray(rawItems)) {
      const processed = processRawTikTokData(rawItems, city);
      return NextResponse.json({ success: true, data: processed });
    }

    // Fetch from a specific previous run's dataset
    if (usePreviousRun) {
      const url = runId
        ? `https://api.apify.com/v2/datasets/${runId}/items?token=${APIFY_TOKEN}&limit=200`
        : `https://api.apify.com/v2/acts/${ACTOR_ID}/runs/last/dataset/items?token=${APIFY_TOKEN}&limit=200`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Apify fetch failed: ${await res.text()}`);
      const items = await res.json();
      const processed = processRawTikTokData(Array.isArray(items) ? items : [], city);
      return NextResponse.json({ success: true, data: processed });
    }

    // Build hashtag list without # prefix (Apify expects bare hashtag names)
    const citySlug = city.toLowerCase().replace(/\s+/g, "");
    const searchTerms = [
      citySlug,
      `${citySlug}state`,
      "kaduna",
      "kadunastate",
      "kadunagram",
      "northernnigeria",
      ...hashtags.map((h: string) => h.replace(/^#/, "")),
    ];

    // 1. Start the Apify actor run
    const runRes = await fetch(
      `https://api.apify.com/v2/acts/${ACTOR_ID}/runs?token=${APIFY_TOKEN}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hashtags: searchTerms.slice(0, 5),
          resultsPerPage: maxItems,
          profileScrapeSections: ["videos"],
          profileSorting: "latest",
          excludePinnedPosts: false,
          maxFollowersPerProfile: 0,
          maxFollowingPerProfile: 0,
          searchSection: "",
          maxProfilesPerQuery: 10,
          searchSorting: "0",
          searchDatePosted: "0",
          scrapeRelatedVideos: false,
          shouldDownloadVideos: false,
          shouldDownloadCovers: false,
          shouldDownloadSlideshowImages: false,
          shouldDownloadAvatars: false,
          shouldDownloadMusicCovers: false,
          downloadSubtitlesOptions: "NEVER_DOWNLOAD_SUBTITLES",
          commentsPerPost: 0,
          maxRepliesPerComment: 0,
          proxyCountryCode: "None",
        }),
      }
    );

    if (!runRes.ok) {
      const err = await runRes.text();
      return NextResponse.json({ error: `Apify run failed: ${err}` }, { status: 500 });
    }

    const runData = await runRes.json();
    const newRunId = runData.data?.id;

    if (!newRunId) {
      return NextResponse.json({ error: "No run ID returned from Apify" }, { status: 500 });
    }

    // 2. Poll for completion (max 90 seconds)
    let status = "RUNNING";
    let attempts = 0;
    while (status === "RUNNING" || status === "READY") {
      if (attempts > 18) break; // 18 * 5s = 90s timeout
      await new Promise((r) => setTimeout(r, 5000));
      const statusRes = await fetch(
        `https://api.apify.com/v2/acts/${ACTOR_ID}/runs/${newRunId}?token=${APIFY_TOKEN}`
      );
      const statusData = await statusRes.json();
      status = statusData.data?.status;
      attempts++;
    }

    if (status !== "SUCCEEDED") {
      return NextResponse.json(
        { error: `Actor run ended with status: ${status}` },
        { status: 500 }
      );
    }

    // 3. Fetch dataset results
    const datasetRes = await fetch(
      `https://api.apify.com/v2/acts/${ACTOR_ID}/runs/${newRunId}/dataset/items?token=${APIFY_TOKEN}&limit=${maxItems}`
    );
    const datasetJson = await datasetRes.json();
    console.log("DEBUG dataset keys:", Object.keys(datasetJson || {}));
    console.log("DEBUG dataset sample:", JSON.stringify(datasetJson).slice(0, 500));
    const items: Record<string, unknown>[] = Array.isArray(datasetJson)
      ? datasetJson
      : Array.isArray(datasetJson?.items)
      ? datasetJson.items
      : Array.isArray(datasetJson?.data?.items)
      ? datasetJson.data.items
      : [];
    console.log("DEBUG items count:", items.length);

    // 4. Extract and structure the data
    const processed = processRawTikTokData(items, city);

    return NextResponse.json({ success: true, data: processed });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// Apify API returns nested objects; Apify dataset export uses flat dot-notation keys.
// Normalize both to flat dot-notation so processRawTikTokData works with either.
function normalizeItem(item: Record<string, unknown>): Record<string, unknown> {
  // Already flat if "authorMeta.name" exists as a direct key
  if ("authorMeta.name" in item) return item;
  const flat: Record<string, unknown> = { ...item };
  const nested = item.authorMeta as Record<string, unknown> | undefined;
  if (nested) {
    flat["authorMeta.name"] = nested.name;
    flat["authorMeta.avatar"] = nested.avatar;
    flat["authorMeta.nickName"] = nested.nickName;
    flat["authorMeta.verified"] = nested.verified;
    flat["authorMeta.fans"] = nested.fans;
    flat["authorMeta.heart"] = nested.heart;
    flat["authorMeta.signature"] = nested.signature;
    flat["authorMeta.videoCount"] = nested.videoCount;
  }
  const music = item.musicMeta as Record<string, unknown> | undefined;
  if (music) {
    flat["musicMeta.musicName"] = music.musicName;
    flat["musicMeta.musicAuthor"] = music.musicAuthor;
    flat["musicMeta.musicOriginal"] = music.musicOriginal;
  }
  const video = item.videoMeta as Record<string, unknown> | undefined;
  if (video) {
    flat["videoMeta.duration"] = video.duration;
  }
  return flat;
}

function extractHashtagsFromText(text: string): string[] {
  return (text.match(/#[\w\u00C0-\u024F\u4e00-\u9fff]+/g) || []).map((t) => t.slice(1));
}

function processRawTikTokData(items: Record<string, unknown>[], city: string) {
  const normalized = items.map(normalizeItem);
  const creatorsMap = new Map<string, Creator>();
  const contentSamples: ContentSample[] = [];
  const hashtagFreq: Record<string, number> = {};
  const musicFreq: Record<string, number> = {};
  const categoryFreq: Record<string, number> = {};

  for (const item of normalized) {
    // Normalized to flat dot-notation keys e.g. "authorMeta.name"
    const username = (item["authorMeta.name"] as string) || "unknown";
    const avatar = (item["authorMeta.avatar"] as string) || "";
    const plays = (item.playCount as number) || 0;

    if (username !== "unknown") {
      if (!creatorsMap.has(username)) {
        creatorsMap.set(username, {
          username,
          nickname: (item["authorMeta.nickName"] as string) || username,
          followers: (item["authorMeta.fans"] as number) || 0,
          likes: (item["authorMeta.heart"] as number) || 0,
          verified: (item["authorMeta.verified"] as boolean) || false,
          bio: (item["authorMeta.signature"] as string) || "",
          avatar,
          videoCount: 0,
          totalViews: 0,
        });
      }
      const creator = creatorsMap.get(username)!;
      creator.videoCount++;
      creator.totalViews += plays;
    }

    // Extract hashtags from the text field
    const text = (item.text as string) || "";
    const hashtags = extractHashtagsFromText(text);

    const musicName = (item["musicMeta.musicName"] as string) || "";
    const musicAuthor = (item["musicMeta.musicAuthor"] as string) || "";

    contentSamples.push({
      id: (item.webVideoUrl as string) || "",
      description: text,
      plays,
      likes: (item.diggCount as number) || 0,
      comments: (item.commentCount as number) || 0,
      shares: (item.shareCount as number) || 0,
      hashtags,
      music: musicName ? `${musicName} - ${musicAuthor}` : "Unknown",
      createTime: (item.createTimeISO as string) || "",
    });

    // Tally hashtags
    for (const tag of hashtags) {
      if (tag) hashtagFreq[tag] = (hashtagFreq[tag] || 0) + 1;
    }

    // Tally music
    if (musicName) {
      const key = `${musicName} - ${musicAuthor}`;
      musicFreq[key] = (musicFreq[key] || 0) + 1;
    }

    // Simple category inference from description
    const desc = text.toLowerCase();
    if (desc.includes("food") || desc.includes("eat") || desc.includes("cook"))
      categoryFreq["Food & Lifestyle"] = (categoryFreq["Food & Lifestyle"] || 0) + 1;
    if (desc.includes("fashion") || desc.includes("outfit") || desc.includes("style"))
      categoryFreq["Fashion"] = (categoryFreq["Fashion"] || 0) + 1;
    if (desc.includes("music") || desc.includes("song") || desc.includes("beat"))
      categoryFreq["Music & Entertainment"] = (categoryFreq["Music & Entertainment"] || 0) + 1;
    if (desc.includes("business") || desc.includes("hustle") || desc.includes("money"))
      categoryFreq["Business & Finance"] = (categoryFreq["Business & Finance"] || 0) + 1;
    if (desc.includes("comedy") || desc.includes("funny") || desc.includes("laugh"))
      categoryFreq["Comedy"] = (categoryFreq["Comedy"] || 0) + 1;
    if (desc.includes("dance") || desc.includes("vibe"))
      categoryFreq["Dance & Performance"] = (categoryFreq["Dance & Performance"] || 0) + 1;
    if (desc.includes("school") || desc.includes("learn") || desc.includes("education"))
      categoryFreq["Education"] = (categoryFreq["Education"] || 0) + 1;
    if (desc.includes("spiritual") || desc.includes("god") || desc.includes("pray") || desc.includes("church"))
      categoryFreq["Faith & Spirituality"] = (categoryFreq["Faith & Spirituality"] || 0) + 1;
  }

  // Sort creators by followers
  const topCreators = Array.from(creatorsMap.values())
    .sort((a, b) => b.followers - a.followers)
    .slice(0, 15);

  // Sort content by plays
  const topContent = contentSamples
    .sort((a, b) => b.plays - a.plays)
    .slice(0, 20);

  // Top hashtags
  const topHashtags = Object.entries(hashtagFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([tag, count]) => ({ tag, count }));

  // Top music
  const topMusic = Object.entries(musicFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([track, count]) => ({ track, count }));

  // Categories
  const categories = Object.entries(categoryFreq)
    .sort((a, b) => b[1] - a[1])
    .map(([category, count]) => ({ category, count }));

  return {
    city,
    scrapedAt: new Date().toISOString(),
    totalVideosAnalyzed: normalized.length,
    topCreators,
    topContent,
    topHashtags,
    topMusic,
    categories,
  };
}

interface Creator {
  username: string;
  nickname: string;
  followers: number;
  likes: number;
  verified: boolean;
  bio: string;
  avatar: string;
  videoCount: number;
  totalViews: number;
}

interface ContentSample {
  id: string;
  description: string;
  plays: number;
  likes: number;
  comments: number;
  shares: number;
  hashtags: string[];
  music: string;
  createTime: string;
}
