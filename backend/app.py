"""Flask API Backend for Retail Arbitrage Dashboard."""

from flask import Flask, jsonify, request
from flask_cors import CORS
import pandas as pd
from datetime import datetime
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import threading
import time

from scrapers.swappa import SwappaScraper
from scrapers.facebook import FacebookMarketplaceScraper
from scrapers.ebay import EbayScraper
from scrapers.newegg import NeweggScraper
from scrapers.bestbuy import BestBuyScraper

app = Flask(__name__)
CORS(app)

# Store for scraped data and settings
data_store = {
    'products': [],
    'previous_products': [],
    'last_refresh': None,
    'refresh_count': 0,
    'auto_refresh': False,
    'email_settings': {
        'enabled': False,
        'recipient': '',
        'sender': '',
        'password': ''
    }
}

def send_email_notification(new_products, settings):
    """Send email notification about new listings."""
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = f'🚨 {len(new_products)} New Listings Found!'
        msg['From'] = settings['sender']
        msg['To'] = settings['recipient']
        
        html_content = f"""
        <html>
            <head>
                <style>
                    body {{ font-family: Arial, sans-serif; }}
                    .header {{ background-color: #4CAF50; color: white; padding: 20px; text-align: center; }}
                    .product {{ border: 1px solid #ddd; margin: 10px; padding: 15px; border-radius: 5px; }}
                    .price {{ color: #4CAF50; font-size: 24px; font-weight: bold; }}
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>🚨 New Listings Alert!</h1>
                    <p>Found {len(new_products)} new product(s)</p>
                </div>
        """
        
        for product in new_products:
            html_content += f"""
                <div class="product">
                    <h3>{product['title']}</h3>
                    <div class="price">${product['price']:.2f}</div>
                    <p>📍 {product['location']} | 🏪 {product['source']}</p>
                    <a href="{product['url']}">View Listing →</a>
                </div>
            """
        
        html_content += "</body></html>"
        msg.attach(MIMEText(html_content, 'html'))
        
        with smtplib.SMTP('smtp.gmail.com', 587) as server:
            server.starttls()
            server.login(settings['sender'], settings['password'])
            server.send_message(msg)
        
        return True, "Email sent successfully!"
    except Exception as e:
        return False, str(e)


@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'ok', 'timestamp': datetime.now().isoformat()})


@app.route('/api/scrape', methods=['POST'])
def scrape_products():
    """Scrape products from selected platforms."""
    data = request.json
    platforms = data.get('platforms', ['Swappa', 'Facebook Marketplace', 'eBay', 'Newegg', 'Best Buy'])
    search_mode = data.get('searchMode', 'search')
    query = data.get('query', 'iPhone 14')
    category = data.get('category', 'phones')
    max_results = data.get('maxResults', 30)
    location = data.get('location', 'New York, NY')
    
    all_products = []
    
    # Scrape Swappa
    if 'Swappa' in platforms:
        swappa = SwappaScraper()
        try:
            if search_mode == 'category':
                df = swappa.scrape_category(category, max_results)
            else:
                df = swappa.search(query, max_results)
            
            if not df.empty:
                df['location'] = location
                all_products.extend(df.to_dict('records'))
        except Exception as e:
            print(f"Swappa error: {e}")
    
    # Scrape Facebook
    if 'Facebook Marketplace' in platforms:
        facebook = FacebookMarketplaceScraper()
        try:
            if search_mode == 'category':
                df = facebook.scrape_category(category, max_results, location)
            else:
                df = facebook.search(query, max_results, location)
            
            if not df.empty:
                all_products.extend(df.to_dict('records'))
        except Exception as e:
            print(f"Facebook error: {e}")
    
    # Scrape eBay
    if 'eBay' in platforms:
        ebay = EbayScraper()
        try:
            df = ebay.scrape_products(query if search_mode == 'search' else category, max_results)
            if not df.empty:
                df['location'] = location
                all_products.extend(df.to_dict('records'))
        except Exception as e:
            print(f"eBay error: {e}")
    
    # Scrape Newegg
    if 'Newegg' in platforms:
        newegg = NeweggScraper()
        try:
            df = newegg.scrape_products(query if search_mode == 'search' else category, max_results)
            if not df.empty:
                all_products.extend(df.to_dict('records'))
        except Exception as e:
            print(f"Newegg error: {e}")
    
    # Scrape Best Buy
    if 'Best Buy' in platforms:
        bestbuy = BestBuyScraper()
        try:
            df = bestbuy.scrape_products(query if search_mode == 'search' else category, max_results)
            if not df.empty:
                all_products.extend(df.to_dict('records'))
        except Exception as e:
            print(f"Best Buy error: {e}")
    
    # Detect new listings
    new_listings = []
    if data_store['previous_products']:
        previous_ids = {p['product_id'] for p in data_store['previous_products']}
        new_listings = [p for p in all_products if p['product_id'] not in previous_ids]
        
        # Send email if new listings found
        if new_listings and data_store['email_settings']['enabled']:
            send_email_notification(new_listings, data_store['email_settings'])
    
    # Update store
    data_store['previous_products'] = data_store['products']
    data_store['products'] = all_products
    data_store['last_refresh'] = datetime.now().isoformat()
    data_store['refresh_count'] += 1
    
    return jsonify({
        'products': all_products,
        'newListings': new_listings,
        'totalCount': len(all_products),
        'lastRefresh': data_store['last_refresh'],
        'refreshCount': data_store['refresh_count']
    })


@app.route('/api/products', methods=['GET'])
def get_products():
    """Get cached products."""
    return jsonify({
        'products': data_store['products'],
        'lastRefresh': data_store['last_refresh'],
        'refreshCount': data_store['refresh_count']
    })


@app.route('/api/settings/email', methods=['POST'])
def update_email_settings():
    """Update email notification settings."""
    data = request.json
    data_store['email_settings'] = {
        'enabled': data.get('enabled', False),
        'recipient': data.get('recipient', ''),
        'sender': data.get('sender', ''),
        'password': data.get('password', '')
    }
    return jsonify({'success': True})


@app.route('/api/analyze-profit', methods=['POST'])
def analyze_profit():
    """Analyze profit potential against eBay sold listings."""
    data = request.json
    product_title = data.get('title', '')
    purchase_price = data.get('price', 0)
    
    ebay = EbayScraper()
    sold_prices = ebay.search_sold_listings(product_title, max_results=10)
    profit_info = ebay.calculate_profit(purchase_price, sold_prices)
    
    return jsonify(profit_info if profit_info else {'error': 'Could not calculate profit'})


@app.route('/api/ebay-comparison', methods=['POST'])
def ebay_comparison():
    """Get eBay active listings for comparison."""
    data = request.json
    query = data.get('query', '')
    max_results = data.get('maxResults', 30)
    
    ebay = EbayScraper()
    df = ebay.search_active_listings(query, max_results)
    
    if df is not None and not df.empty:
        return jsonify({
            'listings': df.to_dict('records'),
            'avgPrice': df['price'].mean(),
            'minPrice': df['price'].min(),
            'maxPrice': df['price'].max()
        })
    
    return jsonify({'listings': [], 'error': 'No listings found'})


if __name__ == '__main__':
    app.run(debug=True, port=5000)
