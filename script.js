import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, getDocs, query, where, Timestamp, orderBy, limit, setDoc, doc } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyATIBlZmM6UQRi3xzaBQ-785olocowheBY",
    authDomain: "wetter-app-wemo-v1.firebaseapp.com",
    projectId: "wetter-app-wemo-v1",
    storageBucket: "wetter-app-wemo-v1.firebasestorage.app",
    messagingSenderId: "396138169517",
    appId: "1:396138169517:web:f58b7831fc04fa83d4f224"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const CONFIG = {
    DEFAULT_LAT: 47.0505, // Luzern, CH
    DEFAULT_LON: 8.3064,
    API_URL: "https://api.open-meteo.com/v1/forecast",
    GEO_URL: "https://geocoding-api.open-meteo.com/v1/search"
};

let currentLat = CONFIG.DEFAULT_LAT;
let currentLon = CONFIG.DEFAULT_LON;
let map, radarLayer, marker;
let charts = { pressure: null, temp: null };
let owmApiKey = localStorage.getItem('owm_api_key') || '';

// Initial setup
document.addEventListener('DOMContentLoaded', () => {
    updateDateTime();
    initApp();
    setInterval(updateDateTime, 60000);

    // UI Event Listeners
    document.getElementById('search-btn').addEventListener('click', () => performSearch());
    document.getElementById('city-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });
    document.getElementById('locate-btn').addEventListener('click', useGeolocation);

    // Settings Modal Listeners
    const settingsModal = document.getElementById('settings-modal');
    const settingsBtn = document.getElementById('settings-btn');
    const closeSettingsBtn = document.getElementById('close-settings-btn');
    const saveSettingsBtn = document.getElementById('save-settings-btn');
    const apiKeyInput = document.getElementById('owm-api-key');

    settingsBtn.addEventListener('click', () => {
        apiKeyInput.value = owmApiKey;
        settingsModal.classList.remove('hidden');
    });

    const closeModal = () => settingsModal.classList.add('hidden');
    closeSettingsBtn.addEventListener('click', closeModal);

    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) closeModal();
    });

    saveSettingsBtn.addEventListener('click', () => {
        owmApiKey = apiKeyInput.value.trim();
        localStorage.setItem('owm_api_key', owmApiKey);
        closeModal();
        updateRadarLayer(); // Refresh radar with new key
        alert("Einstellungen gespeichert. Radar wird aktualisiert.");
    });

    // Layer Select Listener
    document.getElementById('layer-select').addEventListener('change', () => {
        updateRadarLayer();
    });

    // Radar Playback Controls
    const playBtn = document.getElementById('radar-play-btn');
    const slider = document.getElementById('radar-slider');

    playBtn.addEventListener('click', toggleRadarAnimation);

    // Pause on slider interaction
    slider.addEventListener('input', () => {
        stopRadarAnimation();
    });
});

async function initApp() {
    initRadar();
    await fetchWeatherData();
    lucide.createIcons();
}

function updateDateTime() {
    const now = new Date();
    document.getElementById('current-date').textContent = now.toLocaleDateString('de-DE', {
        day: '2-digit', month: '2-digit', year: 'numeric'
    });
}

async function useGeolocation() {
    if (!navigator.geolocation) {
        alert("Geolocation wird von Ihrem Browser nicht unterstützt.");
        return;
    }

    document.getElementById('locate-btn').innerHTML = '<i class="spinner"></i>'; // Add simple spinner class in CSS if needed

    navigator.geolocation.getCurrentPosition(async (position) => {
        currentLat = position.coords.latitude;
        currentLon = position.coords.longitude;
        await updateLocation();
        document.getElementById('locate-btn').innerHTML = '<i data-lucide="map-pin"></i>';
        lucide.createIcons();
    }, (error) => {
        console.error("Ortungsfehler:", error);
        alert("Standort konnte nicht ermittelt werden.");
        document.getElementById('locate-btn').innerHTML = '<i data-lucide="map-pin"></i>';
        lucide.createIcons();
    });
}

async function performSearch() {
    const query = document.getElementById('city-input').value;
    if (!query) return;

    try {
        const response = await fetch(`${CONFIG.GEO_URL}?name=${encodeURIComponent(query)}&count=5&language=de&format=json`);
        const data = await response.json();

        if (data.results && data.results.length > 0) {
            showSearchResults(data.results);
        } else {
            alert("Stadt nicht gefunden.");
        }
    } catch (error) {
        console.error("Geocoding Fehler:", error);
    }
}

function showSearchResults(results) {
    const dropdown = document.getElementById('search-results');
    dropdown.innerHTML = '';
    dropdown.classList.remove('hidden');

    results.forEach(res => {
        const item = document.createElement('div');
        item.className = 'search-result-item';
        const details = [res.admin1, res.country].filter(Boolean).join(', ');
        item.innerHTML = `
            <span class="city-name">${res.name}</span>
            <span class="city-details">${details}</span>
        `;
        item.addEventListener('click', async () => {
            currentLat = res.latitude;
            currentLon = res.longitude;
            document.getElementById('current-city').textContent = res.name;
            dropdown.classList.add('hidden');
            document.getElementById('city-input').value = res.name;
            await updateLocation();
        });
        dropdown.appendChild(item);
    });

    // Close dropdown on outside click
    document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target) && e.target.id !== 'city-input') {
            dropdown.classList.add('hidden');
        }
    }, { once: true });
}

