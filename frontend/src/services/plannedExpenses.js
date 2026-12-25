import { apiRequest } from "./api";

// Retrieve all planned expenses
export async function getPlannedExpenses() {
  return apiRequest("/planned-expenses/");
}

// Retrieve one planned expense
export async function getPlannedExpenseById(expenseId) {
  return apiRequest(`/planned-expenses/${expenseId}`);
}

// Create a planned expense
export async function createPlannedExpense(expenseData) {
  return apiRequest("/planned-expenses/", {
    method: "POST",
    body: JSON.stringify(expenseData),
  });
}

// Update a planned expense
export async function updatePlannedExpense(expenseId, expenseData) {
  return apiRequest(`/planned-expenses/${expenseId}`, {
    method: "PUT",
    body: JSON.stringify(expenseData),
  });
}

// Delete a planned expense
export async function deletePlannedExpense(expenseId) {
  return apiRequest(`/planned-expenses/${expenseId}`, {
    method: "DELETE",
  });
}
// Mark a planned expense as paid and create an actual expense
export async function markPlannedExpensePaid(expenseId) {
  return apiRequest(`/planned-expenses/${expenseId}/mark-paid`, {
    method: "POST",
  });
}