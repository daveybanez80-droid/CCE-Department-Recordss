// ==========================================================================
// SUPABASE CLIENT & SHARED HELPERS
// ==========================================================================

// Initialize Supabase client.
// NOTE: the Supabase CDN already defines a global `supabase` (the library).
// We must ASSIGN to it (window.supabase = ...) rather than `const supabase = ...`,
// which would throw "Identifier 'supabase' has already been declared" and
// abort this whole file.
window.supabase = supabase.createClient(
  'https://modpovhzwawzkisnzoyo.supabase.co',
  'sb_publishable_8uFZ6l5LzDGGGm8Lb5hc8g_J2y-VA7m'
);

// ==========================================================================
// AUTH HELPERS
// ==========================================================================

// Get current session
async function getSession() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  return session;
}

// Check auth and redirect if not authenticated
async function requireAuth(redirectTo = 'index.html') {
  const session = await getSession();
  if (!session) {
    window.location.href = redirectTo;
    return null;
  }
  return session;
}

// Sign out
async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// Get current user
async function getUser() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
}

// ==========================================================================
// STUDENTS HELPERS
// ==========================================================================

// Fetch all students with pagination
async function getStudents(options = {}) {
  const { page = 1, pageSize = 50, search = '', sortBy = 'created_at', sortOrder = 'desc', type = '' } = options;

  let query = supabase
    .from('students')
    .select('*', { count: 'exact' })
    .order(sortBy, { ascending: sortOrder === 'asc' })
    .range((page - 1) * pageSize, page * pageSize - 1);

  if (search) {
    query = query.or(`full_name.ilike.%${search}%,student_id.ilike.%${search}%,email.ilike.%${search}%,program.ilike.%${search}%,student_type.ilike.%${search}%`);
  }

  if (type) {
    query = query.eq('student_type', type);
  }

  const { data, error, count } = await query;
  if (error) throw error;

  return { data: data || [], count: count || 0 };
}