async function updateLocation() {
    updateMap();
    await fetchWeatherData();
}

async function fetchWeatherData() {
    try {
        const response = await fetch(`${CONFIG.API_URL}?latitude=${currentLat}&longitude=${currentLon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,surface_pressure,visibility&hourly=temperature_2m,surface_pressure,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max&past_days=14&forecast_days=14&timezone=auto`);
        const data = await response.json();

        updateUI(data);
        renderDailyForecast(data.daily);

        // Load historical forecasts from CSV and then render charts
        const historicalForecasts = await fetchHistoricalForecasts();
        renderCharts(data, historicalForecasts);

        // Save current forecast for future comparison
        saveForecast(data);
    } catch (error) {
        console.error("Fehler beim Abrufen der Wetterdaten:", error);
    }
}

async function saveForecast(data) {
    const hourly = data.hourly;
    const now = new Date();
    const batchTime = now.toISOString();

    for (let i = 0; i < hourly.time.length; i++) {
        const timeStr = hourly.time[i];
        const time = new Date(timeStr);
        const isActual = time < now;

        try {
            const record = {
                timestamp: timeStr,
                lat: currentLat,
                lon: currentLon,
                temp: hourly.temperature_2m[i],
                pressure: hourly.surface_pressure[i],
                wind_speed: hourly.wind_speed_10m ? hourly.wind_speed_10m[i] : 0,
                weather_code: hourly.weather_code ? hourly.weather_code[i] : 0,
                is_actual: isActual,
                recorded_at: batchTime
            };

            if (isActual) {
                // Deduplication for actual measurements: use unique ID
                const docId = `${currentLat.toFixed(3)}_${currentLon.toFixed(3)}_${timeStr}_actual`;
                await setDoc(doc(db, "weather_data", docId), record);
            } else {
                // For forecasts (trends), we allow multiple entries to calculate the spread,
                // but we throttle them to one per 6 hours per location/forecast-timestamp.
                // Simplified for Firestore: just use a docId that changes every 6 hours
                const hours = Math.floor(now.getTime() / (1000 * 60 * 60 * 6));
                const docId = `${currentLat.toFixed(3)}_${currentLon.toFixed(3)}_${timeStr}_forecast_${hours}`;
                await setDoc(doc(db, "weather_data", docId), record);
            }
        } catch (e) {
            console.error("Firestore Save Error:", e);
        }
    }
}

async function fetchHistoricalForecasts() {
    try {
        const q = query(
            collection(db, "weather_data"),
            where("lat", ">", currentLat - 0.005),
            where("lat", "<", currentLat + 0.005)
        );

        const querySnapshot = await getDocs(q);
        const results = [];
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            // Strict longitude filtering in JS (Firestore limitation for multiple range filters)
            if (abs(data.lon - currentLon) < 0.005) {
                results.push(data);
            }
        });
        return results;
    } catch (e) {
        console.warn("Firestore Load Error:", e);
        return [];
    }
}

// Helper for strict location filtering
function abs(val) { return Math.abs(val); }

// Make functions global for event listeners in index.html (though we use modules now)
// We also need to export anything called from index.html if it's not and addEventListener
window.updateLocation = updateLocation;
window.useGeolocation = useGeolocation;
window.performSearch = performSearch;
window.initApp = initApp;

function updateUI(data) {
    document.getElementById('current-coords').textContent = `${currentLat.toFixed(2)}, ${currentLon.toFixed(2)}`;

    const current = data.current;
    const daily = data.daily;

    document.getElementById('main-temp').textContent = `${Math.round(current.temperature_2m)}°C`;
    document.getElementById('wind-speed').textContent = `${current.wind_speed_10m} km/h`;
    document.getElementById('humidity').textContent = `${current.relative_humidity_2m}%`;
    document.getElementById('uv-index').textContent = daily.uv_index_max[0].toFixed(1);
    document.getElementById('visibility').textContent = (current.visibility / 1000).toFixed(1) + " km";

    const weatherInfo = getWeatherInfo(current.weather_code);
    document.getElementById('weather-desc').textContent = weatherInfo.desc;

    // Update weather icon
    const iconContainer = document.getElementById('weather-icon-large');
    iconContainer.innerHTML = `<i data-lucide="${weatherInfo.icon}" style="width: 80px; height: 80px; color: var(--accent-blue)"></i>`;
    lucide.createIcons();
}

