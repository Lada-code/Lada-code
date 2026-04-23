const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host {
      display: block;
      width: 100%;
      --fc-primary: #2563eb;
      --fc-bg: #ffffff;
      --fc-border: #dbe3f2;
      --fc-text: #0f172a;
      --fc-muted: #64748b;
      --fc-radius: 18px;
      --fc-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);
    }

    .root {
      background: var(--fc-bg);
      border: 1px solid var(--fc-border);
      border-radius: var(--fc-radius);
      box-shadow: var(--fc-shadow);
      overflow: hidden;
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.9rem 1rem;
      border-bottom: 1px solid var(--fc-border);
      color: var(--fc-muted);
      font-size: 0.92rem;
    }

    .card {
      position: relative;
      min-height: 220px;
      perspective: 1000px;
      padding: 1rem;
      background: linear-gradient(180deg, #ffffff 0%, #fbfdff 100%);
    }

    .inner {
      position: relative;
      width: 100%;
      min-height: 190px;
      transform-style: preserve-3d;
      transition: transform 0.5s ease;
      cursor: pointer;
      border-radius: 14px;
    }

    .inner.flipped {
      transform: rotateY(180deg);
    }

    .face {
      position: absolute;
      inset: 0;
      backface-visibility: hidden;
      border-radius: 14px;
      border: 1px solid #e2e8f0;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      gap: 0.75rem;
      padding: 1.2rem;
      box-sizing: border-box;
      color: var(--fc-text);
      font-size: clamp(1rem, 1.4vw, 1.2rem);
      font-weight: 600;
    }

    .face.back {
      transform: rotateY(180deg);
      background: #f8fbff;
    }

    .meta {
      font-size: 0.8rem;
      color: var(--fc-muted);
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.85rem 1rem 1rem;
      gap: 0.75rem;
      border-top: 1px solid var(--fc-border);
      flex-wrap: wrap;
    }

    .group {
      display: flex;
      gap: 0.5rem;
    }

    button {
      border: 1px solid #cbd5e1;
      background: #fff;
      color: #0f172a;
      border-radius: 10px;
      font-size: 0.9rem;
      padding: 0.5rem 0.75rem;
      cursor: pointer;
      transition: 0.2s ease;
    }

    button:hover {
      border-color: #94a3b8;
      transform: translateY(-1px);
    }

    button.primary {
      background: var(--fc-primary);
      color: #fff;
      border-color: var(--fc-primary);
    }

    button:disabled {
      opacity: 0.45;
      cursor: not-allowed;
      transform: none;
    }
  </style>

  <section class="root" part="root">
    <header class="header">
      <span data-role="counter"></span>
      <span data-role="direction"></span>
    </header>

    <div class="card" part="card">
      <div class="inner" data-role="inner">
        <article class="face front" data-role="front"></article>
        <article class="face back" data-role="back"></article>
      </div>
    </div>

    <footer class="controls">
      <div class="group">
        <button data-action="prev" type="button">◀ Назад</button>
        <button data-action="next" type="button">Вперёд ▶</button>
      </div>
      <div class="group">
        <button data-action="flip" class="primary" type="button">Показать ответ</button>
        <button data-action="shuffle" type="button">Перемешать</button>
      </div>
    </footer>
  </section>
`;

class FlashcardsWidget extends HTMLElement {
  static get observedAttributes() {
    return ['direction'];
  }

  #cards = [];
  #index = 0;
  #flipped = false;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.append(template.content.cloneNode(true));
  }

  connectedCallback() {
    this.#bindEvents();
    this.#render();
  }

  attributeChangedCallback() {
    this.#render();
  }

  set cards(value) {
    this.#cards = Array.isArray(value) ? value.filter(Boolean) : [];
    this.#index = 0;
    this.#flipped = false;
    this.#render();
  }

  get cards() {
    return this.#cards;
  }

  get direction() {
    const value = this.getAttribute('direction');
    return value === 'backToFront' ? 'backToFront' : 'frontToBack';
  }

  #bindEvents() {
    const root = this.shadowRoot;
    root.querySelector('[data-action="prev"]').addEventListener('click', () => {
      if (!this.#cards.length) return;
      this.#index = (this.#index - 1 + this.#cards.length) % this.#cards.length;
      this.#flipped = false;
      this.#render();
    });

    root.querySelector('[data-action="next"]').addEventListener('click', () => {
      if (!this.#cards.length) return;
      this.#index = (this.#index + 1) % this.#cards.length;
      this.#flipped = false;
      this.#render();
    });

    root.querySelector('[data-action="flip"]').addEventListener('click', () => {
      if (!this.#cards.length) return;
      this.#flipped = !this.#flipped;
      this.#render();
    });

    root.querySelector('[data-role="inner"]').addEventListener('click', () => {
      if (!this.#cards.length) return;
      this.#flipped = !this.#flipped;
      this.#render();
    });

    root.querySelector('[data-action="shuffle"]').addEventListener('click', () => {
      if (this.#cards.length < 2) return;
      this.#cards = [...this.#cards]
        .map((item) => ({ item, rank: Math.random() }))
        .sort((a, b) => a.rank - b.rank)
        .map(({ item }) => item);
      this.#index = 0;
      this.#flipped = false;
      this.#render();
    });
  }

  #render() {
    if (!this.shadowRoot) return;

    const counter = this.shadowRoot.querySelector('[data-role="counter"]');
    const direction = this.shadowRoot.querySelector('[data-role="direction"]');
    const front = this.shadowRoot.querySelector('[data-role="front"]');
    const back = this.shadowRoot.querySelector('[data-role="back"]');
    const inner = this.shadowRoot.querySelector('[data-role="inner"]');
    const flipButton = this.shadowRoot.querySelector('[data-action="flip"]');

    if (!this.#cards.length) {
      counter.textContent = 'Нет карточек';
      direction.textContent = 'Добавьте данные';
      front.innerHTML = '<span>Передайте cards: [{ front, back, meta? }]</span>';
      back.innerHTML = '<span>Здесь будет обратная сторона</span>';
      inner.classList.remove('flipped');
      flipButton.disabled = true;
      return;
    }

    const card = this.#cards[this.#index];
    const { frontText, backText } = this.#resolveSides(card);

    counter.textContent = `Карточка ${this.#index + 1} из ${this.#cards.length}`;
    direction.textContent = this.direction === 'frontToBack' ? 'Вопрос → Ответ' : 'Ответ → Вопрос';

    front.innerHTML = `<span>${this.#escape(frontText)}</span>${card.meta ? `<span class="meta">${this.#escape(card.meta)}</span>` : ''}`;
    back.innerHTML = `<span>${this.#escape(backText)}</span>${card.meta ? `<span class="meta">${this.#escape(card.meta)}</span>` : ''}`;

    inner.classList.toggle('flipped', this.#flipped);
    flipButton.disabled = false;
    flipButton.textContent = this.#flipped ? 'Показать вопрос' : 'Показать ответ';
  }

  #resolveSides(card) {
    const front = card.front ?? '';
    const back = card.back ?? '';

    if (this.direction === 'backToFront') {
      return { frontText: back, backText: front };
    }

    return { frontText: front, backText: back };
  }

  #escape(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

customElements.define('flashcards-widget', FlashcardsWidget);
