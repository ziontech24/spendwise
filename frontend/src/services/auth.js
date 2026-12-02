import { apiRequest } from "./api";

// Register a new user
export async function registerUser(userData) {
  return apiRequest("/users/register", {
    method: "POST",
    body: JSON.stringify(userData),
  });
}

// Login an existing user
export async function loginUser(credentials) {
  const data = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });

  // Save the JWT token
  localStorage.setItem("access_token", data.access_token);

  return data;
}

// Get the currently authenticated user's profile
export async function getCurrentUser() {
  return apiRequest("/users/me", {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("access_token")}`,
    },
  });
}

// Logout
export function logoutUser() {
  localStorage.removeItem("access_token");
}