function renderDailyForecast(daily) {
    const container = document.getElementById('forecast-container');
    container.innerHTML = '';

    for (let i = 0; i < 7; i++) {
        const date = new Date(daily.time[i]);
        const dayName = i === 0 ? "Heute" : date.toLocaleDateString('de-DE', { weekday: 'short' });
        const weather = getWeatherInfo(daily.weather_code[i]);

        const item = document.createElement('div');
        item.className = 'forecast-item';
        item.style.animationDelay = `${i * 0.1}s`;

        item.innerHTML = `
            <span class="forecast-day">${dayName}</span>
            <i data-lucide="${weather.icon}" style="width: 28px; height: 28px; color: ${i === 0 ? 'var(--accent-blue)' : 'var(--text-secondary)'}"></i>
            <div class="forecast-temp">
                <span class="temp-max">${Math.round(daily.temperature_2m_max[i])}°</span>
                <span class="temp-min">${Math.round(daily.temperature_2m_min[i])}°</span>
            </div>
        `;
        container.appendChild(item);
    }
    lucide.createIcons();
}

function getWeatherInfo(code) {
    const icons = {
        0: { desc: "Klarer Himmel", icon: "sun" },
        1: { desc: "Gering bewölkt", icon: "cloud-sun" },
        2: { desc: "Teils bewölkt", icon: "cloud-sun" },
        3: { desc: "Bedeckt", icon: "cloud" },
        45: { desc: "Nebel", icon: "cloud-fog" },
        48: { desc: "Raureifnebel", icon: "cloud-fog" },
        51: { desc: "Leichter Nieselregen", icon: "cloud-drizzle" },
        53: { desc: "Nieselregen", icon: "cloud-drizzle" },
        55: { desc: "Starker Nieselregen", icon: "cloud-drizzle" },
        61: { desc: "Leichter Regen", icon: "cloud-rain" },
        63: { desc: "Regen", icon: "cloud-rain" },
        65: { desc: "Starker Regen", icon: "cloud-rain" },
        71: { desc: "Leichter Schneefall", icon: "cloud-snow" },
        73: { desc: "Schneefall", icon: "cloud-snow" },
        75: { desc: "Starker Schneefall", icon: "cloud-snow" },
        80: { desc: "Leichte Regenschauer", icon: "cloud-rain-wind" },
        81: { desc: "Regenschauer", icon: "cloud-rain-wind" },
        82: { desc: "Starke Regenschauer", icon: "cloud-rain-wind" },
        95: { desc: "Gewitter", icon: "cloud-lightning" },
        default: { desc: "Wolkenlos", icon: "sun" }
    };
    return icons[code] || icons.default;
}

