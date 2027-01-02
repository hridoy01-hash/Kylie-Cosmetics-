/* ED Product card — loaded on every page from layout/theme.liquid so cards added later (favorites page) work too. */
if (!customElements.get('ed-product-card')) {
  customElements.define('ed-product-card', class EdProductCard extends HTMLElement {
    connectedCallback() {
      if (window.EdTheme && EdTheme.wishlist) EdTheme.wishlist.sync(this);
      const json = this.querySelector('[data-ed-card-json]');
      this.variants = json ? JSON.parse(json.textContent) : [];
      this.form = this.querySelector('[data-ed-card-form]');
      if (!this.form) return;

      this.qtyInput = this.form.querySelector('[data-ed-qty-input]');
      this.variantInput = this.form.querySelector('[data-ed-card-variant]');
      this.atc = this.form.querySelector('[data-ed-card-atc]');

      this.form.querySelectorAll('[data-ed-qty]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const next = Math.max(1, (parseInt(this.qtyInput.value, 10) || 1) + Number(btn.dataset.edQty));
          this.qtyInput.value = next;
        });
      });

      this.querySelectorAll('.ed-card__swatch').forEach((sw) => {
        sw.addEventListener('click', () => this.selectVariant(Number(sw.dataset.variantId), sw));
      });

      // Second image shows again on the next hover after a shade was picked
      this.addEventListener('mouseleave', () => this.classList.remove('is-shade-picked'));

      this.form.addEventListener('submit', (e) => this.onSubmit(e));
    }

    money(cents) { return window.EdTheme ? EdTheme.formatMoney(cents) : (cents / 100).toFixed(2); }

    selectVariant(id, swatch) {
      const v = this.variants.find((x) => x.id === id);
      if (!v) return;
      this.current = v;
      this.variantInput.value = v.id;

      // Free products: 1 per cart, no quantity picker
      this.form.querySelector('[data-ed-card-qty]').hidden = v.free;
      if (v.free) this.qtyInput.value = 1;

      this.querySelectorAll('.ed-card__swatch').forEach((s) => {
        const on = s === swatch;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-checked', on ? 'true' : 'false');
      });

      this.querySelectorAll('[data-ed-card-title]').forEach((el) => { el.textContent = v.label; });

      const priceHtml = '<span class="ed-card__price-now">' + this.money(v.price) + '</span>' +
        (v.compare > v.price ? '<s class="ed-card__price-was">' + this.money(v.compare) + '</s>' : '');
      this.querySelectorAll('[data-ed-card-price]').forEach((el) => { el.innerHTML = priceHtml; });

      if (v.image) {
        const img = this.querySelector('.ed-card__img');
        if (img) { img.removeAttribute('srcset'); img.src = v.image; }
        this.classList.add('is-shade-picked');
      }
      this.querySelectorAll('[data-ed-card-link]').forEach((a) => { a.href = v.url; });
      this.renderAtc(v);
    }

    renderAtc(v) {
      const label = this.atc.querySelector('[data-ed-atc-label]');
      const add = this.atc.dataset.addLabel || 'add to bag';
      if (!v.available) {
        this.atc.disabled = true;
        label.textContent = (window.EdTheme && EdTheme.strings.soldOut) || 'sold out';
        return;
      }
      this.atc.disabled = false;
      label.innerHTML = add + ' - ' + (v.compare > v.price
        ? '<span class="ed-card__atc-sale">' + this.money(v.price) + '</span> <s class="ed-card__atc-was">' + this.money(v.compare) + '</s>'
        : this.money(v.price));
    }

    onSubmit(e) {
      e.preventDefault();
      if (!window.EdTheme || this.atc.disabled) return;
      const label = this.atc.querySelector('[data-ed-atc-label]');
      const original = label.innerHTML;
      this.atc.disabled = true;
      label.textContent = EdTheme.strings.adding;
      EdTheme.addToCart(this.variantInput.value, this.qtyInput.value)
        .then(() => { label.textContent = EdTheme.strings.added; })
        .catch((err) => { label.textContent = err.message; })
        .finally(() => {
          setTimeout(() => { label.innerHTML = original; this.atc.disabled = false; }, 1600);
        });
    }
  });
}

/* Simple add buttons: <button data-ed-quick-add="{variant id}"> (complete your ritual, related products) */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-ed-quick-add]');
  if (!btn || btn.disabled || !window.EdTheme) return;
  const original = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = EdTheme.strings.adding;
  EdTheme.addToCart(btn.dataset.edQuickAdd, 1)
    .then(() => { btn.textContent = EdTheme.strings.added; })
    .catch((err) => { btn.textContent = err.message; })
    .finally(() => { setTimeout(() => { btn.innerHTML = original; btn.disabled = false; }, 1400); });
});
