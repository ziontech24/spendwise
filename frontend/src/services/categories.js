import { apiRequest } from "./api";

// Retrieve all shared and personal categories
export async function getCategories() {
  return apiRequest("/categories/");
}

// Create a new category
export async function createCategory(categoryData) {
  return apiRequest("/categories/", {
    method: "POST",
    body: JSON.stringify(categoryData),
  });
}

// Update an existing category
export async function updateCategory(categoryId, categoryData) {
  return apiRequest(`/categories/${categoryId}`, {
    method: "PUT",
    body: JSON.stringify(categoryData),
  });
}

// Delete an existing category
export async function deleteCategory(categoryId) {
  return apiRequest(`/categories/${categoryId}`, {
    method: "DELETE",
  });
}