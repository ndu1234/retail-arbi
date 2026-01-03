# 💰 Retail Arbitrage Dashboard

A React + Flask dashboard for finding retail arbitrage opportunities across multiple platforms.

## Features

- **Multi-Platform Scraping**: Scrape products from Swappa, Facebook Marketplace, eBay, Newegg, and Best Buy
- **Profit Analysis**: Compare buy prices to eBay selling prices with profit margin calculations
- **Auto-Refresh**: Automatically refresh listings every minute
- **Browser Notifications**: Get notified when new listings are found
- **Direct Product Links**: Links go directly to product pages (not search results)

## Tech Stack

- **Frontend**: React + TypeScript
- **Backend**: Flask (Python)
- **Scraping**: BeautifulSoup4, Requests

## Setup

### Backend

```bash
cd backend
pip install -r requirements.txt
python app.py
```

### Frontend

```bash
cd frontend
npm install
npm start
```

## Usage

1. Start the backend server (runs on port 5000)
2. Start the frontend (runs on port 3000)
3. Select platforms to scrape
4. Enter a search query (e.g., "iPhone 14")
5. Click "Start Scraping"
6. View results in "All Listings" tab
7. Check profit margins in "Profit Analysis" tab

## Platforms Supported

- **Swappa** - Used phones and electronics
- **Facebook Marketplace** - Local deals
- **eBay** - Wide variety of products
- **Newegg** - Computer parts and electronics
- **Best Buy** - Open-box and refurbished deals

## License

MIT
