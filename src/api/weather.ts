import axios from "axios";
import { WeatherData } from "../types";
import { MOCK_WEATHER } from "../constants/mockData";
import { USE_MOCKS } from "../config";
import {
  generateAlerts,
  getWeatherInfo,
  getWindDirection,
} from "./weatherCodes";

const delay = (ms = 500) => new Promise<void>((res) => setTimeout(res, ms));

// The backend has no weather route; real mode queries Open-Meteo directly.
const DEFAULT_LAT = 0.3476;
const DEFAULT_LON = 32.5825;

const fetchWeather = async (
  lat = DEFAULT_LAT,
  lon = DEFAULT_LON,
): Promise<WeatherData> => {
  const { data } = await axios.get("https://api.open-meteo.com/v1/forecast", {
    timeout: 15000,
    params: {
      latitude: lat,
      longitude: lon,
      current:
        "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code",
      hourly: "temperature_2m,precipitation_probability,weather_code",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      forecast_days: 7,
      timezone: "auto",
    },
  });

  const c = data.current;
  const cInfo = getWeatherInfo(c.weather_code);
  const nowIdx = Math.max(
    0,
    (data.hourly.time as string[]).findIndex((t) => new Date(t) >= new Date()),
  );
  const hourly = (data.hourly.time as string[])
    .slice(nowIdx, nowIdx + 24)
    .map((time, i) => {
      const idx = nowIdx + i;
      const code = data.hourly.weather_code[idx];
      const info = getWeatherInfo(code);
      return {
        time,
        temp: Math.round(data.hourly.temperature_2m[idx]),
        condition: info.condition,
        icon: info.icon,
        precipitation: data.hourly.precipitation_probability[idx] ?? 0,
        weatherCode: code,
      };
    });
  const daily = (data.daily.time as string[]).map((date, i) => {
    const code = data.daily.weather_code[i];
    const info = getWeatherInfo(code);
    return {
      date,
      dayName: new Date(date).toLocaleDateString("en-US", { weekday: "short" }),
      tempMax: Math.round(data.daily.temperature_2m_max[i]),
      tempMin: Math.round(data.daily.temperature_2m_min[i]),
      condition: info.condition,
      icon: info.icon,
      precipitation: data.daily.precipitation_probability_max[i] ?? 0,
      weatherCode: code,
    };
  });

  return {
    location: "Current location",
    latitude: lat,
    longitude: lon,
    current: {
      temp: Math.round(c.temperature_2m),
      feelsLike: Math.round(c.apparent_temperature),
      humidity: c.relative_humidity_2m,
      windSpeed: Math.round(c.wind_speed_10m),
      windDir: getWindDirection(c.wind_direction_10m),
      condition: cInfo.condition,
      icon: cInfo.icon,
      weatherCode: c.weather_code,
    },
    hourly,
    daily,
    alerts: generateAlerts(hourly),
  };
};

export const weatherApi = {
  getWeather: async (lat?: number, lon?: number): Promise<WeatherData> => {
    if (USE_MOCKS) {
      await delay();
      return MOCK_WEATHER;
    }
    return fetchWeather(lat, lon);
  },
};
