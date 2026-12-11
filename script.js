(function () {
  'use strict';

  /* ==========================================================
     ATAJOS Y FUNCIONES DE AYUDA
     ========================================================== */

  // $('#id') busca UN elemento en la página
  var $ = function (selector, root) {
    return (root || document).querySelector(selector);
  };

  // $$('.clase') busca VARIOS elementos y los devuelve en una lista
  var $$ = function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };

  // esc() limpia un texto para que sea seguro ponerlo dentro del HTML
  var esc = function (text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[c];
    });
  };

  // money() pone el signo $ (con decimales solo si hacen falta)
  var money = function (n) {
    return '$' + (n % 1 ? n.toFixed(2) : n.toFixed(0));
  };

  // LS = guardar y leer datos en el navegador (así el carrito no se pierde al recargar)
  var LS = {
    get: function (key, fallback) {
      try {
        var value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
      } catch (e) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {}
    }
  };


  /* ==========================================================
     CONFIGURACIÓN (lo que normalmente vas a editar)
     ========================================================== */

  // Número de WhatsApp que recibe los pedidos
  var WHATSAPP = '50374437974';

  // [TALLAS] SIZES = lista de tallas que se muestran. Si quieres otras, cámbialas aquí.
  var SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

  // [TALLAS] sel = la talla que el cliente tiene elegida en este momento (vacía = ninguna).
  var sel = '';

  /* NOMBRES DE TUS PRODUCTOS
     El primer nombre es para la foto 1, el segundo para la foto 2, etc.
     (lenceria1.jpeg = primer nombre). En la página solo se ve el nombre.
     FOTOS DE LA MODELO: cada producto puede tener hasta 4 fotos que se ven pasando.
       lenceria1.jpeg   = foto principal
       lenceria1-2.jpeg = segunda foto (se ve con las flechas)
       lenceria1-3.jpeg = tercera foto
       lenceria1-4.jpeg = cuarta foto
     (usa la misma extensión que la foto principal) 
     Para poner precio o descripción usa: { name: 'Conjunto Noir', price: 25, desc: 'Texto' }
     Si una foto no tiene nombre aquí, sale con nombre genérico. */
  var NOMBRES = {
    lenceria: ['Conjunto Noir', 'Body Medianoche', 'Set Elegance', 'Body Venus']
  };

  /* Cada línea: prefijo de la foto, categoría, [precio, color, descripción], texto si no tiene nombre */
  var AUTO = [
    ['lenceria', 'lenceria', [15, '#f0b9b0', 'Lencería delicada y cómoda.'], 'Lencería']
  ];

  // Carpeta donde están las fotos de cada categoría
  var DIRS = { lenceria: 'lenceria/' };

  // Formatos de foto que acepta (los prueba en este orden)
  var EXT = ['jpeg', 'jpg', 'png', 'webp'];

  // Títulos que salen arriba de cada listado
  var TITLES = {
    all: 'Todos los artículos',
    'new': 'New Arrivals',
    lenceria: 'Lencería'
  };

  // Estilo que se le pone a todas las fotos de productos
  var IMG_STYLE = 'width:100%;height:100%;object-fit:cover;display:block';

  // Lista de productos (se llena sola al cargar) y aviso de que ya cargaron
  var products = [];
  var giftsReady = false;


  /* ==========================================================
     FUNCIONES PARA FOTOS Y PRODUCTOS
     ========================================================== */

  // probe() revisa si una foto existe. Devuelve la ruta si existe, o null si no.
  function probe(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(src); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  // inner() devuelve el HTML de la foto del producto (o la figura de reemplazo si no hay foto)
  function inner(p, i) {
    if (p.imgs.length) {
      return '<img src="' + esc(p.imgs[i || 0]) + '" alt="' + esc(p.name) + '" style="' + IMG_STYLE + '">';
    }
    return '<div class="bar" style="--c:' + esc(p.color) + '" role="img" aria-label="' + esc(p.name) + '"></div>';
  }

  // find() busca un producto por su id
  function find(id) {
    return products.filter(function (p) {
      return p.id === id;
    })[0];
  }


  /* ==========================================================
     FOTOS PASANDO (carrusel del inicio)
     Busca fotos/foto1.jpg, foto2.jpg, foto3.jpg...
     ========================================================== */
  var items = $$('#photoShow .show-item');
  var cur = 0;
  var timer;

  // Para cada espacio del carrusel, busca su foto y la pone si existe
  items.forEach(function (item, i) {
    var attempts = EXT.map(function (e) {
      return probe('fotos/foto' + (i + 1) + '.' + e);
    });

    Promise.all(attempts).then(function (results) {
      var src = results.filter(Boolean)[0];
      if (!src) return;

      var img = new Image();
      img.src = src;
      img.alt = '';
      img.className = 'show-img';

      // Quita la figura de reemplazo y pone la foto real
      var placeholder = $('.bar', item);
      if (placeholder) placeholder.remove();
      item.appendChild(img);
    });
  });

  // goShow() cambia a la foto número n
  function goShow(n) {
    items[cur].classList.remove('is-on');
    cur = (n + items.length) % items.length;
    items[cur].classList.add('is-on');
  }

  // restart() reinicia el cambio automático (cada 4.5 segundos)
  function restart() {
    clearInterval(timer);
    timer = setInterval(function () {
      goShow(cur + 1);
    }, 4500);
  }

  $('.show-prev').addEventListener('click', function () {
    goShow(cur - 1);
    restart();
  });

  $('.show-next').addEventListener('click', function () {
    goShow(cur + 1);
    restart();
  });

  restart();


  /* ==========================================================
     CARRITO
     ========================================================== */

  // El carrito se recupera del navegador (si ya había uno guardado)
  var cart = LS.get('sexygeorges_cart', []);

  // count() = cuántas prendas hay en total
  function count() {
    return cart.reduce(function (sum, x) {
      return sum + x.qty;
    }, 0);
  }

  // total() = precio total del carrito
  function total() {
    return cart.reduce(function (sum, x) {
      var p = find(x.id);
      return sum + (p ? p.price * x.qty : 0);
    }, 0);
  }

  // save() guarda el carrito y actualiza el numerito del ícono
  function save() {
    LS.set('sexygeorges_cart', cart);
    var badge = $('#cartCount');
    badge.textContent = count();
    badge.hidden = !count();

    // [WHATSAPP FOOTER] El botón "Ordenar por WhatsApp" del footer (id="footWa")
    // se actualiza cada vez que cambia el carrito, para que mande el pedido
    // completo (productos, tallas y fotos) igual que el botón del carrito.
    var footWa = $('#footWa');
    if (footWa) footWa.href = waUrl();
  }

  // [TALLAS] addToCart ahora recibe también la talla.
  // Si ya existe el mismo producto con la MISMA talla, suma 1.
  // Si la talla es distinta, crea una fila nueva en el carrito.
  function addToCart(id, size) {
    size = size || '';

    var found = cart.filter(function (x) {
      return x.id === id && (x.size || '') === size;
    })[0];

    if (found) {
      found.qty++;
    } else {
      cart.push({ id: id, size: size, qty: 1 });
    }

    save();
  }

  // waUrl() arma el link de WhatsApp con el pedido ya escrito
  function waUrl() {
    var lines = cart
      .filter(function (x) { return find(x.id); })
      .map(function (x) {
        var p = find(x.id);

        // [WHATSAPP] Link completo de la foto del producto
        // (solo funciona con la página publicada en internet).
        var img = p.imgs.length ? new URL(p.imgs[0], location.href).href : '';

        // [WHATSAPP] Cada línea del mensaje lleva: cantidad, nombre, talla, precio y link de la foto.
        return '- ' + x.qty + ' x ' + p.name +
          (x.size ? ' | Talla: ' + x.size : '') +
          ' (' + money(p.price * x.qty) + ')' +
          (img ? '\n  Foto: ' + img : '');
      });

    var text;
    if (lines.length) {
      text = 'Hola, quiero hacer este pedido en Sexy Gorgeous:\n' +
        lines.join('\n') +
        '\nTotal: ' + money(total()) +
        '\n\n¿Me confirman disponibilidad y forma de pago?';
    } else {
      text = 'Hola, quiero hacer un pedido en Sexy Gorgeous. ¿Me pueden ayudar?';
    }

    return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text);
  }

  // renderCart() dibuja la página del carrito
  function renderCart() {
    var box = $('#cart');

    // Solo los productos que existen en la tienda
    var shown = cart.filter(function (x) {
      return find(x.id);
    });
    if (giftsReady) cart = shown;

    // Carrito vacío
    if (!shown.length) {
      box.className = 'cart';
      box.innerHTML =
        '<h1>Tu carrito</h1>' +
        '<p>Tu carrito está vacío.</p>' +
        '<div class="cart-empty-actions">' +
          '<a class="btn" href="#/shop/all">Seguir comprando</a>' +
          '<a class="btn" href="' + waUrl() + '" target="_blank" rel="noopener">Ordenar por WhatsApp</a>' +
        '</div>';
      return;
    }

    // Carrito con productos: una fila por cada uno
    var rows = shown.map(function (x) {
      var p = find(x.id);

      // [TALLAS] data-size guarda la talla en la fila para saber cuál fila tocan (+, −, ✕).
      // [TALLAS] En <small> se muestra "Talla X" debajo del precio.
      return '<li class="cart-row" data-id="' + esc(p.id) + '" data-size="' + esc(x.size || '') + '">' +
        '<a class="cart-thumb" href="#/product/' + esc(p.id) + '">' + inner(p) + '</a>' +
        '<div class="cart-info">' +
          '<a href="#/product/' + esc(p.id) + '">' + esc(p.name) + '</a>' +
          '<small>' + money(p.price) + (x.size ? ' · Talla ' + esc(x.size) : '') + '</small>' +
        '</div>' +
        '<div class="qty">' +
          '<button type="button" data-a="dec" aria-label="Menos">−</button>' +
          '<span>' + x.qty + '</span>' +
          '<button type="button" data-a="inc" aria-label="Más">+</button>' +
        '</div>' +
        '<span class="cart-price">' + money(p.price * x.qty) + '</span>' +
        '<button type="button" class="cart-del" data-a="del" aria-label="Quitar">✕</button>' +
      '</li>';
    }).join('');

    // Mensaje de envío gratis (con 4 o más prendas)
    var shipping = count() >= 4
      ? '<p class="form-msg">Envío gratis aplicado 🎉</p>'
      : '<p class="form-msg">Agrega ' + (4 - count()) + ' más para envío gratis.</p>';

    box.className = 'cart has-items';
    box.innerHTML =
      '<div class="cart-full">' +
        '<h1>Tu carrito</h1>' +
        '<ul class="cart-list">' + rows + '</ul>' +
        '<div class="cart-total"><b>Total</b><b>' + money(total()) + '</b></div>' +
        shipping +
        '<div class="cart-actions">' +
          '<a class="link" href="#/shop/all">Seguir comprando</a>' +
          '<a class="btn" href="' + waUrl() + '" target="_blank" rel="noopener">Ordenar por WhatsApp</a>' +
        '</div>' +
      '</div>';
  }

  // Clicks dentro del carrito: botón −, botón + y botón ✕
  $('#cart').addEventListener('click', function (e) {
    var button = e.target.closest('button[data-a]');
    if (!button) return;

    var action = button.dataset.a;
    var row = button.closest('.cart-row');
    if (!row) return;

    // [TALLAS] Busca la prenda por id Y por talla,
    // para no confundir tallas distintas del mismo producto.
    var item = cart.filter(function (x) {
      return x.id === row.dataset.id && (x.size || '') === row.dataset.size;
    })[0];
    if (!item) return;

    if (action === 'inc') {
      item.qty++;
    } else if (action === 'dec') {
      item.qty = Math.max(1, item.qty - 1);
    } else {
      cart.splice(cart.indexOf(item), 1);
    }

    save();
    renderCart();
  });


  /* ==========================================================
     LISTADO DE PRODUCTOS
     ========================================================== */
  var filter = 'all';

  // inFilter() dice si un producto entra en la categoría que se está viendo
  function inFilter(p) {
    if (filter === 'all') return true;
    if (filter === 'new') return p.isNew;
    return p.cat === filter;
  }

  // renderList() dibuja la cuadrícula de productos (ya ordenada)
  function renderList() {
    $('#listTitle').textContent = TITLES[filter] || 'Todos los artículos';

    var list = products.filter(inFilter);
    var sort = $('#sort').value;

    if (sort === 'newest') {
      list.sort(function (a, b) { return (b.isNew - a.isNew) || (b.order - a.order); });
    } else if (sort === 'low') {
      list.sort(function (a, b) { return a.price - b.price; });
    } else if (sort === 'high') {
      list.sort(function (a, b) { return b.price - a.price; });
    }

    // [GALERÍA] Cada tarjeta ahora puede tener varias fotos de la modelo.
    // Las flechas < > pasan las fotos una por una (el cursor ya no cambia la foto).
    $('#grid').innerHTML = list.map(function (p) {
      var n = Math.max(1, p.imgs.length);
      var many = p.imgs.length > 1;
      var slides = '';

      for (var i = 0; i < n; i++) {
        slides += '<div class="slide' + (i === 0 ? ' is-on' : '') + '">' + inner(p, i) + '</div>';
      }

      return '<article class="card">' +
        '<div class="card-img">' + slides +
          // Capa invisible: al tocar la foto abre el producto
          '<a class="card-hit" href="#/product/' + esc(p.id) + '" aria-label="' + esc(p.name) + '"></a>' +
          (many
            ? '<button type="button" class="arrow arrow--prev" data-a="cprev" aria-label="Foto anterior">&#8249;</button>' +
              '<button type="button" class="arrow arrow--next" data-a="cnext" aria-label="Foto siguiente">&#8250;</button>'
            : '') +
        '</div>' +
        '<a class="card-meta" href="#/product/' + esc(p.id) + '">' +
          '<span class="card-name">' + esc(p.name) + '</span>' +
          '<span class="card-price">' + money(p.price) + '</span>' +
        '</a>' +
      '</article>';
    }).join('');

    // [GALERÍA] Activa el cambio de fotos en cada tarjeta
    $$('#grid .card').forEach(function (card) {
      var slides = $$('.slide', card);
      if (slides.length < 2) return;

      var idx = 0;

      // Muestra la foto número n de esta tarjeta
      function showSlide(n) {
        idx = (n + slides.length) % slides.length;
        slides.forEach(function (x, k) { x.classList.toggle('is-on', k === idx); });
      }

      // [GALERÍA] Las fotos cambian SOLO con las flechas (no al pasar el cursor).

      // Flechas < y >
      $('.arrow--prev', card).addEventListener('click', function () { showSlide(idx - 1); });
      $('.arrow--next', card).addEventListener('click', function () { showSlide(idx + 1); });
    });

    $('#empty').hidden = list.length > 0;
  }

  $('#sort').addEventListener('change', renderList);


  /* ==========================================================
     PÁGINA DE UN PRODUCTO
     ========================================================== */
  var gi = 0;     // número de la foto que se está viendo
  var cp = null;  // producto que se está viendo

  // renderProduct() dibuja la página del producto
  function renderProduct(id) {
    var p = cp = find(id);
    var box = $('#productView');

    if (!p) {
      box.innerHTML = '<p class="empty">Product not found. <a href="#/shop/all">Back to shop</a></p>';
      return;
    }

    gi = 0;

    // [TALLAS] Al abrir un producto, empieza sin talla elegida.
    sel = '';

    // Fotos grandes y fotos pequeñas (miniaturas)
    var n = Math.max(1, p.imgs.length);
    var many = p.imgs.length > 1;
    var slides = '';
    var thumbs = '';

    for (var i = 0; i < n; i++) {
      slides += '<div class="gslide' + (i === 0 ? ' is-on' : '') + '">' + inner(p, i) + '</div>';
      thumbs += '<button type="button" class="thumb' + (i === 0 ? ' is-cur' : '') +
        '" data-a="thumb" data-i="' + i + '" aria-label="Photo ' + (i + 1) + '">' + inner(p, i) + '</button>';
    }

    // [TALLAS] Un botón por cada talla de SIZES
    var sizeButtons = SIZES.map(function (s) {
      return '<button type="button" class="size" data-a="size" data-s="' + s + '">' + s + '</button>';
    }).join('');

    box.innerHTML =
      '<div class="crumbs">' +
        '<a href="#/">Home</a> / <a href="#/shop/all">Todos los artículos</a> / ' +
        '<span class="cur">' + esc(p.name) + '</span>' +
      '</div>' +
      '<div class="pgrid">' +

        // Columna izquierda: galería de fotos
        '<div>' +
          '<div class="gal-stage">' + slides +
            (many
              ? '<button type="button" class="gal-arrow gal-p" data-a="prev" aria-label="Previous">&#8249;</button>' +
                '<button type="button" class="gal-arrow gal-n" data-a="next" aria-label="Next">&#8250;</button>'
              : '') +
          '</div>' +
          (many ? '<div class="thumbs">' + thumbs + '</div>' : '') +
        '</div>' +

        // Columna derecha: nombre, precio, tallas y botón
        '<div>' +
          '<h1 class="ptitle">' + esc(p.name) + '</h1>' +
          '<p class="pprice">' + money(p.price) + '</p>' +
          // [TALLAS] Botones de talla y el espacio para el mensaje de error
          '<p class="size-label">Talla</p>' +
          '<div class="sizes">' + sizeButtons + '</div>' +
          '<p class="form-msg" id="sizeMsg"></p>' +
          '<button type="button" class="atc" data-a="add">Add to cart</button>' +
          '<p class="pdesc">' + esc(p.desc) + '</p>' +
        '</div>' +

      '</div>';
  }

  // gallery() cambia a la foto número n de la galería
  function gallery(n) {
    var slides = $$('#productView .gslide');
    var thumbs = $$('#productView .thumb');

    gi = (n + slides.length) % slides.length;

    slides.forEach(function (x, i) { x.classList.toggle('is-on', i === gi); });
    thumbs.forEach(function (x, i) { x.classList.toggle('is-cur', i === gi); });
  }

  // Clicks dentro de la página del producto
  $('#productView').addEventListener('click', function (e) {
    var button = e.target.closest('button[data-a]');
    if (!button || !cp) return;

    var action = button.dataset.a;

    if (action === 'prev') {
      gallery(gi - 1);

    } else if (action === 'next') {
      gallery(gi + 1);

    } else if (action === 'thumb') {
      gallery(+button.dataset.i);

    // [TALLAS] Click en una talla: la guarda en sel,
    // la marca en negro y borra el mensaje de error.
    } else if (action === 'size') {
      sel = button.dataset.s;
      $$('#productView .size').forEach(function (x) {
        x.classList.toggle('is-sel', x === button);
      });
      $('#sizeMsg').textContent = '';

    } else if (action === 'add') {
      // [TALLAS] Si no eligió talla, no agrega al carrito y avisa.
      if (!sel) {
        $('#sizeMsg').textContent = 'Elige una talla primero';
        return;
      }

      addToCart(cp.id, sel);

      // El botón dice "Added ✓" por un momento
      button.textContent = 'Added ✓';
      setTimeout(function () {
        button.textContent = 'Add to cart';
      }, 1200);
    }
  });


  /* ==========================================================
     MENÚ (celular)
     ========================================================== */
  var nav = $('#nav');
  var menuBtn = $('#menuBtn');

  // Abre y cierra el menú con el botón de las 3 rayitas
  menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });

  // Cierra el menú al tocar cualquier enlace
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) {
      nav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
  });


  /* ==========================================================
     ROUTER (decide qué página mostrar según el link)
     #/ = inicio, #/shop/... = listado, #/product/... = producto,
     #/cart = carrito, #/about = about us
     ========================================================== */
  var V = {
    home: $('#home'),
    products: $('#products'),
    productView: $('#productView'),
    cart: $('#cart'),
    about: $('#about')
  };

  function route() {
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    var name = 'home';

    if (parts[0] === 'shop') {
      name = 'products';
      filter = TITLES[parts[1]] ? parts[1] : 'all';
      renderList();
    } else if (parts[0] === 'product') {
      name = 'productView';
      renderProduct(parts[1]);
    } else if (parts[0] === 'cart') {
      name = 'cart';
      renderCart();
    } else if (parts[0] === 'about') {
      name = 'about';
    }

    // Muestra solo la página que toca y esconde las demás
    Object.keys(V).forEach(function (k) {
      V[k].hidden = k !== name;
    });

    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', route);
  save();
  route();


  /* ==========================================================
     CARGA DE PRODUCTOS
     Lee los nombres de NOMBRES y busca las fotos en las carpetas
     (lenceria1.jpeg, lenceria1-2.jpeg, lenceria1-3.jpeg ...)
     ========================================================== */

  // findAuto() busca la foto principal de un producto y sus fotos extra (-2 y -3)
  function findAuto(prefix, n) {
    var base = (DIRS[prefix] || '') + prefix + n;

    var attempts = EXT.map(function (e) {
      return probe(base + '.' + e);
    });

    return Promise.all(attempts).then(function (results) {
      var main = results.filter(Boolean)[0];
      if (!main) return null;

      // [GALERÍA] Busca las fotos extra: -2, -3 y -4 (hasta 4 fotos por producto).
      // Prueba TODAS las extensiones (jpeg, jpg, png, webp) para cada una,
      // así no importa si la foto extra tiene otra extensión que la principal.
      return Promise.all([2, 3, 4].map(function (k) {
        return Promise.all(EXT.map(function (e) {
          return probe(base + '-' + k + '.' + e);
        })).then(function (found) {
          return found.filter(Boolean)[0] || null;
        });
      })).then(function (extra) {
        return [main].concat(extra.filter(Boolean));
      });
    });
  }

  // load() recorre las fotos de una categoría y crea los productos
  function load(entry) {
    var prefix = entry[0];
    var cat = entry[1];
    var defaults = entry[2];
    var label = entry[3];
    var names = NOMBRES[prefix] || [];

    // make() crea un producto con su nombre, precio, descripción y fotos
    function make(n, imgs) {
      var x = names[n - 1];
      x = typeof x === 'string' ? { name: x } : (x || {});

      products.push({
        id: prefix + n,
        name: x.name || label + ' ' + n,
        price: x.price != null ? x.price : defaults[0],
        color: defaults[1],
        cat: cat,
        isNew: !!x.isNew,
        desc: x.desc || defaults[2],
        order: products.length,
        imgs: imgs || []
      });
    }

    // step() prueba foto 1, 2, 3... hasta que no encuentre más
    function step(n, miss) {
      if (n > names.length && (miss >= 3 || n > 100)) return Promise.resolve();

      return findAuto(prefix, n).then(function (imgs) {
        if (!imgs) {
          // Sin foto: si tiene nombre, igual se crea el producto
          if (n <= names.length) {
            make(n);
            return step(n + 1, 0);
          }
          return step(n + 1, miss + 1);
        }

        make(n, imgs);
        return step(n + 1, 0);
      });
    }

    return step(1, 0);
  }

  // Al terminar de cargar todo, guarda y vuelve a dibujar la página
  Promise.all(AUTO.map(load))
    .catch(function () {})
    .then(function () {
      giftsReady = true;

      // [ARREGLO CARRITO] Quita del carrito los productos guardados que ya no existen
      // en la tienda (restos de pruebas). Antes se quedaban contando en el numerito
      // y por eso decía 3 cuando solo se veían 2.
      cart = cart.filter(function (x) {
        return find(x.id);
      });

      save();
      route();
    });

})();