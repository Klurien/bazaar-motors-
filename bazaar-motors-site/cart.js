/* Bazaar Motors cart utilities (localStorage based) */
(function () {
  var KEY = 'bazaar_cart_v1';

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
  }
  function write(items) {
    localStorage.setItem(KEY, JSON.stringify(items));
    updateBadge();
  }
  function count() {
    return read().reduce(function (n, i) { return n + (i.qty || 1); }, 0);
  }
  function add(product) {
    var items = read();
    var found = items.find(function (i) { return String(i.id) === String(product.id); });
    if (found) {
      found.qty = (found.qty || 1) + 1;
    } else {
      items.push({
        id: product.id,
        name: product.name,
        price: Number(product.price) || 0,
        image_url: product.image_url || '',
        make: product.make || '',
        year: product.year || '',
        qty: 1
      });
    }
    write(items);
    toast('Added to cart: ' + product.name);
  }
  function remove(id) {
    write(read().filter(function (i) { return String(i.id) !== String(id); }));
  }
  function setQty(id, qty) {
    var items = read();
    items.forEach(function (i) {
      if (String(i.id) === String(id)) i.qty = Math.max(1, parseInt(qty, 10) || 1);
    });
    write(items);
  }
  function clear() { write([]); }
  function total() {
    return read().reduce(function (t, i) { return t + (Number(i.price) || 0) * (i.qty || 1); }, 0);
  }
  function updateBadge() {
    var el = document.getElementById('cartCount');
    if (!el) return;
    var n = count();
    el.textContent = n;
    el.style.display = n > 0 ? 'inline-block' : 'none';
  }
  function toast(msg) {
    var t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;bottom:24px;right:24px;background:#111;color:#fff;padding:12px 18px;border-radius:6px;z-index:99999;font-size:14px;box-shadow:0 6px 20px rgba(0,0,0,.25)';
    document.body.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .4s'; }, 1800);
    setTimeout(function () { t.remove(); }, 2400);
  }
  function injectCartLink() {
    var login = document.querySelector('.login_btn');
    if (!login || document.getElementById('cartHeaderLink')) return;
    var a = document.createElement('a');
    a.id = 'cartHeaderLink';
    a.href = '/cart.html';
    a.style.cssText = 'display:inline-block;margin-right:10px;padding:10px 16px;background:#dc143c;color:#fff;border-radius:4px;font-weight:600;text-decoration:none;';
    a.innerHTML = 'Cart <span id="cartCount" style="display:none;background:#fff;color:#dc143c;border-radius:10px;padding:1px 7px;font-size:12px;margin-left:4px;">0</span>';
    login.parentNode.insertBefore(a, login);
    updateBadge();
  }
  document.addEventListener('DOMContentLoaded', function () {
    injectCartLink();
    updateBadge();
  });
  window.BazaarCart = { read: read, add: add, remove: remove, setQty: setQty, clear: clear, total: total, count: count, toast: toast };
})();
