(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return '$' + (n % 1 ? n.toFixed(2) : n.toFixed(0)); };
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  var WHATSAPP = '50374437974';

  /* ===== NOMBRES DE TUS PRODUCTOS =====
     El primer nombre es para la foto 1, el segundo para la foto 2, etc.
     (lenceria1.jpeg = primer nombre). En la página solo se ve el nombre.
     Para poner precio o descripción usa: { name: 'Conjunto Noir', price: 25, desc: 'Texto' }
     Si una foto no tiene nombre aquí, sale con nombre genérico. */
  var NOMBRES = {
    lenceria: ['Conjunto Noir', 'Body Medianoche', 'Set Elegance', 'Body Venus'],
    brasieles: [],
    blumers: [],
    tangashilos: [],
    setscremas: [],
    cremas: [],
    splash: [],
    giftsets: [
      { name: 'Trio gift set', price: 12, desc: 'Three of our favorite bars in a gift box.' },
      { name: 'Relax gift set', price: 15, desc: 'Soaps and treats in a cozy gift basket.' },
      { name: 'Sweet gift box', price: 18, isNew: true, desc: 'Handmade soaps, body lotion and chocolates in a pink box.' }
    ],
    rostro: [],
    cuerpo: []
  };

  /* prefijo de foto, categoría, [precio, color, descripción], texto si no tiene nombre */
  var AUTO = [
    ['giftsets', 'sets', [15, '#d9c7ee', 'A handmade gift set with our soaps.'], 'Gift set'],
    ['rostro', 'face', [5, '#f0b9b0', 'A gentle handmade soap for your face.'], 'Face soap'],
    ['cuerpo', 'body', [4.5, '#c9b8ec', 'A handmade soap for your body.'], 'Body soap'],
    ['lenceria', 'lenceria', [15, '#f0b9b0', 'Lencería delicada y cómoda.'], 'Lencería'],
    ['brasieles', 'brasieles', [12, '#e6c2d0', 'Brasier cómodo con encaje suave.'], 'Brasier'],
    ['blumers', 'blumeres', [8, '#d9c7ee', 'Blumer suave y cómodo.'], 'Blumer'],
    ['tangashilos', 'tangas', [6, '#f2c96a', 'Tanga hilo de encaje.'], 'Tanga hilo'],
    ['setscremas', 'sets-cremas', [18, '#b8d8c3', 'Set de crema y splash.'], 'Set crema + splash'],
    ['cremas', 'cremas-solas', [7, '#e6dac0', 'Crema corporal hidratante.'], 'Crema'],
    ['splash', 'splash', [8, '#c9b8ec', 'Body splash con aroma suave.'], 'Body splash']
  ];
  var DIRS = { lenceria: 'lenceria/', brasieles: 'brasieles/', blumers: 'blumers/', setscremas: 'setscremas/', cremas: 'cremas/', splash: 'splash/', tangashilos: 'tangashilos/', giftsets: 'giftsets/' };
  var EXT = ['jpeg', 'jpg', 'png', 'webp'];
  var products = [], giftsReady = false;
  var TITLES = {
    all: 'Todos los artículos', 'new': 'New Arrivals', face: 'Face Soaps', body: 'Body Soaps', sets: 'Gift Sets',
    lenceria: 'Lencería', brasieles: 'Brasieles', blumeres: 'Blumeres', tangas: 'Tangas Hilos',
    cremas: 'Cremas y Lociones', 'sets-cremas': 'Sets de Crema y Splash', 'cremas-solas': 'Cremas', splash: 'Body Splash'
  };
  var GROUPS = { cremas: ['sets-cremas', 'cremas-solas', 'splash'] };
  var IMG_STYLE = 'width:100%;height:100%;object-fit:cover;display:block';

  function probe(src) { return new Promise(function (r) { var i = new Image(); i.onload = function () { r(src); }; i.onerror = function () { r(null); }; i.src = src; }); }
  function inner(p, i) {
    return p.imgs.length ? '<img src="' + esc(p.imgs[i || 0]) + '" alt="' + esc(p.name) + '" style="' + IMG_STYLE + '">'
      : '<div class="bar" style="--c:' + esc(p.color) + '" role="img" aria-label="' + esc(p.name) + '"></div>';
  }
  function find(id) { return products.filter(function (p) { return p.id === id; })[0]; }

  /* ---------- Hero ---------- */
  var heroBox = $('#heroBox'), hv = $('#heroVideo');
  hv.addEventListener('playing', function () { heroBox.classList.add('has-video'); });
  hv.addEventListener('error', function () { heroBox.classList.remove('has-video'); });
  hv.src = window.matchMedia('(max-width:960px)').matches ? 'hero.mp4' : 'hero-pc.mp4';
  var pr = hv.play(); if (pr && pr.catch) pr.catch(function () {});
  Promise.all(EXT.map(function (e) { return probe('fotodelheroe/fotoheroe.' + e); })).then(function (r) {
    var src = r.filter(Boolean)[0]; if (!src) return;
    var img = new Image(); img.src = src; img.alt = ''; img.className = 'hero-img';
    heroBox.insertBefore(img, heroBox.firstChild);
    heroBox.classList.add('has-image');
  });

  /* ---------- Fotos pasando ---------- */
  var items = $$('#photoShow .show-item'), cur = 0, timer;
  items.forEach(function (it, i) {
    Promise.all(EXT.map(function (e) { return probe('fotos/foto' + (i + 1) + '.' + e); })).then(function (r) {
      var src = r.filter(Boolean)[0]; if (!src) return;
      var img = new Image(); img.src = src; img.alt = ''; img.className = 'show-img';
      var b = $('.bar', it); if (b) b.remove(); it.appendChild(img);
    });
  });
  function goShow(n) { items[cur].classList.remove('is-on'); cur = (n + items.length) % items.length; items[cur].classList.add('is-on'); }
  function restart() { clearInterval(timer); timer = setInterval(function () { goShow(cur + 1); }, 4500); }
  $('.show-prev').addEventListener('click', function () { goShow(cur - 1); restart(); });
  $('.show-next').addEventListener('click', function () { goShow(cur + 1); restart(); });
  restart();

  /* ---------- Carrito ---------- */
  var cart = LS.get('sexygeorges_cart', []);
  function count() { return cart.reduce(function (s, x) { return s + x.qty; }, 0); }
  function total() { return cart.reduce(function (s, x) { var p = find(x.id); return s + (p ? p.price * x.qty : 0); }, 0); }
  function save() { LS.set('sexygeorges_cart', cart); var c = $('#cartCount'); c.textContent = count(); c.hidden = !count(); }
  function addToCart(id) {
    var f = cart.filter(function (x) { return x.id === id; })[0];
    if (f) f.qty++; else cart.push({ id: id, qty: 1 });
    save();
  }
  function waUrl() {
    var lines = cart.filter(function (x) { return find(x.id); }).map(function (x) {
      var p = find(x.id); return '- ' + x.qty + ' x ' + p.name + ' (' + money(p.price * x.qty) + ')';
    });
    var txt = lines.length
      ? 'Hola, quiero hacer este pedido en Sexy Gorgeous:\n' + lines.join('\n') + '\nTotal: ' + money(total()) + '\n\n¿Me confirman disponibilidad y forma de pago?'
      : 'Hola, quiero hacer un pedido en Sexy Gorgeous. ¿Me pueden ayudar?';
    return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(txt);
  }
  function renderCart() {
    var box = $('#cart');
    var shown = cart.filter(function (x) { return find(x.id); });
    if (giftsReady) cart = shown;
    if (!shown.length) {
      box.className = 'cart';
      box.innerHTML = '<h1>Tu carrito</h1><p>Tu carrito está vacío.</p><div class="cart-empty-actions"><a class="btn" href="#/shop/all">Seguir comprando</a><a class="btn" href="' + waUrl() + '" target="_blank" rel="noopener">Ordenar por WhatsApp</a></div>';
      return;
    }
    box.className = 'cart has-items';
    box.innerHTML = '<div class="cart-full"><h1>Tu carrito</h1><ul class="cart-list">' + shown.map(function (x) {
      var p = find(x.id);
      return '<li class="cart-row" data-id="' + esc(p.id) + '"><a class="cart-thumb" href="#/product/' + esc(p.id) + '">' + inner(p) + '</a>' +
        '<div class="cart-info"><a href="#/product/' + esc(p.id) + '">' + esc(p.name) + '</a><small>' + money(p.price) + '</small></div>' +
        '<div class="qty"><button type="button" data-a="dec" aria-label="Menos">−</button><span>' + x.qty + '</span><button type="button" data-a="inc" aria-label="Más">+</button></div>' +
        '<span class="cart-price">' + money(p.price * x.qty) + '</span><button type="button" class="cart-del" data-a="del" aria-label="Quitar">✕</button></li>';
    }).join('') + '</ul><div class="cart-total"><b>Total</b><b>' + money(total()) + '</b></div>' +
      (count() >= 4 ? '<p class="form-msg">Envío gratis aplicado 🎉</p>' : '<p class="form-msg">Agrega ' + (4 - count()) + ' más para envío gratis.</p>') +
      '<div class="cart-actions"><a class="link" href="#/shop/all">Seguir comprando</a><a class="btn" href="' + waUrl() + '" target="_blank" rel="noopener">Ordenar por WhatsApp</a></div></div>';
  }
  $('#cart').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b) return;
    var a = b.dataset.a, row = b.closest('.cart-row'); if (!row) return;
    var it = cart.filter(function (x) { return x.id === row.dataset.id; })[0];
    if (a === 'inc') it.qty++; else if (a === 'dec') it.qty = Math.max(1, it.qty - 1); else cart.splice(cart.indexOf(it), 1);
    save(); renderCart();
  });

  /* ---------- Listado ---------- */
  var filter = 'all';
  function inFilter(p) {
    if (filter === 'all') return true;
    if (filter === 'new') return p.isNew;
    var g = GROUPS[filter];
    return g ? g.indexOf(p.cat) > -1 : p.cat === filter;
  }
  function renderList() {
    $('#listTitle').textContent = TITLES[filter] || 'Todos los artículos';
    var list = products.filter(inFilter), s = $('#sort').value;
    if (s === 'newest') list.sort(function (a, b) { return (b.isNew - a.isNew) || (b.order - a.order); });
    else if (s === 'low') list.sort(function (a, b) { return a.price - b.price; });
    else if (s === 'high') list.sort(function (a, b) { return b.price - a.price; });
    $('#grid').innerHTML = list.map(function (p) {
      return '<a class="card" href="#/product/' + esc(p.id) + '"><div class="card-img"><div class="slide is-on">' + inner(p) + '</div></div>' +
        '<span class="card-name">' + esc(p.name) + '</span><span class="card-price">' + money(p.price) + '</span></a>';
    }).join('');
    $('#empty').hidden = list.length > 0;
  }
  $('#sort').addEventListener('change', renderList);

  /* ---------- Producto ---------- */
  var gi = 0, cp = null;
  function renderProduct(id) {
    var p = cp = find(id), box = $('#productView');
    if (!p) { box.innerHTML = '<p class="empty">Product not found. <a href="#/shop/all">Back to shop</a></p>'; return; }
    gi = 0;
    var n = Math.max(1, p.imgs.length), many = p.imgs.length > 1, slides = '', thumbs = '';
    for (var i = 0; i < n; i++) {
      slides += '<div class="gslide' + (i === 0 ? ' is-on' : '') + '">' + inner(p, i) + '</div>';
      thumbs += '<button type="button" class="thumb' + (i === 0 ? ' is-cur' : '') + '" data-a="thumb" data-i="' + i + '" aria-label="Photo ' + (i + 1) + '">' + inner(p, i) + '</button>';
    }
    box.innerHTML = '<div class="crumbs"><a href="#/">Home</a> / <a href="#/shop/all">Todos los artículos</a> / <span class="cur">' + esc(p.name) + '</span></div>' +
      '<div class="pgrid"><div><div class="gal-stage">' + slides +
      (many ? '<button type="button" class="gal-arrow gal-p" data-a="prev" aria-label="Previous">&#8249;</button><button type="button" class="gal-arrow gal-n" data-a="next" aria-label="Next">&#8250;</button>' : '') +
      '</div>' + (many ? '<div class="thumbs">' + thumbs + '</div>' : '') + '</div>' +
      '<div><h1 class="ptitle">' + esc(p.name) + '</h1><p class="pprice">' + money(p.price) + '</p>' +
      '<button type="button" class="atc" data-a="add">Add to cart</button><p class="pdesc">' + esc(p.desc) + '</p></div></div>';
  }
  function gallery(n) {
    var s = $$('#productView .gslide'), t = $$('#productView .thumb');
    gi = (n + s.length) % s.length;
    s.forEach(function (x, i) { x.classList.toggle('is-on', i === gi); });
    t.forEach(function (x, i) { x.classList.toggle('is-cur', i === gi); });
  }
  $('#productView').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b || !cp) return;
    var a = b.dataset.a;
    if (a === 'prev') gallery(gi - 1);
    else if (a === 'next') gallery(gi + 1);
    else if (a === 'thumb') gallery(+b.dataset.i);
    else if (a === 'add') { addToCart(cp.id); b.textContent = 'Added ✓'; setTimeout(function () { b.textContent = 'Add to cart'; }, 1200); }
  });

  /* ---------- Formularios ---------- */
  var okEmail = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); };
  $('#regForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = $('#rFirst').value.trim(), l = $('#rLast').value.trim(), em = $('#rEmail').value.trim(), pw = $('#rPass').value, m = $('#regMsg');
    if (!f || !l) { m.textContent = 'Please enter your first and last name.'; return; }
    if (!okEmail(em)) { m.textContent = 'Please enter a valid email.'; return; }
    if (pw.length < 6) { m.textContent = 'Password must be at least 6 characters.'; return; }
    LS.set('sexygeorges_user', { first: f, last: l, email: em });
    m.textContent = 'Welcome, ' + f + '! Your account was created.'; this.reset();
  });
  $('#newsForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('#nEmail').value.trim(), m = $('#newsMsg');
    if (!okEmail(v)) { m.textContent = 'Please enter a valid email.'; return; }
    m.textContent = 'Thanks for subscribing!'; this.reset();
  });

  /* ---------- Menú ---------- */
  var nav = $('#nav'), mb = $('#menuBtn');
  mb.addEventListener('click', function () { var o = nav.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) { nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); } });

  /* ---------- Router ---------- */
  var V = { home: $('#home'), products: $('#products'), productView: $('#productView'), cart: $('#cart'), about: $('#about'), register: $('#register') };
  function route() {
    var parts = location.hash.replace(/^#\/?/, '').split('/'), name = 'home';
    if (parts[0] === 'shop') { name = 'products'; filter = TITLES[parts[1]] ? parts[1] : 'all'; renderList(); }
    else if (parts[0] === 'product') { name = 'productView'; renderProduct(parts[1]); }
    else if (parts[0] === 'cart') { name = 'cart'; renderCart(); }
    else if (parts[0] === 'about') name = 'about';
    else if (parts[0] === 'account') name = 'register';
    Object.keys(V).forEach(function (k) { V[k].hidden = k !== name; });
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  save(); route();

  /* ---------- Carga de productos: nombres de NOMBRES + fotos ---------- */
  function findAuto(prefix, n) {
    var base = (DIRS[prefix] || '') + prefix + n;
    return Promise.all(EXT.map(function (e) { return probe(base + '.' + e); })).then(function (r) {
      var main = r.filter(Boolean)[0]; if (!main) return null;
      var ext = main.split('.').pop();
      return Promise.all([probe(base + '-2.' + ext), probe(base + '-3.' + ext)]).then(function (m) { return [main].concat(m.filter(Boolean)); });
    });
  }
  function load(a) {
    var prefix = a[0], cat = a[1], d = a[2], label = a[3], names = NOMBRES[prefix] || [];
    function make(n, imgs) {
      var x = names[n - 1]; x = typeof x === 'string' ? { name: x } : (x || {});
      products.push({
        id: prefix + n, name: x.name || label + ' ' + n,
        price: x.price != null ? x.price : d[0], color: d[1], cat: cat,
        isNew: !!x.isNew, desc: x.desc || d[2], order: products.length, imgs: imgs || []
      });
    }
    function step(n, miss) {
      if (n > names.length && (miss >= 3 || n > 100)) return Promise.resolve();
      return findAuto(prefix, n).then(function (imgs) {
        if (!imgs) {
          if (n <= names.length) { make(n); return step(n + 1, 0); }
          return step(n + 1, miss + 1);
        }
        make(n, imgs); return step(n + 1, 0);
      });
    }
    return step(1, 0);
  }
  Promise.all(AUTO.map(load)).catch(function () {}).then(function () { giftsReady = true; save(); route(); });
})();