
import requests
import json
import time

try:
    print("Fetching RainViewer data...")
    r = requests.get('https://api.rainviewer.com/public/weather-maps.json')
    r.raise_for_status()
    data = r.json()
    
    radar = data.get('radar', {})
    print(f"Radar keys: {radar.keys()}")
    
    past = radar.get('past', [])
    nowcast = radar.get('nowcast', [])
    
    print(f"Past frames: {len(past)}")
    print(f"Nowcast frames: {len(nowcast)}")
    
    # Check if there is another key for forecast?
    
except Exception as e:
    print(f"Error: {e}")