function renderCharts(data, historicalForecasts = []) {
    const hourly = data.hourly;
    const labels = hourly.time.map(t => new Date(t));
    const now = new Date();
    const nowIndex = labels.findIndex(d => d > now);

    if (charts.pressure) charts.pressure.destroy();
    if (charts.temp) charts.temp.destroy();

    // Group historical forecasts by timestamp to find min/max range
    const spreadMap = {};
    historicalForecasts.forEach(f => {
        // filter for predictions (is_actual == false) to calculate the spread
        // CSV values come back as strings "True"/"False"
        if (f.is_actual === "False" || f.is_actual === false) {
            if (!spreadMap[f.timestamp]) {
                spreadMap[f.timestamp] = { temp: [], pressure: [] };
            }
            spreadMap[f.timestamp].temp.push(parseFloat(f.temp));
            spreadMap[f.timestamp].pressure.push(parseFloat(f.pressure));
        }
    });

    const tempSpreadMax = hourly.time.map(t => spreadMap[t] ? Math.max(...spreadMap[t].temp) : null);
    const tempSpreadMin = hourly.time.map(t => spreadMap[t] ? Math.min(...spreadMap[t].temp) : null);
    const pressSpreadMax = hourly.time.map(t => spreadMap[t] ? Math.max(...spreadMap[t].pressure) : null);
    const pressSpreadMin = hourly.time.map(t => spreadMap[t] ? Math.min(...spreadMap[t].pressure) : null);

    const gridLinesPlugin = {
        id: 'gridLinesPlugin',
        beforeDraw: (chart) => {
            const ctx = chart.ctx;
            const xAxis = chart.scales.x;
            const yAxis = chart.scales.y;
            ctx.save();
            labels.forEach((_, index) => {
                if (index % 24 === 0) {
                    const x = xAxis.getPixelForValue(index);
                    ctx.beginPath();
                    ctx.moveTo(x, yAxis.top);
                    ctx.lineTo(x, yAxis.bottom);
                    ctx.lineWidth = 1;
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
                    ctx.stroke();
                }
            });
            const nowX = xAxis.getPixelForValue(nowIndex);
            if (nowX >= xAxis.left && nowX <= xAxis.right) {
                ctx.beginPath();
                ctx.setLineDash([5, 5]);
                ctx.moveTo(nowX, yAxis.top);
                ctx.lineTo(nowX, yAxis.bottom);
                ctx.lineWidth = 2;
                ctx.strokeStyle = '#ef4444';
                ctx.stroke();
            }
            ctx.restore();
        }
    };

    const commonOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'top',
                align: 'end',
                labels: { color: '#94a3b8', boxWidth: 10, font: { size: 10 } }
            },
            tooltip: {
                mode: 'index',
                intersect: false,
                backgroundColor: 'rgba(15, 23, 42, 0.95)',
                borderColor: '#38bdf8',
                borderWidth: 1
            }
        },
        scales: {
            x: {
                display: true,
                grid: { display: false },
                ticks: {
                    color: '#94a3b8',
                    font: { size: 10 },
                    autoSkip: false,
                    callback: function (value, index) {
                        return index % 24 === 12 ? labels[index].toLocaleDateString('de-DE', { weekday: 'short' }) : null;
                    }
                }
            },
            y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } }
        },
        elements: { point: { radius: 0, hoverRadius: 4 } }
    };

    charts.pressure = new Chart(document.getElementById('pressure-chart'), {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Aktuell/Vorhersage (hPa)',
                    data: hourly.surface_pressure,
                    borderColor: '#38bdf8',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.4,
                    zIndex: 2,
                    segment: {
                        borderDash: ctx => ctx.p0DataIndex >= nowIndex ? [5, 5] : undefined,
                        borderColor: ctx => ctx.p0DataIndex >= nowIndex ? 'rgba(56, 189, 248, 0.6)' : '#38bdf8'
                    }
                },
                {
                    label: 'Trend (Max)',
                    data: pressSpreadMax,
                    borderColor: 'transparent',
                    pointRadius: 0,
                    fill: false,
                    tension: 0.4,
                    hidden: historicalForecasts.length === 0
                },
                {
                    label: 'Vorhersage-Streuung',
                    data: pressSpreadMin,
                    borderColor: 'transparent',
                    backgroundColor: 'rgba(56, 189, 248, 0.15)',
                    fill: '-1', // Fill to the previous dataset (Trend Max)
                    pointRadius: 0,
                    tension: 0.4,
                    hidden: historicalForecasts.length === 0
                }
            ]
        },
        options: commonOptions,
        plugins: [gridLinesPlugin]
    });

    charts.temp = new Chart(document.getElementById('temp-chart'), {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Temperatur (°C)',
                    data: hourly.temperature_2m,
                    borderColor: '#fbbf24',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.4,
                    zIndex: 2,
                    segment: {
                        borderDash: ctx => ctx.p0DataIndex >= nowIndex ? [5, 5] : undefined,
                        borderColor: ctx => ctx.p0DataIndex >= nowIndex ? 'rgba(251, 191, 36, 0.6)' : '#fbbf24'
                    }
                },
                {
                    label: 'Trend (Max)',
                    data: tempSpreadMax,
                    borderColor: 'transparent',
                    pointRadius: 0,
                    fill: false,
                    tension: 0.4,
                    hidden: historicalForecasts.length === 0
                },
                {
                    label: 'Vorhersage-Streuung',
                    data: tempSpreadMin,
                    borderColor: 'transparent',
                    backgroundColor: 'rgba(251, 191, 36, 0.15)',
                    fill: '-1',
                    pointRadius: 0,
                    tension: 0.4,
                    hidden: historicalForecasts.length === 0
                }
            ]
        },
        options: commonOptions,
        plugins: [gridLinesPlugin]
    });
}

function initRadar() {
    map = L.map('radar-map', {
        center: [currentLat, currentLon],
        zoom: 7,
        zoomControl: true,
        attributionControl: false
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19
    }).addTo(map);

    marker = L.circleMarker([currentLat, currentLon], {
        radius: 6,
        fillColor: "#38bdf8",
        color: "#fff",
        weight: 2,
        fillOpacity: 0.8
    }).addTo(map);

    let omMoveTimer = null;
    map.on('moveend', () => {
        const layerSelect = document.getElementById('layer-select');
        if (!layerSelect || layerSelect.value === 'radar' || owmApiKey) return;
        if (omMoveTimer) clearTimeout(omMoveTimer);
        omMoveTimer = setTimeout(() => {
            updateRadarLayer();
        }, 400);
    });

    updateRadarLayer();
}

let radarLayers = [];
let radarTimeIndex = 0;
let radarAnimationTimer = null;
let isRadarPlaying = true;
let currentRadarFrames = [];

function toggleRadarAnimation() {
    if (isRadarPlaying) {
        stopRadarAnimation();
    } else {
        startRadarAnimation();
    }
}

function stopRadarAnimation() {
    if (radarAnimationTimer) {
        clearInterval(radarAnimationTimer);
        radarAnimationTimer = null;
    }
    isRadarPlaying = false;
    updatePlayButtonIcon();
}

function startRadarAnimation() {
    if (radarAnimationTimer) return;

    // Only start if we have frames (and we are in radar mode)
    const layerType = document.getElementById('layer-select').value;
    if (layerType !== 'radar' || currentRadarFrames.length === 0) return;

    isRadarPlaying = true;
    updatePlayButtonIcon();

    const timeLabel = document.getElementById('radar-time');
    const slider = document.getElementById('radar-slider');

    radarAnimationTimer = setInterval(() => {
        if (radarLayers.length === 0) return;
        showRadarFrame(radarTimeIndex, currentRadarFrames, timeLabel, slider);
        radarTimeIndex = (radarTimeIndex + 1) % radarLayers.length;
    }, 1000);
}

