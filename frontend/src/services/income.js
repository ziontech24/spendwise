import { apiRequest } from "./api";

// Retrieve all income records
export async function getIncome() {
  return apiRequest("/income/");
}

// Retrieve one income record
export async function getIncomeById(incomeId) {
  return apiRequest(`/income/${incomeId}`);
}

// Create a new income record
export async function createIncome(incomeData) {
  return apiRequest("/income/", {
    method: "POST",
    body: JSON.stringify(incomeData),
  });
}

// Update an existing income record
export async function updateIncome(incomeId, incomeData) {
  return apiRequest(`/income/${incomeId}`, {
    method: "PUT",
    body: JSON.stringify(incomeData),
  });
}

// Delete an income record
export async function deleteIncome(incomeId) {
  return apiRequest(`/income/${incomeId}`, {
    method: "DELETE",
  });
}