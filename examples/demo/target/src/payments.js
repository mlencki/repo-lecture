export const payments = {
    // Stands in for a payment provider: it marks the order as paid.
    async charge(order) {
        order.paid = true;
        return order;
    },
};
