const saved = new Map();

export const carts = {
    // The cart of a user; an empty one when the user has put nothing in yet.
    async find(userId) {
        return saved.get(userId) ?? { userId, items: [] };
    },
};
