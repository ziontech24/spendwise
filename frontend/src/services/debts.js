import { apiRequest } from "./api";

// Get all debts
export async function getDebts() {
  return apiRequest("/debts/");
}

// Get one debt
export async function getDebtById(debtId) {
  return apiRequest(`/debts/${debtId}`);
}

// Create a debt
export async function createDebt(debtData) {
  return apiRequest("/debts/", {
    method: "POST",
    body: JSON.stringify(debtData),
  });
}

// Update a debt
export async function updateDebt(debtId, debtData) {
  return apiRequest(`/debts/${debtId}`, {
    method: "PUT",
    body: JSON.stringify(debtData),
  });
}

// Delete a debt
export async function deleteDebt(debtId) {
  return apiRequest(`/debts/${debtId}`, {
    method: "DELETE",
  });
}

// Get repayments for a debt
export async function getDebtRepayments(debtId) {
  return apiRequest(`/debts/${debtId}/repayments/`);
}

// Record a repayment
export async function createRepayment(debtId, repaymentData) {
  return apiRequest(`/debts/${debtId}/repayments/`, {
    method: "POST",
    body: JSON.stringify(repaymentData),
  });
}

// Update a repayment
export async function updateRepayment(repaymentId, repaymentData) {
  return apiRequest(`/repayments/${repaymentId}`, {
    method: "PUT",
    body: JSON.stringify(repaymentData),
  });
}

// Delete a repayment
export async function deleteRepayment(repaymentId) {
  return apiRequest(`/repayments/${repaymentId}`, {
    method: "DELETE",
  });
}
// Get repayment summary for a date range
export async function getRepaymentSummary(startDate, endDate) {
  return apiRequest(
    `/repayments/summary?start_date=${startDate}&end_date=${endDate}`
  );
}