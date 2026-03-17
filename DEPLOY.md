# Deployment Guide — Kaduna Reach

## 1. Get Your API Keys

### Apify API Token
1. Sign up at https://apify.com
2. Go to Settings → Integrations → API tokens
3. Copy your personal API token

### Anthropic API Key
1. Sign up at https://console.anthropic.com
2. Go to API Keys → Create Key
3. Copy the key (starts with `sk-ant-...`)

## 2. Deploy to Vercel

### Option A: GitHub → Vercel (Recommended)
1. Push this repo to GitHub
2. Go to https://vercel.com → New Project → Import from GitHub
3. Select the repo, Vercel auto-detects Next.js
4. Add environment variables:
   - `APIFY_API_TOKEN` = your apify token
   - `ANTHROPIC_API_KEY` = your anthropic key
5. Click Deploy

### Option B: Vercel CLI
```bash
npm install -g vercel
cd kaduna-reach
vercel deploy
```
Then add env vars in Vercel dashboard.

## 3. Local Development
```bash
# Install deps
npm install

# Create .env.local
echo "APIFY_API_TOKEN=your_token_here" >> .env.local
echo "ANTHROPIC_API_KEY=your_key_here" >> .env.local

# Run
npm run dev
# Visit http://localhost:3000
```

## 4. Notes on the Apify TikTok Scraper
- We use `clockworks/free-tiktok-scraper` — it's free tier
- Each run scrapes ~30 videos (configurable)
- Runs take 30–90 seconds (polling interval is 5s)
- For production, consider upgrading to a paid Apify actor for more results

## 5. Customization
- Change the default city in `app/page.tsx` (line: `const [city, setCity] = useState("Kaduna")`)
- Add more hashtags to search in `app/api/scrape/route.ts`
- Adjust Claude model in `app/api/analyze/route.ts` (currently `claude-opus-4-5`)
