import { expect } from 'chai';
import {
  addItem,
  getCartItemCount,
  getCartTotal,
  updateQuantity,
} from './cartUtils.js';

describe('cartUtils', () => {
  describe('addItem', () => {
    it('adds a new product with the default quantity of one', () => {
      const items = [];
      const product = { id: 'spider', name: 'Spider', price: 250 };

      expect(addItem(items, product)).to.deep.equal([
        { ...product, quantity: 1 },
      ]);
      expect(items).to.deep.equal([]);
    });

    it('adds the requested quantity and floors fractional amounts', () => {
      const product = { id: 'spider', name: 'Spider', price: 250 };

      expect(addItem([], product, 2.8)).to.deep.equal([
        { ...product, quantity: 2 },
      ]);
    });

    it('increases an existing product quantity without changing other items', () => {
      const items = [
        { id: 'spider', name: 'Spider', price: 250, quantity: 2 },
        { id: 'bear', name: 'Bear', price: 300, quantity: 1 },
      ];
      const product = { id: 'spider', price: 250 };

      expect(addItem(items, product, 3)).to.deep.equal([
        { id: 'spider', name: 'Spider', price: 250, quantity: 5 },
        { id: 'bear', name: 'Bear', price: 300, quantity: 1 },
      ]);
      expect(items[0].quantity).to.equal(2);
    });
  });

  describe('updateQuantity', () => {
    it('updates the matching item and leaves the input array unchanged', () => {
      const items = [
        { id: 'spider', price: 250, quantity: 1 },
        { id: 'bear', price: 300, quantity: 1 },
      ];

      expect(updateQuantity(items, 'spider', 4)).to.deep.equal([
        { id: 'spider', price: 250, quantity: 4 },
        { id: 'bear', price: 300, quantity: 1 },
      ]);
      expect(items[0].quantity).to.equal(1);
    });

    it('removes the matching item when its quantity becomes zero', () => {
      const items = [
        { id: 'spider', quantity: 1 },
        { id: 'bear', quantity: 2 },
      ];

      expect(updateQuantity(items, 'spider', 0)).to.deep.equal([
        { id: 'bear', quantity: 2 },
      ]);
    });

    it('returns the original array for a non-numeric quantity', () => {
      const items = [{ id: 'spider', quantity: 1 }];

      expect(updateQuantity(items, 'spider', 'not-a-number')).to.equal(items);
    });
  });

  describe('getCartTotal', () => {
    it('calculates the total price of all items', () => {
      const items = [
        { price: 250, quantity: 2 },
        { price: 300, quantity: 1 },
      ];

      expect(getCartTotal(items)).to.equal(800);
    });

    it('returns zero for an empty cart', () => {
      expect(getCartTotal([])).to.equal(0);
    });
  });

  describe('getCartItemCount', () => {
    it('sums item quantities rather than counting product rows', () => {
      const items = [
        { id: 'spider', quantity: 2 },
        { id: 'bear', quantity: 3 },
      ];

      expect(getCartItemCount(items)).to.equal(5);
    });

    it('returns zero for an empty cart', () => {
      expect(getCartItemCount([])).to.equal(0);
    });
  });
});
