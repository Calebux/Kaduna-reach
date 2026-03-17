# Kaduna Reach - TikTok Ministry Intelligence

A Next.js app that scrapes TikTok for Kaduna content trends and uses Claude AI to generate gospel outreach strategies.

## Setup

1. Clone and install:
```bash
npm install
```

2. Create `.env.local`:
```
APIFY_API_TOKEN=your_apify_token_here
ANTHROPIC_API_KEY=your_anthropic_key_here
```

3. Run locally:
```bash
npm run dev
```

4. Deploy to Vercel:
```bash
vercel deploy
```

## Environment Variables (Vercel)
- `APIFY_API_TOKEN` - Your Apify API token
- `ANTHROPIC_API_KEY` - Your Anthropic API key

## Apify Actor Used
- `clockworks/free-tiktok-scraper` - Free TikTok scraper
