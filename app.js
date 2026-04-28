
"use strict";

/* ── Utility ─────────────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ============================================================
   1. CART
   ============================================================ */
const Cart = (() => {
  let items = JSON.parse(localStorage.getItem("amz_cart") || "[]");

  const save = () => localStorage.setItem("amz_cart", JSON.stringify(items));

  const badge = () => {
    const total = items.reduce((s, i) => s + i.qty, 0);
    $$(".cart-badge").forEach(el => {
      el.textContent = total;
      el.style.display = total ? "flex" : "none";
    });
  };

  const add = (product) => {
    const found = items.find(i => i.id === product.id);
    if (found) found.qty++;
    else items.push({ ...product, qty: 1 });
    save();
    badge();
    Toast.show(`"${product.name}" added to cart 🛒`);
    Drawer.render();
  };

  const remove = (id) => {
    items = items.filter(i => i.id !== id);
    save();
    badge();
    Drawer.render();
  };

  const changeQty = (id, delta) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    item.qty = Math.max(0, item.qty + delta);
    if (item.qty === 0) remove(id);
    else { save(); badge(); Drawer.render(); }
  };

  const getItems = () => items;

  const total = () =>
    items.reduce((s, i) => s + i.price * i.qty, 0).toFixed(2);

  return { add, remove, changeQty, getItems, total, badge };
})();

/* ============================================================
   2. CART DRAWER (slide-in sidebar)
   ============================================================ */
