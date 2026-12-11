export function getSizeLabel(size) {
  return size === "none" ? "Regular" : size;
}

export function createCartLine(product, size, toppings, sugarLevel, quantity) {
  return {
    productId: product.id,
    title: product.title,
    image: product.image,
    sizeId: size.id,
    sizeLabel: getSizeLabel(size.size),
    unitPrice: size.price,
    toppings: toppings.map(({ topping, price }) => ({
      id: topping.id,
      name: topping.name,
      price,
    })),
    sugarLevel,
    quantity,
  };
}

export function getCartLineId({ sizeId, sugarLevel, toppings }) {
  return JSON.stringify([String(sizeId), sugarLevel, toppings.map(topping => String(topping.id)).sort()]);
}

function getLineCents({ unitPrice, toppings, quantity }) {
  const toppingCents = toppings.reduce((total, topping) => total + Math.round(Number(topping.price) * 100), 0);
  return (Math.round(Number(unitPrice) * 100) + toppingCents) * quantity;
}

export function getCartLineTotal(line) {
  return getLineCents(line) / 100;
}

export function getCartTotal(cart) {
  return cart.reduce((total, line) => total + getLineCents(line), 0) / 100;
}
