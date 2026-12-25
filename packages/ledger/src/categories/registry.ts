import { billCategories } from "./billCategories";
import type { CategoryDefinition } from "./contract";
import { expenseCategories } from "./expenseCategories";

/** To add a category, add its ID in @listbud/domain, one object here and its name in both languages. */
export const builtInCategories: readonly CategoryDefinition[] = [...billCategories, ...expenseCategories];
