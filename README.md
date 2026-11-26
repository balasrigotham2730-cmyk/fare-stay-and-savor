# WanderPurse
Budget travel organizer: tickets, hotels, and restaurants/cafes within 3 km. Tickets and hotels are sample data.

## Google setup
1. In Google Cloud, create a project and enable billing.
2. Enable **Places API (New)** and **Maps JavaScript API**.
3. Create two API keys:
   - Server key: restrict to Places API (New).
   - Browser key: restrict to Maps JavaScript API and to your site address (`https://your-app.vercel.app/*`).
4. Set quota limits and a budget alert.

## Deploy on Vercel
1. Upload these files to a GitHub repository (keep the `api` folder).
2. In Vercel: Add New > Project > import the repository. Framework preset: Other.
3. Add environment variables `GOOGLE_MAPS_SERVER_KEY` and `GOOGLE_MAPS_BROWSER_KEY`.
4. Deploy. Redeploy after changing any variable.

Never commit API keys to GitHub.