function updatePlayButtonIcon() {
    const btn = document.getElementById('radar-play-btn');
    if (!btn) return;

    if (isRadarPlaying) {
        btn.innerHTML = '<i data-lucide="pause"></i>';
        btn.title = "Animation pausieren";
    } else {
        btn.innerHTML = '<i data-lucide="play"></i>';
        btn.title = "Animation starten";
    }
    if (window.lucide) window.lucide.createIcons();
}

async function updateRadarLayer() {
    try {
        console.log("Radar Update gestartet...");

        // Reset Map State
        if (radarAnimationTimer) clearInterval(radarAnimationTimer);
        radarLayers.forEach(l => {
            if (map.hasLayer(l)) map.removeLayer(l);
        });
        radarLayers = [];

        const layerType = document.getElementById('layer-select').value;
        const timeLabel = document.getElementById('radar-time');
        const radarSlider = document.getElementById('radar-slider');

        // Mode 1: Hybrid Radar (RainViewer + OWM)
        if (layerType === 'radar') {
            const playBtn = document.getElementById('radar-play-btn');
            if (playBtn) playBtn.style.display = 'flex';

            radarSlider.disabled = false;
            radarSlider.style.opacity = "1";

            const response = await fetch('https://api.rainviewer.com/public/weather-maps.json');
            const data = await response.json();

            // Kombiniere Vergangenheit und Nowcast (Zukunft)
            const pastFrames = data.radar.past || [];
            const futureFrames = data.radar.nowcast || [];
            let frames = [...pastFrames, ...futureFrames];

            // OWM Integration: Removed as per user request (empty map)
            // if (owmApiKey) { ... }

            if (frames.length === 0) {
                console.warn("Keine Radardaten gefunden.");
                return;
            }

            currentRadarFrames = frames; // FIX: Update global frames for playback control

            // Neue Frames laden
            // RainViewer Standard (Free API liefert Kacheln bis Zoom 7 -> maxNativeZoom: 7 skaliert bei tieferem Zoom hoch)
            frames.forEach((frame, idx) => {
                const layer = L.tileLayer(`${data.host}${frame.path}/256/{z}/{x}/{y}/1/1_1.png`, {
                    opacity: 0,
                    zIndex: 10 + idx,
                    maxNativeZoom: 7,
                    maxZoom: 19
                });

                radarLayers.push(layer);
                layer.addTo(map);
            });

            if (radarSlider) {
                radarSlider.max = frames.length - 1;
                radarSlider.value = frames.length - 1;

                // Manual scrubbing
                radarSlider.oninput = (e) => {
                    const idx = parseInt(e.target.value);
                    showRadarFrame(idx, frames, timeLabel, radarSlider);
                    radarTimeIndex = idx; // Update loop index
                };
            }

            radarTimeIndex = frames.length - 1;
            updateLegend('radar');
            showRadarFrame(radarTimeIndex, frames, timeLabel, radarSlider);

            // Start Animation Loop
            radarAnimationTimer = setInterval(() => {
                if (radarLayers.length === 0) return;

                radarTimeIndex = (radarTimeIndex + 1) % radarLayers.length;
                showRadarFrame(radarTimeIndex, frames, timeLabel, radarSlider);
            }, 1000);

        } else {
            // Mode 2: Static Layers (Open-Meteo Grid Overlay or OWM if API key is provided)
            const playBtn = document.getElementById('radar-play-btn');
            if (playBtn) playBtn.style.display = 'none';
            stopRadarAnimation();

            // Disable slider for static layers
            radarSlider.disabled = true;
            radarSlider.style.opacity = "0.5";

            if (!owmApiKey) {
                timeLabel.textContent = "Lädt (Open-Meteo)...";
                timeLabel.style.color = "var(--text-primary)";
                await renderOpenMeteoOverlay(layerType);
                timeLabel.textContent = "Aktuell (Open-Meteo)";
                updateLegend(layerType, true);
                return;
            }

            timeLabel.textContent = "Aktuell (OWM)";
            timeLabel.style.color = "var(--text-primary)";

            // Show static OWM layer
            const layerName = layerType; // temp_new, wind_new, pressure_new
            const layer = L.tileLayer(`https://tile.openweathermap.org/map/${layerName}/{z}/{x}/{y}.png?appid=${owmApiKey}`, {
                opacity: 0.8,
                zIndex: 10,
                tileSize: 256
            });

            radarLayers.push(layer);
            layer.addTo(map);

            // Update Legend
            updateLegend(layerType, false);
        }

    } catch (error) {
        console.error("Radar Fehler:", error);
    }
}

