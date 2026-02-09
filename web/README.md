<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1vmDZXxxsVBXyHzBLGdU5fhjbklIPhAzX

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set `VITE_API_URL` in [.env.local](.env.local) to your API base URL
3. (Optional) Set `VITE_CLOUDFLARE_IMAGE_BASE_URL` to your app domain (for Cloudflare Images resizing).
4. (Optional) Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
   - For Cloudflare Pages, add `VITE_API_URL` in **Workers & Pages → Settings → Variables and Secrets**
5. Run the app:
   `npm run dev`
