const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export async function apiRequest(endpoint, options = {}) {
  // Get the logged-in user's token
  const token = localStorage.getItem("access_token");

  // Prepare request headers
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  // Automatically attach the authentication token
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  // Send request to the backend
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Handle responses without a body
  if (response.status === 204) {
    return null;
  }

  // Read the response
  const data = await response.json().catch(() => null);

  // Handle errors
  if (!response.ok) {
    const message =
      typeof data?.detail === "string"
        ? data.detail
        : "Something went wrong. Please try again.";

    throw new Error(message);
  }

  return data;
}