function getOpenMeteoColor(layerType, value) {
    // Interpolate RGB along color stops for smooth heatmap & badge borders
    const scales = {
        temp_new: [
            { v: -20, c: [159, 85, 172] },
            { v: 0, c: [56, 189, 248] },
            { v: 15, c: [147, 226, 213] },
            { v: 25, c: [251, 191, 36] },
            { v: 40, c: [239, 68, 68] }
        ],
        wind_new: [
            { v: 0, c: [34, 197, 94] },
            { v: 25, c: [251, 191, 36] },
            { v: 50, c: [239, 68, 68] },
            { v: 80, c: [157, 70, 209] }
        ],
        pressure_new: [
            { v: 960, c: [56, 189, 248] },
            { v: 1000, c: [34, 197, 94] },
            { v: 1020, c: [251, 191, 36] },
            { v: 1050, c: [239, 68, 68] }
        ]
    };

    const stops = scales[layerType] || scales.temp_new;
    if (value <= stops[0].v) return stops[0].c;
    if (value >= stops[stops.length - 1].v) return stops[stops.length - 1].c;

    for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i];
        const b = stops[i + 1];
        if (value >= a.v && value <= b.v) {
            const t = (value - a.v) / (b.v - a.v);
            return [
                Math.round(a.c[0] + t * (b.c[0] - a.c[0])),
                Math.round(a.c[1] + t * (b.c[1] - a.c[1])),
                Math.round(a.c[2] + t * (b.c[2] - a.c[2]))
            ];
        }
    }
    return stops[0].c;
}

function drawContourLines(ctx, grid, gw, gh, outW, outH, layerType) {
    let minVal = Infinity;
    let maxVal = -Infinity;
    for (let y = 0; y < gh; y++) {
        for (let x = 0; x < gw; x++) {
            const v = grid[y * gw + x];
            if (v < minVal) minVal = v;
            if (v > maxVal) maxVal = v;
        }
    }

    const range = maxVal - minVal;
    if (range < 0.2) return;

    // Choose clean meteorological step & label formatting per layer
    let step = 2;
    let formatLabel = (v) => `${Math.round(v)}`;
    if (layerType === 'temp_new') {
        if (range < 6) step = 1;
        else if (range > 24) step = 4;
        else step = 2;
        formatLabel = (v) => `${Math.round(v)}°`;
    } else if (layerType === 'wind_new') {
        if (range < 8) step = 2;
        else if (range > 35) step = 10;
        else step = 5;
        formatLabel = (v) => `${Math.round(v)}`;
    } else {
        // pressure_new
        if (range < 5) step = 1;
        else if (range > 24) step = 4;
        else step = 2;
        formatLabel = (v) => `${Math.round(v)}`;
    }

    const startLevel = Math.ceil(minVal / step) * step;
    const endLevel = Math.floor(maxVal / step) * step;
    const sx = outW / (gw - 1);
    const sy = outH / (gh - 1);

    const interp = (v1, v2, level) => {
        if (Math.abs(v2 - v1) < 1e-6) return 0.5;
        return Math.max(0, Math.min(1, (level - v1) / (v2 - v1)));
    };

    const placedLabels = [];

    for (let level = startLevel; level <= endLevel + 1e-6; level += step) {
        const isMajor = Math.round(level) % (step * 2) === 0 || Math.round(level) % 10 === 0;
        const segments = [];

        for (let y = 0; y < gh - 1; y++) {
            for (let x = 0; x < gw - 1; x++) {
                const tl = grid[y * gw + x];
                const tr = grid[y * gw + x + 1];
                const br = grid[(y + 1) * gw + x + 1];
                const bl = grid[(y + 1) * gw + x];

                const mask =
                    (tl >= level ? 8 : 0) |
                    (tr >= level ? 4 : 0) |
                    (br >= level ? 2 : 0) |
                    (bl >= level ? 1 : 0);

                if (mask === 0 || mask === 15) continue;

                const top = [(x + interp(tl, tr, level)) * sx, y * sy];
                const right = [(x + 1) * sx, (y + interp(tr, br, level)) * sy];
                const bottom = [(x + interp(bl, br, level)) * sx, (y + 1) * sy];
                const left = [x * sx, (y + interp(tl, bl, level)) * sy];

                switch (mask) {
                    case 1: case 14: segments.push([left, bottom]); break;
                    case 2: case 13: segments.push([bottom, right]); break;
                    case 3: case 12: segments.push([left, right]); break;
                    case 4: case 11: segments.push([top, right]); break;
                    case 5: segments.push([left, top], [bottom, right]); break;
                    case 6: case 9: segments.push([top, bottom]); break;
                    case 7: case 8: segments.push([left, top]); break;
                    case 10: segments.push([left, bottom], [top, right]); break;
                }
            }
        }

        if (segments.length === 0) continue;

        // Dark halo for contrast on bright map regions
        ctx.save();
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < segments.length; i++) {
            const [p1, p2] = segments[i];
            ctx.moveTo(p1[0], p1[1]);
            ctx.lineTo(p2[0], p2[1]);
        }
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.lineWidth = isMajor ? 3.8 : 2.6;
        ctx.stroke();

        // Crisp foreground isobar line
        ctx.strokeStyle = isMajor ? '#ffffff' : 'rgba(226, 232, 240, 0.92)';
        ctx.lineWidth = isMajor ? 2.0 : 1.25;
        ctx.stroke();
        ctx.restore();

        // Pick a well-spaced segment away from borders for the hPa label
        const candidates = segments.filter(([p1, p2]) => {
            const mx = (p1[0] + p2[0]) * 0.5;
            const my = (p1[1] + p2[1]) * 0.5;
            return mx > 45 && mx < outW - 45 && my > 25 && my < outH - 25;
        });

        if (candidates.length > 0) {
            const chosen = candidates[Math.floor(candidates.length * 0.5)];
            const lx = (chosen[0][0] + chosen[1][0]) * 0.5;
            const ly = (chosen[0][1] + chosen[1][1]) * 0.5;

            const tooClose = placedLabels.some(p => Math.hypot(p.x - lx, p.y - ly) < 65);
            if (!tooClose) {
                placedLabels.push({ x: lx, y: ly });
                const text = formatLabel(level);
                ctx.save();
                ctx.font = 'bold 11px Inter, system-ui, sans-serif';
                const tw = ctx.measureText(text).width;
                const pw = tw + 10;
                const ph = 16;
                ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
                ctx.strokeStyle = isMajor ? '#ffffff' : 'rgba(148, 163, 184, 0.8)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.roundRect(lx - pw / 2, ly - ph / 2, pw, ph, 4);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#f8fafc';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(text, lx, ly + 0.5);
                ctx.restore();
            }
        }
    }
}

