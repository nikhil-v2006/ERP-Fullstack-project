// File Management System Logic for Stanford ERP

class FileSystem {
  constructor(role) {
    this.role = role;
    this.files = [];
    this.init();
  }

  async init() {
    await this.loadFiles();
    this.renderFiles();
  }

  async loadFiles() {
    try {
      if (window.dataFetcher) {
        const rawFiles = await window.dataFetcher.get('/uploads');
        this.files = rawFiles.map(f => ({
          id: f.id,
          name: f.original_name,
          category: f.category,
          size: f.size_bytes,
          uploaded_by: f.role + ' #' + f.user_id,
          date: new Date(f.created_at).toISOString().split('T')[0],
          access: f.access_level || 'Private'
        }));
      } else {
        throw new Error('DataFetcher not available');
      }
    } catch (error) {
      console.warn('Failed to fetch files, using mock data:', error);
      this.files = [
        { id: 'f1', name: 'Course_Syllabus.pdf', category: 'Notes', size: 1024000, uploaded_by: 'Dr. Jane Smith', date: '2024-03-01', access: 'All Students' },
        { id: 'f2', name: 'Assignment_1.docx', category: 'Assignments', size: 512000, uploaded_by: 'Dr. Jane Smith', date: '2024-03-10', access: 'Class Only' },
        { id: 'f3', name: 'Grading_Policy.pdf', category: 'Other', size: 204800, uploaded_by: 'Admin Office', date: '2024-02-15', access: 'All Users' }
      ];
    }
  }

  formatSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  renderFiles(searchTerm = '', categoryFilter = 'all') {
    const fileListId = `${this.role}FileList`;
    const container = document.getElementById(fileListId);
    
    if (!container) return;

    // Filter files
    let filteredFiles = this.files;
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filteredFiles = filteredFiles.filter(f => f.name.toLowerCase().includes(term));
    }
    
    if (categoryFilter && categoryFilter !== 'all') {
      filteredFiles = filteredFiles.filter(f => f.category === categoryFilter);
    }

    container.innerHTML = '';
    
    if (filteredFiles.length === 0) {
      container.innerHTML = '<div class="col-span-full p-8 text-center text-slate-400">No files found matching your criteria.</div>';
      return;
    }

    filteredFiles.forEach(file => {
      const el = document.createElement('div');
      el.className = 'glass-strong p-4 rounded-xl flex items-start gap-4 hover:shadow-lg transition-all border border-transparent hover:border-blue-500/50';
      
      // Determine icon based on extension
      let iconColor = 'text-blue-400';
      if (file.name.endsWith('.pdf')) iconColor = 'text-red-400';
      else if (file.name.endsWith('.docx') || file.name.endsWith('.doc')) iconColor = 'text-blue-500';
      else if (file.name.endsWith('.xlsx')) iconColor = 'text-green-500';

      el.innerHTML = `
        <div class="p-3 bg-slate-800 rounded-lg ${iconColor}">
          <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
          </svg>
        </div>
        <div class="flex-1 min-w-0">
          <h4 class="font-semibold text-slate-100 truncate" title="${file.name}">${file.name}</h4>
          <div class="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-400">
            <span>${this.formatSize(file.size)}</span>
            <span>•</span>
            <span>${file.date}</span>
            <span>•</span>
            <span>By ${file.uploaded_by}</span>
          </div>
          <div class="mt-3 flex gap-2">
            <span class="px-2 py-1 bg-slate-800 text-slate-300 rounded text-xs border border-slate-700">${file.category}</span>
            <span class="px-2 py-1 bg-blue-500/10 text-blue-400 rounded text-xs border border-blue-500/20">${file.access}</span>
          </div>
        </div>
        <div class="flex flex-col gap-2">
          <button class="icon-btn text-blue-400 hover:text-blue-300 hover:bg-blue-400/10" title="Download">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
            </svg>
          </button>
          ${this.role !== 'student' ? `
          <button class="icon-btn text-red-400 hover:text-red-300 hover:bg-red-400/10" title="Delete" onclick="window.${this.role}DeleteFile('${file.id}')">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
            </svg>
          </button>` : ''}
        </div>
      `;
      container.appendChild(el);
    });
  }

  async uploadFile(fileData) {
    try {
      if (window.dataFetcher) {
        const formData = new FormData();
        formData.append('file', fileData.fileObj);
        formData.append('category', fileData.category.toLowerCase());
        formData.append('access_level', fileData.access);
        
        const response = await window.dataFetcher.post('/uploads', formData);
        
        if (response && response.id) {
          const freshFile = {
            id: response.id,
            name: response.name,
            category: response.category,
            size: fileData.fileObj.size,
            uploaded_by: 'You',
            date: new Date().toISOString().split('T')[0],
            access: fileData.access
          };
          this.files.unshift(freshFile);
        }
      } else {
        // Fallback for demo
        this.files.unshift({
          id: 'f' + Date.now(),
          name: fileData.name || fileData.fileObj.name,
          category: fileData.category,
          size: fileData.fileObj.size,
          uploaded_by: 'You',
          date: new Date().toISOString().split('T')[0],
          access: fileData.access
        });
      }
      this.renderFiles();
    } catch (error) {
      console.error('File upload failed:', error);
      if (window.toastManager) window.toastManager.error('Failed to upload file to server.');
    }
  }

  async deleteFile(fileId) {
    try {
      if (window.dataFetcher) {
        await window.dataFetcher.delete(`/uploads/${fileId}`);
      }
      this.files = this.files.filter(f => f.id !== fileId);
      this.renderFiles();
    } catch (error) {
      console.error('File deletion failed:', error);
      if (window.toastManager) window.toastManager.error('Failed to delete file from server.');
    }
  }
}

