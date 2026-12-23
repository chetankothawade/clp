import categoryRules from "./category.rules.js";
import productRules from "./product.rules.js";

export const validationRegistry = {
  category: categoryRules,
  product: productRules,
};