async function renderOpenMeteoOverlay(layerType) {
    if (!map) return;
    const bounds = map.getBounds();
    const south = bounds.getSouth();
    const north = bounds.getNorth();
    const west = bounds.getWest();
    const east = bounds.getEast();

    const gridSize = 5;
    const padLat = (north - south) * 0.12;
    const padLon = (east - west) * 0.12;
    const minLat = south + padLat;
    const maxLat = north - padLat;
    const minLon = west + padLon;
    const maxLon = east - padLon;

    const lats = [];
    const lons = [];
    for (let r = 0; r < gridSize; r++) {
        const lat = minLat + (r / (gridSize - 1)) * (maxLat - minLat);
        for (let c = 0; c < gridSize; c++) {
            const lon = minLon + (c / (gridSize - 1)) * (maxLon - minLon);
            lats.push(lat.toFixed(4));
            lons.push(lon.toFixed(4));
        }
    }

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats.join(',')}&longitude=${lons.join(',')}&current=temperature_2m,wind_speed_10m,wind_direction_10m,pressure_msl`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const data = await res.json();
    const points = (Array.isArray(data) ? data : [data]).map((item, idx) => {
        const cur = item.current || {};
        let value = 0;
        if (layerType === 'temp_new') value = cur.temperature_2m;
        else if (layerType === 'wind_new') value = cur.wind_speed_10m;
        else if (layerType === 'pressure_new') value = cur.pressure_msl;
        return {
            lat: parseFloat(lats[idx]),
            lon: parseFloat(lons[idx]),
            value,
            windDir: cur.wind_direction_10m || 0,
            temp: cur.temperature_2m,
            wind: cur.wind_speed_10m,
            pressure: cur.pressure_msl
        };
    }).filter(p => typeof p.value === 'number' && !Number.isNaN(p.value));

    if (points.length === 0) return;

    const group = L.layerGroup();

    // 1. Smooth IDW scalar grid & heatmap canvas over the visible bounds
    const width = 120;
    const height = 80;
    const heatCanvas = document.createElement('canvas');
    heatCanvas.width = width;
    heatCanvas.height = height;
    const heatCtx = heatCanvas.getContext('2d');
    const imgData = heatCtx.createImageData(width, height);
    const scalarGrid = new Float32Array(width * height);
    const heatAlpha = 68;

    for (let y = 0; y < height; y++) {
        const lat = north - (y / (height - 1)) * (north - south);
        for (let x = 0; x < width; x++) {
            const lon = west + (x / (width - 1)) * (east - west);
            let num = 0;
            let den = 0;
            for (let i = 0; i < points.length; i++) {
                const dLat = lat - points[i].lat;
                const dLon = lon - points[i].lon;
                const distSq = dLat * dLat + dLon * dLon;
                if (distSq < 1e-8) {
                    num = points[i].value;
                    den = 1;
                    break;
                }
                const w = 1 / distSq;
                num += w * points[i].value;
                den += w;
            }
            const val = num / den;
            scalarGrid[y * width + x] = val;
            const [r, g, b] = getOpenMeteoColor(layerType, val);
            const pIdx = (y * width + x) * 4;
            imgData.data[pIdx] = r;
            imgData.data[pIdx + 1] = g;
            imgData.data[pIdx + 2] = b;
            imgData.data[pIdx + 3] = heatAlpha;
        }
    }
    heatCtx.putImageData(imgData, 0, 0);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = 720;
    outCanvas.height = 480;
    const outCtx = outCanvas.getContext('2d');
    outCtx.drawImage(heatCanvas, 0, 0, outCanvas.width, outCanvas.height);
    drawContourLines(outCtx, scalarGrid, width, height, outCanvas.width, outCanvas.height, layerType);

    const imageOverlay = L.imageOverlay(outCanvas.toDataURL(), bounds, {
        opacity: 0.9,
        zIndex: 10
    });
    group.addLayer(imageOverlay);

    // 2. Subtle hoverable grid points (plus wind direction arrows for wind_new)
    points.forEach(pt => {
        const tooltipText = `Temp: ${pt.temp}°C<br>Wind: ${pt.wind} km/h<br>Druck: ${pt.pressure} hPa`;

        if (layerType === 'wind_new') {
            const arrowRot = Math.round((pt.windDir + 180) % 360);
            const icon = L.divIcon({
                className: 'om-grid-marker',
                html: `<div class="om-grid-badge" style="padding: 2px 5px;"><span class="om-wind-arrow" style="transform: rotate(${arrowRot}deg);">↑</span></div>`,
                iconSize: [0, 0]
            });
            const arrowMarker = L.marker([pt.lat, pt.lon], { icon, zIndexOffset: 200 });
            arrowMarker.bindTooltip(tooltipText, { direction: 'top', offset: [0, -8] });
            group.addLayer(arrowMarker);
            return;
        }

        const dot = L.circleMarker([pt.lat, pt.lon], {
            radius: 3.5,
            fillColor: '#ffffff',
            color: '#0f172a',
            weight: 1.5,
            fillOpacity: 0.85
        });
        dot.bindTooltip(tooltipText, { direction: 'top', offset: [0, -6] });
        group.addLayer(dot);
    });

    radarLayers.push(group);
    group.addTo(map);
}

function updateLegend(layerType, isOpenMeteo = false) {
    const legend = document.getElementById('map-legend');
    const gradient = legend.querySelector('.legend-gradient');
    const title = document.getElementById('legend-title');
    const min = document.getElementById('legend-min');
    const max = document.getElementById('legend-max');

    // Reset classes
    legend.className = 'map-legend'; // Removes hidden and specific layer classes
    gradient.className = 'legend-gradient';

    if (layerType === 'radar') {
        legend.classList.add('radar');
        gradient.style.background = 'linear-gradient(to right, rgba(0,0,0,0), #8be5fe, #0096fa, #7216f4, #f41662)';
        title.style.display = 'none';
        min.textContent = "0 mm/h";
        max.textContent = ">10 mm/h";
    } else if (layerType === 'temp_new') {
        gradient.style.background = isOpenMeteo
            ? 'linear-gradient(to right, #9F55AC, #38BDF8, #93E2D5, #FBBF24, #EF4444)'
            : 'linear-gradient(to right, #9F55AC, #6282EA, #93E2D5, #E6DC3F, #E03535)';
        title.style.display = 'none';
        min.textContent = isOpenMeteo ? "-20°C" : "-40°C";
        max.textContent = "+40°C";
    } else if (layerType === 'wind_new') {
        gradient.style.background = isOpenMeteo
            ? 'linear-gradient(to right, #22C55E, #FBBF24, #EF4444, #9D46D1)'
            : 'linear-gradient(to right, rgba(255,255,255,0), #93E2D5, #0073FF, #6D3D91)';
        title.style.display = 'none';
        min.textContent = isOpenMeteo ? "0 km/h" : "0 m/s";
        max.textContent = isOpenMeteo ? "80+ km/h" : ">60 m/s";
    } else if (layerType === 'pressure_new') {
        gradient.style.background = isOpenMeteo
            ? 'linear-gradient(to right, #38BDF8, #22C55E, #FBBF24, #EF4444)'
            : 'linear-gradient(to right, #0073FF, #00AAFF, #8DE7C0, #F1F076, #E66646)';
        title.style.display = 'none';
        min.textContent = isOpenMeteo ? "960 hPa" : "940 hPa";
        max.textContent = isOpenMeteo ? "1050 hPa" : "1080 hPa";
    } else {
        legend.classList.add('hidden');
    }
}

function showRadarFrame(idx, frames, timeLabel, slider) {
    if (!radarLayers[idx]) return;

    // Hide all
    radarLayers.forEach(l => l.setOpacity(0));

    // Show selected
    radarLayers[idx].setOpacity(0.8);

    // Update Slider
    if (slider) slider.value = idx;

    // Update Label
    if (timeLabel && frames[idx]) {
        const date = new Date(frames[idx].time * 1000);
        const now = Math.floor(Date.now() / 1000);
        // If explicitly future (RainViewer Nowcast if available, otherwise just past)
        const isFuture = frames[idx].time > now;

        let timeStr = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

        if (isFuture) {
            timeStr += " (Prognose)";
            timeLabel.style.color = "#fbbf24";
        } else {
            timeLabel.style.color = "var(--accent-blue)";
        }
        timeLabel.textContent = timeStr;
    }
}

function updateMap() {
    if (map) {
        map.setView([currentLat, currentLon], 7);
        marker.setLatLng([currentLat, currentLon]);
        updateRadarLayer();
    }
}