const Drawer = (() => {
  let drawer, overlay;

  const build = () => {
    // Overlay
    overlay = document.createElement("div");
    overlay.id = "cart-overlay";
    Object.assign(overlay.style, {
      position: "fixed", inset: "0", background: "rgba(0,0,0,.45)",
      zIndex: "999", display: "none", opacity: "0",
      transition: "opacity .25s"
    });
    overlay.addEventListener("click", close);

    // Drawer
    drawer = document.createElement("aside");
    drawer.id = "cart-drawer";
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-label", "Shopping Cart");
    Object.assign(drawer.style, {
      position: "fixed", top: "0", right: "-420px", width: "400px",
      maxWidth: "95vw", height: "100%", background: "#fff",
      zIndex: "1000", overflowY: "auto", transition: "right .3s ease",
      boxShadow: "-4px 0 20px rgba(0,0,0,.2)", display: "flex",
      flexDirection: "column"
    });

    document.body.append(overlay, drawer);
  };

  const open = () => {
    render();
    overlay.style.display = "block";
    requestAnimationFrame(() => {
      overlay.style.opacity = "1";
      drawer.style.right = "0";
    });
    document.body.style.overflow = "hidden";
  };

  const close = () => {
    overlay.style.opacity = "0";
    drawer.style.right = "-420px";
    setTimeout(() => { overlay.style.display = "none"; }, 300);
    document.body.style.overflow = "";
  };

  const render = () => {
    const items = Cart.getItems();
    drawer.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;
                  padding:16px 20px;border-bottom:1px solid #e3e6e6;
                  background:#232f3e;color:#fff;position:sticky;top:0;z-index:1;">
        <h2 style="font-size:1.2rem;margin:0;">Shopping Cart</h2>
        <button id="close-drawer" aria-label="Close cart"
          style="background:none;border:none;color:#fff;font-size:1.5rem;cursor:pointer;">✕</button>
      </div>

      <div style="flex:1;padding:16px 20px;">
        ${items.length === 0
          ? `<div style="text-align:center;padding:60px 0;color:#888;">
               <div style="font-size:3rem;">🛒</div>
               <p style="margin-top:12px;font-size:1rem;">Your cart is empty</p>
             </div>`
          : items.map(item => `
              <div class="cart-item" style="display:flex;gap:12px;padding:12px 0;
                   border-bottom:1px solid #f0f0f0;align-items:center;">
                <img src="${item.img || 'box1_image.jpg'}" alt="${item.name}"
                  style="width:70px;height:70px;object-fit:cover;border-radius:4px;
                         border:1px solid #ddd;" onerror="this.src='https://via.placeholder.com/70'">
                <div style="flex:1;min-width:0;">
                  <p style="font-size:0.85rem;font-weight:600;margin:0 0 4px;
                             white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                    ${item.name}</p>
                  <p style="color:#B12704;font-weight:bold;margin:0 0 8px;">
                    ₹${(item.price * item.qty).toFixed(2)}</p>
                  <div style="display:flex;align-items:center;gap:8px;">
                    <button class="qty-btn" data-id="${item.id}" data-delta="-1"
                      style="width:26px;height:26px;border:1px solid #ccc;background:#f7f7f7;
                             cursor:pointer;border-radius:4px;font-size:1rem;">−</button>
                    <span style="min-width:20px;text-align:center;">${item.qty}</span>
                    <button class="qty-btn" data-id="${item.id}" data-delta="1"
                      style="width:26px;height:26px;border:1px solid #ccc;background:#f7f7f7;
                             cursor:pointer;border-radius:4px;font-size:1rem;">+</button>
                    <button class="remove-btn" data-id="${item.id}"
                      style="margin-left:auto;background:none;border:none;color:#c45500;
                             cursor:pointer;font-size:0.75rem;text-decoration:underline;">
                      Remove</button>
                  </div>
                </div>
              </div>`).join("")}
      </div>

      ${items.length > 0 ? `
      <div style="padding:16px 20px;border-top:2px solid #e3e6e6;background:#fafafa;
                  position:sticky;bottom:0;">
        <div style="display:flex;justify-content:space-between;margin-bottom:12px;
                    font-size:1rem;">
          <span>Subtotal (${items.reduce((s,i)=>s+i.qty,0)} items):</span>
          <strong>₹${Cart.total()}</strong>
        </div>
        <button id="checkout-btn"
          style="width:100%;padding:12px;background:#FFD814;border:none;border-radius:8px;
                 font-size:1rem;font-weight:bold;cursor:pointer;transition:background .2s;">
          Proceed to Checkout
        </button>
      </div>` : ""}
    `;

    // Events inside drawer
    $("#close-drawer", drawer)?.addEventListener("click", close);
    $$(".qty-btn", drawer).forEach(btn => {
      btn.addEventListener("click", () =>
        Cart.changeQty(btn.dataset.id, +btn.dataset.delta));
    });
    $$(".remove-btn", drawer).forEach(btn => {
      btn.addEventListener("click", () => {
        Cart.remove(btn.dataset.id);
        Toast.show("Item removed from cart");
      });
    });
    $("#checkout-btn", drawer)?.addEventListener("click", () => {
      close();
      Toast.show("Checkout coming soon! 😊", "info");
    });
  };

  const init = () => {
    build();
    // Open drawer when cart icon clicked
    $$(".nav-cart").forEach(el => el.addEventListener("click", open));
  };

  return { init, open, close, render };
})();

/* ============================================================
   3. TOAST NOTIFICATIONS
   ============================================================ */
const Toast = (() => {
  let container;

  const init = () => {
    container = document.createElement("div");
    Object.assign(container.style, {
      position: "fixed", bottom: "24px", right: "24px", zIndex: "2000",
      display: "flex", flexDirection: "column", gap: "8px",
      pointerEvents: "none"
    });
    document.body.append(container);
  };

  const colours = {
    success: "#007600",
    error: "#c0392b",
    info: "#0066c0",
    warning: "#ff9900"
  };

  const show = (msg, type = "success") => {
    const toast = document.createElement("div");
    Object.assign(toast.style, {
      background: colours[type] || colours.success,
      color: "#fff", padding: "10px 18px", borderRadius: "6px",
      fontSize: "0.875rem", fontWeight: "600", maxWidth: "320px",
      boxShadow: "0 4px 14px rgba(0,0,0,.25)",
      transform: "translateX(120%)", transition: "transform .3s ease",
      pointerEvents: "auto", lineHeight: "1.4"
    });
    toast.textContent = msg;
    container.append(toast);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => toast.style.transform = "translateX(0)");
    });
    setTimeout(() => {
      toast.style.transform = "translateX(120%)";
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  };

  return { init, show };
})();

/* ============================================================
   4. SEARCH — live suggestions + keyboard nav
   ============================================================ */
const Search = (() => {
  const suggestions = [
    "iPhone 15 Pro", "Samsung Galaxy S24", "Laptop bag", "Wireless earbuds",
    "Men's running shoes", "Women's handbag", "Gaming mouse", "LED TV 55 inch",
    "Protein powder", "Yoga mat", "Air fryer", "Smart watch", "Bluetooth speaker",
    "Office chair", "Instant pot", "Face wash", "Dog food", "Baby monitor",
    "Mechanical keyboard", "USB-C hub", "Electric toothbrush", "Water bottle",
    "Sunglasses", "Perfume for men", "Saree", "Kurti", "Jeans"
  ];

  let activeIdx = -1;
  let dropdown;

  const init = () => {
    const input = $(".search-input");
    const icon = $(".search-icon");
    if (!input) return;

    // Build dropdown
    dropdown = document.createElement("ul");
    Object.assign(dropdown.style, {
      position: "absolute", top: "100%", left: "0", right: "0",
      background: "#fff", border: "1px solid #ccc", listStyle: "none",
      margin: "0", padding: "0", zIndex: "500", maxHeight: "320px",
      overflowY: "auto", display: "none",
      boxShadow: "0 4px 12px rgba(0,0,0,.15)", borderRadius: "0 0 4px 4px"
    });

    const wrap = $(".nav-search");
    wrap.style.position = "relative";
    wrap.append(dropdown);

    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      activeIdx = -1;
      if (!q) { dropdown.style.display = "none"; return; }
      const matches = suggestions.filter(s => s.toLowerCase().includes(q)).slice(0, 8);
      if (!matches.length) { dropdown.style.display = "none"; return; }
      dropdown.innerHTML = matches.map((m, i) =>
        `<li data-idx="${i}" style="padding:8px 14px;cursor:pointer;
          font-size:0.9rem;display:flex;align-items:center;gap:8px;">
          <span style="color:#888;font-size:0.8rem;">🔍</span>${m}
        </li>`).join("");
      $$("li", dropdown).forEach(li => {
        li.addEventListener("mousedown", () => {
          input.value = li.textContent.trim();
          dropdown.style.display = "none";
          doSearch();
        });
        li.addEventListener("mouseenter", () => {
          $$("li", dropdown).forEach(l => l.style.background = "");
          li.style.background = "#f3f3f3";
          activeIdx = +li.dataset.idx;
        });
      });
      dropdown.style.display = "block";
    });

    input.addEventListener("keydown", e => {
      const lis = $$("li", dropdown);
      if (!lis.length) {
        if (e.key === "Enter") doSearch();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        activeIdx = Math.min(activeIdx + 1, lis.length - 1);
        lis.forEach((l, i) => l.style.background = i === activeIdx ? "#f3f3f3" : "");
        input.value = lis[activeIdx]?.textContent.trim() || input.value;
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        activeIdx = Math.max(activeIdx - 1, -1);
        lis.forEach((l, i) => l.style.background = i === activeIdx ? "#f3f3f3" : "");
        if (activeIdx === -1) input.value = "";
        else input.value = lis[activeIdx]?.textContent.trim() || input.value;
      } else if (e.key === "Enter") {
        dropdown.style.display = "none";
        doSearch();
      } else if (e.key === "Escape") {
        dropdown.style.display = "none";
      }
    });

    document.addEventListener("click", e => {
      if (!wrap.contains(e.target)) dropdown.style.display = "none";
    });

    icon.addEventListener("click", doSearch);
  };

  const doSearch = () => {
    const q = $(".search-input")?.value.trim();
    if (q) Toast.show(`Searching for "${q}"… 🔍`, "info");
  };

  return { init };
})();

/* ============================================================
   5. HERO CAROUSEL
   ============================================================ */
const Carousel = (() => {
  const slides = [
    { bg: "hero_image.jpg", msg: "Big Spring Sale – Up to 50% Off!", cta: "Shop Now" },
    { bg: "box4_image.jpg", msg: "New Phones – Latest Launches at Best Prices", cta: "Explore" },
    { bg: "box1_image.jpg", msg: "Health & Personal Care – Stay Fit & Fresh", cta: "Discover" },
    { bg: "box5_image.jpg", msg: "Beauty Deals – Upto 40% Off Premium Brands", cta: "Shop Now" }
  ];

  let current = 0;
  let timer;

  const init = () => {
    const hero = $(".hero-section");
    if (!hero) return;

    // Inject carousel controls
    const controls = document.createElement("div");
    Object.assign(controls.style, {
      position: "absolute", bottom: "60px", left: "50%",
      transform: "translateX(-50%)", display: "flex", gap: "8px", zIndex: "10"
    });
    slides.forEach((_, i) => {
      const dot = document.createElement("button");
      dot.className = "carousel-dot";
      dot.setAttribute("aria-label", `Slide ${i + 1}`);
      Object.assign(dot.style, {
        width: "10px", height: "10px", borderRadius: "50%",
        background: i === 0 ? "#ff9900" : "rgba(255,255,255,.6)",
        border: "none", cursor: "pointer", padding: "0",
        transition: "background .3s, transform .3s"
      });
      dot.addEventListener("click", () => goto(i));
      controls.append(dot);
    });

    // Prev / Next arrows
    const makeArrow = (label, side, direction) => {
      const btn = document.createElement("button");
      btn.setAttribute("aria-label", label);
      Object.assign(btn.style, {
        position: "absolute", top: "50%", [side]: "16px",
        transform: "translateY(-50%)", zIndex: "10",
        background: "rgba(0,0,0,.35)", color: "#fff",
        border: "none", borderRadius: "50%", width: "40px", height: "40px",
        fontSize: "1.3rem", cursor: "pointer", transition: "background .2s"
      });
      btn.textContent = direction === -1 ? "‹" : "›";
      btn.addEventListener("mouseenter", () => btn.style.background = "rgba(0,0,0,.65)");
      btn.addEventListener("mouseleave", () => btn.style.background = "rgba(0,0,0,.35)");
      btn.addEventListener("click", () => goto(current + direction));
      return btn;
    };

    hero.style.position = "relative";
    hero.style.overflow = "hidden";
    hero.append(makeArrow("Previous", "left", -1));
    hero.append(makeArrow("Next", "right", 1));
    hero.append(controls);

    goto(0);
    timer = setInterval(() => goto(current + 1), 5000);

    // Pause on hover
    hero.addEventListener("mouseenter", () => clearInterval(timer));
    hero.addEventListener("mouseleave", () => {
      timer = setInterval(() => goto(current + 1), 5000);
    });

    // Swipe support
    let startX = 0;
    hero.addEventListener("touchstart", e => startX = e.touches[0].clientX, { passive: true });
    hero.addEventListener("touchend", e => {
      const diff = startX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 40) goto(current + (diff > 0 ? 1 : -1));
    });
  };

  const goto = (idx) => {
    const hero = $(".hero-section");
    if (!hero) return;
    const n = slides.length;
    current = ((idx % n) + n) % n;
    const slide = slides[current];

    hero.style.backgroundImage = `url('${slide.bg}')`;
    hero.style.transition = "background-image .5s";

    // Update dots
    $$(".carousel-dot").forEach((d, i) => {
      d.style.background = i === current ? "#ff9900" : "rgba(255,255,255,.6)";
      d.style.transform = i === current ? "scale(1.3)" : "scale(1)";
    });

    // Update hero message
    const msg = $(".hero-msg");
    if (msg) {
      msg.style.opacity = "0";
      setTimeout(() => {
        msg.innerHTML = `<p>${slide.msg} <a href="#" style="color:#007180;font-weight:bold;">${slide.cta} →</a></p>`;
        msg.style.transition = "opacity .4s";
        msg.style.opacity = "0.95";
      }, 200);
    }
  };

  return { init };
})();

/* ============================================================
   6. PRODUCT CARDS — inject "Add to Cart" buttons
   ============================================================ */
const Products = (() => {
  const catalogue = [
    { id: "p1", name: "Health & Personal Care Kit", price: 1299, img: "box1_image.jpg", box: ".box1" },
    { id: "p2", name: "Premium Home & Kitchen Set", price: 2499, img: "box2_image.jpg", box: ".box2" },
    { id: "p3", name: "Home Improvement Tools", price: 3799, img: "box3_image.jpg", box: ".box3" },
    { id: "p4", name: "Latest Smartphone", price: 49999, img: "box4_image.jpg", box: ".box4" },
    { id: "p5", name: "Cosmetics Gift Set", price: 899, img: "box5_image.jpg", box: ".box5" },
    { id: "p6", name: "Pet Care Bundle", price: 1599, img: "box6_image.jpg", box: ".box6" },
    { id: "p7", name: "New Arrivals Toy Pack", price: 799, img: "box7_image.jpg", box: ".box7" },
    { id: "p8", name: "Fashion Trends Collection", price: 2199, img: "box8_image.jpg", box: ".box8" }
  ];

  const init = () => {
    catalogue.forEach(prod => {
      const box = $(prod.box);
      if (!box) return;
      const content = $(".box-content", box);
      if (!content) return;

      // Price tag
      const priceEl = document.createElement("p");
      priceEl.style.cssText = "color:#B12704;font-weight:bold;margin:4px 0;font-size:0.95rem;";
      priceEl.textContent = `₹${prod.price.toLocaleString("en-IN")}`;

      // Stars
      const stars = document.createElement("p");
      stars.style.cssText = "color:#ff9900;font-size:0.85rem;margin:2px 0;";
      const rating = (3.5 + Math.random() * 1.5).toFixed(1);
      stars.innerHTML = `${"★".repeat(Math.round(rating))}${"☆".repeat(5 - Math.round(rating))} <span style="color:#666;font-size:0.75rem;">(${Math.floor(Math.random()*5000+200)})</span>`;

      // Add to Cart button
      const btn = document.createElement("button");
      btn.className = "add-to-cart-btn";
      btn.textContent = "Add to Cart";
      Object.assign(btn.style, {
        marginTop: "8px", padding: "7px 16px",
        background: "#FFD814", border: "1px solid #FCD200",
        borderRadius: "20px", cursor: "pointer", fontSize: "0.82rem",
        fontWeight: "bold", width: "100%", transition: "all .2s"
      });
      btn.addEventListener("mouseenter", () => {
        btn.style.background = "#F7CA00";
        btn.style.transform = "scale(1.02)";
      });
      btn.addEventListener("mouseleave", () => {
        btn.style.background = "#FFD814";
        btn.style.transform = "scale(1)";
      });
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        Cart.add(prod);
        // Bounce animation on cart icon
        $$(".nav-cart i").forEach(icon => {
          icon.style.transform = "scale(1.4)";
          setTimeout(() => icon.style.transform = "scale(1)", 200);
        });
      });

      content.insertBefore(stars, content.querySelector("p"));
      content.insertBefore(priceEl, content.querySelector("p"));
      content.append(btn);

      // Hover lift on box
      box.style.transition = "transform .2s, box-shadow .2s";
      box.addEventListener("mouseenter", () => {
        box.style.transform = "translateY(-4px)";
        box.style.boxShadow = "0 8px 24px rgba(0,0,0,.12)";
      });
      box.addEventListener("mouseleave", () => {
        box.style.transform = "";
        box.style.boxShadow = "";
      });
    });
  };

  return { init };
})();

/* ============================================================
   7. STICKY HEADER
   ============================================================ */
const StickyHeader = (() => {
  const init = () => {
    const header = $("header");
    if (!header) return;
    let lastY = 0;

    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      if (y > 80) {
        header.style.position = "sticky";
        header.style.top = "0";
        header.style.zIndex = "100";
        header.style.boxShadow = "0 2px 8px rgba(0,0,0,.3)";
      } else {
        header.style.boxShadow = "";
      }
      lastY = y;
    }, { passive: true });
  };
  return { init };
})();

/* ============================================================
   8. BACK TO TOP
   ============================================================ */
const BackToTop = (() => {
  const init = () => {
    const panel = $(".foot-panel1");
    if (!panel) return;
    panel.style.cursor = "pointer";
    panel.style.transition = "background .2s";
    panel.addEventListener("mouseenter", () => panel.style.background = "#485769");
    panel.addEventListener("mouseleave", () => panel.style.background = "");
    panel.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  };
  return { init };
})();

/* ============================================================
   9. LAZY LOAD (box images)
   ============================================================ */
const LazyLoad = (() => {
  const init = () => {
    if (!("IntersectionObserver" in window)) return;
    const imgs = $$(".box-img");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          el.style.opacity = "0";
          el.style.transform = "translateY(16px)";
          el.style.transition = "opacity .5s ease, transform .5s ease";
          requestAnimationFrame(() => {
            el.style.opacity = "1";
            el.style.transform = "translateY(0)";
          });
          observer.unobserve(el);
        }
      });
    }, { threshold: 0.15 });
    imgs.forEach(img => observer.observe(img));
  };
  return { init };
})();

/* ============================================================
   10. DELIVERY ADDRESS — Geolocation
   ============================================================ */
const DeliveryAddress = (() => {
  const init = () => {
    const addEl = $(".add-second");
    if (!addEl) return;
    const addrDiv = $(".nav-address");
    if (addrDiv) {
      addrDiv.style.cursor = "pointer";
      addrDiv.title = "Click to update location";
      addrDiv.addEventListener("click", () => {
        if (!navigator.geolocation) {
          Toast.show("Geolocation not supported", "error"); return;
        }
        Toast.show("Detecting your location…", "info");
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            try {
              const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&format=json`
              );
              const data = await res.json();
              const city = data.address.city || data.address.town || data.address.village || "Your city";
              addEl.textContent = city;
              Toast.show(`Delivering to ${city} 📦`);
            } catch {
              Toast.show("Could not fetch location", "error");
            }
          },
          () => Toast.show("Location permission denied", "error")
        );
      });
    }
  };
  return { init };
})();

