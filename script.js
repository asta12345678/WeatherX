
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");

const cityName = document.getElementById("cityName");
const temperature = document.getElementById("temperature");
const description = document.getElementById("description");
const humidity = document.getElementById("humidity");
const wind = document.getElementById("wind");
const feelsLike = document.getElementById("feelsLike");
const weatherIcon = document.getElementById("weatherIcon");
const dateElement = document.getElementById("date");
const forecast = document.getElementById("forecast");
const status = document.getElementById("status");

// Weather condition mapping
function getWeatherInfo(code) {
    if (code === 0) return ["Clear Sky", "☀️", "sunny"];
    if (code <= 2) return ["Partly Cloudy", "🌤️", "cloudy"];
    if (code === 3) return ["Cloudy", "☁️", "cloudy"];
    if (code <= 48) return ["Foggy", "🌫️", "cloudy"];
    if (code <= 57) return ["Drizzle", "🌦️", "rainy"];
    if (code <= 67) return ["Rainy", "🌧️", "rainy"];
    if (code <= 77) return ["Snowy", "❄️", "snowy"];
    if (code <= 82) return ["Rain Showers", "🌦️", "rainy"];
    if (code <= 86) return ["Snow Showers", "🌨️", "snowy"];
    return ["Thunderstorm", "⛈️", "rainy"];
}

// Fetch live weather
async function getWeather(lat, lon, locationName) {
    status.textContent = "Loading live weather...";

    try {
        const url =
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Weather data unavailable");
        }

        const data = await response.json();
        const current = data.current;

        // Update current weather
        cityName.textContent = locationName;
        temperature.textContent =
            `${Math.round(current.temperature_2m)}°C`;

        humidity.textContent = current.relative_humidity_2m;
        wind.textContent = `${current.wind_speed_10m} km/h`;
        feelsLike.textContent =
            `${Math.round(current.apparent_temperature)}°C`;

        const info = getWeatherInfo(current.weather_code);

        description.textContent = info[0];
        weatherIcon.textContent = info[1];

        // Change animated background
       const background = document.getElementById("weatherBackground");

background.dataset.weather =
    current.is_day === 0 ? "night" : info[2];

        dateElement.textContent =
            new Date().toLocaleDateString("en-US", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            });

        // Display five-day forecast
        forecast.innerHTML = "";

        data.daily.time.forEach((day, index) => {
            const forecastInfo =
                getWeatherInfo(data.daily.weather_code[index]);

            const dayName = new Date(day + "T12:00:00")
                .toLocaleDateString("en-US", {
                    weekday: "short"
                });

            const card = document.createElement("div");
            card.className = "forecast-day";

            card.innerHTML = `
                <p>${dayName}</p>
                <div class="icon">${forecastInfo[1]}</div>
                <p>${forecastInfo[0]}</p>
                <h3>${Math.round(data.daily.temperature_2m_max[index])}°</h3>
                <p>${Math.round(data.daily.temperature_2m_min[index])}°</p>
            `;

            forecast.appendChild(card);
        });

        status.textContent = "";

    } catch (error) {
        status.textContent =
            "Unable to get weather. Please try again.";
        console.error(error);
    }
}

// Search city using geocoding API
async function searchCity() {
    const city = cityInput.value.trim();

    if (!city) {
        status.textContent = "Please enter a city name.";
        return;
    }

    status.textContent = "Searching city...";

    try {
        const url =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

        const response = await fetch(url);
        const data = await response.json();

        if (!data.results || data.results.length === 0) {
            throw new Error("City not found");
        }

        const place = data.results[0];

        const fullName = [
            place.name,
            place.admin1,
            place.country
        ].filter(Boolean).join(", ");

        getWeather(
            place.latitude,
            place.longitude,
            fullName
        );

    } catch (error) {
        status.textContent =
            "City not found. Please try another city.";
    }
}

// Detect current location
function getCurrentLocation() {
    if (!navigator.geolocation) {
        status.textContent =
            "Your browser does not support location detection.";
        return;
    }

    status.textContent = "Detecting your location...";

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            try {
                const url =
                    `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lon}&language=en&format=json`;

                const response = await fetch(url);
                const data = await response.json();

                const place = data.results?.[0];

                const name = place
                    ? [place.name, place.admin1, place.country]
                        .filter(Boolean).join(", ")
                    : "Your Current Location";

                getWeather(lat, lon, name);

            } catch {
                getWeather(lat, lon, "Your Current Location");
            }
        },

        () => {
            status.textContent =
                "Location permission denied. Search for a city instead.";
        }
    );
}

// Button events
searchBtn.addEventListener("click", searchCity);

cityInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        searchCity();
    }
});

locationBtn.addEventListener("click", getCurrentLocation);

// Automatically detect location on opening
window.addEventListener("load", getCurrentLocation);
