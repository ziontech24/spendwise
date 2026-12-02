import { apiRequest } from "./api";

// Retrieve all expense records
export async function getExpenses() {
  return apiRequest("/expenses/");
}

// Retrieve one expense record
export async function getExpenseById(expenseId) {
  return apiRequest(`/expenses/${expenseId}`);
}

// Create a new expense record
export async function createExpense(expenseData) {
  return apiRequest("/expenses/", {
    method: "POST",
    body: JSON.stringify(expenseData),
  });
}

// Update an existing expense record
export async function updateExpense(expenseId, expenseData) {
  return apiRequest(`/expenses/${expenseId}`, {
    method: "PUT",
    body: JSON.stringify(expenseData),
  });
}

// Delete an expense record
export async function deleteExpense(expenseId) {
  return apiRequest(`/expenses/${expenseId}`, {
    method: "DELETE",
  });
}