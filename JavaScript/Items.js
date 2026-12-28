// Items.js - MSSQL version with pagination, no stock display, clickable cards
document.addEventListener('DOMContentLoaded', () => {
  const BASE = 'http://localhost:3000';
  const ITEMS_PER_PAGE = 8;

  const productGrid = document.getElementById('productGrid');
  const productsCount = document.getElementById('productsCount');
  const categoryItems = document.querySelectorAll('.category-item');
  const searchInput = document.querySelector('.search-input');

  if (!productGrid) return;

  let allProducts = [];
  let filteredProducts = [];
  let currentPage = 1;
  let currentFilter = { category: 'all' };

  const CAT_MAP = {
    'mens':   "Men's Uniform",
    'womens': "Women's Uniform",
    'unisex': 'Unisex Uniform'
  };
  const SUB_MAP = {
    'senior':  'Senior Highschool',
    'junior':  'Junior Highschool',
    'college': 'College',
    'staff':   'Staff & Faculty',
    'pe':      'PE Uniform',
    'general': 'Washday Shirt'
  };

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // ── FETCH ─────────────────────────────────────────────────────
  async function fetchProducts(filter = {}) {
    try {
      productGrid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:2rem;color:#999;">Loading products...</div>';
      const params = new URLSearchParams();

      if (filter.category && filter.category !== 'all') {
        params.append('category', CAT_MAP[filter.category] || filter.category);
        if (filter.subcategory) params.append('subcategory', SUB_MAP[filter.subcategory] || filter.subcategory);
      }
      if (filter.unisexSub) {
        params.append('category', 'Unisex Uniform');
        params.append('subcategory', SUB_MAP[filter.unisexSub] || filter.unisexSub);
      }

      // Only show active/available products to users
      params.append('active', 'true');

      const url = params.toString() ? `${BASE}/api/products?${params}` : `${BASE}/api/products?active=true`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);

      allProducts = await response.json();
      filteredProducts = allProducts;
      currentPage = 1;
      renderPage();
    } catch (error) {
      showError(error);
    }
  }

  // ── RENDER PAGE ───────────────────────────────────────────────
  function renderPage() {
    const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const pageProducts = filteredProducts.slice(start, start + ITEMS_PER_PAGE);

    if (productsCount) {
      productsCount.textContent = `Showing ${filteredProducts.length} product${filteredProducts.length !== 1 ? 's' : ''}`;
    }

    if (filteredProducts.length === 0) {
      productGrid.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:3rem;color:#999;">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="opacity:0.3;margin-bottom:1rem;">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <p style="font-size:1.2rem;margin:0;">No products found</p>
          <p style="font-size:0.9rem;opacity:0.7;">Try a different category</p>
        </div>`;
      removePagination();
      return;
    }

    productGrid.innerHTML = '';
    pageProducts.forEach(product => {
      const card = document.createElement('div');
      card.className = 'product-card';
      card.style.cursor = 'pointer';
      card.style.transition = 'transform 0.2s, box-shadow 0.2s';

      card.addEventListener('mouseenter', () => {
        card.style.transform = 'translateY(-4px)';
        card.style.boxShadow = '0 8px 24px rgba(0,0,0,0.15)';
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
        card.style.boxShadow = '';
      });

      const productId = product.product_id || product._id;
      card.addEventListener('click', () => {
        window.location.href = `/Html/ProductDetail.html?id=${productId}`;
      });

      const imageUrl = product.imageUrl || 'https://via.placeholder.com/400x300?text=No+Image';
      const safeName = escapeHtml(product.name || 'Unnamed Product');
      const safeDescription = escapeHtml(product.description || 'No description available');
      const safePrice = product.price ? parseFloat(product.price).toFixed(2) : '0.00';

      card.innerHTML = `
        <div class="product-image-container">
          <img src="${imageUrl}" alt="${safeName}"
            onerror="this.onerror=null;this.src='https://via.placeholder.com/400x300?text=No+Image';"
            loading="lazy">
        </div>
        <div class="product-info">
          <h3 class="product-name">${safeName}</h3>
          <p style="margin:0 0 0.75rem 0;color:#999;font-size:0.9rem;line-height:1.5;
            display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
            ${safeDescription}
          </p>
          <div style="margin-top:1rem;">
            <p style="margin:0;color:#667eea;font-size:1.25rem;font-weight:700;">₱${safePrice}</p>
          </div>
        </div>`;

      productGrid.appendChild(card);
    });

    renderPagination(totalPages);
  }

  // ── PAGINATION ────────────────────────────────────────────────
  function renderPagination(totalPages) {
    removePagination();
    if (totalPages <= 1) return;

    const paginationDiv = document.createElement('div');
    paginationDiv.id = 'pagination';
    paginationDiv.style.cssText = `
      grid-column: 1/-1;
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 0.5rem;
      padding: 1.5rem 0;
      margin-top: 1rem;
    `;

    // Prev button
    const prevBtn = document.createElement('button');
    prevBtn.textContent = '← Prev';
    prevBtn.disabled = currentPage === 1;
    stylePageBtn(prevBtn, false);
    prevBtn.addEventListener('click', () => { currentPage--; renderPage(); window.scrollTo(0,0); });
    paginationDiv.appendChild(prevBtn);

    // Page number buttons
    for (let i = 1; i <= totalPages; i++) {
      const btn = document.createElement('button');
      btn.textContent = i;
      stylePageBtn(btn, i === currentPage);
      btn.addEventListener('click', () => { currentPage = i; renderPage(); window.scrollTo(0,0); });
      paginationDiv.appendChild(btn);
    }

    // Next button
    const nextBtn = document.createElement('button');
    nextBtn.textContent = 'Next →';
    nextBtn.disabled = currentPage === totalPages;
    stylePageBtn(nextBtn, false);
    nextBtn.addEventListener('click', () => { currentPage++; renderPage(); window.scrollTo(0,0); });
    paginationDiv.appendChild(nextBtn);

    productGrid.appendChild(paginationDiv);
  }

  function stylePageBtn(btn, isActive) {
    btn.style.cssText = `
      padding: 0.5rem 1rem;
      border: 2px solid ${isActive ? '#1a237e' : '#ddd'};
      border-radius: 6px;
      background: ${isActive ? '#1a237e' : '#fff'};
      color: ${isActive ? '#fff' : '#333'};
      cursor: ${btn.disabled ? 'not-allowed' : 'pointer'};
      font-weight: 600;
      font-size: 0.9rem;
      opacity: ${btn.disabled ? 0.4 : 1};
      transition: all 0.15s;
    `;
  }

  function removePagination() {
    const existing = document.getElementById('pagination');
    if (existing) existing.remove();
  }

  // ── ERROR ─────────────────────────────────────────────────────
  function showError(error) {
    productGrid.innerHTML = `
      <div style="padding:2rem;text-align:center;grid-column:1/-1;">
        <p style="color:#f44336;font-weight:bold;font-size:1.1em;">❌ Error Loading Products</p>
        <p style="color:#999;margin-top:0.5rem;">${escapeHtml(error.message)}</p>
        <button onclick="location.reload()"
          style="margin-top:1rem;padding:0.75rem 1.5rem;background:#667eea;color:white;border:none;border-radius:6px;cursor:pointer;font-size:1rem;">
          Retry
        </button>
      </div>`;
  }

  // ── CATEGORY FILTER ───────────────────────────────────────────
  categoryItems.forEach(item => {
    item.addEventListener('click', () => {
      categoryItems.forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      const category = item.dataset.category;
      if (!category) return;

      if (category === 'all') {
        currentFilter = { category: 'all' };
      } else if (category === 'pe' || category === 'general') {
        currentFilter = { unisexSub: category };
      } else if (category.includes('-')) {
        const [cat, sub] = category.split('-');
        currentFilter = { category: cat, subcategory: sub };
      } else {
        currentFilter = { category };
      }
      fetchProducts(currentFilter);
    });
  });

  // ── SEARCH ────────────────────────────────────────────────────
  if (searchInput) {
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      const query = e.target.value.toLowerCase().trim();
      searchTimeout = setTimeout(() => {
        if (query === '') {
          filteredProducts = allProducts;
        } else {
          filteredProducts = allProducts.filter(p =>
            (p.name && p.name.toLowerCase().includes(query)) ||
            (p.description && p.description.toLowerCase().includes(query)) ||
            (p.category && p.category.toLowerCase().includes(query))
          );
        }
        currentPage = 1;
        renderPage();
      }, 300);
    });
  }

  // Initial load
  fetchProducts(currentFilter);
});