// Ensure global array
window.fileSystems = {};

function initFileSystem(role) {
  if (!window.fileSystems[role]) {
    window.fileSystems[role] = new FileSystem(role);
  }
  return window.fileSystems[role];
}

// Handlers for Student
window.studentApplyFileFilters = function() {
  const search = document.getElementById('studentFileSearch').value;
  const category = document.getElementById('studentFileCategoryFilter').value;
  initFileSystem('student').renderFiles(search, category);
}

window.studentUploadFile = async function(e) {
  e.preventDefault();
  const fileInput = document.getElementById('studentFileInput');
  if(!fileInput.files.length) return;
  
  const fileData = {
    fileObj: fileInput.files[0],
    name: document.getElementById('studentFileTitle').value,
    category: document.getElementById('studentFileCategory').value,
    access: document.getElementById('studentFileAccess').value
  };
  
  await initFileSystem('student').uploadFile(fileData);
  e.target.reset();
  if (window.toastManager) window.toastManager.success('File uploaded successfully!');
}

// Handlers for Faculty
window.facultyApplyFileFilters = function() {
  const search = document.getElementById('facultyFileSearch')?.value || '';
  const category = document.getElementById('facultyFileCategoryFilter')?.value || 'all';
  initFileSystem('faculty').renderFiles(search, category);
}

window.facultyUploadFile = async function(e) {
  e.preventDefault();
  const fileInput = document.getElementById('facultyFileInput');
  if(!fileInput.files.length) return;
  
  const fileData = {
    fileObj: fileInput.files[0],
    name: document.getElementById('facultyFileTitle')?.value || '',
    category: document.getElementById('facultyFileCategory')?.value || 'Notes',
    access: document.getElementById('facultyFileAccess')?.value || 'Class Only'
  };
  
  await initFileSystem('faculty').uploadFile(fileData);
  e.target.reset();
  if (window.toastManager) window.toastManager.success('File uploaded successfully!');
}

window.facultyDeleteFile = async function(id) {
  await initFileSystem('faculty').deleteFile(id);
  if (window.toastManager) window.toastManager.success('File deleted');
}

// Handlers for Admin
window.adminApplyFileFilters = function() {
  const search = document.getElementById('adminFileSearch')?.value || '';
  const category = document.getElementById('adminFileCategoryFilter')?.value || 'all';
  initFileSystem('admin').renderFiles(search, category);
}

window.adminUploadFile = async function(e) {
  e.preventDefault();
  const fileInput = document.getElementById('adminFileInput');
  if(!fileInput.files.length) return;
  
  const fileData = {
    fileObj: fileInput.files[0],
    name: document.getElementById('adminFileTitle')?.value || '',
    category: document.getElementById('adminFileCategory')?.value || 'Other',
    access: document.getElementById('adminFileAccess')?.value || 'All Users'
  };
  
  await initFileSystem('admin').uploadFile(fileData);
  e.target.reset();
  if (window.toastManager) window.toastManager.success('File uploaded successfully!');
}

window.adminDeleteFile = async function(id) {
  await initFileSystem('admin').deleteFile(id);
  if (window.toastManager) window.toastManager.success('File deleted');
}

// DOM Load Init
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    if (document.getElementById('studentFileList')) initFileSystem('student');
    if (document.getElementById('facultyFileList')) initFileSystem('faculty');
    if (document.getElementById('adminFileList')) initFileSystem('admin');
  }, 500);
});
