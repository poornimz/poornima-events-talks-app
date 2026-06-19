# BigQuery Release Notes Hub

A modern, fast, and responsive web application built with **Python Flask** and **Vanilla HTML5, CSS3, and JavaScript**. It automatically fetches, parses, and formats the official Google Cloud BigQuery release notes RSS/Atom XML feed.

## Features
- **Live Feed Parsing**: Fetches the official GCP feed at `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml` on demand and caches responses for 10 minutes to maintain lightning-fast response times.
- **Granular Update Card Splitting**: Automatically parses combined entries in the XML feed and breaks them down by update type (e.g. *Features*, *Announcements*, *Changes*, *Deprecations*).
- **Interactive Search**: Search release notes instantly with real-time highlights.
- **Category Filter Pills**: Fast filtering of updates by category (Features, Announcements, System Changes, Deprecations).
- **Interactive Metrics Cards**: Real-time stats counting the number of updates in each category.
- **Elegant Dark/Light Theme**: A beautiful, modern interface with a custom dark/light theme switcher that remembers your preference.
- **Responsive Layout**: Designed with CSS Grid and Flexbox for seamless browsing on desktops, tablets, and mobile devices.

## Project Structure
- [app.py](app.py) - Main Flask server and feed retrieval/caching service.
- [templates/index.html](templates/index.html) - Main landing dashboard with search and layout grids.
- [static/css/styles.css](static/css/styles.css) - Vanilla CSS stylesheet containing color tokens, typography settings, light/dark styling, and responsive layout guidelines.
- [static/js/app.js](static/js/app.js) - Client-side state manager, XML-to-HTML parser, dynamic stats collector, and theme controller.

## How to Run Locally

1. Make sure you have python installed.
2. Install Flask:
   ```bash
   pip install Flask
   ```
3. Run the application:
   ```bash
   python app.py
   ```
4. Access the web app in your browser:
   [http://127.0.0.1:5000/](http://127.0.0.1:5000/)