// Get single student
async function getStudent(id) {
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

// Create student
async function createStudent(student) {
  const { data, error } = await supabase
    .from('students')
    .insert(student)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Update student
async function updateStudent(id, updates) {
  const { data, error } = await supabase
    .from('students')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Delete student
async function deleteStudent(id) {
  const { error } = await supabase
    .from('students')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

// Bulk import students
async function bulkImportStudents(students) {
  const { data, error } = await supabase
    .from('students')
    .insert(students)
    .select();
  if (error) throw error;
  return data;
}

// ==========================================================================
// INVENTORY HELPERS
// ==========================================================================

// Fetch all inventory with pagination
async function getInventory(options = {}) {
  const { page = 1, pageSize = 50, search = '', sortBy = 'created_at', sortOrder = 'desc', lowStockOnly = false } = options;

  let query = supabase
    .from('inventory')
    .select('*', { count: 'exact' })
    .order(sortBy, { ascending: sortOrder === 'asc' })
    .range((page - 1) * pageSize, page * pageSize - 1);

  if (search) {
    query = query.or(`name.ilike.%${search}%,category.ilike.%${search}%,location.ilike.%${search}%`);
  }

  if (lowStockOnly) {
    query = query.filter('quantity', 'lte', supabase.raw('min_threshold'));
  }

  const { data, error, count } = await query;
  if (error) throw error;

  return { data: data || [], count: count || 0 };
}

// Get single inventory item
async function getInventoryItem(id) {
  const { data, error } = await supabase
    .from('inventory')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

// Create inventory item
async function createInventoryItem(item) {
  const { data, error } = await supabase
    .from('inventory')
    .insert(item)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Update inventory item
async function updateInventoryItem(id, updates) {
  const { data, error } = await supabase
    .from('inventory')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Delete inventory item
async function deleteInventoryItem(id) {
  const { error } = await supabase
    .from('inventory')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

// Adjust inventory quantity
async function adjustInventoryQuantity(id, delta) {
  const { data: current, error: fetchError } = await supabase
    .from('inventory')
    .select('quantity')
    .eq('id', id)
    .single();

  if (fetchError) throw fetchError;

  const newQuantity = Math.max(0, (current?.quantity || 0) + delta);

  const { data, error } = await supabase
    .from('inventory')
    .update({ quantity: newQuantity })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Bulk import inventory
async function bulkImportInventory(items) {
  const { data, error } = await supabase
    .from('inventory')
    .insert(items)
    .select();
  if (error) throw error;
  return data;
}

// ==========================================================================
// UTILITY HELPERS
// ==========================================================================

// Format date
function formatDate(dateString, options = {}) {
  const defaultOptions = { year: 'numeric', month: 'short', day: 'numeric' };
  return new Date(dateString).toLocaleDateString(undefined, { ...defaultOptions, ...options });
}

// Format relative time
function formatRelativeTime(dateString) {
  const now = new Date();
  const then = new Date(dateString);
  const diffMs = now - then;
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateString);
}

// Generate initials from name
function getInitials(name) {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// Debounce function
function debounce(fn, delay) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

// Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ==========================================================================
// UI HELPERS (Toast, Modal, Loading)
// ==========================================================================

// Show toast notification
function showToast(message, type = 'info', title = '') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.role = 'alert';
  toast.innerHTML = `
    <svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      ${type === 'success' ? '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>' : ''}
      ${type === 'error' ? '<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>' : ''}
      ${type === 'warning' ? '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>' : ''}
      ${type === 'info' ? '<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line>' : ''}
    </svg>
    <div class="toast-content">
      ${title ? `<div class="toast-title">${escapeHtml(title)}</div>` : ''}
      <div class="toast-message">${escapeHtml(message)}</div>
    </div>
    <button class="toast-close" aria-label="Dismiss">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
  `;

  toast.querySelector('.toast-close').addEventListener('click', () => {
    toast.style.animation = 'slideIn 0.2s ease reverse';
    setTimeout(() => toast.remove(), 200);
  });

  container.appendChild(toast);

  setTimeout(() => {
    if (toast.parentNode) {
      toast.style.animation = 'slideIn 0.2s ease reverse';
      setTimeout(() => toast.remove(), 200);
    }
  }, 5000);
}

// Create modal
function createModal({ title, content, actions = [], size = 'md' }) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal" style="max-width: ${size === 'sm' ? '360px' : size === 'lg' ? '640px' : '480px'};">
      ${title ? `<div class="card-header"><h3 style="font-size: var(--text-lg); font-weight: var(--font-semibold);">${escapeHtml(title)}</h3></div>` : ''}
      <div class="card-body">${content}</div>
      ${actions.length > 0 ? `
        <div class="card-footer">
          ${actions.map(a => `
            <button class="btn ${a.variant || 'btn-secondary'}" data-action="${escapeHtml(a.action)}">${escapeHtml(a.label)}</button>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;

  return new Promise((resolve) => {
    const handleAction = (action) => {
      overlay.style.opacity = '0';
      overlay.style.visibility = 'hidden';
      setTimeout(() => overlay.remove(), 200);
      resolve(action);
    };

    overlay.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => handleAction(btn.dataset.action));
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) handleAction('cancel');
    });

    document.addEventListener('keydown', function escHandler(e) {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', escHandler);
        handleAction('cancel');
      }
    });

    document.body.appendChild(overlay);
    // Force reflow for animation
    overlay.offsetHeight;
    overlay.classList.add('open');
  });
}

// Confirm dialog
async function confirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', variant = 'danger' }) {
  const result = await createModal({
    title,
    content: `<p style="color: var(--text-secondary);">${escapeHtml(message)}</p>`,
    actions: [
      { label: cancelLabel, action: 'cancel', variant: 'btn-secondary' },
      { label: confirmLabel, action: 'confirm', variant: variant === 'danger' ? 'btn-danger' : 'btn-primary' }
    ]
  });
  return result === 'confirm';
}

// Set button loading state
function setButtonLoading(button, loading, loadingText = 'Loading...') {
  if (loading) {
    button.dataset.originalText = button.textContent;
    button.classList.add('loading');
    button.disabled = true;
  } else {
    button.classList.remove('loading');
    button.disabled = false;
    button.textContent = button.dataset.originalText || button.textContent;
  }
}

// ==========================================================================
// EXPORT FOR MODULE USAGE (if needed)
// ==========================================================================
window.supabase = supabase;
window.getSession = getSession;
window.requireAuth = requireAuth;
window.signOut = signOut;
window.getUser = getUser;
window.getStudents = getStudents;
window.getStudent = getStudent;
window.createStudent = createStudent;
window.updateStudent = updateStudent;
window.deleteStudent = deleteStudent;
window.bulkImportStudents = bulkImportStudents;
window.getInventory = getInventory;
window.getInventoryItem = getInventoryItem;
window.createInventoryItem = createInventoryItem;
window.updateInventoryItem = updateInventoryItem;
window.deleteInventoryItem = deleteInventoryItem;
window.adjustInventoryQuantity = adjustInventoryQuantity;
window.bulkImportInventory = bulkImportInventory;
window.formatDate = formatDate;
window.formatRelativeTime = formatRelativeTime;
window.getInitials = getInitials;
window.debounce = debounce;
window.escapeHtml = escapeHtml;
window.showToast = showToast;
window.createModal = createModal;
window.confirmDialog = confirmDialog;
window.setButtonLoading = setButtonLoading;