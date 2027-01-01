import { carts } from '../carts.js';
import { payments } from '../payments.js';
import { orders } from './store.js';

export async function createOrder(req, res) {
    const cart = await carts.find(req.user.id);
    if (cart.items.length === 0) {
        return res.status(422).json({ error: 'Cart is empty' });
    }
    const order = await orders.create(cart);
    await payments.charge(order);
    res.status(201).json(order);
}
