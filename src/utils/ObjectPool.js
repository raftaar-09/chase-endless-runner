/**
 * ObjectPool.js
 * Minimal generic pool to avoid GC churn from constant obstacle
 * creation/destruction during an endless run.
 */
export class ObjectPool {
  constructor(factory, resetFn) {
    this.factory = factory;
    this.resetFn = resetFn;
    this.free = [];
  }

  acquire(...args) {
    let obj = this.free.pop();
    if (!obj) obj = this.factory(...args);
    else if (this.resetFn) this.resetFn(obj, ...args);
    return obj;
  }

  release(obj) {
    obj.setActive(false).setVisible(false);
    if (obj.body) obj.body.enable = false;
    this.free.push(obj);
  }
}
