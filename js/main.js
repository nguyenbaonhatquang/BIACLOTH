// js/main.js (FIXED - add defensive checks and error handling)

const PRODUCTS_URL = 'data/products.json'; // ensure this path is correct relative to index.html
let products = [];
let filtered = [];
let cart = JSON.parse(localStorage.getItem('cart') || '[]');

const productsEl = document.getElementById('products');
const searchEl = document.getElementById('search');
const cartCountEl = document.getElementById('cartCount');
const sortEl = document.getElementById('sort');
const paginationEl = document.getElementById('pagination');

// Defensive: ensure DOM elements exist
if (!productsEl || !searchEl || !cartCountEl || !sortEl || !paginationEl) {
  console.error('Missing one or more required DOM elements. Please check that your HTML contains elements with IDs: products, search, cartCount, sort, pagination');
  // throw a clear error so stack shows in console with location
  throw new Error('Initialization failed: required DOM elements not found.');
}

let state = { page: 1, perPage: 10 };

function updateCartUI(){
  cartCountEl.textContent = cart.length;
  localStorage.setItem('cart', JSON.stringify(cart));
}

function renderProducts(){
  const start = (state.page-1)*state.perPage;
  const end = start + state.perPage;
  const slice = filtered.slice(start,end);

  if (slice.length === 0) {
    productsEl.innerHTML = '<p style="color:#666">Không có sản phẩm phù hợp.</p>';
  } else {
    productsEl.innerHTML = slice.map(p => `
      <article class="product">
        <div class="img">Ảnh SP</div>
        <div class="title">${escapeHtml(p.title)}</div>
        <div class="price">${Number(p.price).toLocaleString()}₫</div>
        <div class="actions">
          <button onclick="addToCart(${p.id})">Thêm vào giỏ</button>
          <button onclick="viewDetail(${p.id})">Xem</button>
        </div>
      </article>
    `).join('');
  }
  renderPagination();
}

function renderPagination(){
  const total = Math.max(1, Math.ceil(filtered.length / state.perPage));
  paginationEl.innerHTML = '';
  for(let i=1;i<=total;i++){
    const btn = document.createElement('button');
    btn.textContent = i;
    btn.style.padding = '6px 8px';
    if(i===state.page){
      btn.style.fontWeight='700';
      btn.style.background = '#111'; btn.style.color = '#fff';
    }
    btn.onclick = ()=>{ state.page=i; renderProducts() };
    paginationEl.appendChild(btn);
  }
}

function addToCart(id){
  const p = products.find(x=>x.id===id);
  if(!p) { alert('Sản phẩm không tồn tại'); return; }
  cart.push({...p, qty:1});
  updateCartUI();
  // avoid blocking UI with alert in production; kept for prototype
  alert('Đã thêm vào giỏ: ' + p.title);
}

function viewDetail(id){ alert('Xem chi tiết sản phẩm id='+id) }

function applyFilters(){
  const q = (searchEl.value || '').trim().toLowerCase();
  filtered = products.filter(p => (p.title || '').toLowerCase().includes(q));
  const sort = sortEl.value;
  if(sort === 'price-asc') filtered.sort((a,b)=>a.price-b.price)
  if(sort === 'price-desc') filtered.sort((a,b)=>b.price-a.price)
  state.page = 1;
  renderProducts();
}

async function init(){
  try {
    // fetch products
    const res = await fetch(PRODUCTS_URL, { cache: 'no-store' });
    if (!res.ok) {
      // helpful error message about common mistakes
      throw new Error(`Failed to fetch products.json (status ${res.status}). Check that "${PRODUCTS_URL}" exists and you're serving files via a local server (Live Server / http-server).`);
    }
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('products.json must be an array of products');
    products = data;
    filtered = products.slice();

    // init UI
    updateCartUI();
    renderProducts();

  } catch (err) {
    // friendly error UI + console details
    console.error('Initialization error:', err);
    productsEl.innerHTML = `<div style="color:#900; padding:12px; border:1px solid #fdd; background:#fff7f7;">
      Lỗi khi khởi tạo dữ liệu: ${escapeHtml(String(err.message))}<br/>
      <small>Hãy kiểm tra console (F12 → Console) để biết chi tiết.</small>
    </div>`;
    // Re-throw so stacktrace still appears if dev wants it
    throw err;
  }
}

// small helper to avoid XSS when injecting strings
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, function(m){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]; });
}

// wire events
searchEl.addEventListener('input', ()=>{ applyFilters(); });
sortEl.addEventListener('change', ()=>{ applyFilters(); });

// expose for inline onclicks
window.addToCart = addToCart;
window.viewDetail = viewDetail;

// start
init();
