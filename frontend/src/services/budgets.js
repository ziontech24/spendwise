import { apiRequest } from "./api";

// Retrieve all budgets
export async function getBudgets() {
  return apiRequest("/budgets/");
}

// Retrieve one budget
export async function getBudgetById(budgetId) {
  return apiRequest(`/budgets/${budgetId}`);
}

// Create a budget
export async function createBudget(budgetData) {
  return apiRequest("/budgets/", {
    method: "POST",
    body: JSON.stringify(budgetData),
  });
}

// Update a budget
export async function updateBudget(budgetId, budgetData) {
  return apiRequest(`/budgets/${budgetId}`, {
    method: "PUT",
    body: JSON.stringify(budgetData),
  });
}

// Delete a budget
export async function deleteBudget(budgetId) {
  return apiRequest(`/budgets/${budgetId}`, {
    method: "DELETE",
  });
}