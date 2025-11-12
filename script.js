/* script.js - Weather Dashboard
   Replace the API_KEY with your OpenWeatherMap key below.
*/
const API_KEY = 'a25d8792202a60e3899306d94f421172'; // <<-- put your key here
const BASE = 'https://api.openweathermap.org/data/2.5';

document.addEventListener('DOMContentLoaded', () => {
  // DOM elements
  const loadFixedBtn = document.getElementById('load-fixed');
  const fixedResult = document.getElementById('fixed-result');
  const searchBtn = document.getElementById('search-btn');
  const cityInput = document.getElementById('city-input');
  const unitsSelect = document.getElementById('units-select');
  const currentWeather = document.getElementById('current-weather');
  const forecastDiv = document.getElementById('forecast');
  const testBtn = document.getElementById('test-btn');
  const testOutput = document.getElementById('test-output');

  // Version 1: fixed city
  loadFixedBtn.addEventListener('click', async () => {
    const city = 'New Delhi';
    fixedResult.innerHTML = 'Loading...';
    try {
      const cw = await fetchCurrentWeather(city, 'metric');
      fixedResult.innerHTML = renderCurrentWeather(cw, 'metric');
    } catch (err) {
      fixedResult.innerHTML = `<div class="desc">Error: ${err.message}</div>`;
    }
  });

  // Version 2: search + 5-day
  searchBtn.addEventListener('click', async () => {
    const city = cityInput.value.trim();
    if (!city) return;
    const units = unitsSelect.value;
    currentWeather.innerHTML = 'Loading...';
    forecastDiv.innerHTML = '';
    try {
      const [cw, fc] = await Promise.all([
        fetchCurrentWeather(city, units),
        fetchForecast(city, units)
      ]);
      currentWeather.innerHTML = renderCurrentWeather(cw, units);
      const daily = aggregateToDaily(fc);
      forecastDiv.innerHTML = daily.map(d => renderForecastItem(d, units)).join('');
    } catch (err) {
      currentWeather.innerHTML = `<div class="desc">Error: ${err.message}</div>`;
    }
  });

  // Run tests
  testBtn.addEventListener('click', () => {
    console.clear();
    const results = runTests();
    testOutput.textContent = results;
  });
});

/* --- API functions --- */
async function fetchCurrentWeather(city, units='metric') {
  const url = `${BASE}/weather?q=${encodeURIComponent(city)}&units=${units}&appid=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.json().catch(()=>({message:res.statusText}));
    throw new Error(body.message || `API error ${res.status}`);
  }
  return res.json();
}

async function fetchForecast(city, units='metric') {
  const url = `${BASE}/forecast?q=${encodeURIComponent(city)}&units=${units}&appid=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.json().catch(()=>({message:res.statusText}));
    throw new Error(body.message || `API error ${res.status}`);
  }
  return res.json();
}

/* --- Rendering helpers --- */
function renderCurrentWeather(data, units='metric') {
  const name = `${data.name}, ${data.sys?.country || ''}`;
  const icon = data.weather?.[0]?.icon;
  const desc = data.weather?.[0]?.description || '';
  const temp = Math.round(data.main?.temp);
  const feels = Math.round(data.main?.feels_like);
  const humidity = data.main?.humidity;
  const wind = data.wind?.speed;
  const unitLabel = units === 'imperial' ? '°F' : '°C';

  return `
    <div class="weather-card">
      <div>
        ${icon ? `<img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="${desc}">` : ''}
      </div>
      <div class="weather-info">
        <div><strong>${name}</strong></div>
        <div class="temp">${temp}${unitLabel}</div>
        <div class="desc">${capitalize(desc)} — feels like ${feels}${unitLabel}, humidity ${humidity}%, wind ${wind} m/s</div>
      </div>
    </div>
  `;
}

function renderForecastItem(dayObj, units) {
  const tempUnit = units === 'imperial' ? '°F' : '°C';
  return `
    <div class="forecast-item">
      <div><strong>${formatDateShort(dayObj.dateISO)}</strong></div>
      ${dayObj.icon ? `<img src="https://openweathermap.org/img/wn/${dayObj.icon}.png" alt="">` : ''}
      <div style="margin-top:6px">${Math.round(dayObj.temp)}${tempUnit}</div>
      <div class="desc">${capitalize(dayObj.desc)}</div>
    </div>
  `;
}

/* --- Data processing --- */
function aggregateToDaily(forecastJson) {
  const map = {};
  forecastJson.list.forEach(item => {
    const date = item.dt_txt.split(' ')[0];
    if (!map[date]) map[date] = [];
    map[date].push(item);
  });
  const days = Object.keys(map).map(date => {
    const dayItems = map[date];
    let chosen = dayItems.find(it => it.dt_txt.includes('12:00:00'));
    if (!chosen) chosen = dayItems[Math.floor(dayItems.length / 2)];
    const temps = dayItems.map(it => it.main.temp);
    const avg = temps.reduce((a,b)=> a+b,0) / temps.length;
    return {
      dateISO: date,
      temp: avg,
      min: Math.min(...temps),
      max: Math.max(...temps),
      icon: chosen.weather?.[0]?.icon,
      desc: chosen.weather?.[0]?.description
    };
  });
  return days.slice(0, 5);
}

/* --- Utility functions --- */
function cToF(c){ return (c * 9/5) + 32; }
function fToC(f){ return (f - 32) * 5/9; }

function capitalize(s=''){ return s.split(' ').map(p=> p.charAt(0).toUpperCase()+p.slice(1)).join(' '); }
function formatDateShort(iso){ 
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {weekday:'short', day:'numeric', month:'short'});
}

/* --- Simple tests --- */
function runTests(){
  const logs = [];
  const gotF = Math.round(cToF(0));
  logs.push(`cToF(0) => ${gotF} (expected 32) -> ${gotF===32 ? 'PASS' : 'FAIL'}`);
  const gotC = Math.round(fToC(212));
  logs.push(`fToC(212) => ${gotC} (expected 100) -> ${gotC===100 ? 'PASS' : 'FAIL'}`);

  const mockForecast = {
    list: [
      { dt_txt:'2025-11-12 00:00:00', main:{temp:10}, weather:[{icon:'01d',description:'clear sky'}] },
      { dt_txt:'2025-11-12 12:00:00', main:{temp:14}, weather:[{icon:'02d',description:'few clouds'}] },
      { dt_txt:'2025-11-13 12:00:00', main:{temp:16}, weather:[{icon:'03d',description:'scattered clouds'}] },
    ]
  };
  const daily = aggregateToDaily(mockForecast);
  logs.push(`aggregateToDaily mock => ${daily.length} day(s) (expected 2)`);
  logs.push(`daily[0].temp approx => ${Math.round(daily[0].temp)} (expected ~12)`);

  logs.push('To test API calls, ensure API_KEY is set and open console: fetchCurrentWeather("London").then(console.log).catch(console.error);');

  const out = logs.join('\n');
  console.log(out);
  return out;
}

/* expose helpers for console tests */
if (typeof window !== 'undefined') {
  window.__weatherUtils = { cToF, fToC, aggregateToDaily, fetchCurrentWeather, fetchForecast, formatDateShort };
}
