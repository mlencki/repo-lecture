let next = 1;

export const orders = {
    // An order is a copy of the cart at this moment, with a number and a total.
    async create(cart) {
        const total = cart.items.reduce((sum, item) => sum + item.price * item.count, 0);
        return { id: next++, userId: cart.userId, items: [...cart.items], total, paid: false };
    },
};