/* ============================================================
   11. PANEL "ALL" — keyboard focus menu
   ============================================================ */
const Panel = (() => {
  const init = () => {
    const allBtn = $(".panel-all");
    if (!allBtn) return;
    allBtn.setAttribute("tabindex", "0");
    allBtn.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        const menu = $(".panel-menu", allBtn);
        if (menu) menu.style.display = menu.style.display === "block" ? "none" : "block";
      }
    });
  };
  return { init };
})();

/* ============================================================
   12. CART BADGE — style enhancement
   ============================================================ */
const styleBadge = () => {
  $$(".cart-badge").forEach(badge => {
    Object.assign(badge.style, {
      position: "absolute", top: "2px", right: "-6px",
      background: "#FF9900", color: "#111", fontSize: "0.72rem",
      padding: "1px 5px", borderRadius: "10px", fontWeight: "bold",
      display: "none", minWidth: "18px", textAlign: "center"
    });
  });

  // Wrap nav-cart in position relative for badge
  $$(".nav-cart").forEach(el => {
    el.style.position = "relative";
    el.style.cursor = "pointer";
  });
};

/* ============================================================
   BOOT
   ============================================================ */
document.addEventListener("DOMContentLoaded", () => {
  Toast.init();
  styleBadge();
  Cart.badge();           // restore badge from localStorage
  Drawer.init();
  Search.init();
  Carousel.init();
  Products.init();
  StickyHeader.init();
  BackToTop.init();
  LazyLoad.init();
  DeliveryAddress.init();
  Panel.init();

  console.log(
    "%c Amazon Clone JS loaded ✔",
    "color:#fff;background:#FF9900;padding:4px 10px;border-radius:4px;font-weight:bold;"
  );
});