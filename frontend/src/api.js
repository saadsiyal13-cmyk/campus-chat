import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api", // backend URL
});

// signup
export const signup = (userData) => API.post("/auth/signup", userData);

// login
export const login = (userData) => API.post("/auth/login", userData);
