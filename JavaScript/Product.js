// Product.js - Fixed for MSSQL with category mapping + availability toggle
const BASE = 'http://localhost:3000';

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
const CAT_REVERSE = Object.fromEntries(Object.entries(CAT_MAP).map(([k,v]) => [v,k]));
const SUB_REVERSE = Object.fromEntries(Object.entries(SUB_MAP).map(([k,v]) => [v,k]));

class ProductManagement {
  constructor() {
    this.products = [];
    this.currentProduct = null;
    this.isEditMode = false;
    this.token = null;
    this.checkAuthentication();
  }

  async checkAuthentication() {
    this.token = localStorage.getItem('adminToken');
    if (!this.token) { this.redirectToLogin(); return; }
    try {
      const response = await fetch(`${BASE}/api/admin/verify`, {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      if (!response.ok) throw new Error('Invalid token');
      const data = await response.json();
      this.addLogoutButton(data.user);
      this.init();
    } catch (error) {
      localStorage.removeItem('adminToken');
      this.redirectToLogin();
    }
  }

  redirectToLogin() { window.location.href = '/Html/login.html'; }

  addLogoutButton(user) {
    const headerActions = document.querySelector('.header-actions');
    if (headerActions && !headerActions.querySelector('.logout-btn')) {
      const userInfo = document.createElement('div');
      userInfo.style.cssText = 'display:flex;align-items:center;gap:1rem;margin-right:1rem;';
      userInfo.innerHTML = `
        <span style="color:white;font-size:14px;">Welcome, <strong>${user.username}</strong></span>
        <button class="logout-btn" style="padding:0.5rem 1rem;background:#f44336;color:white;border:none;border-radius:6px;cursor:pointer;font-weight:500;">Logout</button>
      `;
      headerActions.insertBefore(userInfo, headerActions.firstChild);
      userInfo.querySelector('.logout-btn').addEventListener('click', () => this.logout());
    }
  }

  logout() {
    if (confirm('Are you sure you want to logout?')) {
      localStorage.removeItem('adminToken');
      this.showNotification('Logged out successfully', 'success');
      setTimeout(() => { window.location.href = '/Html/login.html'; }, 1000);
    }
  }

  init() { this.bindEvents(); this.loadProducts(); }

  bindEvents() {
    document.getElementById('addProductBtn').addEventListener('click', () => this.openModal());
    document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
    document.getElementById('productModal').addEventListener('click', (e) => {
      if (e.target.id === 'productModal') this.closeModal();
    });
    document.getElementById('productForm').addEventListener('submit', (e) => {
      e.preventDefault(); this.handleFormSubmit();
    });
    document.getElementById('productImage').addEventListener('change', (e) => this.handleImagePreview(e));
  }

  async loadProducts() {
    try {
      const response = await fetch(`${BASE}/api/products`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      this.products = await response.json();
      this.renderProducts();
    } catch (error) {
      this.showNotification('Failed to load products', 'error');
      document.getElementById('productsContainer').innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:2rem;">
          <p style="color:#f44336;">Error loading products.</p>
          <button onclick="location.reload()" style="margin-top:1rem;padding:0.5rem 1rem;background:#667eea;color:white;border:none;border-radius:6px;cursor:pointer;">Retry</button>
        </div>`;
    }
  }

  renderProducts() {
    const container = document.getElementById('productsContainer');
    if (this.products.length === 0) {
      container.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:2rem;color:#999;"><p>No products yet. Click "Add New Product".</p></div>`;
      return;
    }
    container.innerHTML = this.products.map(product => {
      const isActive = product.is_active === true || product.is_active === 1;
      return `
        <div class="product-management-card" data-id="${product._id}" style="opacity:${isActive ? 1 : 0.65}">
          <div class="product-img-container">
            <img src="${product.imageUrl || 'https://via.placeholder.com/280x200'}"
                 alt="${this.escapeHtml(product.name)}"
                 onerror="this.src='https://via.placeholder.com/280x200'">
          </div>
          <div class="product-info">
            <div class="product-name">${this.escapeHtml(product.name)}</div>
            <div class="product-category">${product.category || ''} ${product.subcategory ? '- ' + product.subcategory : ''}</div>
            <div class="product-price">₱${parseFloat(product.price).toFixed(2)}</div>
            <div style="margin-top:0.4rem;">
              <span style="display:inline-block;padding:3px 10px;border-radius:999px;font-size:0.78rem;font-weight:600;
                background:${isActive ? '#e8f5e9' : '#ffebee'};
                color:${isActive ? '#2e7d32' : '#c62828'};
                border:1px solid ${isActive ? '#a5d6a7' : '#ef9a9a'};">
                ${isActive ? '✓ Available' : '✗ Unavailable'}
              </span>
            </div>
          </div>
          <div class="product-actions">
            <button class="edit-btn" onclick="productMgmt.editProduct('${product._id}')">Edit</button>
            <button onclick="productMgmt.toggleAvailability('${product._id}')"
              style="padding:0.4rem 0.8rem;border:none;border-radius:6px;cursor:pointer;font-size:0.85rem;font-weight:600;
                background:${isActive ? '#ff9800' : '#4caf50'};color:white;">
              ${isActive ? 'Set Unavailable' : 'Set Available'}
            </button>
            <button class="delete-btn" onclick="productMgmt.deleteProduct('${product._id}')">Delete</button>
          </div>
        </div>`;
    }).join('');
  }

  async toggleAvailability(productId) {
    try {
      const response = await fetch(`${BASE}/api/products/${productId}/toggle-active`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      this.showNotification(data.message, 'success');
      this.loadProducts();
    } catch (error) {
      this.showNotification('Failed to update availability', 'error');
    }
  }

  openModal(product = null) {
    this.isEditMode = !!product;
    this.currentProduct = product;
    document.getElementById('productForm').reset();
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('modalTitle').textContent = product ? 'Edit Product' : 'Add New Product';
    document.getElementById('submitBtn').textContent = product ? 'Update Product' : 'Add Product';
    if (product) {
      document.getElementById('productImage').removeAttribute('required');
      this.populateForm(product);
    } else {
      document.getElementById('productId').value = '';
      document.getElementById('productImage').setAttribute('required', 'required');
    }
    document.getElementById('productModal').style.display = 'flex';
  }

  closeModal() {
    document.getElementById('productModal').style.display = 'none';
    document.getElementById('productForm').reset();
    this.currentProduct = null;
    this.isEditMode = false;
  }

  populateForm(product) {
    document.getElementById('productId').value = product._id;
    document.getElementById('productName').value = product.name || '';
    const catKey = CAT_REVERSE[product.category] || product.category || '';
    document.getElementById('productCategory').value = catKey;
    document.getElementById('productCategory').dispatchEvent(new Event('change'));
    setTimeout(() => {
      const subKey = SUB_REVERSE[product.subcategory] || product.subcategory || '';
      document.getElementById('productSubcategory').value = subKey;
    }, 150);
    document.getElementById('productPrice').value = product.price || '';
    document.getElementById('productQuantity').value = product.Quantity || product.quantity || 0;
    document.getElementById('productDescription').value = product.description || '';
    if (product.imageUrl) {
      const preview = document.getElementById('imagePreview');
      preview.src = product.imageUrl;
      preview.style.display = 'block';
    }
  }

  handleImagePreview(e) {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const preview = document.getElementById('imagePreview');
        preview.src = ev.target.result;
        preview.style.display = 'block';
      };
      reader.readAsDataURL(file);
    }
  }

  async handleFormSubmit() {
    const formData = new FormData(document.getElementById('productForm'));
    const catShort = formData.get('category');
    const subShort = formData.get('subcategory');
    const productData = {
      name: formData.get('name'),
      category: CAT_MAP[catShort] || catShort,
      subcategory: SUB_MAP[subShort] || subShort,
      price: parseFloat(formData.get('price')),
      Quantity: parseInt(formData.get('Quantity')),
      description: formData.get('description')
    };

    const imageFile = formData.get('image');
    if (imageFile && imageFile.size > 0) {
      try {
        const base64Image = await this.convertImageToBase64(imageFile);
        productData.img = { data: base64Image, contentType: imageFile.type };
      } catch { this.showNotification('Failed to process image', 'error'); return; }
    } else if (this.isEditMode && this.currentProduct?.imageUrl) {
      productData.imageUrl = this.currentProduct.imageUrl;
    }

    try {
      const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${this.token}` };
      let response;
      if (this.isEditMode) {
        const id = document.getElementById('productId').value;
        response = await fetch(`${BASE}/api/products/${id}`, { method: 'PUT', headers, body: JSON.stringify(productData) });
      } else {
        response = await fetch(`${BASE}/api/products`, { method: 'POST', headers, body: JSON.stringify(productData) });
      }
      if (response.status === 401 || response.status === 403) {
        this.showNotification('Session expired. Please login again.', 'error');
        setTimeout(() => this.redirectToLogin(), 2000); return;
      }
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.details || `HTTP ${response.status}`);
      }
      this.showNotification(this.isEditMode ? 'Product updated!' : 'Product added!', 'success');
      this.closeModal();
      this.loadProducts();
    } catch (error) {
      this.showNotification(`Failed: ${error.message}`, 'error');
    }
  }

  async editProduct(productId) {
    const product = this.products.find(p => String(p._id) === String(productId));
    if (product) this.openModal(product);
  }

  async deleteProduct(productId) {
    const product = this.products.find(p => String(p._id) === String(productId));
    if (!product || !confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    try {
      const response = await fetch(`${BASE}/api/products/${productId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      this.showNotification('Product deleted!', 'success');
      this.loadProducts();
    } catch (error) {
      this.showNotification('Failed to delete product', 'error');
    }
  }

  convertImageToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  showNotification(message, type = 'info') {
    const n = document.createElement('div');
    n.style.cssText = `position:fixed;top:20px;right:20px;z-index:9999;padding:1rem 1.5rem;
      border-radius:8px;font-weight:600;color:white;box-shadow:0 4px 12px rgba(0,0,0,0.2);
      background:${type==='success'?'#4caf50':type==='error'?'#f44336':'#667eea'};
      transform:translateX(120%);transition:transform 0.3s;`;
    n.textContent = message;
    document.body.appendChild(n);
    setTimeout(() => { n.style.transform = 'translateX(0)'; }, 50);
    setTimeout(() => { n.style.transform = 'translateX(120%)'; setTimeout(() => n.remove(), 300); }, 3000);
  }

  escapeHtml(text) {
    const d = document.createElement('div'); d.textContent = text; return d.innerHTML;
  }
}

let productMgmt;
document.addEventListener('DOMContentLoaded', () => { productMgmt = new ProductManagement(); });