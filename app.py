import time
import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template

app = Flask(__name__)

# Cache configuration
CACHE_DURATION = 600  # 10 minutes
feed_cache = {
    "data": None,
    "last_fetched": 0
}

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_and_parse_feed():
    current_time = time.time()
    # Return cached data if it's still valid
    if feed_cache["data"] and (current_time - feed_cache["last_fetched"] < CACHE_DURATION):
        return feed_cache["data"]

    try:
        # Fetch the XML feed
        req = urllib.request.Request(
            FEED_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
        
        # Parse XML
        root = ET.fromstring(xml_data)
        namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
        
        # Extract feed metadata
        feed_title = root.find('atom:title', namespaces)
        feed_title_text = feed_title.text if feed_title is not None else "BigQuery Release Notes"
        
        feed_updated = root.find('atom:updated', namespaces)
        feed_updated_text = feed_updated.text if feed_updated is not None else ""
        
        entries = []
        for entry_node in root.findall('atom:entry', namespaces):
            title_node = entry_node.find('atom:title', namespaces)
            id_node = entry_node.find('atom:id', namespaces)
            updated_node = entry_node.find('atom:updated', namespaces)
            link_node = entry_node.find('atom:link[@rel="alternate"]', namespaces)
            if link_node is None:
                # Fallback to any link
                link_node = entry_node.find('atom:link', namespaces)
            
            content_node = entry_node.find('atom:content', namespaces)
            
            # Extract content text and handle CDATA / raw HTML
            content_html = content_node.text if content_node is not None else ""
            link_href = link_node.get('href') if link_node is not None else ""
            
            entries.append({
                "title": title_node.text if title_node is not None else "Unknown Date",
                "id": id_node.text if id_node is not None else "",
                "updated": updated_node.text if updated_node is not None else "",
                "link": link_href,
                "content": content_html
            })
            
        result = {
            "title": feed_title_text,
            "updated": feed_updated_text,
            "entries": entries,
            "success": True
        }
        
        # Update cache
        feed_cache["data"] = result
        feed_cache["last_fetched"] = current_time
        return result
        
    except Exception as e:
        print(f"Error fetching/parsing feed: {e}")
        # If fetch fails, return cached data if available, or error details
        if feed_cache["data"]:
            return feed_cache["data"]
        return {
            "success": False,
            "error": str(e),
            "title": "BigQuery Release Notes (Unavailable)",
            "updated": "",
            "entries": []
        }

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    data = fetch_and_parse_feed()
    return jsonify(data)

if __name__ == '__main__':
    # Run the Flask app on localhost:5000
    app.run(debug=True, host='127.0.0.1', port=5000)
