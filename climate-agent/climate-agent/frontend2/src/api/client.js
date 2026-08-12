import axios from "axios";

const api = axios.create({ baseURL: "http://localhost:8000" });

export const getWeather   = (days = 30) => api.get(`/api/weather?days=${days}`);
export const getHeatmap   = ()          => api.get("/api/heatmap");
export const getSafeZones = ()          => api.get("/api/safe-zones");
export const getFlooded   = ()          => api.get("/api/flooded-areas");
export const postFloodPred = (data)     => api.post("/api/flood-prediction", data);
export const postRiskScore = (data)     => api.post("/api/risk-score", data);
export const postClimate   = (data)     => api.post("/api/climate-analysis", data);
