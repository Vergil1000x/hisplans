# His Plans

A minimalist daily encouragement and Bible verse website built for **Theresia Fitri Ratna Cempaka**, hosted on **Vercel** with a serverless backend that protects your Gemini API key.

## How It Works
- Clicking **"See what plans Jesus has for you today"** calls `/api/daily`.
- On the first visit of each day in **WIB (`Asia/Jakarta`, UTC+7)**, the serverless function:
  1. Silently fetches today's Capricorn daily text from `freehoroscopeapi.com` (never shown in the UI, with a graceful fallback if the API is unreachable).
  2. Sends those themes to Gemini (`gemini-3.5-flash-lite` by default) to write a warm, faith-centered reflection and pair it with a matching **NIV** Bible verse.
  3. On **December 26** (WIB), includes a special birthday note for **Theresia Fitri Ratna Cempaka**.
- The response is cached at Vercel's Edge CDN until **midnight WIB** (`s-maxage`), so everyone sees the exact same message all day and you only use **1 Gemini API call per day**.

## Optional Background Image
Drop an image named `background_img` into the `public/` folder in any common format (`.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`, `.gif`, `.svg`, or `.bmp`). The site detects it automatically—and if no image is present, it cleanly falls back to a solid white (`#ffffff`) background.

## Deploy to GitHub + Vercel
1. **Push this folder's contents to a GitHub repository.**
   - Keep `api/`, `public/`, `package.json`, and `vercel.json` at the top level of your repo.
   - Never paste your API key into any file—`.gitignore` already excludes `.env` files.
2. **Import the repo in [Vercel](https://vercel.com/new).**
   - Framework Preset: **Other** (no build command needed).
   - Output Directory: **`public`**.
3. **Add your API key in Vercel:**
   - Go to **Project Settings → Environment Variables**.
   - Add `GEMINI_API_KEY` with your key from [Google AI Studio](https://aistudio.google.com/).
   - *(Optional)* Add `GEMINI_MODEL` to override the default model (`gemini-3.5-flash-lite`).
4. **Deploy** (or redeploy after saving the environment variable). Done!

## Attribution Note
This project uses [FreeHoroscopeAPI](https://freehoroscopeapi.com/) in the backend. Per their usage terms, please note their service in your repository documentation or project credits.
