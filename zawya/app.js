/* shared storefront runtime */
(function () {
  var D = window.DATA;
  var KEY = 'cart_' + D.slug;
  var AR = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  function money(n) { return n.toLocaleString('en-US') + ' ' + D.cur; }
  function byId(id) { for (var i = 0; i < D.products.length; i++) if (D.products[i].id === id) return D.products[i]; return null; }
  function getCart() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function setCart(c) { localStorage.setItem(KEY, JSON.stringify(c)); badge(); }
  function count() { return getCart().reduce(function (a, x) { return a + x.q; }, 0); }
  function subtotal() { return getCart().reduce(function (a, x) { var p = byId(x.id); return a + (p ? p.p * x.q : 0); }, 0); }
  function ship() { return subtotal() >= D.freeShip ? 0 : D.ship; }
  function badge() {
    var n = count();
    document.querySelectorAll('[data-count]').forEach(function (e) { e.textContent = n; e.style.display = n ? 'inline' : 'none'; });
  }
  function add(id, size, qty) {
    var c = getCart(), k = id + '|' + (size || '');
    var f = c.filter(function (x) { return x.k === k; })[0];
    if (f) f.q += qty || 1; else c.push({ k: k, id: id, size: size || '', q: qty || 1 });
    setCart(c);
  }
  function img(p, size) { return 'img/' + p.img + (size ? '-' + size : '') + '.webp'; }

  /* header shrink + reveal */
  var hdr = document.querySelector('.hdr');
  addEventListener('scroll', function () { if (hdr) hdr.classList.toggle('small', scrollY > 40); }, { passive: true });
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  var NOANIM = /noanim/.test(location.search);
if ('IntersectionObserver' in window && !NOANIM) document.documentElement.classList.add('js');
document.querySelectorAll('.rv').forEach(function (e) { if (io && !NOANIM) io.observe(e); else e.classList.add('in'); });

  /* shop filtering */
  var grid = document.getElementById('grid');
  if (grid) {
    var cards = [].slice.call(grid.children);
    var chips = document.querySelectorAll('[data-cat]');
    var sort = document.getElementById('sort');
    var cnt = document.getElementById('cnt');
    var cat = new URLSearchParams(location.search).get('cat') || 'all';
    function paint() {
      var shown = 0;
      cards.forEach(function (c) {
        var ok = cat === 'all' || c.dataset.cat === cat;
        c.style.display = ok ? '' : 'none'; if (ok) shown++;
      });
      chips.forEach(function (b) { b.classList.toggle('on', b.dataset.cat === cat); });
      if (cnt) cnt.textContent = shown;
      if (sort) {
        var v = sort.value, arr = cards.slice();
        if (v === 'low') arr.sort(function (a, b) { return +a.dataset.p - +b.dataset.p; });
        else if (v === 'high') arr.sort(function (a, b) { return +b.dataset.p - +a.dataset.p; });
        else if (v === 'new') arr.sort(function (a, b) { return +b.dataset.n - +a.dataset.n; });
        arr.forEach(function (c) { grid.appendChild(c); });
      }
    }
    chips.forEach(function (b) { b.onclick = function () { cat = b.dataset.cat; history.replaceState(0, '', cat === 'all' ? 'shop.html' : 'shop.html?cat=' + cat); paint(); }; });
    if (sort) sort.onchange = paint;
    paint();
  }

  /* add to cart buttons on cards */
  document.querySelectorAll('[data-add]').forEach(function (b) {
    b.onclick = function (e) {
      e.preventDefault();
      add(b.dataset.add, '');
      b.textContent = 'تمت الإضافة ✓';
      setTimeout(function () { b.textContent = 'أضف للسلة'; }, 1400);
    };
  });

  /* product page */
  var pdp = document.getElementById('pdp');
  if (pdp) {
    var pid = pdp.dataset.id, p = byId(pid);
    var size = p.sz.length === 1 ? p.sz[0] : '';
    var qty = 1;
    pdp.querySelectorAll('.size').forEach(function (b) {
      b.onclick = function () {
        pdp.querySelectorAll('.size').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); size = b.dataset.s;
      };
    });
    pdp.querySelector('[data-minus]').onclick = function () { qty = Math.max(1, qty - 1); pdp.querySelector('[data-q]').textContent = qty; };
    pdp.querySelector('[data-plus]').onclick = function () { qty = Math.min(10, qty + 1); pdp.querySelector('[data-q]').textContent = qty; };
    pdp.querySelector('[data-addpdp]').onclick = function () {
      if (!size) { alert('اختار المقاس الأول'); return; }
      add(pid, size, qty);
      location.href = 'cart.html';
    };
  }

  /* cart */
  var cartEl = document.getElementById('cart');
  if (cartEl) {
    function paintCart() {
      var c = getCart();
      if (!c.length) {
        cartEl.innerHTML = '<div class="empty"><p>السلة فاضية.</p><p><a class="btn" href="shop.html">ابدأ التسوّق</a></p></div>';
        return;
      }
      var rows = c.map(function (x, i) {
        var p = byId(x.id); if (!p) return '';
        return '<div class="line"><img src="' + img(p) + '" alt="' + p.t + '">' +
          '<div><div class="t">' + p.t + '</div><div class="m">' + (x.size ? 'مقاس ' + x.size : '') + '</div>' +
          '<div class="m">' + money(p.p) + ' × ' + x.q + '</div>' +
          '<button class="x" data-del="' + i + '">إزالة</button></div>' +
          '<div style="font-weight:600;font-size:14px">' + money(p.p * x.q) + '</div></div>';
      }).join('');
      var s = subtotal(), sh = ship();
      cartEl.innerHTML = rows +
        '<div style="display:flex;justify-content:space-between;margin-top:22px;font-size:14px"><span>الشحن</span><span>' + (sh ? money(sh) : 'مجانًا') + '</span></div>' +
        '<div style="display:flex;justify-content:space-between;margin-top:10px;font-size:16px;font-weight:600"><span>الإجمالي</span><span>' + money(s + sh) + '</span></div>' +
        '<a class="btn full" style="margin-top:24px" href="checkout.html">إتمام الطلب — الدفع عند الاستلام</a>' +
        '<p class="note" style="margin-top:14px">الشحن مجانًا للأوردرات فوق ' + money(D.freeShip) + '.</p>';
      cartEl.querySelectorAll('[data-del]').forEach(function (b) {
        b.onclick = function () { var c2 = getCart(); c2.splice(+b.dataset.del, 1); setCart(c2); paintCart(); };
      });
    }
    paintCart();
    var sum = document.getElementById('cartsum');
    if (sum) sum.innerHTML = '';
  }

  /* checkout */
  var co = document.getElementById('co');
  if (co) {
    var c = getCart();
    if (!c.length) { location.replace('shop.html'); }
    var rows = c.map(function (x) {
      var p = byId(x.id); if (!p) return '';
      return '<div class="line" style="grid-template-columns:56px 1fr auto"><img style="width:56px" src="' + img(p) + '" alt="' + p.t + '">' +
        '<div><div class="t" style="font-size:13px">' + p.t + '</div><div class="m">' + (x.size ? 'مقاس ' + x.size : '') + ' × ' + x.q + '</div></div>' +
        '<div style="font-size:13px;font-weight:600">' + money(p.p * x.q) + '</div></div>';
    }).join('');
    var s = subtotal(), sh = ship();
    document.getElementById('cosum').innerHTML = rows +
      '<div class="r" style="margin-top:16px"><span>الشحن</span><span>' + (sh ? money(sh) : 'مجانًا') + '</span></div>' +
      '<div class="r tot"><span>الإجمالي</span><span>' + money(s + sh) + '</span></div>';
    document.getElementById('cobtn').textContent = 'تأكيد الطلب — ' + money(s + sh);
    document.getElementById('coform').onsubmit = function (e) {
      e.preventDefault();
      var f = e.target;
      var name = f.name.value.trim(), phone = f.phone.value.trim(), gov = f.gov.value, addr = f.addr.value.trim();
      if (name.length < 3 || phone.replace(/\D/g, '').length < 10 || addr.length < 8) { alert('راجع الاسم والرقم والعنوان'); return; }
      var no = D.code + Date.now().toString().slice(-6);
      var items = c.map(function (x) { var p = byId(x.id); return p.t + (x.size ? ' (' + x.size + ')' : '') + ' × ' + x.q; }).join(' | ');
      var payload = { _subject: 'أوردر جديد ' + no + ' — ' + D.brand, order: no, store: D.brand, name: name, phone: phone, gov: gov, address: addr, notes: f.notes.value, items: items, total: s + sh, payment: 'الدفع عند الاستلام' };
      try {
        fetch('https://formsubmit.co/ajax/' + D.formKey, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
      } catch (e2) { }
      var all = JSON.parse(localStorage.getItem('orders_' + D.slug) || '[]');
      all.push(payload); localStorage.setItem('orders_' + D.slug, JSON.stringify(all));
      setCart([]);
      var wa = 'https://wa.me/' + D.phone + '?text=' + encodeURIComponent('أوردر ' + no + ' — ' + name + ' — ' + phone);
      document.getElementById('app').innerHTML =
        '<div class="done"><div class="ok">✓</div><h2 class="disp" style="font-size:30px;margin:0 0 12px">تم استلام أوردرك</h2>' +
        '<p style="color:var(--muted);margin:0 0 6px">رقم الأوردر <b style="color:var(--fg)">' + no + '</b></p>' +
        '<p style="color:var(--muted);margin:0 0 28px">هنكلمك على ' + phone + ' لتأكيد التوصيل. الدفع عند الاستلام.</p>' +
        '<a class="btn" href="' + wa + '" target="_blank" rel="noopener">ابعت التفاصيل على واتساب</a>' +
        '<p style="margin-top:22px"><a href="shop.html" style="border-bottom:1px solid var(--line);font-size:13px">كمّل تسوّق</a></p></div>';
      scrollTo(0, 0);
    };
  }

  badge();
})();
