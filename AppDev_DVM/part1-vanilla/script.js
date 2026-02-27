(() => {

  const $events = document.getElementById('eventsContainer');
  const $empty = document.getElementById('emptyState');
  const $search = document.getElementById('search');
  const $sort   = document.getElementById('sort');
  const $catBar = document.getElementById('categoryBar');
  const $reset  = document.getElementById('resetBtn');

  const $statTotal   = document.getElementById('stat-total');
  const $statPopular = document.getElementById('stat-popular');

  const $lineupWrap  = document.getElementById('lineupContainer');
  const $lineupEmpty = document.getElementById('lineupEmpty');

  const state = {
    search: '',
    category: 'All',
    sort: 'day-asc',
    favorites: new Set(loadFavorites()),
  };

  function loadFavorites() {
    try {
      const raw = localStorage.getItem('favorites');
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }
  function saveFavorites() {
    localStorage.setItem('favorites', JSON.stringify([...state.favorites]));
  }
  const debounce = (fn, ms=250) => {
    let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  };

  function initCategories(){
    const cats = Array.from(new Set(events.map(e => e.category))).sort();
    const all = ['All', ...cats];
    $catBar.innerHTML = '';
    all.forEach(cat => {
      const btn = document.createElement('button');
      btn.textContent = cat;
      btn.className = 'category-btn' + (state.category === cat ? ' active' : '');
      btn.addEventListener('click', () => {
        state.category = cat;
        [...$catBar.children].forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        applyFilters();
      });
      $catBar.appendChild(btn);
    });
  }

  function renderEvents(list){
    $events.innerHTML = '';
    if (!list.length){
      $empty.classList.remove('hidden');
      return;
    }
    $empty.classList.add('hidden');

    list.forEach(ev => {
      const card = document.createElement('div');
      card.className = 'card';

      const title = document.createElement('div');
      title.className = 'title';
      title.textContent = ev.name;

      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.innerHTML = `
        <span class="chip">Category: ${ev.category}</span>
        <span class="chip">Day: ${ev.day}</span>
        <span class="chip">Time: ${ev.time}</span>
        <span class="chip">Venue: ${ev.venue}</span>
        <span class="chip">Regs: ${ev.registrations}</span>
      `;

      const row = document.createElement('div');
      row.className = 'row';

      const save = document.createElement('button');
      save.className = 'save-btn';
      const already = state.favorites.has(ev.id);
      save.textContent = already ? 'Saved to My Lineup' : 'Save to My Lineup';
      if (already) save.classList.add('saved');

      save.addEventListener('click', () => {
        if (state.favorites.has(ev.id)) return;
        state.favorites.add(ev.id);
        saveFavorites();
        save.classList.add('saved');
        save.textContent = 'Saved to My Lineup';
        renderLineup();
      });

      row.appendChild(save);

      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(row);
      $events.appendChild(card);
    });
  }

  function renderLineup(){
    const favList = events.filter(e => state.favorites.has(e.id));
    $lineupWrap.innerHTML = '';
    if (!favList.length){
      $lineupEmpty.classList.remove('hidden');
    } else {
      $lineupEmpty.classList.add('hidden');
    }
    favList.forEach(ev => {
      const item = document.createElement('div');
      item.className = 'lineup-item';
      item.innerHTML = `
        <div>
          <div><strong>${ev.name}</strong></div>
          <div class="muted">Day ${ev.day} • ${ev.time} • ${ev.venue}</div>
        </div>
      `;
      const remove = document.createElement('button');
      remove.className = 'remove-btn';
      remove.textContent = 'Remove';
      remove.addEventListener('click', () => {
        state.favorites.delete(ev.id);
        saveFavorites();
        renderLineup();
        applyFilters();
      });
      item.appendChild(remove);
      $lineupWrap.appendChild(item);
    });
  }

  function updateStats(){
    $statTotal.textContent = events.length;
    const map = new Map();
    events.forEach(e => map.set(e.category, (map.get(e.category) || 0) + e.registrations));
    if (map.size === 0){ $statPopular.textContent = '—'; return; }
    let bestCat = null, bestSum = -1;
    for (const [cat,sum] of map){
      if (sum > bestSum){ bestSum = sum; bestCat = cat; }
    }
    $statPopular.textContent = `${bestCat} (${bestSum})`;
  }

  function applyFilters(){
    const q = state.search.trim().toLowerCase();

    let list = events.slice();

    if (q){
      list = list.filter(e => e.name.toLowerCase().includes(q));
    }
    if (state.category !== 'All'){
      list = list.filter(e => e.category === state.category);
    }
    if (state.sort === 'day-asc'){
      list.sort((a,b) => a.day - b.day || a.time.localeCompare(b.time));
    } else if (state.sort === 'reg-desc'){
      list.sort((a,b) => b.registrations - a.registrations || a.name.localeCompare(b.name));
    }

    renderEvents(list);
  }

  $search.addEventListener('input', debounce(e => {
    state.search = e.target.value;
    applyFilters();
  }, 200));

  $sort.addEventListener('change', e => {
    state.sort = e.target.value;
    applyFilters();
  });

  $reset.addEventListener('click', () => {
    state.search = '';
    state.category = 'All';
    state.sort = 'day-asc';
    $search.value = '';
    $sort.value = 'day-asc';
    initCategories(); 
    applyFilters();
  });

  function init(){
    initCategories();
    updateStats();
    renderLineup();
    applyFilters();
  }
  init();
})();
