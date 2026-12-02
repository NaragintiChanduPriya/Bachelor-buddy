import type { BudgetCategoryId } from '@/types/budget'

/**
 * Display labels for budget categories, for filters and forms. The API also returns a
 * `label` with every category, which is what lists and bars display.
 */
export const categoryLabels: Record<BudgetCategoryId, string> = {
  rent: 'Rent',
  food: 'Food',
  groceries: 'Groceries',
  shopping: 'Shopping',
  travel: 'Travel',
  bills: 'Bills',
  misc: 'Misc',
  savings: 'Savings',
}

export const categoryIds = Object.keys(categoryLabels) as BudgetCategoryId[]
