import { Router } from 'express';
import { createOrder } from './orders/create.js';

// Every address the shop answers at, and the handler behind it.
export const routes = Router();
routes.post('/orders', createOrder);
